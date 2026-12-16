import { describe, expect, it } from "vitest";
import {
  buildLocalizedTaxonomyStaticParams,
  buildTaxonomyStaticParams,
} from "../../../../src/lib/content/taxonomy-static-params";

describe("taxonomy static params", () => {
  it("emits base pagination and scopes only genuinely cross-section terms", () => {
    const params = buildTaxonomyStaticParams(
      [
        { slug: "posts-only", count: 25 },
        { slug: "cross-section", count: 12 },
      ],
      {
        "posts-only": { posts: 25 },
        "cross-section": { posts: 10, blog: 2 },
        unpublished: { posts: 3, til: 1 },
      },
      10,
    );

    expect(params).toEqual([
      { slug: ["posts-only"] },
      { slug: ["posts-only", "page", "2"] },
      { slug: ["posts-only", "page", "3"] },
      { slug: ["cross-section"] },
      { slug: ["cross-section", "page", "2"] },
      { slug: ["cross-section", "posts"] },
      { slug: ["cross-section", "blog"] },
    ]);
    expect(params).not.toContainEqual({ slug: ["posts-only", "posts"] });
    expect(params.some(({ slug }) => slug[0] === "unpublished")).toBe(false);
  });

  it("normalizes invalid page sizes without multiplying routes", () => {
    expect(
      buildTaxonomyStaticParams(
        [{ slug: "stable", count: 3 }],
        { stable: { posts: 3 } },
        0,
      ),
    ).toEqual([{ slug: ["stable"] }]);
  });

  it("maps every localized taxonomy variant into the language catch-all route", () => {
    expect(
      buildLocalizedTaxonomyStaticParams({
        language: "en",
        taxonomy: "tags",
        items: [{ slug: "quiet-systems", count: 12 }],
        sectionCounts: {
          "quiet-systems": { posts: 10, blog: 2 },
        },
        pageSize: 10,
      }),
    ).toEqual([
      { lang: "en", slug: ["tags", "quiet-systems"] },
      { lang: "en", slug: ["tags", "quiet-systems", "page", "2"] },
      { lang: "en", slug: ["tags", "quiet-systems", "posts"] },
      { lang: "en", slug: ["tags", "quiet-systems", "blog"] },
    ]);
  });
});
