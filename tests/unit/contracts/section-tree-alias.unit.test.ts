import { beforeEach, describe, expect, it, vi } from "vitest";

const routeMap = {
  "/posts/canonical-topic/": {
    kind: "section",
    routePath: "/posts/canonical-topic/",
    segments: ["posts", "canonical-topic"],
    bundleDir: "entries/canonical-topic",
    lang: "ko",
    meta: {
      draft: false,
      title: "Canonical Topic",
      date: "2026-01-01",
      url: "/posts/canonical-topic/",
      aliases: ["/posts/legacy-topic/"],
    },
    isIndex: true,
    isBranch: true,
    sourcePath: "entries/canonical-topic/index.md",
  },
  "/posts/legacy-topic/": {
    kind: "section",
    routePath: "/posts/legacy-topic/",
    segments: ["posts", "legacy-topic"],
    bundleDir: "entries/canonical-topic",
    lang: "ko",
    meta: {
      draft: false,
      title: "Canonical Topic",
      date: "2026-01-01",
      url: "/posts/canonical-topic/",
      aliases: ["/posts/legacy-topic/"],
    },
    isIndex: true,
    isBranch: true,
    sourcePath: "entries/canonical-topic/index.md",
    isAlias: true,
    canonicalRoutePath: "/posts/canonical-topic/",
  },
  "/posts/draft-topic/": {
    kind: "section",
    routePath: "/posts/draft-topic/",
    segments: ["posts", "draft-topic"],
    bundleDir: "entries/draft-topic",
    lang: "ko",
    meta: {
      title: "Draft Topic",
      date: "2026-01-02",
      draft: true,
    },
    isIndex: true,
    isBranch: true,
    sourcePath: "entries/draft-topic/index.md",
  },
};

describe("getSectionTree", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.doMock("@/generated/route-map.json", () => ({
      default: routeMap,
    }));
  });

  it("excludes alias route nodes from navigation trees", async () => {
    const { getSectionTree } = await import("../../../src/lib/posts");

    const tree = getSectionTree("posts", { lang: "ko" });

    // Development (the vitest default) selects the draft topic as well.
    expect(tree.map((node) => node.slug)).toEqual([
      "canonical-topic",
      "draft-topic",
    ]);
    expect(tree[0]).toMatchObject({
      title: "Canonical Topic",
      slug: "canonical-topic",
      urlPath: "/posts/canonical-topic/",
    });
    expect(tree.map((node) => node.slug)).not.toContain("legacy-topic");
  });

  it("selects tree routes by the editorial profile, without a caller draft override", async () => {
    const { getSectionTree } = await import("../../../src/lib/posts");
    expect(
      getSectionTree("posts", { lang: "ko" }).map((node) => node.slug),
    ).toContain("draft-topic");

    const previousBlogEnv = process.env.BLOG_ENV;
    process.env.BLOG_ENV = "production";
    vi.resetModules();
    try {
      const production = await import("../../../src/lib/posts");
      expect(
        production
          .getSectionTree("posts", { lang: "ko" })
          .map((node) => node.slug),
      ).not.toContain("draft-topic");
    } finally {
      process.env.BLOG_ENV = previousBlogEnv;
    }
  });
});

describe("getSectionTree node type", () => {
  const leaf = (key: string, sourcePath: string, isIndex: boolean) => ({
    kind: "page",
    routePath: `/blog/${key}/`,
    segments: ["blog", key],
    bundleDir: isIndex ? `entries/${key}` : "Blog",
    lang: "ko",
    meta: { draft: false, title: key, date: "2026-01-01" },
    isIndex,
    isBranch: false,
    sourcePath,
  });

  beforeEach(() => {
    vi.resetModules();
    vi.doMock("@/generated/route-map.json", () => ({
      default: {
        "/blog/legacy-leaf/": leaf("legacy-leaf", "Blog/legacy-leaf.md", false),
        "/blog/stored-leaf/": leaf(
          "stored-leaf",
          "entries/stored-leaf/index.md",
          true,
        ),
      },
    }));
  });

  it("shows a leaf as a file whether or not it is a folder bundle", async () => {
    const { getSectionTree } = await import("../../../src/lib/posts");

    const tree = getSectionTree("blog", { lang: "ko" });

    expect(
      tree.map(({ slug, type, children }) => ({ slug, type, children })),
    ).toEqual([
      { slug: "legacy-leaf", type: "file", children: undefined },
      { slug: "stored-leaf", type: "file", children: undefined },
    ]);
  });
});
