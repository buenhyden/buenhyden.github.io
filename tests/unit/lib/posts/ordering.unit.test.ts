import { describe, expect, it } from "vitest";
import { sortPostsForHierarchy, type Post } from "../../../../src/lib/posts";

function buildPost(
  slug: string,
  title: string,
  weight?: number | "None",
  date = "2026-03-19",
): Post {
  return {
    section: "posts",
    slug,
    slugSegments: slug.split("/"),
    urlPath: `/posts/${slug}/`,
    sourcePath: `/tmp/${slug}.md`,
    content: "",
    wordCount: 0,
    meta: {
      title,
      date,
      weight,
    },
    isIndex: false,
    isBranch: false,
    lang: "en",
    ogImagePath: null,
    sourceDir: "/tmp/",
  };
}

describe("Hierarchy ordering", () => {
  it("orders weighted siblings before unweighted siblings", () => {
    const ordered = sortPostsForHierarchy([
      buildPost("gamma", "Gamma"),
      buildPost("beta", "Beta", 20),
      buildPost("alpha", "Alpha", 10),
    ]);

    expect(ordered.map((post) => post.slug)).toEqual([
      "alpha",
      "beta",
      "gamma",
    ]);
  });

  it('treats "None" as an absent weight and falls back to title then slug', () => {
    const ordered = sortPostsForHierarchy([
      buildPost("second", "Second", "None"),
      buildPost("first-b", "First", "None"),
      buildPost("first-a", "First", undefined),
    ]);

    expect(ordered.map((post) => post.slug)).toEqual([
      "first-a",
      "first-b",
      "second",
    ]);
  });

  it("falls back to newer dates first when weight and title are identical", () => {
    const ordered = sortPostsForHierarchy([
      buildPost("alpha-older", "Alpha", undefined, "2026-03-18"),
      buildPost("alpha-newer", "Alpha", undefined, "2026-03-19"),
      buildPost("beta", "Beta", undefined, "2026-03-20"),
    ]);

    expect(ordered.map((post) => post.slug)).toEqual([
      "alpha-newer",
      "alpha-older",
      "beta",
    ]);
  });
});
