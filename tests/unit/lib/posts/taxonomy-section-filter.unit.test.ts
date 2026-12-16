import { describe, expect, it } from "vitest";
import {
  buildTaxonomySectionCounts,
  filterPostsBySection,
  parseTaxonomyRouteSlug,
} from "../../../../src/lib/posts";
import type { Post } from "../../../../src/lib/posts";

const createMockPost = (overrides: Partial<Post> = {}): Post => ({
  section: "blog",
  slug: "test-post",
  slugSegments: ["test-post"],
  urlPath: "/blog/test-post/",
  sourcePath: "/abs/path/to/test-post.md",
  content: "Content",
  wordCount: 1,
  meta: {
    title: "Test Post",
    date: "2024-01-01",
  },
  isIndex: false,
  isBranch: false,
  lang: "ko",
  ogImagePath: null,
  sourceDir: "/abs/path/to/",
  ...overrides,
});

describe("parseTaxonomyRouteSlug", () => {
  it("parses [term] as unfiltered page 1 (UT-001)", () => {
    expect(parseTaxonomyRouteSlug(["python"])).toEqual({
      term: "python",
      section: null,
      page: 1,
    });
  });

  it("parses [term, page, n] as unfiltered page n (UT-002)", () => {
    expect(parseTaxonomyRouteSlug(["python", "page", "3"])).toEqual({
      term: "python",
      section: null,
      page: 3,
    });
  });

  it("parses [term, section] as section filter page 1 (UT-003)", () => {
    expect(parseTaxonomyRouteSlug(["python", "blog"])).toEqual({
      term: "python",
      section: "blog",
      page: 1,
    });
  });

  it("parses [term, section, page, n] as section filter page n (UT-004)", () => {
    expect(parseTaxonomyRouteSlug(["python", "til", "page", "2"])).toEqual({
      term: "python",
      section: "til",
      page: 2,
    });
  });

  it("returns null for incomplete page patterns (UT-005)", () => {
    expect(parseTaxonomyRouteSlug(["t", "page"])).toBeNull();
    expect(parseTaxonomyRouteSlug(["t", "s", "page"])).toBeNull();
  });

  it("returns null for invalid pages, empty slugs, and extra segments (UT-006)", () => {
    expect(parseTaxonomyRouteSlug(["t", "page", "0"])).toBeNull();
    expect(parseTaxonomyRouteSlug(["t", "page", "abc"])).toBeNull();
    expect(parseTaxonomyRouteSlug([])).toBeNull();
    expect(parseTaxonomyRouteSlug(["t", "s", "x", "y"])).toBeNull();
    expect(parseTaxonomyRouteSlug(["t", "s", "page", "2", "z"])).toBeNull();
  });
});

describe("filterPostsBySection", () => {
  const blogPost = createMockPost({ section: "blog", slug: "a" });
  const tilPost = createMockPost({
    section: "til",
    slug: "b",
    urlPath: "/til/b/",
  });

  it("keeps only posts in the requested section (UT-007)", () => {
    expect(filterPostsBySection([blogPost, tilPost], "blog")).toEqual([
      blogPost,
    ]);
  });

  it("returns the original list when no section is given (UT-008)", () => {
    const posts = [blogPost, tilPost];
    expect(filterPostsBySection(posts, null)).toEqual(posts);
    expect(filterPostsBySection(posts, undefined)).toEqual(posts);
    expect(filterPostsBySection(posts, "")).toEqual(posts);
  });

  it("matches sections via normalizeSectionSlug (UT-009)", () => {
    const cased = createMockPost({ section: "Blog", slug: "c" });
    expect(filterPostsBySection([cased, tilPost], "blog")).toEqual([cased]);
  });
});

describe("buildTaxonomySectionCounts", () => {
  it("counts tags per term slug and section slug (UT-010)", () => {
    const posts = [
      createMockPost({
        section: "blog",
        slug: "a",
        meta: { title: "A", date: "2024-01-01", tags: ["Python", "Web"] },
      }),
      createMockPost({
        section: "til",
        slug: "b",
        meta: { title: "B", date: "2024-01-02", tags: ["python"] },
      }),
      createMockPost({
        section: "blog",
        slug: "c",
        meta: { title: "C", date: "2024-01-03", tags: ["python"] },
      }),
    ];

    expect(buildTaxonomySectionCounts(posts, "tags")).toEqual({
      python: { blog: 2, til: 1 },
      web: { blog: 1 },
    });
  });

  it("counts categories per term slug and section slug (UT-011)", () => {
    const posts = [
      createMockPost({
        section: "blog",
        slug: "a",
        meta: { title: "A", date: "2024-01-01", categories: ["Algorithm"] },
      }),
      createMockPost({
        section: "blog",
        slug: "b",
        meta: { title: "B", date: "2024-01-02", categories: ["Algorithm"] },
      }),
    ];

    expect(buildTaxonomySectionCounts(posts, "categories")).toEqual({
      algorithm: { blog: 2 },
    });
  });

  it("ignores posts without taxonomy metadata (UT-012)", () => {
    const posts = [
      createMockPost({
        section: "blog",
        slug: "a",
        meta: { title: "A", date: "2024-01-01" },
      }),
      createMockPost({
        section: "blog",
        slug: "b",
        meta: { title: "B", date: "2024-01-02", tags: ["Vault Ops"] },
      }),
    ];

    expect(buildTaxonomySectionCounts(posts, "tags")).toEqual({
      "vault-ops": { blog: 1 },
    });
  });
});
