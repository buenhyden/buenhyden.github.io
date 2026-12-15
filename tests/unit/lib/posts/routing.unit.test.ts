import { readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { REPO_ROOT } from "../../../../scripts/lib/workspace/repository-layout.mjs";
import { describe, expect, it } from "vitest";
import {
  getAllContentPosts,
  getAllTaxonomies,
  getTaxonomyIndex,
  getRelatedPosts,
  getSectionLanding,
  getSectionPostBySlug,
  getSectionPosts,
} from "../../../../src/lib/posts";

// These read the real content tree; the first cold read can exceed the default 5s under a full parallel run.
// These read the published corpus. Topics arrive by publication pull request, so
// the posts section may be empty; fixture-based tests cover the same rules.
describe("Posts routing and section landing", { timeout: 30_000 }, () => {
  it("section posts are generated with stable section prefix", async () => {
    const posts = await getSectionPosts("posts", {});
    expect(posts.every((post) => post.section === "posts")).toBe(true);
  });

  it("slug lookup resolves an existing section post", async () => {
    const posts = await getSectionPosts("posts", {});
    const target = posts.find((post) => post.slugSegments.length > 1);
    if (!target) return;

    const post = await getSectionPostBySlug("posts", target.slugSegments);
    expect(post).not.toBeNull();
    expect(post?.slug).toBe(target.slug);
  });

  it("posts section routes are nested under their content branch", async () => {
    const posts = await getSectionPosts("posts", {});
    expect(posts.every((post) => post.slugSegments.length > 1)).toBe(true);
  });

  it("includes published technical section documents in the canonical inventory", async () => {
    const inventory = await getAllContentPosts({
      lang: "ko",
    });
    const technicalPosts = await getSectionPosts("posts", {
      lang: "ko",
    });

    expect(
      new Set(
        inventory
          .filter((post) => post.section === "posts")
          .map((post) => post.urlPath),
      ),
    ).toEqual(new Set(technicalPosts.map((post) => post.urlPath)));
  });

  it("publishes only recurring tags as taxonomy destinations", async () => {
    const allTags = await getAllTaxonomies("tags", {
      lang: "ko",
    });
    const taxonomy = await getTaxonomyIndex({
      lang: "ko",
    });

    expect(allTags.some((tag) => tag.count === 1)).toBe(true);
    expect(taxonomy.tags.length).toBeGreaterThan(0);
    expect(taxonomy.tags.every((tag) => tag.count >= 2)).toBe(true);
  });

  it("posts section url paths stay inside the posts namespace", async () => {
    const posts = await getSectionPosts("posts", {});
    expect(posts.every((post) => post.urlPath.startsWith("/posts/"))).toBe(
      true,
    );
  });

  it("til excludes date-bucket branch nodes", async () => {
    // Date-bucket branches (/til/2026/) are storage
    // structure, not reader destinations (see routing.ts). Listing them as
    // section-index cards links readers to routes that 404 in static export.
    for (const section of ["til"]) {
      const posts = await getSectionPosts(section, {});
      const dateBuckets = posts.filter(
        (post) =>
          post.isBranch &&
          post.slugSegments.length > 0 &&
          post.slugSegments.every((segment) => /^\d{1,4}$/.test(segment)),
      );
      expect(dateBuckets.map((post) => post.urlPath)).toEqual([]);
    }
  });

  it("getRelatedPosts does not include about-section posts", async () => {
    const blogPosts = await getSectionPosts("blog", {});
    if (blogPosts.length === 0) return; // 포스트가 없으면 스킵

    const related = await getRelatedPosts(blogPosts[0], 10);
    const hasAbout = related.some((p) => p.section === "about");
    expect(hasAbout).toBe(false);
  });

  it("section landing returns root _index.md content", () => {
    const aboutLanding = getSectionLanding("about", {});

    expect(aboutLanding).not.toBeNull();
    const authored = matter(
      readFileSync(
        path.join(REPO_ROOT, "content/pages/about/_index.md"),
        "utf8",
      ),
    );
    expect(authored.data.title).toBeTypeOf("string");
    expect(authored.data.title.trim()).not.toBe("");
    expect(aboutLanding?.meta.title).toBe(authored.data.title);
    expect(getSectionLanding("coding-test", {})).toBeNull();
  });
});
