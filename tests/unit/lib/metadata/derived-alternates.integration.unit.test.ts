import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  posts: vi.fn(),
  taxonomies: vi.fn(),
  series: vi.fn(),
  record: vi.fn(),
}));
vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    paginate: 1,
    params: { defaultLanguageCode: "ko", supportedLanguages: ["ko", "en"] },
  }),
}));
vi.mock("@/lib/content/series-catalog", () => ({
  resolveSeries: mocks.record,
}));
vi.mock("@/lib/posts", () => ({
  getAllContentPosts: ({ lang }: { lang: string }) => mocks.posts(lang),
  getPostsByTaxonomy: (
    _type: string,
    _term: string,
    { lang }: { lang: string },
  ) => mocks.posts(lang),
  getAllTaxonomies: (_type: string, { lang }: { lang: string }) =>
    mocks.taxonomies(lang),
  getAllSeries: ({ lang }: { lang: string }) => mocks.series(lang),
  buildTaxonomySectionCounts: () => ({ x: { blog: 2 } }),
  filterPostsBySection: (posts: unknown[]) => posts,
  paginatePosts: (posts: unknown[], page: number, perPage: number) => ({
    items: posts.slice((page - 1) * perPage, page * perPage),
  }),
}));

import {
  getSeriesAlternates,
  getTaxonomyAlternates,
} from "@/lib/metadata/derived-alternates";

const posts = (lang: string) =>
  ["a", "b"].map((id) => ({
    lang,
    sourcePath: `C:/content/${id}/index${lang === "en" ? ".en" : ""}.md`,
  }));
const selection = { term: "x", section: null, page: 2 };
describe("derived metadata consumes locale-specific production selections", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.posts.mockImplementation(posts);
    mocks.taxonomies.mockResolvedValue([{ slug: "x", count: 2 }]);
    mocks.record.mockReturnValue({ id: "series-id", slug: "series-slug" });
    mocks.series.mockImplementation((lang: string) => [
      { slug: "series-slug", title: "Series", posts: posts(lang) },
    ]);
  });
  it("links actual taxonomy page 2 only when generated and identities agree", async () => {
    expect(
      await getTaxonomyAlternates("/tags/x/page/2/", "ko", "tags", selection),
    ).toEqual({
      canonical: "/tags/x/page/2/",
      languages: { ko: "/tags/x/page/2/", en: "/en/tags/x/page/2/" },
    });
    mocks.taxonomies.mockImplementation((lang: string) => [
      { slug: "x", count: lang === "en" ? 1 : 2 },
    ]);
    expect(
      await getTaxonomyAlternates("/tags/x/page/2/", "ko", "tags", selection),
    ).toEqual({ canonical: "/tags/x/page/2/" });
  });
  it("does not link unequal selected ordering", async () => {
    mocks.posts.mockImplementation((lang: string) =>
      lang === "en" ? posts(lang).reverse() : posts(lang),
    );
    expect(
      await getTaxonomyAlternates(
        "/categories/x/page/2/",
        "ko",
        "categories",
        selection,
      ),
    ).toEqual({ canonical: "/categories/x/page/2/" });
  });
  it("links series only for an identical registered record and locale members", async () => {
    expect(
      await getSeriesAlternates("/series/series-slug/", "ko", "series-slug"),
    ).toEqual({
      canonical: "/series/series-slug/",
      languages: { ko: "/series/series-slug/", en: "/en/series/series-slug/" },
    });
    mocks.record.mockReturnValue(null);
    expect(
      await getSeriesAlternates("/series/series-slug/", "ko", "series-slug"),
    ).toEqual({ canonical: "/series/series-slug/" });
  });
});
