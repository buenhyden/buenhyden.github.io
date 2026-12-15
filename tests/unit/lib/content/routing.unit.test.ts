import { afterEach, describe, expect, it, vi } from "vitest";
import { resetEditorialProfileForTests } from "../../../../src/lib/content/editorial-selection";
import {
  getAllRoutePaths,
  getGeneratedRouteHref,
  getRouteMap,
  getRoutesBySection,
  getNodeBySegments,
  getStaticParamsByAttribute,
} from "../../../../src/lib/content/routing";

// Mock the route map data
vi.mock("@/generated/route-map.json", () => ({
  default: {
    "/blog/post-1/": {
      kind: "page",
      routePath: "/blog/post-1/",
      segments: ["blog", "post-1"],
      lang: "ko",
      meta: { title: "Post 1", draft: false },
    },
    "/en/blog/post-1/": {
      kind: "page",
      routePath: "/en/blog/post-1/",
      segments: ["blog", "post-1"],
      lang: "en",
      meta: { title: "Post 1 EN", draft: false },
    },
    "/about/": {
      kind: "section",
      routePath: "/about/",
      segments: ["about"],
      lang: "ko",
      meta: { title: "About", draft: false },
    },
    "/posts/entries/published/": {
      kind: "page",
      routePath: "/posts/entries/published/",
      segments: ["posts", "entries", "published"],
      lang: "ko",
      meta: { title: "Published", draft: false },
    },
    "/posts/retired-published/": {
      kind: "page",
      routePath: "/posts/retired-published/",
      segments: ["posts", "retired-published"],
      lang: "ko",
      isAlias: true,
      canonicalRoutePath: "/posts/entries/published/",
      meta: { title: "Published", draft: false },
    },
    "/posts/entries/draft/": {
      kind: "page",
      routePath: "/posts/entries/draft/",
      segments: ["posts", "entries", "draft"],
      lang: "ko",
      meta: { title: "Draft", draft: true },
    },
    "/til/note-1/": {
      kind: "page",
      routePath: "/til/note-1/",
      segments: ["til", "note-1"],
      lang: "ko",
      meta: { title: "TIL", draft: false },
    },
  },
}));

vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn(() => ({
    params: {
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en"],
    },
  })),
}));

const mutableEnv = process.env as Record<string, string | undefined>;
const savedBlogEnv = mutableEnv.BLOG_ENV;

function useProfile(profile: "development" | "production") {
  mutableEnv.BLOG_ENV = profile;
  resetEditorialProfileForTests();
}

afterEach(() => {
  if (savedBlogEnv === undefined) delete mutableEnv.BLOG_ENV;
  else mutableEnv.BLOG_ENV = savedBlogEnv;
  resetEditorialProfileForTests();
});

describe("lib/content/routing.ts", () => {
  describe("getRoutesBySection", () => {
    it("returns nodes starting with specific segment", () => {
      const routes = getRoutesBySection("blog");
      expect(routes).toHaveLength(2);
      expect(routes.every((r) => r.segments[0] === "blog")).toBe(true);
    });
  });

  describe("getStaticParamsByAttribute", () => {
    it("returns correct slugs for blog attribute", () => {
      const params = getStaticParamsByAttribute("blog");
      expect(params).toEqual([{ slug: ["post-1"] }]);
    });

    it("maps every supported publishing attribute and excludes drafts in production", () => {
      useProfile("production");
      expect(getStaticParamsByAttribute("about")).toEqual([{ slug: [] }]);
      expect(getStaticParamsByAttribute("posts")).toEqual([
        { slug: ["entries", "published"] },
      ]);
      expect(getStaticParamsByAttribute("knowledge")).toEqual([
        { slug: ["note-1"] },
      ]);
      expect(getStaticParamsByAttribute("documentation")).toEqual([]);
    });

    it("follows the editorial profile", () => {
      useProfile("development");
      expect(
        getStaticParamsByAttribute("posts"),
      ).toEqual([
        { slug: ["entries", "published"] },
        { slug: ["entries", "draft"] },
      ]);
      useProfile("production");
      expect(
        getStaticParamsByAttribute("posts"),
      ).toEqual([{ slug: ["entries", "published"] }]);
    });
  });

  describe("getNodeBySegments", () => {
    it("finds node by exact segments", () => {
      const node = getNodeBySegments(["blog", "post-1"]);
      expect(node).toBeDefined();
      expect(node?.routePath).toBe("/blog/post-1/");
    });

    it("finds node by segments with language prefix", () => {
      const node = getNodeBySegments(["en", "blog", "post-1"]);
      expect(node).toBeDefined();
      expect(node?.lang).toBe("en");
    });

    it("returns undefined for missing language-prefixed routes", () => {
      expect(getNodeBySegments(["ja", "blog", "post-1"])).toBeUndefined();
    });

    it("resolves the current entry and rejects a retired alias path", () => {
      expect(
        getNodeBySegments(["posts", "entries", "published"])?.routePath,
      ).toBe("/posts/entries/published/");
      expect(
        getNodeBySegments(["posts", "retired-published"]),
      ).toBeUndefined();
    });
  });

  describe("getGeneratedRouteHref", () => {
    it("returns only exact routes that the static export will publish", () => {
      useProfile("production");
      expect(getGeneratedRouteHref("/posts/entries/published/")).toBe(
        "/posts/entries/published/",
      );
      expect(getGeneratedRouteHref("/posts/missing/")).toBeUndefined();
      expect(getGeneratedRouteHref("/posts/retired-published/")).toBeUndefined();
      expect(getGeneratedRouteHref("/posts/entries/draft/")).toBeUndefined();
      useProfile("development");
      expect(getGeneratedRouteHref("/posts/entries/draft/")).toBe(
        "/posts/entries/draft/",
      );
    });
  });

  it("returns route map and language-aware static paths", () => {
    expect(Object.keys(getRouteMap())).toContain("/blog/post-1/");
    expect(getAllRoutePaths()).toContainEqual(["blog", "post-1"]);
    expect(getAllRoutePaths()).toContainEqual(["en", "blog", "post-1"]);
    expect(getAllRoutePaths()).toContainEqual(["posts", "entries", "published"]);
    expect(getAllRoutePaths()).not.toContainEqual([
      "posts",
      "retired-published",
    ]);
  });
});
