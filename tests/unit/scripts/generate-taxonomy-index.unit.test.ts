import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it, vi } from "vitest";

import {
  buildTaxonomyPayload,
  readRouteMapFile,
  runTaxonomyIndex,
  runTaxonomyIndexCli,
} from "../../../scripts/build/generate-taxonomy-index.mjs";
import type { RouteNode } from "../../../src/lib/indexer.ts";

function createRouteNode(meta: RouteNode["meta"]): RouteNode {
  return {
    kind: "page",
    routePath: "/probe",
    segments: ["probe"],
    bundleDir: "content/entries/probe",
    lang: "en",
    meta,
    isIndex: false,
    isBranch: false,
    sourcePath: "entries/probe/index.md",
    mediaBasePath: "/probe/",
  };
}

describe("generate-taxonomy-index.mjs", () => {
  it("keeps the catalog slug rather than regenerating it from the series title", () => {
    const payload = buildTaxonomyPayload([
      createRouteNode({
        title: "Probe",
        draft: false,
        date: undefined,
        series: "Data & Databases · Analytics & Lakehouse Architecture",
      }),
    ]);
    expect(payload.series[0]?.slug).toBe(
      "data-and-databases-analytics-and-lakehouse-architecture-xwrksu",
    );
  });

  it("merges one record's title, localized title and alias under its stable identity", () => {
    const dictionary = {
      series: [
        {
          id: "stable",
          slug: "stable",
          title: "New Title",
          localized_titles: { ko: "새 제목", en: "English Title" },
          aliases: ["Old Title"],
          members: [],
        },
      ],
    };
    const nodes = ["New Title", "새 제목", "Old Title"].map((series) => ({
      ...createRouteNode({
        title: "Probe",
        draft: false,
        date: undefined,
        series,
      }),
      lang: "ko",
    }));
    const payload = buildTaxonomyPayload(nodes, { dictionary });
    expect(payload.series).toEqual([
      expect.objectContaining({ slug: "stable", name: "New Title", count: 3 }),
    ]);
    expect(payload.localized.ko.series).toEqual([
      expect.objectContaining({ slug: "stable", name: "새 제목", count: 3 }),
    ]);
  });

  it("rejects ambiguous catalog records before projecting any series", () => {
    const record = {
      id: "one",
      slug: "stable",
      title: "First",
      localized_titles: {},
      aliases: [],
      members: [],
    };
    expect(() =>
      buildTaxonomyPayload([], {
        dictionary: {
          series: [record, { ...record, id: "two", title: "Second" }],
        },
      }),
    ).toThrow(/duplicate-slug/);
  });

  it("builds global and localized payloads through the production collector", () => {
    const payload = buildTaxonomyPayload([
      createRouteNode({
        title: "Probe",
        date: "2026-09-05",
        categories: ["Canonical Category"],
        category: "Retired Category",
        tags: ["Route"],
        series: "Governance",
      }),
    ]);

    expect(payload.categories).toEqual([
      expect.objectContaining({ name: "Canonical Category", count: 1 }),
    ]);
    expect(payload.categories).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "Retired Category" }),
      ]),
    );
    const localized = payload.localized as Record<
      string,
      { categories: typeof payload.categories }
    >;
    expect(localized.en.categories).toEqual(payload.categories);
  });

  it("throws on an error slug collision and names both values", () => {
    expect(() =>
      buildTaxonomyPayload([
        createRouteNode({
          title: "Probe",
          date: "2026-09-05",
          tags: ["Foo Bar", "foo-bar"],
        }),
      ]),
    ).toThrow(/Foo Bar.*foo-bar|foo-bar.*Foo Bar/);
  });

  it("resolves dictionary aliases for new values", () => {
    const payload = buildTaxonomyPayload([
      createRouteNode({
        title: "Probe",
        date: "2026-09-05",
        tags: ["C++", "C#", "Node.js"],
      }),
    ]);
    expect(
      payload.tags.map((tag: { slug: string }) => tag.slug).sort(),
    ).toEqual(["cpp", "csharp", "nodejs"]);
  });

  it("collects inherited-name slugs as own rows without mutating Object", () => {
    const keys = ["count", "updated", "name"];
    const descriptors = new Map(
      keys.map((key) => [key, Object.getOwnPropertyDescriptor(Object, key)]),
    );
    try {
      const payload = buildTaxonomyPayload([
        createRouteNode({
          title: "Probe",
          date: "2026-10-22",
          tags: ["constructor"],
          categories: ["constructor"],
          series: "constructor",
        }),
      ]);
      for (const kind of ["tags", "categories", "series"] as const) {
        expect(payload[kind]).toEqual([
          expect.objectContaining({ slug: "constructor", count: 1 }),
        ]);
      }
      for (const key of keys)
        expect(Object.getOwnPropertyDescriptor(Object, key)).toEqual(
          descriptors.get(key),
        );
    } finally {
      for (const key of keys) {
        const before = descriptors.get(key);
        if (before) Object.defineProperty(Object, key, before);
        else Reflect.deleteProperty(Object, key);
      }
    }
  });

  it("keeps check mode read-only and write mode at a fixed point", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "taxonomy-index-"));
    const outputFile = path.join(root, "nested", "taxonomy-index.json");
    const routeMap = {
      "/probe": createRouteNode({
        title: "Probe",
        date: "2026-09-05",
        categories: ["Runner"],
      }),
    };
    const options = {
      mode: "check" as const,
      routeMapExists: () => true,
      readRouteMap: () => routeMap,
      selectNodes: (nodes: Record<string, RouteNode>) => Object.values(nodes),
      outputFile,
      log: () => undefined,
    };
    try {
      expect(runTaxonomyIndex(options)).toEqual({
        payload: expect.objectContaining({
          categories: [expect.objectContaining({ name: "Runner" })],
        }),
        changed: true,
      });
      expect(fs.existsSync(outputFile)).toBe(false);

      expect(runTaxonomyIndex({ ...options, mode: "write" })).toEqual(
        expect.objectContaining({ changed: true }),
      );
      const once = fs.readFileSync(outputFile, "utf8");
      expect(runTaxonomyIndex({ ...options, mode: "write" })).toEqual(
        expect.objectContaining({ changed: false }),
      );
      expect(fs.readFileSync(outputFile, "utf8")).toBe(once);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects linked output without altering its other name", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "taxonomy-link-"));
    const sentinel = path.join(root, "sentinel");
    const outputFile = path.join(root, "taxonomy-index.json");
    try {
      fs.writeFileSync(sentinel, "unchanged");
      fs.linkSync(sentinel, outputFile);
      expect(() =>
        runTaxonomyIndex({
          mode: "write",
          outputFile,
          routeMapExists: () => true,
          readRouteMap: () => ({}),
          selectNodes: () => [],
          log: () => undefined,
        }),
      ).toThrow();
      expect(fs.readFileSync(sentinel, "utf8")).toBe("unchanged");
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("preserves the previous complete output when replacement fails", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "taxonomy-failure-"));
    const outputFile = path.join(root, "taxonomy-index.json");
    fs.writeFileSync(outputFile, "previous");
    const rename = vi.spyOn(fs, "renameSync").mockImplementation(() => {
      throw new Error("injected rename failure");
    });
    try {
      expect(() =>
        runTaxonomyIndex({
          mode: "write",
          outputFile,
          routeMapExists: () => true,
          readRouteMap: () => ({}),
          selectNodes: () => [],
          log: () => undefined,
        }),
      ).toThrow();
      expect(fs.readFileSync(outputFile, "utf8")).toBe("previous");
      expect(fs.readdirSync(root)).toEqual(["taxonomy-index.json"]);
    } finally {
      rename.mockRestore();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("keeps the CLI wrapper bound to the production runner and default builder", () => {
    let replacementCalls = 0;
    const routeMap = {
      "/probe": createRouteNode({
        title: "Probe",
        date: "2026-09-05",
        categories: ["CLI Category"],
      }),
    };
    const cliOptions = {
      runner: () => {
        replacementCalls += 1;
        return { localized: {} };
      },
      routeMapExists: () => true,
      readRouteMap: () => routeMap,
      selectNodes: (nodes: Record<string, RouteNode>) => Object.values(nodes),
      outputFile: path.join(os.tmpdir(), "taxonomy-index-cli-unused.json"),
      log: () => undefined,
      reportError: () => undefined,
    };
    expect(runTaxonomyIndexCli({ ...cliOptions, mode: "check" })).toBe(1);
    expect(replacementCalls).toBe(0);
    expect(runTaxonomyIndexCli({ ...cliOptions })).toBe(2);
    expect(
      runTaxonomyIndexCli({ ...cliOptions, args: ["--write", "--check"] }),
    ).toBe(2);
    expect(runTaxonomyIndexCli({ ...cliOptions, mode: "invalid" })).toBe(2);
  });

  it("runs the real direct-entry guard through the default builder", () => {
    // The repo tree is repoRoot/web/scripts/build/*.mjs importing
    // repoRoot/scripts/lib/content/content-selection.mjs via a fixed relative
    // path; mirror that same depth here (root stands in for repoRoot) so the
    // copied script's import resolves.
    const root = fs.mkdtempSync(
      path.resolve(import.meta.dirname, "../../.taxonomy-direct-entry-"),
    );
    const webRoot = root;
    const buildRoot = path.join(webRoot, "scripts", "build");
    const scriptPath = path.join(buildRoot, "generate-taxonomy-index.mjs");
    const sourceRoot = path.resolve(
      import.meta.dirname,
      "../../../scripts/build",
    );
    const contentSelectionDir = path.join(root, "scripts", "lib", "content");
    try {
      fs.mkdirSync(buildRoot, { recursive: true });
      fs.mkdirSync(path.join(webRoot, "src", "generated"), { recursive: true });
      fs.mkdirSync(contentSelectionDir, { recursive: true });
      fs.copyFileSync(
        path.join(sourceRoot, "generate-taxonomy-index.mjs"),
        scriptPath,
      );
      fs.copyFileSync(
        path.join(sourceRoot, "discovery-index-policy.mjs"),
        path.join(buildRoot, "discovery-index-policy.mjs"),
      );
      fs.copyFileSync(
        path.join(sourceRoot, "asset-copy-path.mjs"),
        path.join(buildRoot, "asset-copy-path.mjs"),
      );
      fs.copyFileSync(
        path.resolve(
          import.meta.dirname,
          "../../../scripts/lib/content/content-selection.mjs",
        ),
        path.join(contentSelectionDir, "content-selection.mjs"),
      );
      fs.copyFileSync(
        path.resolve(
          import.meta.dirname,
          "../../../scripts/lib/content/public-slug.mjs",
        ),
        path.join(contentSelectionDir, "public-slug.mjs"),
      );
      const repoRoot = path.resolve(import.meta.dirname, "../../..");
      for (const rel of [
        "scripts/lib/content/classification-dictionary.mjs",
        "scripts/lib/content/authored-image-policy.mjs",
        "src/lib/markdown/authored-ast.ts",
        "scripts/lib/content/public-input-rules.mjs",
        "scripts/lib/workspace/repository-layout.mjs",
        "config/content/content-classification-dictionary.json",
      ]) {
        fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
        fs.copyFileSync(path.join(repoRoot, rel), path.join(root, rel));
      }
      fs.writeFileSync(
        path.join(webRoot, "src", "generated", "route-map.json"),
        JSON.stringify({
          "/probe": {
            kind: "page",
            routePath: "/probe",
            segments: ["Blog", "probe"],
            lang: "en",
            isBranch: false,
            sourcePath: "entries/probe/index.en.md",
            meta: { categories: ["Direct Category"], draft: false },
          },
        }),
      );
      const result = spawnSync(process.execPath, [scriptPath, "--write"], {
        cwd: root,
        encoding: "utf8",
        env: { ...process.env, BLOG_ENV: "development" },
      });
      expect(result.status, `${result.stdout}\n${result.stderr}`).toBe(0);
      const payload = JSON.parse(
        fs.readFileSync(
          path.join(webRoot, "public", "taxonomy-index.json"),
          "utf8",
        ),
      );
      expect(payload.categories[0]?.name).toBe("Direct Category");
      expect(payload.localized.en.categories[0]?.name).toBe("Direct Category");
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects a hardlinked route map input", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "taxonomy-map-link-"));
    const sentinel = path.join(root, "sentinel.json");
    const mapPath = path.join(root, "route-map.json");
    try {
      fs.writeFileSync(sentinel, "{}");
      fs.linkSync(sentinel, mapPath);
      expect(() => readRouteMapFile(mapPath)).toThrow();
      expect(fs.readFileSync(sentinel, "utf8")).toBe("{}");
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("current taxonomy slug policy", () => {
  it("uses registered aliases and taxonomy structural terms", () => {
    expect(
      buildTaxonomyPayload([
        createRouteNode({
          title: "Probe",
          date: "2026-10-03",
          tags: ["C++", "C#", "Node.js", "12-factor-app"],
        }),
      ])
        .tags.map((row: { slug: string }) => row.slug)
        .sort(),
    ).toEqual(["12-factor-app", "cpp", "csharp", "nodejs"]);
    for (const name of ["api", "search"]) {
      const payload = buildTaxonomyPayload([
        createRouteNode({
          title: "Probe",
          date: "2026-10-03",
          tags: [name],
          categories: [name],
          series: name,
        }),
      ]);
      for (const kind of ["tags", "categories", "series"] as const)
        expect(payload[kind][0]?.slug).toBe(name);
    }
  });

  it("rejects every current collision, including a former frozen pair", () => {
    expect(() =>
      buildTaxonomyPayload([
        createRouteNode({
          title: "Probe",
          date: "2026-10-03",
          tags: ["Foo Bar", "foo-bar"],
        }),
      ]),
    ).toThrow(/slug/);
  });
});

describe("taxonomy collision cohorts", () => {
  it("allows the same slug across locales and preserves localized display names", () => {
    const en = createRouteNode({
      title: "Namespace probe",
      date: "2026-10-22",
      tags: ["Foo Bar"],
    });
    const ko = {
      ...createRouteNode({
        title: "Namespace probe",
        date: "2026-10-22",
        tags: ["foo-bar"],
      }),
      lang: "ko",
    };
    const payload = buildTaxonomyPayload([en, ko]);
    expect(payload.tags).toEqual([
      expect.objectContaining({ slug: "foo-bar", count: 2 }),
    ]);
    expect(payload.localized).toHaveProperty("en.tags.0.name", "Foo Bar");
    expect(payload.localized).toHaveProperty("ko.tags.0.name", "foo-bar");
  });

  it("allows the same slug under different taxonomy prefixes", () => {
    const payload = buildTaxonomyPayload([
      createRouteNode({
        title: "Namespace probe",
        date: "2026-10-22",
        tags: ["Foo Bar"],
        categories: ["foo-bar"],
        series: "Foo-Bar",
      }),
    ]);
    for (const kind of ["tags", "categories", "series"] as const)
      expect(payload[kind][0]?.slug).toBe("foo-bar");
  });

  it.each(["tags", "categories", "series"] as const)(
    "rejects distinct values in the same locale and %s prefix",
    (kind) => {
      const make = (value: string) =>
        createRouteNode({
          title: "Namespace probe",
          date: "2026-10-22",
          [kind]: kind === "series" ? value : [value],
        });
      expect(() =>
        buildTaxonomyPayload([make("Foo Bar"), make("foo-bar")]),
      ).toThrow(/shared/);
    },
  );

  it.each(["tags", "categories", "series"] as const)(
    "validates invalid %s values before collision collection can omit them",
    (kind) => {
      const bad = kind === "series" ? 123 : [123];
      expect(() =>
        buildTaxonomyPayload([
          createRouteNode({
            title: "Namespace probe",
            date: "2026-10-22",
            [kind]: bad,
          } as never),
        ]),
      ).toThrow(TypeError);
      const unresolved =
        kind === "series" ? "Unregistered#" : ["Unregistered#"];
      expect(() =>
        buildTaxonomyPayload([
          createRouteNode({
            title: "Namespace probe",
            date: "2026-10-22",
            [kind]: unresolved,
          }),
        ]),
      ).toThrow(/unresolved-symbol/);
    },
  );
});
