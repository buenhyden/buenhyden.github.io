import { describe, expect, it, vi } from "vitest";
import React from "react";
import { render, screen } from "@testing-library/react";
import { CategoriesLanding } from "@/components/surfaces/taxonomy/CategoriesLanding";
import { TagsLanding } from "@/components/surfaces/taxonomy/TagsLanding";
import { SeriesLanding } from "@/components/surfaces/taxonomy/SeriesLanding";

// ---------------------------------------------------------------------------
// Module mocks — factories must be self-contained (vi.mock is hoisted)
// ---------------------------------------------------------------------------

vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn().mockReturnValue({
    baseURL: "https://example.test/",
    buildDrafts: false,
    params: {
      defaultLanguageCode: "en",
      sections: [],
      taxonomy: { sampleSize: 20, showCounts: true, railMode: "inline" },
      uiText: {
        taxonomySort: { byCount: "By count", alphabetical: "A–Z" },
        seriesPage: {
          title: { default: "Series", en: "Series", ko: "시리즈" },
          heading: { default: "Series heading", en: "Series heading" },
          intro: { default: "Series intro", en: "Series intro" },
          seriesCount: { default: "series", en: "series", ko: "시리즈" },
          source: { default: "curated", en: "curated" },
          registryLabel: { default: "Registry", en: "Registry" },
        },
      },
    },
  }),
}));

vi.mock("@/lib/posts", () => ({
  getTaxonomyIndex: vi.fn().mockResolvedValue({
    categories: [{ name: "Systems", slug: "systems", count: 5 }],
    tags: [{ name: "nextjs", slug: "nextjs", count: 8 }],
  }),
  getAllContentPosts: vi.fn().mockResolvedValue([
    {
      section: "blog",
      slug: "hello",
      slugSegments: ["hello"],
      urlPath: "/blog/hello/",
      sourcePath: "/hello.md",
      content: "",
      wordCount: 1,
      meta: { title: "Hello", date: "2026-01-01" },
      isIndex: false,
      isBranch: false,
      lang: "en",
      ogImagePath: null,
      sourceDir: "/",
    },
  ]),
  getAllSeries: vi.fn().mockResolvedValue([
    {
      title: "Design Tokens",
      slug: "design-tokens",
      postCount: 4,
      posts: [],
    },
  ]),
}));

vi.mock("@/lib/content/scoped-taxonomy", () => ({
  resolveSectionRegistry: vi.fn().mockReturnValue({}),
  buildScopedTaxonomyIndex: vi.fn().mockReturnValue({
    categories: {},
    tags: {},
    series: {},
  }),
}));

vi.mock("@/components/TaxonomyBrowser", () => ({
  TaxonomyBrowser: () => <div data-testid="taxonomy-browser" />,
}));
vi.mock("@/components/features/taxonomy/ScopedTaxonomyExplorer", () => ({
  ScopedTaxonomyExplorer: () => <div data-testid="scoped-taxonomy-explorer" />,
}));
vi.mock("@/components/SeriesBrowser", () => ({
  SeriesBrowser: () => <div data-testid="series-browser" />,
}));
vi.mock("@/components/features/taxonomy/ScopedSeriesExplorer", () => ({
  ScopedSeriesExplorer: () => <div data-testid="scoped-series-explorer" />,
}));

// ---------------------------------------------------------------------------
// CategoriesLanding
// ---------------------------------------------------------------------------

describe("CategoriesLanding", () => {
  it("renders without throwing (en)", async () => {
    const el = await CategoriesLanding({});
    const { container } = render(el);

    expect(screen.getByText("Subjects")).toBeDefined();
    expect(screen.queryByTestId("scoped-taxonomy-explorer")).toBeDefined();
    expect(
      container.querySelector('[data-taxonomy-index="categories"]'),
    ).not.toBeNull();
  });

  it("renders with lang=ko", async () => {
    const el = await CategoriesLanding({ lang: "ko" });
    const { container } = render(el);

    expect(screen.getByText("큰 주제별로 서재를 둘러봅니다")).toBeDefined();
    expect(screen.getByText("주제")).toBeDefined();
    expect(screen.getByText("1개 카테고리")).toBeDefined();
    expect(
      container.querySelector('[data-taxonomy-index="categories"]'),
    ).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// TagsLanding
// ---------------------------------------------------------------------------

describe("TagsLanding", () => {
  it("renders without throwing (en)", async () => {
    const el = await TagsLanding({});
    const { container } = render(el);

    expect(screen.getByText("Terms")).toBeDefined();
    expect(
      container.querySelector('[data-taxonomy-index="tags"]'),
    ).not.toBeNull();
  });

  it("renders with lang=ko", async () => {
    const el = await TagsLanding({ lang: "ko" });
    const { container } = render(el);

    expect(screen.getByText("태그로 세부 주제를 찾아봅니다")).toBeDefined();
    expect(screen.getByText("용어")).toBeDefined();
    expect(screen.getByText("1개 태그")).toBeDefined();
    expect(
      container.querySelector('[data-taxonomy-index="tags"]'),
    ).not.toBeNull();
  });
});

// ---------------------------------------------------------------------------
// SeriesLanding
// ---------------------------------------------------------------------------

describe("SeriesLanding", () => {
  it("renders without throwing (en)", async () => {
    const el = await SeriesLanding({});
    const { container } = render(el);

    expect(screen.getByText("Series")).toBeDefined();
    expect(
      container.querySelector('[data-taxonomy-index="series"]'),
    ).not.toBeNull();
  });

  it("renders with lang=ko", async () => {
    const el = await SeriesLanding({ lang: "ko" });
    const { container } = render(el);

    expect(
      screen.getByText("한 흐름으로 이어지는 글을 읽습니다"),
    ).toBeDefined();
    expect(screen.getByText("이어 읽기")).toBeDefined();
    expect(screen.getByText("1개 시리즈")).toBeDefined();
    expect(
      container.querySelector('[data-taxonomy-index="series"]'),
    ).not.toBeNull();
  });
});

describe("taxonomy landing editorial hierarchy", () => {
  it.each([
    ["categories", CategoriesLanding, "categories-index-title"],
    ["tags", TagsLanding, "tags-index-title"],
    ["series", SeriesLanding, "series-index-title"],
  ] as const)(
    "renders %s as one unframed, labelled editorial flow",
    async (kind, Landing, titleId) => {
      const { container } = render(await Landing({ lang: "en" }));
      const surface = container.querySelector(
        `[data-taxonomy-index="${kind}"]`,
      );

      expect(surface?.tagName).toBe("SECTION");
      expect(surface).toHaveAttribute("aria-labelledby", titleId);
      expect(container.querySelector(`#${titleId}`)).not.toBeNull();
      expect(container.querySelector("aside")).toBeNull();
      expect(container.querySelector(".shell-frame, .shell-rail")).toBeNull();
    },
  );
});

describe("taxonomy landing namespace callbacks", () => {
  it.each([CategoriesLanding, TagsLanding, SeriesLanding])(
    "passes a callback that resolves category and tag structural terms",
    async (Landing) => {
      const { buildScopedTaxonomyIndex } =
        await import("@/lib/content/scoped-taxonomy");
      await Landing({ lang: "en" });
      const callback = vi.mocked(buildScopedTaxonomyIndex).mock.lastCall?.[2]
        ?.taxonomySlug;
      expect(callback).toBeTypeOf("function");
      expect(callback?.("api", "categories")).toBe("api");
      expect(callback?.("search", "tags")).toBe("search");
    },
  );
});
