import { describe, expect, it, vi } from "vitest";
import { runSearchIndexCli } from "../../../scripts/build/generate-search-index.mjs";
import * as searchIndex from "../../../scripts/build/generate-search-index.mjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

describe("search index CLI failure contract", () => {
  it("rejects a hard-linked route map without reading its contents", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "search-map-link-"));
    try {
      const root = path.join(dir, "repo");
      fs.mkdirSync(root);
      const donor = path.join(dir, "donor.json");
      const map = path.join(root, "route-map.json");
      fs.writeFileSync(donor, '{"private-canary":');
      fs.linkSync(donor, map);
      expect(() => searchIndex.readSearchRouteMap(root, map)).toThrow(
        /Unsafe asset reference/,
      );
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it("rejects an invalid profile or linked root even when the map is empty", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "search-root-link-"));
    const source = path.join(dir, "source");
    const link = path.join(dir, "link");
    fs.mkdirSync(source);
    try {
      fs.symlinkSync(
        source,
        link,
        process.platform === "win32" ? "junction" : "dir",
      );
      expect(() =>
        searchIndex.buildSearchIndex(
          {},
          { profile: "production", contentRoot: link },
        ),
      ).toThrow();
      expect(() =>
        searchIndex.buildSearchIndex(
          {},
          { profile: "unknown" as "production", contentRoot: source },
        ),
      ).toThrow();
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it.each([
    "/etc/x.md",
    "C:/x.md",
    "../../README.md",
    "entries/../../x.md",
    "entries\\x.md",
  ])(
    "rejects the source path %s before touching the file system",
    (sourcePath) => {
      const contentRoot = fs.mkdtempSync(
        path.join(os.tmpdir(), "search-source-path-"),
      );
      try {
        expect(() =>
          searchIndex.buildSearchIndex(
            {
              "/blog/x/": {
                kind: "page",
                routePath: "/blog/x/",
                segments: ["blog", "x"],
                lang: "ko",
                sourcePath,
                meta: { draft: false },
              },
            },
            { profile: "production", contentRoot },
          ),
        ).toThrow("Search source must be a relative Markdown path");
      } finally {
        fs.rmSync(contentRoot, { recursive: true, force: true });
      }
    },
  );

  it("rejects a source reached through a linked directory inside the content root before reading it", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "search-source-link-"));
    const contentRoot = path.join(dir, "content");
    const outside = path.join(dir, "outside");
    fs.mkdirSync(path.join(contentRoot, "entries"), { recursive: true });
    fs.mkdirSync(outside);
    fs.writeFileSync(
      path.join(outside, "index.md"),
      "---\ntitle: X\ndraft: false\n---\nprivate-link-canary\n",
    );
    fs.symlinkSync(
      outside,
      path.join(contentRoot, "entries/linked"),
      process.platform === "win32" ? "junction" : "dir",
    );
    const read = vi.spyOn(fs, "readFileSync");
    try {
      expect(() =>
        searchIndex.buildSearchIndex(
          {
            "/blog/linked/": {
              kind: "page",
              routePath: "/blog/linked/",
              segments: ["blog", "linked"],
              lang: "ko",
              sourcePath: "entries/linked/index.md",
              meta: { draft: false },
            },
          },
          { profile: "production", contentRoot },
        ),
      ).toThrow("Search source must be a regular Markdown file without links");
      expect(
        read.mock.calls.some(([file]) =>
          String(file).includes(path.join("linked", "index.md")),
        ),
      ).toBe(false);
    } finally {
      read.mockRestore();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it("preserves the previous complete index and removes temporary output on replacement failure", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "search-atomic-"));
    const output = path.join(dir, "search-index.json");
    fs.writeFileSync(output, '[{"title":"previous"}]');
    const rename = vi.spyOn(fs, "renameSync").mockImplementation(() => {
      throw new Error("replacement refused");
    });
    try {
      expect(() =>
        searchIndex.writeSearchIndex(output, [{ title: "next" }]),
      ).toThrow("replacement refused");
      expect(fs.readFileSync(output, "utf8")).toBe('[{"title":"previous"}]');
      expect(fs.readdirSync(dir)).toEqual(["search-index.json"]);
    } finally {
      rename.mockRestore();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("rejects a linked output parent without changing the target", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "search-output-link-"));
    const target = path.join(dir, "target");
    const link = path.join(dir, "linked");
    fs.mkdirSync(target);
    fs.writeFileSync(path.join(target, "search-index.json"), "previous");
    try {
      fs.symlinkSync(
        target,
        link,
        process.platform === "win32" ? "junction" : "dir",
      );
      expect(() =>
        searchIndex.writeSearchIndex(path.join(link, "search-index.json"), []),
      ).toThrow();
      expect(
        fs.readFileSync(path.join(target, "search-index.json"), "utf8"),
      ).toBe("previous");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
  it("returns success after generation finishes", async () => {
    const events: string[] = [];
    const reportError = vi.fn();

    const status = await runSearchIndexCli({
      run: async () => {
        await Promise.resolve();
        events.push("generated");
      },
      reportError,
    });

    expect(events).toEqual(["generated"]);
    expect(status).toBe(0);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("returns failure and reports a rejected generation once", async () => {
    const error = new Error("search output could not be written");
    const reportError = vi.fn();

    const status = await runSearchIndexCli({
      run: async () => {
        await Promise.resolve();
        throw error;
      },
      reportError,
    });

    expect(status).toBe(1);
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "[SEARCH_INDEX_FAILED] Search index generation failed.",
    );
  });

  it("returns failure for a synchronous source or parse error", async () => {
    const reportError = vi.fn();

    const status = await runSearchIndexCli({
      run: () => JSON.parse("{broken route map"),
      reportError,
    });

    expect(status).toBe(1);
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      "[SEARCH_INDEX_FAILED] Search index generation failed.",
    );
  });

  it("does not disclose source details from parser errors", async () => {
    const reportError = vi.fn();
    const error = Object.assign(new Error("private-canary"), {
      mark: { snippet: "private-canary" },
      cause: new Error("private-canary"),
    });
    expect(
      await runSearchIndexCli({
        run: () => {
          throw error;
        },
        reportError,
      }),
    ).toBe(1);
    expect(JSON.stringify(reportError.mock.calls)).not.toContain(
      "private-canary",
    );
  });

  it("does not print malformed classification dictionary content in the real CLI", () => {
    const require = createRequire(import.meta.url);
    const {
      createWebContentFixture,
    } = require("../../support/workspace-purpose-content-fixture.mjs");
    const fixture = createWebContentFixture({
      withCanonicalSearchClassification: true,
    });
    try {
      const generated = path.join(fixture.root, "src/generated");
      fs.mkdirSync(generated, { recursive: true });
      fs.writeFileSync(path.join(generated, "route-map.json"), "{}");
      fs.writeFileSync(
        path.join(
          fixture.root,
          "config/content/content-classification-dictionary.json",
        ),
        '{"private-canary":',
      );
      const result = spawnSync(
        process.execPath,
        [path.join(fixture.root, "scripts/build/generate-search-index.mjs")],
        {
          env: { ...process.env, ...fixture.env, BLOG_ENV: "development" },
          encoding: "utf8",
        },
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("[SEARCH_INDEX_FAILED]");
      expect(result.stdout + result.stderr).not.toContain("private-canary");
    } finally {
      fixture.cleanup();
    }
  });

  it("rejects a hard-linked source in the real CLI without revealing it or replacing output", () => {
    const require = createRequire(import.meta.url);
    const {
      createWebContentFixture,
    } = require("../../support/workspace-purpose-content-fixture.mjs");
    const fixture = createWebContentFixture({
      withCanonicalSearchClassification: true,
    });
    const donorRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "search-hardlink-donor-"),
    );
    try {
      const generated = path.join(fixture.root, "src/generated");
      const source = path.join(fixture.root, "content/entries/bad/index.md");
      const output = path.join(fixture.root, "public/search-index.json");
      fs.mkdirSync(generated, { recursive: true });
      fs.mkdirSync(path.dirname(source), { recursive: true });
      fs.mkdirSync(path.dirname(output), { recursive: true });
      fs.writeFileSync(output, "previous-index");
      const donor = path.join(donorRoot, "source.md");
      fs.writeFileSync(
        donor,
        "---\ntitle: X\ndraft: false\n---\nprivate-hardlink-canary\n",
      );
      fs.linkSync(donor, source);
      fs.writeFileSync(
        path.join(generated, "route-map.json"),
        JSON.stringify({
          "/blog/bad/": {
            kind: "page",
            routePath: "/blog/bad/",
            segments: ["blog", "bad"],
            lang: "ko",
            sourcePath: "entries/bad/index.md",
            meta: { draft: false },
          },
        }),
      );
      const result = spawnSync(
        process.execPath,
        [path.join(fixture.root, "scripts/build/generate-search-index.mjs")],
        {
          env: { ...process.env, ...fixture.env, BLOG_ENV: "development" },
          encoding: "utf8",
        },
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("[SEARCH_INDEX_FAILED]");
      expect(result.stdout + result.stderr).not.toContain(
        "private-hardlink-canary",
      );
      expect(result.stdout + result.stderr).not.toContain(donorRoot);
      expect(fs.readFileSync(output, "utf8")).toBe("previous-index");
    } finally {
      fixture.cleanup();
      fs.rmSync(donorRoot, { recursive: true, force: true });
    }
  });

  it("does not print malformed authored YAML content in the real CLI", () => {
    const require = createRequire(import.meta.url);
    const {
      createWebContentFixture,
    } = require("../../support/workspace-purpose-content-fixture.mjs");
    const fixture = createWebContentFixture({
      withCanonicalSearchClassification: true,
    });
    try {
      const generated = path.join(fixture.root, "src/generated");
      const source = path.join(fixture.root, "content/entries/bad/index.md");
      fs.mkdirSync(generated, { recursive: true });
      fs.mkdirSync(path.dirname(source), { recursive: true });
      fs.writeFileSync(source, "---\ntitle: [yaml-private-canary\n---\nBody\n");
      fs.writeFileSync(
        path.join(generated, "route-map.json"),
        JSON.stringify({
          "/blog/bad/": {
            kind: "page",
            routePath: "/blog/bad/",
            segments: ["blog", "bad"],
            lang: "ko",
            sourcePath: "entries/bad/index.md",
            meta: { draft: false },
          },
        }),
      );
      const result = spawnSync(
        process.execPath,
        [path.join(fixture.root, "scripts/build/generate-search-index.mjs")],
        {
          env: { ...process.env, ...fixture.env, BLOG_ENV: "development" },
          encoding: "utf8",
        },
      );
      expect(result.status).toBe(1);
      expect(result.stderr).toContain("[SEARCH_INDEX_FAILED]");
      expect(result.stdout + result.stderr).not.toContain(
        "yaml-private-canary",
      );
    } finally {
      fixture.cleanup();
    }
  });
});
