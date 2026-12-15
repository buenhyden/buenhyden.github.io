import { describe, expect, it, vi } from "vitest";
import * as postsLib from "../../../../src/lib/posts";

// Mocking dependencies that are imported into src/lib/posts.ts
vi.mock("fs", () => {
  const readFileSync = vi.fn((filePath: string) =>
    filePath.endsWith("content-classification-dictionary.json")
      ? '{"series":[]}'
      : "---\ntitle: Mock Post\nseries: my-series\ndraft: false\ndate: 2026-01-01\n---\nMock Content",
  );
  return {
    readFileSync,
    realpathSync: vi.fn((value: string) => value),
    default: {
      readFileSync,
      existsSync: vi.fn().mockReturnValue(true),
      statSync: vi.fn().mockReturnValue({ isDirectory: () => true }),
      readdirSync: vi.fn().mockReturnValue([]),
    },
  };
});

vi.mock("gray-matter", () => ({
  default: vi.fn().mockImplementation(() => {
    // Basic mock of gray-matter to return what we need for tests.
    // The source owns author fields such as series, draft and date; the route
    // map must not replace them with stale author metadata.
    return {
      data: { series: "my-series", draft: false, date: "2026-01-01" },
      content: "Mock Content",
    };
  }),
}));

vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    params: {
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en"],
    },
    buildDrafts: false,
  }),
}));

// We need to mock getRouteMap because it's used internally by getAllContentPosts
// BUT getRouteMap is in the same file.
// However, getAllContentPosts uses globalRouteMap (the imported JSON).
vi.mock("@/generated/route-map.json", () => ({
  default: {
    "/posts/post-1/": {
      kind: "page",
      routePath: "/posts/post-1/",
      segments: ["posts", "post-1"],
      lang: "ko",
      meta: {
        title: "Post 1 (KO)",
        series: "my-series",
        draft: false,
        date: "2026-01-01",
      },
      sourcePath: "entries/post-1/index.md",
      bundleDir: "entries/post-1",
    },
    "/en/posts/post-1/": {
      kind: "page",
      routePath: "/en/posts/post-1/",
      segments: ["posts", "post-1"],
      lang: "en",
      meta: {
        title: "Post 1 (EN)",
        series: "my-series",
        draft: false,
        date: "2026-01-01",
      },
      sourcePath: "entries/post-1/index.en.md",
      bundleDir: "entries/post-1",
    },
    "/posts/post-2/": {
      kind: "page",
      routePath: "/posts/post-2/",
      segments: ["posts", "post-2"],
      lang: "ko",
      meta: {
        title: "Post 2 (KO)",
        series: "my-series",
        draft: false,
        date: "2026-01-01",
      },
      sourcePath: "entries/post-2/index.md",
      bundleDir: "entries/post-2",
    },
  },
}));

describe("getAllSeries", () => {
  it("picks the best language variant and groups correctly", async () => {
    const seriesList = await postsLib.getAllSeries();

    // We expect 1 series ("my-series") with 2 unique posts (post-1, post-2)
    // post-1 has two variants (ko, en), ko should be picked as default.

    expect(seriesList).toHaveLength(1);
    const series = seriesList[0];
    expect(series.title).toBe("my-series");
    expect(series.postCount).toBe(2);

    const postSlugs = series.posts.map((p) => p.slug);
    expect(postSlugs).toContain("post-1");
    expect(postSlugs).toContain("post-2");

    const post1 = series.posts.find((p) => p.slug === "post-1");
    expect(post1?.lang).toBe("ko"); // Default picked
  });
});
