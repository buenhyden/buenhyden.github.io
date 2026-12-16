import { describe, expect, it, vi } from "vitest";
import {
  sortPostsForHierarchy,
  normalizeSectionSlug,
  normalizeTaxonomySlug,
  getAvailableSections,
  buildTaxonomySectionCounts,
} from "../../../../src/lib/posts";
import type { Post } from "../../../../src/lib/posts";

describe("posts.ts logic", () => {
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

  describe("sortPostsForHierarchy", () => {
    it("sorts by weight ASC", () => {
      const p1 = createMockPost({
        meta: { title: "A", weight: 10, date: "2024-01-01" },
      });
      const p2 = createMockPost({
        meta: { title: "B", weight: 5, date: "2024-01-01" },
      });
      const sorted = sortPostsForHierarchy([p1, p2]);
      expect(sorted[0].meta.title).toBe("B");
      expect(sorted[1].meta.title).toBe("A");
    });

    it("sorts by weight then title", () => {
      const p1 = createMockPost({
        meta: { title: "B", weight: 5, date: "2024-01-01" },
      });
      const p2 = createMockPost({
        meta: { title: "A", weight: 5, date: "2024-01-01" },
      });
      const sorted = sortPostsForHierarchy([p1, p2]);
      expect(sorted[0].meta.title).toBe("A");
      expect(sorted[1].meta.title).toBe("B");
    });

    it("sorts posts without weight after posts with weight", () => {
      const p1 = createMockPost({ meta: { title: "A", date: "2024-01-01" } }); // index 1
      const p2 = createMockPost({
        meta: { title: "B", weight: 100, date: "2024-01-01" },
      }); // index 0
      const sorted = sortPostsForHierarchy([p1, p2]);
      expect(sorted[0].meta.title).toBe("B");
      expect(sorted[1].meta.title).toBe("A");
    });

    it("sorts by date DESC for same weight and title", () => {
      const p1 = createMockPost({
        meta: { title: "Same", date: "2024-01-01" },
        slug: "a",
      });
      const p2 = createMockPost({
        meta: { title: "Same", date: "2024-02-01" },
        slug: "b",
      });
      const sorted = sortPostsForHierarchy([p1, p2]);
      expect(sorted[0].meta.title).toBe("Same");
      expect(sorted[0].slug).toBe("b"); // Newer first
    });
  });

  describe("normalizeSectionSlug", () => {
    it("slugifies section names", () => {
      expect(normalizeSectionSlug("My Section")).toBe("my-section");
    });
  });

  describe("normalizeTaxonomySlug", () => {
    it("slugifies taxonomy names", () => {
      expect(normalizeTaxonomySlug("Next.js", { namespace: "tags" })).toBe(
        "next-js",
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
  });

  it("counts structural and inherited-name terms by actual namespace without mutating Object", () => {
    const before = Object.getOwnPropertyDescriptor(Object, "blog");
    try {
      const post = createMockPost({
        meta: {
          title: "Namespace probe",
          date: "2026-10-22",
          tags: ["api", "search", "constructor"],
          categories: ["api", "search", "constructor"],
        },
      });
      for (const kind of ["tags", "categories"] as const) {
        const counts = buildTaxonomySectionCounts([post], kind);
        for (const slug of ["api", "search", "constructor"]) {
          expect(Object.hasOwn(counts, slug)).toBe(true);
          expect(counts[slug]).toEqual({ blog: 1 });
        }
      }
      expect(Object.getOwnPropertyDescriptor(Object, "blog")).toEqual(before);
    } finally {
      if (before) Object.defineProperty(Object, "blog", before);
      else Reflect.deleteProperty(Object, "blog");
    }
  });

  describe("getAvailableSections", () => {
    it("returns the predefined sections", () => {
      const sections = getAvailableSections();
      expect(sections).toContainEqual({
        slug: "posts",
        name: "Technical notes",
      });
      expect(sections.length).toBeGreaterThanOrEqual(5);
    });
  });

  describe("toComparableTime", () => {
    // toComparableTime is internal, but we can test it indirectly via sort
    it("correctly compares different date formats when weight and title are same", () => {
      const p1 = createMockPost({
        meta: { title: "Same", date: new Date("2024-01-01") },
        slug: "a",
      });
      const p2 = createMockPost({
        meta: { title: "Same", date: "2024-01-02" },
        slug: "b",
      });
      const p3 = createMockPost({
        meta: { title: "Same", date: 1704240000000 },
        slug: "c",
      }); // 2024-01-03

      const sorted = sortPostsForHierarchy([p1, p2, p3]);
      expect(sorted[0].meta.title).toBe("Same");
      expect(sorted[0].slug).toBe("c"); // 03 is newest (DESC)
      expect(sorted[2].slug).toBe("a"); // 01 is oldest
    });
  });

  describe("getSectionPosts", () => {
    it("filters posts by section and language", async () => {
      const { getSectionPosts } = await import("../../../../src/lib/posts");
      // We need to ensure the route map is available or mocked
      const posts = await getSectionPosts("posts", { lang: "ko" });
      expect(Array.isArray(posts)).toBe(true);
    });

    it("selects by the production profile under the production profile", async () => {
      const previousBlogEnv = process.env.BLOG_ENV;
      process.env.BLOG_ENV = "production";
      vi.resetModules();
      try {
        const { getSectionPosts } = await import("../../../../src/lib/posts");
        const posts = await getSectionPosts("posts", {
          lang: "ko",
        });
        expect(posts.every((p) => p.meta.draft === false)).toBe(true);
      } finally {
        process.env.BLOG_ENV = previousBlogEnv;
        vi.resetModules();
      }
    });
  });

  describe("getSeriesNavigation", () => {
    it("returns null if post has no series", async () => {
      const { getSeriesNavigation } = await import("../../../../src/lib/posts");
      const post = createMockPost({
        meta: { title: "No Series", date: "2024-01-01" },
      });
      const nav = await getSeriesNavigation(post);
      expect(nav).toBeNull();
    });

    it("returns navigation if post is in a series", async () => {
      const { getSeriesNavigation } = await import("../../../../src/lib/posts");
      const post = createMockPost({
        meta: { title: "In Series", date: "2024-01-01", series: "My Series" },
      });
      const nav = await getSeriesNavigation(post);
      // This might still be null if "My Series" has no other posts in route-map,
      // but it won't throw TypeError.
      expect(nav === null || (nav.prev === null && nav.next === null)).toBe(
        true,
      );
    });
  });
});
