import { mkdir, mkdtemp, rm, stat, symlink, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import {
  buildPostThumbnailCandidates,
  deriveThumbnailArea,
} from "@/lib/content/thumbnail-candidates";
import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import type { Post } from "@/lib/posts";
import { resolveContainedAssetDirectory } from "@/lib/media/asset-path";
const sourceDir = path.resolve(process.cwd(), "images/editorial");
function post(overrides: Partial<Post> = {}): Post {
  return {
    section: "blog",
    slug: "sample",
    slugSegments: ["sample"],
    urlPath: "/blog/sample/",
    sourcePath: "/private/clone/content/entries/sample/index.md",
    logicalSourceIdentity: "entries/sample/index.md",
    sourceDir,
    content: "",
    wordCount: 0,
    meta: { title: "Sample", date: "2026-08-02" },
    isIndex: false,
    isBranch: false,
    lang: "ko",
    ogImagePath: null,
    ...overrides,
  };
}

describe("deriveThumbnailArea", () => {
  it("uses actual category membership without deriving an area from a route", () => {
    expect(deriveThumbnailArea({ meta: { categories: ["learning", "security"] } })).toBe("security");
    expect(deriveThumbnailArea(post({ slugSegments: ["machine-learning-ai"] }))).toBeNull();
    expect(deriveThumbnailArea({ meta: { categories: "security" } })).toBeNull();
  });
});

describe("current authored media candidates", () => {
  it("keeps the logical source and canonical subrole stable across profile clones", async () => {
    const meta = {
      title: "Sample",
      date: "2026-08-02",
      type: "content/blog" as const,
      content_kind: "essay" as const,
      content_subkind: "personal",
      domain: "life",
      categories: ["security"],
    };
    const a = await buildPostThumbnailCandidates(post({ lang: "en", meta }), { surface: "list" });
    const b = await buildPostThumbnailCandidates(post({ lang: "en", meta, sourcePath: "/other/profile/content/entries/sample/index.md" }), { surface: "list" });
    expect(a).toEqual(b);
    expect(a).toEqual({
      sourceIdentity: "entries/sample/index.md",
      locale: "en",
      form: "essay",
      role: "personal",
      primaryArea: "security",
      domain: "life",
      surface: "list",
      authored: null,
    });
    expect(resolveThumbnail(a)).toBeNull();
  });
  it("inspects a relative original and preserves delivered URL, ratio and useful alternative", async () => {
    const candidates = await buildPostThumbnailCandidates(post({ meta: {
      title: "Sample", date: "2026-08-02", thumbnail_source: "./projects-editorial.png",
      thumbnail: "/media/blog/sample/cover.webp", thumbnail_alt: "  Field notes  ",
    } }));
    expect(candidates.authored).toEqual({
      src: "/media/blog/sample/cover.webp",
      width: 1536,
      height: 1024,
      alt: "Field notes",
      semanticRole: "informative",
    });
  });
  it("measures the original while serving each caller's own delivery URL on a metadata cache hit", async () => {
    const make = (thumbnail: string) => post({ meta: {
      title: "Sample",
      date: "2026-08-02",
      thumbnail_source: "/images/editorial/projects-editorial.png",
      thumbnail,
    } });
    const a = await buildPostThumbnailCandidates(make("/images/current/a.webp"));
    const b = await buildPostThumbnailCandidates(make("/images/current/b.webp"));
    expect(a.authored?.src).toBe("/images/current/a.webp");
    expect(b.authored).toEqual({ ...a.authored, src: "/images/current/b.webp" });
  });
  it("rechecks changed original bytes at the same path even when mtime is preserved", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "thumbnail-byte-identity-"));
    const file = path.join(root, "cover.png");
    const input = post({
      sourceDir: root,
      meta: { title: "Sample", date: "2026-08-02", thumbnail_source: "./cover.png", thumbnail: "/media/cover.webp" },
    });
    const image = (width: number, height: number) => sharp({
      create: { width, height, channels: 3, background: "red" },
    }).png().toBuffer();
    try {
      await writeFile(file, await image(2, 3));
      const original = await stat(file);
      expect((await buildPostThumbnailCandidates(input)).authored).toMatchObject({ width: 2, height: 3 });
      await writeFile(file, await image(5, 7));
      await utimes(file, original.atime, original.mtime);
      expect((await buildPostThumbnailCandidates(input)).authored).toMatchObject({ width: 5, height: 7 });
      await writeFile(file, "not an image anymore");
      await utimes(file, original.atime, original.mtime);
      await expect(buildPostThumbnailCandidates(input)).rejects.toThrow("Unreadable explicit thumbnail source");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it("rejects an in-root directory link instead of measuring its contained target", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "thumbnail-inner-link-"));
    const actual = path.join(root, "actual");
    await mkdir(actual);
    await writeFile(path.join(actual, "cover.png"), await sharp({
      create: { width: 2, height: 3, channels: 3, background: "red" },
    }).png().toBuffer());
    try {
      await symlink(actual, path.join(root, "linked"), process.platform === "win32" ? "junction" : "dir");
      await expect(buildPostThumbnailCandidates(post({
        sourceDir: root,
        meta: { title: "Sample", date: "2026-08-02", thumbnail_source: "./linked/cover.png" },
      }))).rejects.toThrow(/asset reference|symlink|source boundary/iu);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
  it.each(["root", "ancestor"])("rejects a linked %s of the supplied source root", async (kind) => {
    const parent = await mkdtemp(path.join(tmpdir(), "thumbnail-linked-root-"));
    const actual = path.join(parent, "actual");
    const linked = path.join(parent, "linked");
    const nested = kind === "ancestor" ? "nested" : "";
    await mkdir(path.join(actual, nested), { recursive: true });
    await writeFile(path.join(actual, nested, "cover.png"), await sharp({
      create: { width: 2, height: 3, channels: 3, background: "red" },
    }).png().toBuffer());
    try {
      await symlink(actual, linked, process.platform === "win32" ? "junction" : "dir");
      await expect(buildPostThumbnailCandidates(post({
        sourceDir: path.join(linked, nested),
        meta: { title: "Sample", date: "2026-08-02", thumbnail_source: "./cover.png" },
      }))).rejects.toThrow(/asset reference|symlink|source boundary/iu);
    } finally {
      await rm(parent, { recursive: true, force: true });
    }
  });
  it("rejects a linked supplied directory even when resolving that directory itself", async () => {
    const parent = await mkdtemp(path.join(tmpdir(), "asset-linked-directory-"));
    const actual = path.join(parent, "actual");
    const linked = path.join(parent, "linked");
    await mkdir(actual);
    try {
      await symlink(actual, linked, process.platform === "win32" ? "junction" : "dir");
      expect(() => resolveContainedAssetDirectory(linked, linked)).toThrow(/asset reference|symlink/iu);
    } finally {
      await rm(parent, { recursive: true, force: true });
    }
  });
  it("keeps valid authored source media ahead of the registered lookup", async () => {
    const input = await buildPostThumbnailCandidates(post({ meta: {
      title: "Sample",
      date: "2026-08-02",
      thumbnail: "/images/editorial/projects-editorial.png",
      thumbnail_alt: "Project sketch",
    } }));
    expect(resolveThumbnail(input)).toEqual({ ...input.authored, origin: "authored" });
  });
  it("omits only the migration-assigned fallback and never guesses replacement art", async () => {
    const input = await buildPostThumbnailCandidates(post({ meta: {
      title: "Sample",
      date: "2026-08-02",
      thumbnail: "/images/thumbnails/catalogue/global/default.webp",
      thumbnail_origin: "type-fallback",
    } }));
    expect(input.authored).toBeNull();
    expect(resolveThumbnail(input)).toBeNull();
  });
  it.each([
    "/thumbnails/catalogue/global/default.png", "/images/thumbnails/catalogue/global/default.webp",
    "/images/thumbnails/global/default.png", "/images/missing.png", "https://example.test/art.png",
    "//example.test/art.png", "data:image/png;base64,abc", "blob:example", "/images/../private.png",
    "/images/editorial/projects-editorial.png?cache=1", "/images/editorial/projects-editorial.png#fragment",
    "/images/%2e%2e/private.png",
  ])("fails unsafe, retired or unreadable authored source %s", async (thumbnail) => {
    await expect(buildPostThumbnailCandidates(post({ meta: { title: "Sample", date: "2026-08-02", thumbnail } }))).rejects.toThrow();
  });
  it("rejects a file symlink escaping the actual image source boundary", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "current-image-boundary-"));
    await symlink(path.resolve(process.cwd(), "images/avatar/editorial-avatar.png"), path.join(root, "escape.png"));
    try {
      await expect(buildPostThumbnailCandidates(post({ meta: {
        title: "Sample",
        date: "2026-08-02",
        thumbnail: "/images/escape.png",
      } }), { thumbnailSourceRoot: root })).rejects.toThrow(/symlink|source boundary/iu);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
