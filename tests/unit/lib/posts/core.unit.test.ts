import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { REPO_ROOT } from "../../../../scripts/lib/workspace/repository-layout.mjs";

vi.mock("gray-matter", async (importOriginal) => {
  const actual = await importOriginal<{
    default: typeof import("gray-matter");
  }>();
  return { ...actual, default: vi.fn(actual.default) };
});
import {
  toComparableTime,
  parseNumericWeight,
  compareHierarchyEntries,
  normalizeTaxonomySlug,
  type HierarchySortable,
} from "../../../../src/lib/posts";

// Mock loadSiteConfig to provide stable default language
vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    params: {
      defaultLanguageCode: "en",
      supportedLanguages: ["en", "ko"],
    },
  }),
}));

describe("posts.ts Core Logic", () => {
  describe("toComparableTime", () => {
    it("converts Date object to timestamp", () => {
      const date = new Date("2024-03-23");
      expect(toComparableTime(date)).toBe(date.getTime());
    });

    it("converts ISO string to timestamp", () => {
      const dateStr = "2024-03-23T00:00:00Z";
      expect(toComparableTime(dateStr)).toBe(Date.parse(dateStr));
    });

    it("returns numeric value if already a number", () => {
      expect(toComparableTime(123456789)).toBe(123456789);
    });

    it("returns 0 for invalid inputs", () => {
      expect(toComparableTime(null)).toBe(0);
      expect(toComparableTime(undefined)).toBe(0);
      expect(toComparableTime("invalid-date")).toBe(0);
      expect(toComparableTime({})).toBe(0);
    });
  });

  describe("parseNumericWeight", () => {
    it("returns number if input is number", () => {
      expect(parseNumericWeight(10)).toBe(10);
      expect(parseNumericWeight(0)).toBe(0);
    });

    it("parses numeric strings", () => {
      expect(parseNumericWeight("5")).toBe(5);
      expect(parseNumericWeight(" -10 ")).toBe(-10);
    });

    it("returns undefined for 'none' or empty strings", () => {
      expect(parseNumericWeight("none")).toBeUndefined();
      expect(parseNumericWeight("NONE")).toBeUndefined();
      expect(parseNumericWeight("")).toBeUndefined();
      expect(parseNumericWeight("  ")).toBeUndefined();
    });

    it("returns undefined for non-numeric strings or invalid types", () => {
      expect(parseNumericWeight("abc")).toBeUndefined();
      expect(parseNumericWeight(null)).toBeUndefined();
      expect(parseNumericWeight({})).toBeUndefined();
    });
  });

  describe("compareHierarchyEntries", () => {
    it("sorts by weight primarily (asc)", () => {
      const left = {
        meta: { weight: 10, title: "B", date: "2024-01-01" },
        slug: "b",
      };
      const right = {
        meta: { weight: 5, title: "A", date: "2024-01-01" },
        slug: "a",
      };

      // left(10) > right(5) => returns positive
      expect(
        compareHierarchyEntries(
          left as HierarchySortable,
          right as HierarchySortable,
        ),
      ).toBeGreaterThan(0);
      // right(5) < left(10) => returns negative
      expect(
        compareHierarchyEntries(
          right as HierarchySortable,
          left as HierarchySortable,
        ),
      ).toBeLessThan(0);
    });

    it("items with weight come before items without weight", () => {
      const withWeight = {
        meta: { weight: 100, title: "A", date: "2024-01-01" },
        slug: "a",
      };
      const withoutWeight = {
        meta: { weight: undefined, title: "B", date: "2024-01-01" },
        slug: "b",
      };

      expect(
        compareHierarchyEntries(
          withWeight as HierarchySortable,
          withoutWeight as HierarchySortable,
        ),
      ).toBe(-1);
      expect(
        compareHierarchyEntries(
          withoutWeight as HierarchySortable,
          withWeight as HierarchySortable,
        ),
      ).toBe(1);
    });

    it("sorts by title secondarily if weights are equal (case-insensitive)", () => {
      const left = {
        meta: { weight: 10, title: "Banana", date: "2024-01-01" },
        slug: "banana",
      };
      const right = {
        meta: { weight: 10, title: "apple", date: "2024-01-01" },
        slug: "apple",
      };

      // "Banana" vs "apple" (lower-cased: "banana" vs "apple")
      expect(
        compareHierarchyEntries(
          left as HierarchySortable,
          right as HierarchySortable,
        ),
      ).toBeGreaterThan(0);
    });

    it("sorts by date descending if weight and title are equal", () => {
      const older = {
        meta: { weight: 10, title: "Same", date: "2020-01-01" },
        slug: "a",
      };
      const newer = {
        meta: { weight: 10, title: "Same", date: "2024-01-01" },
        slug: "b",
      };

      // compareComparableDates returns right - left (newer - older = positive) -> so older is "greater" (comes later)
      expect(
        compareHierarchyEntries(
          older as HierarchySortable,
          newer as HierarchySortable,
        ),
      ).toBeGreaterThan(0);
    });
  });

  describe("normalizeTaxonomySlug", () => {
    it("slugifies and trims names (removes special characters)", () => {
      expect(
        normalizeTaxonomySlug(" Hello World ", { namespace: "tags" }),
      ).toBe("hello-world");
      expect(normalizeTaxonomySlug("React.js", { namespace: "tags" })).toBe(
        "react-js",
      );
      expect(normalizeTaxonomySlug("NextJS 14", { namespace: "tags" })).toBe(
        "nextjs-14",
      );
      expect(() =>
        normalizeTaxonomySlug("이진 탐색 변형 문제 모음", {
          namespace: "tags",
        }),
      ).toThrow(/alias-required/);
      expect(() =>
        normalizeTaxonomySlug("LLM-지식-베이스-설계", { namespace: "tags" }),
      ).toThrow(/alias-required/);
    });

    it("handles special characters as per slugify implementation", () => {
      expect(() => normalizeTaxonomySlug("C++", { namespace: "tags" })).toThrow(
        /unresolved-symbol/,
      );
    });
  });
});

// ===========================================================================
// Editorial selection over the shared fixture root.
// The route map is generated from a temporary copy of the fixture root and
// handed to posts.ts in place of src/generated/route-map.json, so every case
// can make the map stale by rewriting a source after generation.
// ===========================================================================
describe("post readers select by editorial profile", () => {
  // Each literal below is read directly by a readdirSync call in
  // buildFixtureCopy, so tests/qa/fixture-consumer-ownership sees this file
  // as a direct consumer of every file under it.
  const FIXTURE_ENTRIES_A_PUBLIC_DIR =
    "tests/fixtures/content-profiles/content/entries/a-public";
  const FIXTURE_ENTRIES_B_DRAFT_DIR =
    "tests/fixtures/content-profiles/content/entries/b-draft";
  const FIXTURE_ENTRIES_C_MISSING_DIR =
    "tests/fixtures/content-profiles/content/entries/c-second-draft";
  const FIXTURE_ENTRIES_G_GEO_DIR =
    "tests/fixtures/content-profiles/content/entries/g-geo";
  const FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR =
    "tests/fixtures/content-profiles/content/entries/s-sibling-draft";

  const MOCK_CONFIG = {
    params: {
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en"],
      imageOptimization: { enabled: false },
      image: {
        defaultThumbnail: "/images/thumbnails/catalogue/global/default.webp",
      },
      blog: { defaultThumbnail: "/thumbnails/blog-default.webp" },
      documentation: { defaultThumbnail: "/thumbnails/docs-default.webp" },
    },
  };

  const B_SLUG = ["entries", "b-draft"];
  const mutableEnv = process.env as Record<string, string | undefined>;
  const saved = {
    BLOG_ENV: mutableEnv.BLOG_ENV,
    NODE_ENV: mutableEnv.NODE_ENV,
    CONTENT_ROOT: mutableEnv.CONTENT_ROOT,
  };
  let tmpRoot: string;

  function copyEntriesTo(
    sourceDir: string,
    destDir: string,
    entries: string[],
  ) {
    fs.mkdirSync(destDir, { recursive: true });
    for (const entry of entries) {
      fs.copyFileSync(path.join(sourceDir, entry), path.join(destDir, entry));
    }
  }

  function buildFixtureCopy(destRoot: string) {
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_A_PUBLIC_DIR),
      path.join(destRoot, "entries/a-public"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_A_PUBLIC_DIR)),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_B_DRAFT_DIR),
      path.join(destRoot, "entries/b-draft"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_B_DRAFT_DIR)),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_C_MISSING_DIR),
      path.join(destRoot, "entries/c-second-draft"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_C_MISSING_DIR)),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_G_GEO_DIR),
      path.join(destRoot, "entries/g-geo"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_G_GEO_DIR)),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR),
      path.join(destRoot, "entries/s-sibling-draft"),
      fs.readdirSync(
        path.resolve(REPO_ROOT, FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR),
      ),
    );
  }

  function fixtureFile(relativePath: string): string {
    return path.join(tmpRoot, relativePath);
  }

  /** Rewrite one frontmatter key in the temp copy (source edit, no map regeneration). */
  function setFrontmatter(relativePath: string, key: string, value: string) {
    const file = fixtureFile(relativePath);
    const raw = fs.readFileSync(file, "utf8");
    const pattern = new RegExp(`^${key}:.*$`, "m");
    const next = pattern.test(raw)
      ? raw.replace(pattern, `${key}: ${value}`)
      : raw.replace(/^---\n/, `---\n${key}: ${value}\n`);
    fs.writeFileSync(file, next);
  }

  function removeFrontmatter(relativePath: string, key: string) {
    const file = fixtureFile(relativePath);
    const raw = fs.readFileSync(file, "utf8");
    fs.writeFileSync(file, raw.replace(new RegExp(`^${key}:.*\\n`, "m"), ""));
  }

  function setProfile(profile: "development" | "production") {
    mutableEnv.BLOG_ENV = profile;
  }

  /** Generate the map from the temp copy, then load posts.ts over that map and root. */
  async function loadPosts() {
    vi.resetModules();
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: () => MOCK_CONFIG,
    }));
    mutableEnv.CONTENT_ROOT = tmpRoot;
    const { generateRouteMap } = await import("../../../../src/lib/indexer");
    const map = generateRouteMap();
    vi.doMock("@/generated/route-map.json", () => ({ default: map }));
    vi.doMock(
      "../../../../scripts/lib/workspace/repository-layout.mjs",
      async (importOriginal) => ({
        ...(await importOriginal<Record<string, unknown>>()),
        CONTENT_ROOT: tmpRoot,
      }),
    );
    const posts = await import("../../../../src/lib/posts");
    const selection =
      await import("../../../../src/lib/content/editorial-selection");
    return { posts, selection, map };
  }

  const sources = (list: Array<{ sourcePath: string }>) =>
    list
      .map((post) =>
        path.relative(tmpRoot, post.sourcePath).replace(/\\/g, "/"),
      )
      .sort();

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "posts-profiles-"));
    buildFixtureCopy(tmpRoot);
    setProfile("development");
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete mutableEnv[key];
      else mutableEnv[key] = value;
    }
    vi.doUnmock("@/generated/route-map.json");
    vi.doUnmock("../../../../scripts/lib/workspace/repository-layout.mjs");
    vi.doUnmock("../../../../src/lib/config/site-config-loader");
    vi.resetModules();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it("uses actual namespaces in listing, requests, source terms and series fallback", async () => {
    setProfile("production");
    setFrontmatter("entries/a-public/index.md", "tags", "[api, search]");
    setFrontmatter("entries/a-public/index.md", "categories", "[api, search]");
    setFrontmatter("entries/a-public/index.md", "series", "api");
    const { posts } = await loadPosts();
    for (const kind of ["tags", "categories"] as const) {
      const terms = await posts.getAllTaxonomies(kind);
      expect(terms.map((term) => term.slug)).toEqual(
        expect.arrayContaining(["api", "search"]),
      );
      expect(sources(await posts.getPostsByTaxonomy(kind, "api"))).toEqual([
        "entries/a-public/index.md",
      ]);
    }
    expect((await posts.getAllSeries()).map((series) => series.slug)).toContain(
      "api",
    );
  });

  it("treats constructor as an own taxonomy and series row without mutating Object", async () => {
    setProfile("production");
    setFrontmatter("entries/a-public/index.md", "tags", "[constructor]");
    setFrontmatter("entries/a-public/index.md", "categories", "[constructor]");
    setFrontmatter("entries/a-public/index.md", "series", "constructor");
    const keys = ["count", "representativeUrlPath", "name"];
    const before = new Map(
      keys.map((key) => [key, Object.getOwnPropertyDescriptor(Object, key)]),
    );
    try {
      const { posts } = await loadPosts();
      for (const kind of ["tags", "categories"] as const) {
        expect(await posts.getAllTaxonomies(kind)).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ slug: "constructor", count: 1 }),
          ]),
        );
      }
      expect(await posts.getAllSeries()).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ slug: "constructor", postCount: 1 }),
        ]),
      );
      for (const key of keys)
        expect(Object.getOwnPropertyDescriptor(Object, key)).toEqual(
          before.get(key),
        );
    } finally {
      for (const key of keys) {
        const descriptor = before.get(key);
        if (descriptor) Object.defineProperty(Object, key, descriptor);
        else Reflect.deleteProperty(Object, key);
      }
    }
  });

  it("exposes the derived keys", async () => {
    const { posts } = await loadPosts();
    expect(posts.DERIVED_META_KEYS).toEqual([
      "thumbnail",
      "thumbnail_origin",
      "thumbnail_source",
    ]);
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
    "rejects source and resource selector %j before the legacy parser",
    async (opening) => {
      const { posts } = await loadPosts();
      const legacy = await import("gray-matter");
      const actual = await vi.importActual<{
        default: typeof import("gray-matter");
      }>("gray-matter");
      const parser = vi.mocked(legacy.default).mockImplementation(() => {
        throw new Error("inert legacy parser reached");
      });
      try {
        for (const [relative, lang] of [
          ["entries/a-public/index.md", "ko"],
          ["entries/b-draft/index.en.md", "en"],
        ]) {
          fs.writeFileSync(
            fixtureFile(relative),
            `${opening}title: Inert selector fixture\n---\nBody\n`,
          );
          parser.mockClear();
          await expect(
            posts.getSectionPostBySlug(
              "posts",
              [
                "entries",
                relative.includes("a-public") ? "a-public" : "b-draft",
              ],
              lang,
            ),
          ).rejects.toThrow(/YAML frontmatter opening/);
          expect(parser).not.toHaveBeenCalled();
        }
        const bundle = fixtureFile("resource-fixture");
        fs.mkdirSync(bundle);
        fs.writeFileSync(
          path.join(bundle, "notes.md"),
          `${opening}title: Inert selector fixture\n---\nBody\n`,
        );
        parser.mockClear();
        expect(() => posts.collectResources(bundle, "/fixture/", true)).toThrow(
          /YAML frontmatter opening/,
        );
        expect(parser).not.toHaveBeenCalled();
      } finally {
        parser.mockImplementation(actual.default);
      }
    },
  );

  it.each(["\n", "\r\n"])(
    "preserves YAML source bodies and frontmatter-less resources with %j line endings",
    async (newline) => {
      const { posts } = await loadPosts();
      const file = fixtureFile("entries/a-public/index.md");
      const body = `Body control${newline}Second line${newline}`;
      const raw = fs.readFileSync(file, "utf8").split("\n---\n")[0];
      fs.writeFileSync(
        file,
        `\uFEFF${raw.replaceAll("\n", newline)}${newline}---${newline}${body}`,
      );
      const post = await posts.getSectionPostBySlug("posts", [
        "entries",
        "a-public",
      ]);
      expect(post?.content).toBe(body);
      expect(post?.meta.title).toBe("A Public Post");
      fs.writeFileSync(fixtureFile("entries/a-public/notes.md"), body);
      fs.writeFileSync(
        fixtureFile("entries/a-public/divider.md"),
        `----${newline}${body}`,
      );
      expect(
        posts.collectResources(path.dirname(file), "/fixture/", true)[
          "notes.md"
        ].content,
      ).toBe(body);
      expect(
        posts.collectResources(path.dirname(file), "/fixture/", true)[
          "divider.md"
        ].content,
      ).toBe(`----${newline}${body}`);
    },
  );

  it("V3: production returns {A, G} under the production profile", async () => {
    setProfile("production");
    const { posts } = await loadPosts();
    expect(sources(await posts.getAllContentPosts({}))).toEqual([
      "entries/a-public/index.md",
      "entries/g-geo/index.md",
    ]);
    expect(sources(await posts.getSectionPosts("posts", {}))).toEqual([
      "entries/a-public/index.md",
    ]);
    expect(await posts.getSectionPostVariants("posts", B_SLUG)).toBeNull();
    expect(await posts.getSectionPostBySlug("posts", B_SLUG)).toBeNull();
    expect(await posts.getSectionPostBySlug("posts", B_SLUG, "en")).toBeNull();
  });

  it("V3: development returns every candidate under the development profile", async () => {
    const { posts } = await loadPosts();
    const all = await posts.getAllContentPosts({});
    expect(sources(all)).toEqual([
      "entries/a-public/index.md",
      "entries/b-draft/index.en.md",
      "entries/b-draft/index.md",
      "entries/c-second-draft/index.md",
      "entries/g-geo/index.md",
      "entries/s-sibling-draft/index.md",
    ]);
    // The default-language view is the brief's {A, B, C, G, S}.
    expect(sources(all.filter((post) => post.lang === "ko"))).toEqual([
      "entries/a-public/index.md",
      "entries/b-draft/index.md",
      "entries/c-second-draft/index.md",
      "entries/g-geo/index.md",
      "entries/s-sibling-draft/index.md",
    ]);
  });

  it("V5: author fields come from the source, derived fields from the map", async () => {
    setFrontmatter("entries/b-draft/index.md", "series", "old-series");
    const { posts, map } = await loadPosts();
    setFrontmatter("entries/b-draft/index.md", "series", "new-series");

    const post = await posts.getSectionPostBySlug("posts", B_SLUG);
    const node = map["/posts/entries/b-draft/"];
    expect(node.meta.series).toBe("old-series");
    expect(post?.logicalSourceIdentity).toBe(node.sourcePath);
    expect(path.isAbsolute(post!.sourcePath)).toBe(true);
    expect(path.isAbsolute(post!.logicalSourceIdentity!)).toBe(false);
    expect(post?.meta.series).toBe("new-series");
    expect(post?.meta.thumbnail).toBe(node.meta.thumbnail);
    expect(post?.meta.thumbnail_origin).toBe(node.meta.thumbnail_origin);
  });

  it("reads the changed source date instead of the stale route-map date", async () => {
    const { posts, map } = await loadPosts();
    const before = map["/posts/entries/a-public/"].meta.date;
    setFrontmatter(
      "entries/a-public/index.md",
      "date",
      '"2026-01-01T00:30:00+09:00"',
    );
    const post = await posts.getSectionPostBySlug("posts", [
      "entries",
      "a-public",
    ]);
    expect(map["/posts/entries/a-public/"].meta.date).toBe(before);
    expect(post?.meta.date).toBe("2025-12-31T15:30:00.000Z");
  });

  it("does not restore an optional date deleted from the live source", async () => {
    const { posts } = await loadPosts();
    removeFrontmatter("entries/a-public/index.md", "date");
    const post = await posts.getSectionPostBySlug("posts", [
      "entries",
      "a-public",
    ]);
    expect(post?.meta.date).toBeUndefined();
  });

  it("rejects a required date deleted after map generation", async () => {
    setFrontmatter("entries/a-public/index.md", "type", "content/blog");
    const { posts } = await loadPosts();
    removeFrontmatter("entries/a-public/index.md", "date");
    await expect(
      posts.getSectionPostBySlug("posts", ["entries", "a-public"]),
    ).rejects.toThrow(/date is required/i);
  });

  it("rejects invalid live source dates after map generation", async () => {
    const { posts } = await loadPosts();
    setFrontmatter(
      "entries/a-public/index.md",
      "date",
      '"2026-02-29T00:00:00Z"',
    );
    await expect(
      posts.getSectionPostBySlug("posts", ["entries", "a-public"]),
    ).rejects.toThrow(/date/i);
  });

  it.each(["0", "null", "false"])(
    "rejects non-string live source date %s",
    async (value) => {
      const { posts } = await loadPosts();
      setFrontmatter("entries/a-public/index.md", "date", value);
      await expect(
        posts.getSectionPostBySlug("posts", ["entries", "a-public"]),
      ).rejects.toThrow(/date/i);
    },
  );

  it("V5a: a source draft: true over a stale draft: false map is excluded in production", async () => {
    setProfile("production");
    const { posts, map } = await loadPosts();
    setFrontmatter("entries/a-public/index.md", "draft", "true");

    expect(map["/posts/entries/a-public/"].meta.draft).toBe(false);
    expect(sources(await posts.getAllContentPosts())).toEqual([
      "entries/g-geo/index.md",
    ]);
    expect(
      await posts.getSectionPostBySlug("posts", ["entries", "a-public"]),
    ).toBeNull();
  });

  it("V5a: a draft key the author deleted is not kept from the map", async () => {
    setProfile("production");
    const { posts } = await loadPosts();
    removeFrontmatter("entries/a-public/index.md", "draft");

    await expect(
      posts.getSectionPostBySlug("posts", ["entries", "a-public"]),
    ).rejects.toThrow(/requires a boolean draft/);
  });

  it("V5b: a source draft: false over a stale draft: true map is a production candidate", async () => {
    setProfile("production");
    const { posts, map } = await loadPosts();
    setFrontmatter("entries/b-draft/index.md", "draft", "false");

    expect(map["/posts/entries/b-draft/"].meta.draft).toBe(true);
    expect(sources(await posts.getAllContentPosts())).toEqual([
      "entries/a-public/index.md",
      "entries/b-draft/index.md",
      "entries/g-geo/index.md",
    ]);
  });

  it("V6: a development read never leaks into a production read in the same module", async () => {
    mutableEnv.NODE_ENV = "production"; // turns the post cache on
    const { posts, selection } = await loadPosts();

    const developmentRead = await posts.getSectionPostBySlug("posts", B_SLUG);
    expect(developmentRead?.meta.title).toBe("B Draft Post");

    setProfile("production");
    selection.resetEditorialProfileForTests();
    expect(selection.editorialProfile()).toBe("production");
    expect(await posts.getSectionPostBySlug("posts", B_SLUG)).toBeNull();

    // No production entry for B was cached: once the author publishes it, a
    // production read sees the current source, not a cached exclusion or the
    // development post.
    setFrontmatter("entries/b-draft/index.md", "draft", "false");
    setFrontmatter("entries/b-draft/index.md", "title", '"B Published"');
    const productionRead = await posts.getSectionPostBySlug("posts", B_SLUG);
    expect(productionRead?.meta.title).toBe("B Published");
    expect(productionRead).not.toBe(developmentRead);
  });

  it("V5d: the same slug in another locale never reuses a cached post", async () => {
    mutableEnv.NODE_ENV = "production";
    const { posts } = await loadPosts();

    const ko = await posts.getSectionPostBySlug("posts", B_SLUG, "ko");
    const en = await posts.getSectionPostBySlug("posts", B_SLUG, "en");
    expect(ko?.meta.title).toBe("B Draft Post");
    expect(en?.meta.title).toBe("B Draft Post (EN)");
  });

  it("V5d: another input version of the same URL never reuses a cached post", async () => {
    mutableEnv.NODE_ENV = "production";
    const first = await loadPosts();
    const before = await first.posts.getSectionPostBySlug("posts", B_SLUG);

    setFrontmatter("entries/b-draft/index.md", "title", '"B Second Version"');
    const second = await loadPosts();
    const after = await second.posts.getSectionPostBySlug("posts", B_SLUG);

    expect(before?.meta.title).toBe("B Draft Post");
    expect(after?.meta.title).toBe("B Second Version");
  });

  it("V7: a document never carries another document's markdown as resources", async () => {
    const { posts } = await loadPosts();
    const g = await posts.getSectionPostBySlug("blog", ["g-geo"]);

    expect(g).not.toBeNull();
    expect(Object.keys(g?.meta.resources ?? {})).not.toContain(
      "s-sibling-draft/index.md",
    );
    expect(JSON.stringify(g?.meta.resources)).not.toContain("SIBLING-SECRET");
  });

  it("V7: production resources carry neither the S sentinel nor B's image M", async () => {
    setProfile("production");
    const { posts } = await loadPosts();
    const serialized = JSON.stringify(
      (await posts.getAllContentPosts()).map((post) => post.meta.resources),
    );

    expect(serialized).not.toContain("SIBLING-SECRET");
    expect(serialized).not.toContain("m-only.png");
  });

  it("uses the requested canonical locale without a reader fallback", async () => {
    const { posts } = await loadPosts();
    expect(
      await posts.getSectionPostBySlug("posts", ["entries", "a-public"], "en"),
    ).toBeNull();
    expect(
      await posts.getSectionPostBySlug("posts", ["entries", "a-public"], "fr"),
    ).toBeNull();
    await expect(
      posts.getSectionPostBySlug("posts", ["entries", "%ZZ"], "ko"),
    ).rejects.toThrow();
  });

  it("pairs distinct translated slugs by private source identity", async () => {
    setFrontmatter("entries/b-draft/index.en.md", "slug", "english-b");
    setFrontmatter(
      "entries/b-draft/index.en.md",
      "url",
      '"/posts/english-area/english-b/"',
    );
    const { posts } = await loadPosts();
    const variants = await posts.getSectionPostVariants("posts", B_SLUG);
    expect(variants?.ko.urlPath).toBe("/posts/entries/b-draft/");
    expect(variants?.en.urlPath).toBe("/en/posts/entries/english-b/");
    expect(
      (await posts.getSectionPosts("posts")).filter((post) =>
        post.sourcePath.includes("b-draft"),
      ),
    ).toHaveLength(1);
    expect(await posts.getSectionPostBySlug("posts", B_SLUG, "en")).toBeNull();
    expect(
      (
        await posts.getSectionPostBySlug(
          "posts",
          ["entries", "english-b"],
          "en",
        )
      )?.lang,
    ).toBe("en");
  });

  describe("series, related and tree readers", () => {
    beforeEach(() => {
      setFrontmatter("entries/a-public/index.md", "series", "fx-series");
      setFrontmatter("entries/b-draft/index.md", "series", "fx-series");
      fs.mkdirSync(fixtureFile("entries/fx-area"), { recursive: true });
      fs.writeFileSync(
        fixtureFile("entries/fx-area/_index.md"),
        '---\nslug: fx-area\nurl: "/posts/entries/"\ntitle: "FX Area"\ndraft: true\n---\n\nArea landing.\n',
      );
    });

    const treeUrls = (nodes: Array<{ urlPath?: string; children?: unknown }>) =>
      JSON.stringify(nodes);

    it("V2: development includes B in series navigation, related posts and the tree", async () => {
      const { posts } = await loadPosts();
      const a = await posts.getSectionPostBySlug("posts", [
        "entries",
        "a-public",
      ]);
      if (!a) throw new Error("fixture A must be readable");

      const navigation = await posts.getSeriesNavigation(a);
      expect(navigation?.total).toBe(2);
      expect(
        [navigation?.prev?.urlPath, navigation?.next?.urlPath].filter(Boolean),
      ).toEqual(["/posts/entries/b-draft/"]);
      expect(
        (await posts.getRelatedPosts(a)).map((post) => post.urlPath),
      ).toContain("/posts/entries/b-draft/");
      expect(
        (await posts.getSectionPosts("posts")).map((post) => post.urlPath),
      ).toContain("/posts/entries/fx-area/");
      expect(
        (await posts.getSectionPostBySlug("posts", ["entries", "fx-area"]))
          ?.isBranch,
      ).toBe(true);
      expect(
        posts.getSectionLanding("posts", { slug: ["entries", "fx-area"] }),
      ).not.toBeNull();
    });

    it("V2: production drops B from series navigation, related posts and the tree", async () => {
      setProfile("production");
      const { posts } = await loadPosts();
      const a = await posts.getSectionPostBySlug("posts", [
        "entries",
        "a-public",
      ]);
      if (!a) throw new Error("fixture A must be readable");

      expect(await posts.getSeriesNavigation(a)).toBeNull();
      expect(
        (await posts.getRelatedPosts(a)).map((post) => post.urlPath),
      ).not.toContain("/posts/entries/b-draft/");
      expect(
        (await posts.getSectionPosts("posts")).map((post) => post.urlPath),
      ).not.toContain("/posts/entries/fx-area/");
      expect(treeUrls(posts.getAllSectionsTree().blog)).not.toContain(
        "s-sibling-draft",
      );
      expect(
        posts.getSectionLanding("posts", { slug: ["entries", "fx-area"] }),
      ).toBeNull();
    });
  });
});
