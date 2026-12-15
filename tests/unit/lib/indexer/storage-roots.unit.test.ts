import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SiteConfig } from "../../../../src/lib/config/site-config";

vi.mock("gray-matter", async (importOriginal) => {
  const actual = await importOriginal<{
    default: typeof import("gray-matter");
  }>();
  return { ...actual, default: vi.fn(actual.default) };
});

vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn(),
}));

const CONFIG = {
  params: {
    defaultLanguageCode: "ko",
    supportedLanguages: ["ko", "en"],
    imageOptimization: { enabled: true, preferredFormats: ["avif", "webp"] },
    image: {
      defaultThumbnail: "/images/thumbnails/catalogue/global/default.webp",
    },
    blog: { defaultThumbnail: "/thumbnails/blog-default.webp" },
    documentation: { defaultThumbnail: "/thumbnails/docs-default.webp" },
  },
} as unknown as SiteConfig;

let root = "";
const doc = (fm: Record<string, unknown>) =>
  `---\n${Object.entries(fm)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join("\n")}\n---\nBody\n`;
function write(rel: string, fm: Record<string, unknown>) {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, doc(fm));
}
async function load() {
  vi.resetModules();
  const loader = await import("../../../../src/lib/config/site-config-loader");
  vi.mocked(loader.loadSiteConfig).mockReturnValue(CONFIG);
  return import("../../../../src/lib/indexer");
}
const page = {
  title: "T",
  type: "content/about",
  draft: false,
  status: "active",
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "r10-storage-"));
  process.env.CONTENT_ROOT = root;
});
afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
  delete process.env.CONTENT_ROOT;
});

describe("storage roots", () => {
  it.each([false, true])(
    "rejects a linked content root or ancestor (ancestor=%s)",
    async (ancestor) => {
      const holder = fs.mkdtempSync(
        path.join(os.tmpdir(), "indexer-root-link-"),
      );
      try {
        const actualRoot = ancestor ? path.join(root, "nested") : root;
        const source = path.join(actualRoot, "pages/about/index.md");
        fs.mkdirSync(path.dirname(source), { recursive: true });
        fs.writeFileSync(source, doc({ ...page, url: "/about/" }));
        const alias = path.join(holder, "linked");
        fs.symlinkSync(root, alias, "junction");
        process.env.CONTENT_ROOT = ancestor
          ? path.join(alias, "nested")
          : alias;
        const { generateRouteMap } = await load();
        expect(() => generateRouteMap()).toThrow(/content root/i);
      } finally {
        fs.rmSync(holder, { recursive: true, force: true });
      }
    },
  );
  it("preserves existing handling of a source symlink inside the content root", async () => {
    const folder = path.join(root, "pages/about");
    fs.mkdirSync(folder, { recursive: true });
    const target = path.join(folder, "authored.txt");
    fs.writeFileSync(target, doc({ ...page, url: "/about/" }));
    fs.symlinkSync(target, path.join(folder, "index.md"), "file");
    expect((await load()).generateRouteMap()["/about/"]).toBeUndefined();
  });
  it.each(["_index.md", "pages/linked/index.md"])(
    "rejects a hard-linked source at %s before reading it",
    async (relative) => {
      const outside = fs.mkdtempSync(
        path.join(os.tmpdir(), "indexer-outside-"),
      );
      try {
        const original = path.join(outside, "source.md");
        const linked = path.join(root, relative);
        fs.writeFileSync(original, doc({ ...page, url: "/linked/" }));
        fs.mkdirSync(path.dirname(linked), { recursive: true });
        fs.linkSync(original, linked);
        const { generateRouteMap } = await load();
        const open = vi.spyOn(fs, "openSync");
        try {
          expect(() => generateRouteMap()).toThrow(/content source/i);
          expect(
            open.mock.calls.some(
              ([file]) =>
                path.resolve(String(file)) === path.resolve(original) ||
                path.resolve(String(file)) === path.resolve(linked),
            ),
          ).toBe(false);
        } finally {
          open.mockRestore();
        }
      } finally {
        fs.rmSync(outside, { recursive: true, force: true });
      }
    },
  );
  it("rejects a source that acquires a hard link during a read", async () => {
    write("pages/about/index.md", { ...page, url: "/about/" });
    const source = path.join(root, "pages/about/index.md");
    const alias = path.join(root, "outside-source.md");
    const { generateRouteMap } = await load();
    const actualRead = fs.readFileSync.bind(fs);
    let injected = false;
    const read = vi.spyOn(fs, "readFileSync").mockImplementation(((
      file: fs.PathOrFileDescriptor,
      options?: unknown,
    ) => {
      const result = actualRead(file, options as never);
      if (typeof file === "number" && !injected) {
        injected = true;
        fs.linkSync(source, alias);
      }
      return result;
    }) as typeof fs.readFileSync);
    try {
      expect(() => generateRouteMap()).toThrow(/content source/i);
      expect(injected).toBe(true);
    } finally {
      read.mockRestore();
    }
  });
  it("does not expose a source path when opening fails", async () => {
    write("pages/about/index.md", { ...page, url: "/about/" });
    const { generateRouteMap } = await load();
    const secret = "PRIVATE-SOURCE-PATH-SENTINEL";
    const open = vi.spyOn(fs, "openSync").mockImplementation(() => {
      throw new Error(secret);
    });
    try {
      expect(() => generateRouteMap()).toThrow("Invalid content source");
      try {
        generateRouteMap();
      } catch (error) {
        expect(String(error)).not.toContain(secret);
      }
    } finally {
      open.mockRestore();
    }
  });
  it.each([
    "---javascript\n",
    "---JavaScript\n",
    "---js\n",
    "---json\n",
    "---yaml\n",
    "--- javascript\n",
    "---\tjavascript\n",
    "\uFEFF---javascript\r\n",
  ])(
    "rejects selector %j before the legacy parser for root and storage sources",
    async (opening) => {
      const { generateRouteMap } = await load();
      const legacy = await import("gray-matter");
      const actual = await vi.importActual<{
        default: typeof import("gray-matter");
      }>("gray-matter");
      const parser = vi.mocked(legacy.default).mockImplementation(() => {
        throw new Error("inert legacy parser reached");
      });
      try {
        for (const relative of [
          "_index.md",
          "_index.en.md",
          "pages/about/_index.md",
          "entries/leaf/index.en.md",
        ]) {
          const file = path.join(root, relative);
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(
            file,
            `${opening}title: Inert selector fixture\n---\nBody\n`,
          );
          parser.mockClear();
          expect(() => generateRouteMap()).toThrow(/YAML frontmatter opening/);
          expect(parser).not.toHaveBeenCalled();
          fs.unlinkSync(file);
        }
      } finally {
        parser.mockImplementation(actual.default);
      }
    },
  );

  it.each(["\n", "\r\n"])(
    "preserves YAML metadata with BOM and %j line endings",
    async (newline) => {
      const raw = `\uFEFF${doc({ ...page, url: "/about/", title: "YAML control" }).replaceAll("\n", newline)}`;
      const file = path.join(root, "pages/about/index.md");
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, raw);
      expect((await load()).generateRouteMap()["/about/"].meta).toMatchObject({
        ...page,
        title: "YAML control",
        url: "/about/",
      });
    },
  );

  it("S1 routes a branch page by url in both locales", async () => {
    write("pages/about/_index.md", { ...page, url: "/about/" });
    write("pages/about/_index.en.md", {
      ...page,
      url: "/about/",
      locale: "en",
    });
    const map = (await load()).generateRouteMap();
    expect(map["/about/"]).toMatchObject({
      kind: "section",
      isBranch: true,
      isIndex: true,
      segments: ["about"],
      sourcePath: "pages/about/_index.md",
      bundleDir: "pages/about",
      mediaBasePath: "/about/",
      lang: "ko",
    });
    expect(map["/en/about/"]).toMatchObject({
      segments: ["about"],
      sourcePath: "pages/about/_index.en.md",
      lang: "en",
    });
  });
  it("S2 keeps a leaf page a leaf", async () => {
    write("pages/about-project-1/index.md", {
      ...page,
      url: "/about/projects/project-1/",
    });
    const map = (await load()).generateRouteMap();
    expect(map["/about/projects/project-1/"]).toMatchObject({
      kind: "page",
      isBranch: false,
      isIndex: true,
      segments: ["about", "projects", "project-1"],
      bundleDir: "pages/about-project-1",
      mediaBasePath: "/about/projects/project-1/",
    });
  });
  it("S3 keeps a date bucket a page-less section", async () => {
    write("collections/til-2026-05/_index.md", {
      title: "05",
      type: "content/til",
      draft: false,
      url: "/til/2026/05/",
    });
    const map = (await load()).generateRouteMap();
    expect(map["/til/2026/05/"]).toMatchObject({
      kind: "section",
      segments: ["til", "2026", "05"],
    });
  });
  it("S4 rejects a storage document without url", async () => {
    write("pages/about/_index.md", page);
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /Storage Root Contract Violation! \[pages\/about\/_index\.md\] must declare a non-empty url/,
    );
  });
  it("S5 rejects locale files with different urls", async () => {
    write("pages/about/_index.md", { ...page, url: "/about/" });
    write("pages/about/_index.en.md", { ...page, url: "/about-en/" });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /\[pages\/about\] locale files must share one url/,
    );
  });
  it("S6 rejects a url claimed by two storage documents", async () => {
    write("collections/blog/_index.md", {
      ...page,
      type: "content/blog",
      url: "/blog/",
    });
    write("pages/about-blog-copy/index.md", { ...page, url: "/blog/" });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /Route Collision Detected! \[\/blog\/\]/,
    );
  });
  it("S12 rejects duplicate canonical Posts slugs across storage roots", async () => {
    const topic = {
      ...page,
      type: "content/topic",
      content_kind: "reference",
      content_subkind: "topic-index",
    };
    write("collections/a/_index.md", {
      ...topic,
      slug: "same",
      url: "/posts/x/",
    });
    write("entries/b/index.md", {
      ...topic,
      slug: "same",
      url: "/posts/b/",
    });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /Route Collision Detected! \[\/posts\/entries\/same\/\]/,
    );
    fs.rmSync(path.join(root, "collections"), { recursive: true });
    write("pages/about-c/index.md", {
      ...topic,
      type: "content/about",
      slug: "same",
      url: "/posts/c/",
    });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /Route Collision Detected! \[\/posts\/entries\/same\/\]/,
    );
  });
  it("S13 rejects a Posts source without an ASCII slug", async () => {
    write("entries/bad/index.md", {
      ...page,
      type: "content/topic",
      url: "/posts/bad/",
    });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /Posts source needs a valid ASCII slug/,
    );
  });
  it("S7 rejects nested folders and S8 stray markdown", async () => {
    write("pages/about/_index.md", { ...page, url: "/about/" });
    write("pages/about/child/_index.md", { ...page, url: "/about/child/" });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /\[pages\/about\] must not contain subdirectories/,
    );
    fs.rmSync(path.join(root, "pages/about/child"), { recursive: true });
    write("pages/about/Notes_1.md", page);
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /\[pages\/about\] holds only _index, index or \{name\} documents; found Notes_1\.md/,
    );
  });
  it("S14 routes {name} pages beside an _index as direct-child single pages", async () => {
    write("pages/about/_index.md", { ...page, url: "/about/" });
    write("pages/about/_index.en.md", { ...page, url: "/about/" });
    write("pages/about/experiences.md", {
      ...page,
      url: "/about/experiences/",
    });
    write("pages/about/experiences.en.md", {
      ...page,
      url: "/about/experiences/",
    });
    const map = (await load()).generateRouteMap();
    expect(map["/about/"]).toMatchObject({ kind: "section", isBranch: true });
    expect(map["/about/experiences/"]).toMatchObject({
      kind: "page",
      isBranch: false,
      isIndex: false,
      segments: ["about", "experiences"],
      sourcePath: "pages/about/experiences.md",
      bundleDir: "pages/about",
      mediaBasePath: "/about/experiences/",
    });
    expect(map["/en/about/experiences/"]).toMatchObject({
      kind: "page",
      sourcePath: "pages/about/experiences.en.md",
      lang: "en",
    });
  });
  it.each([
    [
      "without an _index",
      [["pages/x/item.md", "/about/x/item/"]],
      /\[pages\/x\] \{name\} pages need an _index list page in the same folder; found item\.md/,
    ],
    [
      "beside an index article",
      [
        ["pages/x/index.md", "/about/x/"],
        ["pages/x/item.md", "/about/x/item/"],
      ],
      /\[pages\/x\] an index article bundle holds no \{name\} pages; found item\.md/,
    ],
    [
      "whose url is not a direct child",
      [
        ["pages/x/_index.md", "/about/x/"],
        ["pages/x/item.md", "/about/x/deeper/item/"],
      ],
      /\[pages\/x\/item\] url must be a direct child of the folder's _index url; got about\/x\/deeper\/item/,
    ],
    [
      "whose locale twins differ",
      [
        ["pages/x/_index.md", "/about/x/"],
        ["pages/x/item.md", "/about/x/item/"],
        ["pages/x/item.en.md", "/about/x/other/"],
      ],
      /\[pages\/x\/item\] locale files must share one url/,
    ],
  ])("S15 rejects a {name} page %s", async (_label, files, error) => {
    for (const [rel, url] of files) write(rel, { ...page, url });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      error,
    );
  });
  it("S16 rejects a route under an index article", async () => {
    write("pages/x/index.md", { ...page, url: "/about/x/" });
    write("pages/y/_index.md", { ...page, url: "/about/x/y/" });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /\[pages\/x\/index\.md\] an index article has no child routes; found \/about\/x\/y\//,
    );
  });
  it("S17 still rejects a {name} page colliding with another route", async () => {
    write("pages/x/_index.md", { ...page, url: "/about/x/" });
    write("pages/x/item.md", { ...page, url: "/about/x/item/" });
    write("pages/z/_index.md", { ...page, url: "/about/x/item/" });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /Route Collision Detected! \[\/about\/x\/item\/\]/,
    );
  });
  it("S11 rejects a folder mixing branch and leaf documents", async () => {
    write("pages/x/_index.md", { ...page, url: "/about/x/" });
    write("pages/x/index.en.md", { ...page, url: "/about/x/" });
    await expect(async () => (await load()).generateRouteMap()).rejects.toThrow(
      /\[pages\/x\] mixes _index and index documents/,
    );
  });
  it("S9 routes no file in the trigger folders, and S10 reports them as not skipped", async () => {
    write("Blog/leaf.md", { title: "L", type: "content/blog", draft: false });
    write("TIL/2026/05/x.md", {
      title: "X",
      type: "content/til",
      draft: false,
    });
    write("collections/blog/_index.md", {
      title: "B",
      type: "content/blog",
      draft: false,
      url: "/blog/",
    });
    const { generateRouteMapWithDiagnostics } = await load();
    const { map, skippedTopLevel } = generateRouteMapWithDiagnostics();
    expect(Object.keys(map)).toEqual(["/blog/"]);
    expect(skippedTopLevel).toEqual([]);
  });
});
