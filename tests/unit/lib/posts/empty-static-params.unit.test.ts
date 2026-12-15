import { beforeEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({
  posts: [] as Array<{ slugSegments: string[] }>,
}));

vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    paginate: 2,
    description: "Fixture publication",
    baseURL: "https://example.invalid/",
    params: {
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en"],
      uiText: {
        seriesPage: {
          title: { default: "Series" },
          intro: { default: "Selected series" },
        },
      },
    },
  }),
}));
vi.mock("@/lib/posts", () => ({
  getSectionPosts: async () => fixture.posts,
  getAllContentPosts: async () => [],
  getAllSeries: async () => [],
  getAllTaxonomies: async () => [],
  getTaxonomyIndex: async () => ({ tags: [], categories: [], localized: {} }),
  buildTaxonomySectionCounts: () => ({}),
  countTagPagePosts: async () => 0,
  parseTaxonomyRouteSlug: () => null,
  getSectionPostBySlug: async () => null,
}));
vi.mock("@/lib/content/routing", () => ({
  getStaticParamsByAttribute: () => [],
  getRouteMap: () => ({}),
  isDateBucketSection: () => false,
}));
vi.mock("@/components/content/SectionIndexPage", () => ({
  renderSectionIndexPage: vi.fn(),
  getPostsAreaDescriptors: async () => [],
}));
vi.mock("@/components/content/SectionPostPage", () => ({
  renderSectionPostPage: vi.fn(),
}));
vi.mock("@/components/content/TaxonomyPage", () => ({ TaxonomyPage: vi.fn() }));
vi.mock("@/components/surfaces/taxonomy/SeriesDetailSurface", () => ({
  SeriesDetailSurface: vi.fn(),
}));
vi.mock("@/components/surfaces/taxonomy/SeriesLanding", () => ({
  SeriesLanding: vi.fn(),
}));
vi.mock("@/components/surfaces/taxonomy/TagsLanding", () => ({
  TagsLanding: vi.fn(),
}));
vi.mock("@/components/surfaces/taxonomy/CategoriesLanding", () => ({
  CategoriesLanding: vi.fn(),
}));

const roots = {
  tags: () => import("@/app/tags/[[...slug]]/page"),
  categories: () => import("@/app/categories/[[...slug]]/page"),
  series: () => import("@/app/series/[[...slug]]/page"),
  blog: () => import("@/app/blog/[[...slug]]/page"),
  til: () => import("@/app/til/[[...slug]]/page"),
};
async function pagination(section: "blog" | "til" | "posts") {
  const { getSectionPaginationStaticParams } =
    await import("@/lib/content/section-pagination");
  return getSectionPaginationStaticParams(section);
}

beforeEach(() => {
  fixture.posts = [];
});

describe("real static destinations for empty public selections", () => {
  it.each(Object.keys(roots) as Array<keyof typeof roots>)(
    "selects only the real %s root when no children are selected",
    async (section) => {
      const page = await roots[section]();
      expect(await page.generateStaticParams()).toEqual([{ slug: [] }]);
    },
  );

  describe.each(["blog", "til", "posts"] as const)(
    "%s pagination",
    (section) => {
      it.each([
        [0, []],
        [1, []],
        [3, ["2"]],
        [5, ["2", "3"]],
      ] as const)(
        "generates real pages for %i selected entries",
        async (count, expected) => {
          fixture.posts = Array.from({ length: count }, () => ({
            slugSegments: ["entry"],
          }));
          expect(
            (await pagination(section)).map(({ slug }) => slug[1]),
          ).toEqual(expected);
        },
      );
    },
  );
});

describe("landing metadata and pagination boundaries", () => {
  it.each([
    ["tags", "Tags"],
    ["categories", "Categories"],
    ["series", "Series"],
    ["blog", "Blog"],
    ["til", "TIL"],
  ] as const)(
    "keeps %s landing metadata without child lookup",
    async (section, title) => {
      const page = await roots[section]();
      expect(
        (await page.generateMetadata({ params: Promise.resolve({ slug: [] }) }))
          .title,
      ).toBe(title);
    },
  );

  it("does not count the Posts root as another entry for pagination", async () => {
    fixture.posts = [
      { slugSegments: [] },
      { slugSegments: ["entries", "one"] },
      { slugSegments: ["entries", "two"] },
    ];
    expect(await pagination("posts")).toEqual([]);
  });

  it.each([
    [["page", "2"], 2],
    [["page", "3"], 3],
    [["page", "1"], null],
    [["page", "02"], null],
    [["page", "0"], null],
    [["page", "2", "extra"], null],
    [["page", "9007199254740992"], null],
    [["page", "NaN"], null],
    [["other", "2"], null],
  ] as const)(
    "parses only canonical pagination segments %j",
    async (segments, expected) => {
      const { parseSectionPaginationSlug } =
        await import("@/lib/content/section-pagination");
      expect(parseSectionPaginationSlug(segments)).toBe(expected);
    },
  );
});
