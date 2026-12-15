import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import matter from "gray-matter";
import { buildSearchIndex } from "../../../scripts/build/generate-search-index.mjs";

// Search text shows a wikilink as the page does.
const contentRoot = fs.mkdtempSync(path.join(os.tmpdir(), "search-wikilinks-"));
const outsideRoot = fs.mkdtempSync(path.join(os.tmpdir(), "search-outside-"));
const outsideFile = path.join(outsideRoot, "outside.md");
fs.writeFileSync(outsideFile, "Outside fixture");
fs.mkdirSync(path.join(contentRoot, "entries", "x"), { recursive: true });
fs.writeFileSync(
  path.join(contentRoot, "entries", "x", "index.md"),
  "---\ntitle: X 문서\ndraft: false\n---\nSee [[ZK-x|X 문서]] and [[ZK-nowhere|큐]].\nOrdinary explanation cites https://example.invalid/reference.\n",
);
fs.writeFileSync(
  path.join(contentRoot, "entries/x/index.txt"),
  "Non-Markdown fixture",
);

const routeMap = {
  "/blog/x/": {
    kind: "page",
    routePath: "/blog/x/",
    segments: ["blog", "x"],
    lang: "ko",
    sourcePath: "entries/x/index.md",
    isIndex: false,
    isBranch: false,
    meta: {
      title: "X 문서",
      draft: false,
      thumbnail_origin: "none",
      source_hashes: { "20_ZK/23_Permanent/ZK-x.md": "a".repeat(64) },
    },
  },
};

afterAll(() => {
  fs.rmSync(contentRoot, { recursive: true, force: true });
  fs.rmSync(outsideRoot, { recursive: true, force: true });
});

describe("search index wikilink text", () => {
  it.each([
    path.relative(contentRoot, outsideFile).replaceAll("\\", "/"),
    outsideFile,
    "entries/x/../x/index.md",
    "entries/x/index.txt",
  ])("rejects unsafe source %s before reading it", (sourcePath) => {
    const read = vi.spyOn(fs, "readFileSync");
    try {
      expect(() =>
        buildSearchIndex(
          { "/blog/x/": { ...routeMap["/blog/x/"], sourcePath } },
          { profile: "production", contentRoot },
        ),
      ).toThrow();
      expect(
        read.mock.calls.filter(([file]) => String(file) === outsideFile),
      ).toEqual([]);
    } finally {
      read.mockRestore();
    }
  });

  it("rejects a symlink source before reading its target", () => {
    // The Windows sandbox disallows creating links; expose a link through the
    // filesystem contract without reading or executing an outside target.
    const original = fs.lstatSync;
    const linked = path.join(contentRoot, "entries/x/index.md");
    const stat = vi.spyOn(fs, "lstatSync").mockImplementation(((
      file: fs.PathLike,
    ) => {
      const value = original(file);
      return String(file) === linked
        ? { ...value, isSymbolicLink: () => true }
        : value;
    }) as typeof fs.lstatSync);
    const read = vi.spyOn(fs, "readFileSync");
    try {
      expect(() =>
        buildSearchIndex(routeMap, { profile: "production", contentRoot }),
      ).toThrow();
      expect(
        read.mock.calls.filter(([file]) => String(file) === outsideFile),
      ).toEqual([]);
    } finally {
      read.mockRestore();
      stat.mockRestore();
    }
  });

  it("rejects an outside hard-linked source before reading its bytes", () => {
    const donor = path.join(outsideRoot, "hardlink-donor.md");
    const linked = path.join(contentRoot, "entries/x/hard.md");
    fs.copyFileSync(path.join(contentRoot, "entries/x/index.md"), donor);
    fs.linkSync(donor, linked);
    const read = vi.spyOn(fs, "readFileSync");
    try {
      expect(() =>
        buildSearchIndex(
          {
            "/blog/x/": {
              ...routeMap["/blog/x/"],
              sourcePath: "entries/x/hard.md",
            },
          },
          { profile: "production", contentRoot },
        ),
      ).toThrow(/without links|changed before reading/);
      expect(
        read.mock.calls.filter(([file]) => typeof file === "number"),
      ).toEqual([]);
    } finally {
      read.mockRestore();
      fs.unlinkSync(linked);
      fs.unlinkSync(donor);
    }
  });

  it.each([1, 2])(
    "rejects a link count change at descriptor observation %i",
    (changedAt) => {
      const original = fs.fstatSync;
      let calls = 0;
      const stat = vi.spyOn(fs, "fstatSync").mockImplementation(((
        fd: number,
      ) => {
        const observed = original(fd);
        calls += 1;
        if (calls !== changedAt) return observed;
        return Object.assign(
          Object.create(Object.getPrototypeOf(observed)),
          observed,
          { nlink: 2 },
        );
      }) as typeof fs.fstatSync);
      const read = vi.spyOn(fs, "readFileSync");
      try {
        expect(() =>
          buildSearchIndex(routeMap, { profile: "production", contentRoot }),
        ).toThrow(/changed/);
        if (changedAt === 1)
          expect(
            read.mock.calls.filter(([file]) => typeof file === "number"),
          ).toEqual([]);
      } finally {
        read.mockRestore();
        stat.mockRestore();
      }
    },
  );

  it("refuses a language selector before a parser engine can run", () => {
    const file = path.join(contentRoot, "selector.md");
    // Inert payload and parser spy: this test never executes code from a source.
    fs.writeFileSync(file, "---javascript\nINERT_SELECTOR_FIXTURE\n---\nBody");
    const engines = (
      matter as typeof matter & {
        engines: { javascript: { parse: (source: string) => unknown } };
      }
    ).engines;
    const parse = vi.spyOn(engines.javascript, "parse").mockReturnValue({});
    try {
      expect(() =>
        buildSearchIndex(
          {
            "/blog/x/": { ...routeMap["/blog/x/"], sourcePath: "selector.md" },
          },
          { profile: "production", contentRoot },
        ),
      ).toThrow(/YAML/);
      expect(parse).not.toHaveBeenCalled();
    } finally {
      parse.mockRestore();
      fs.unlinkSync(file);
    }
  });
  it("replaces wikilinks with their display text", () => {
    const [entry] = buildSearchIndex(routeMap, {
      profile: "production",
      contentRoot,
    });
    expect(entry.content).toContain("See X 문서 and 큐.");
    expect(entry.content).not.toContain("[[");
    expect(entry.content).not.toContain("20_ZK");
    expect(entry.content).toContain("Ordinary explanation cites");
    expect(entry.content).toContain("https://example.invalid/reference");
    expect(entry).toMatchObject({
      title: "X 문서",
      url: "/blog/x/",
      lang: "ko",
    });
    expect(JSON.stringify(entry)).not.toMatch(
      /20_ZK|zk_sources|source_hashes/u,
    );
  });

  it.each(["true", '"false"'])("rejects stale authored draft %s", (draft) => {
    const file = path.join(contentRoot, "entries/x/index.md");
    const original = fs.readFileSync(file, "utf8");
    try {
      fs.writeFileSync(
        file,
        original.replace("draft: false", `draft: ${draft}`),
      );
      expect(() =>
        buildSearchIndex(routeMap, { profile: "production", contentRoot }),
      ).toThrow();
    } finally {
      fs.writeFileSync(file, original);
    }
  });

  it.each([
    "title: Changed",
    "date: 2025-01-01",
    "categories: [other]",
    "tags: [changed]",
    "url: /other/",
    "locale: en",
    "thumbnail: /changed.png",
  ])("rejects a changed authored projection: %s", (field) => {
    const file = path.join(contentRoot, "entries/x/index.md");
    const original = fs.readFileSync(file, "utf8");
    try {
      const source = field.startsWith("title:")
        ? original.replace("title: X 문서", field)
        : original.replace("draft: false", `draft: false\n${field}`);
      fs.writeFileSync(file, source);
      expect(() =>
        buildSearchIndex(routeMap, { profile: "production", contentRoot }),
      ).toThrow(/route map/);
    } finally {
      fs.writeFileSync(file, original);
    }
  });

  it("checks draft nodes even in production and indexes the complete live body", () => {
    const file = path.join(contentRoot, "entries/x/index.md");
    const original = fs.readFileSync(file, "utf8");
    try {
      const stale = {
        ...routeMap["/blog/x/"],
        meta: { ...routeMap["/blog/x/"].meta, draft: true },
      };
      expect(() =>
        buildSearchIndex(
          { [stale.routePath]: stale },
          { profile: "production", contentRoot },
        ),
      ).toThrow(/route map/);
      fs.writeFileSync(file, `${original}\n${"x".repeat(2500)} far-tail-token`);
      const [entry] = buildSearchIndex(routeMap, {
        profile: "production",
        contentRoot,
      });
      expect(entry.content).toContain("far-tail-token");
    } finally {
      fs.writeFileSync(file, original);
    }
  });

  it("rejects private paths in production metadata", () => {
    const privatePath = "20_ZK/23_Permanent/ZK-private.md";
    const citedUrl = "https://example.invalid/reference";
    const node = routeMap["/blog/x/"];
    const file = path.join(contentRoot, "entries/x/index.md");
    const original = fs.readFileSync(file, "utf8");
    fs.writeFileSync(
      file,
      `---\ntitle: Source ${privatePath}\ndescription: Read ${privatePath}; cite ${citedUrl}\ndraft: false\n---\nBody\n`,
    );
    try {
      expect(() =>
        buildSearchIndex(
          {
            "/blog/x/": {
              ...node,
              meta: {
                ...node.meta,
                title: `Source ${privatePath}`,
                description: `Read ${privatePath}; cite ${citedUrl}`,
              },
            },
          },
          { profile: "production", contentRoot },
        ),
      ).toThrow(/public content boundary/);
    } finally {
      fs.writeFileSync(file, original);
    }
  });

  it.each([
    "%32%30%5F%5A%4B%2Fsecret.md",
    "file:///private/secret.md",
    "obsidian://open?vault=private",
    "60_Assets/private.png",
    "_workspace/private.md",
  ])("rejects a late private source locator: %s", (locator) => {
    const file = path.join(contentRoot, "entries/x/index.md");
    const original = fs.readFileSync(file, "utf8");
    try {
      fs.writeFileSync(
        file,
        `${original}\n${"x".repeat(2500)} [private](${locator})`,
      );
      expect(() =>
        buildSearchIndex(routeMap, { profile: "production", contentRoot }),
      ).toThrow(/public content boundary/);
    } finally {
      fs.writeFileSync(file, original);
    }
  });

  it("keeps a harmless external documentation link past the old boundary", () => {
    const file = path.join(contentRoot, "entries/x/index.md");
    const original = fs.readFileSync(file, "utf8");
    try {
      fs.writeFileSync(
        file,
        `${original}\n${"x".repeat(2500)} [docs](https://example.invalid/docs/reference)`,
      );
      expect(
        buildSearchIndex(routeMap, { profile: "production", contentRoot })[0]
          .content,
      ).toContain("https://example.invalid/docs/reference");
    } finally {
      fs.writeFileSync(file, original);
    }
  });
});
