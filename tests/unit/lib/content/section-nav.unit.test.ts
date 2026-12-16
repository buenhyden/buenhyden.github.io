import {
  buildCategoryGroups,
  buildDateTopicTree,
  buildSectionNavTree,
  type SectionNavPost,
} from "@/lib/content/section-nav";
import { describe, expect, it } from "vitest";

function post(
  title: string,
  date: string,
  categories?: string[],
): SectionNavPost {
  return {
    urlPath: `/x/${title}/`,
    slug: title,
    meta: { title, date, categories },
  };
}

describe("buildCategoryGroups", () => {
  it("groups by first category with latest-post groups first", () => {
    const tree = buildCategoryGroups([
      post("old-algo", "2026-01-01", ["algorithms"]),
      post("new-web", "2026-04-01", ["web"]),
      post("new-algo", "2026-05-01", ["algorithms"]),
    ]);
    expect(tree.map((n) => n.name)).toEqual(["algorithms", "web"]);
    expect(tree[0].children?.map((n) => n.name)).toEqual([
      "new-algo",
      "old-algo",
    ]);
    expect(tree[0].urlPath).toBeUndefined();
  });

  it("falls back for uncategorized posts", () => {
    const tree = buildCategoryGroups([post("loose", "2026-01-01")], {
      fallbackLabel: "미분류",
    });
    expect(tree[0].name).toBe("미분류");
  });
});

describe("buildDateTopicTree", () => {
  it("nests year > month desc with topic groups inside months", () => {
    const tree = buildDateTopicTree([
      post("old-year", "2025-12-01", ["dp"]),
      post("march", "2026-03-10", ["dp"]),
      post("april-a", "2026-04-02", ["binary-search"]),
      post("april-b", "2026-04-20", ["binary-search"]),
    ]);
    expect(tree.map((n) => n.name)).toEqual(["2026", "2025"]);
    const months = tree[0].children!;
    expect(months.map((n) => n.name)).toEqual(["04", "03"]);
    expect(months[0].children?.[0].name).toBe("binary-search");
    expect(months[0].children?.[0].children?.map((n) => n.name)).toEqual([
      "april-b",
      "april-a",
    ]);
    expect(tree[0].urlPath).toBeUndefined();
    expect(months[0].urlPath).toBeUndefined();
  });
});

describe("buildSectionNavTree", () => {
  const posts = [post("a", "2026-04-01", ["t"])];
  const storage = [{ name: "raw", type: "folder" as const, slug: "raw" }];

  it("til lists pages directly under year > month", () => {
    const tree = buildSectionNavTree("til", posts, storage);
    expect(tree[0].name).toBe("2026");
    expect(tree[0].children?.[0].name).toBe("04");
    // Directly a page (file), no topic/category folder in between.
    expect(tree[0].children?.[0].children?.[0].name).toBe("a");
    expect(tree[0].children?.[0].children?.[0].type).toBe("file");
  });

  it("routes blog and posts to the storage tree (no sidebar topic tree)", () => {
    expect(buildSectionNavTree("blog", posts, storage)).toBe(storage);
    expect(buildSectionNavTree("posts", posts, storage)).toBe(storage);
  });
});
