import type { Metadata } from "next";
import { describe, expect, it, vi } from "vitest";

const baseURL = "https://metadata.example/";

vi.mock("@/lib/metadata/derived-alternates", () => ({
  getTaxonomyAlternates: vi.fn(async (canonical: string) => ({ canonical })),
  getSeriesAlternates: vi.fn(async (canonical: string) => ({ canonical })),
}));

vi.mock("@/components/content/SectionIndexPage", () => ({
  renderSectionIndexPage: vi.fn(),
}));
vi.mock("@/components/content/SectionPostPage", () => ({
  renderSectionPostPage: vi.fn(),
}));
vi.mock("@/lib/content/about-page", () => ({
  renderAboutLandingPage: vi.fn(),
}));
vi.mock("@/components/surfaces/taxonomy/CategoriesLanding", () => ({
  CategoriesLanding: vi.fn(),
}));
vi.mock("@/components/surfaces/taxonomy/TagsLanding", () => ({
  TagsLanding: vi.fn(),
}));
vi.mock("@/components/surfaces/taxonomy/SeriesLanding", () => ({
  SeriesLanding: vi.fn(),
}));
vi.mock("@/components/surfaces/taxonomy/SeriesDetailSurface", () => ({
  SeriesDetailSurface: vi.fn(),
}));
vi.mock("@/components/content/TaxonomyPage", () => ({ TaxonomyPage: vi.fn() }));
vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    baseURL: "https://metadata.example/",
    attributes: {},
    params: {
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en"],
      uiText: {
        seriesPage: {
          title: { default: "Fixture series", ko: "테스트 시리즈" },
          intro: { default: "Fixture series introduction", ko: "테스트 소개" },
        },
      },
    },
  }),
}));
vi.mock("@/lib/content/section-pagination", () => ({
  getSectionPaginationStaticParams: vi.fn(),
  parseSectionPaginationSlug: vi.fn(),
}));
vi.mock("@/lib/content/routing", () => ({
  getStaticParamsByAttribute: vi.fn(),
  getRouteMap: () => ({}),
  isDateBucketSection: vi.fn(),
}));
vi.mock("@/lib/content/editorial-selection", () => ({ isSelected: vi.fn() }));
vi.mock("@/lib/posts", () => ({
  getSectionPosts: vi.fn(),
  getSectionPostBySlug: vi.fn(),
  buildTaxonomySectionCounts: vi.fn(),
  getAllContentPosts: vi.fn(),
  getAllTaxonomies: vi.fn(),
  getTaxonomyIndex: vi.fn(),
  parseTaxonomyRouteSlug: vi.fn(),
  countTagPagePosts: vi.fn(),
  getAllSeries: vi.fn(),
}));
vi.mock("@/lib/content/category-label", () => ({
  categoryDisplayName: vi.fn(),
}));
vi.mock("@/lib/content/tag-label", () => ({
  tagDisplayName: vi.fn(),
  tagPageRobots: vi.fn(),
}));
vi.mock("@/lib/content/taxonomy-static-params", () => ({
  buildTaxonomyStaticParams: vi.fn(),
}));
vi.mock("@/lib/content/post-og-media", () => ({
  resolvePostOgImages: vi.fn(),
}));

import { metadata as aboutMetadata } from "@/app/about/page";
import { metadata as postsMetadata } from "@/app/posts/page";
import { generateMetadata as blogMetadata } from "@/app/blog/[[...slug]]/page";
import { generateMetadata as tilMetadata } from "@/app/til/[[...slug]]/page";
import { generateMetadata as categoriesMetadata } from "@/app/categories/[[...slug]]/page";
import { generateMetadata as tagsMetadata } from "@/app/tags/[[...slug]]/page";
import { generateMetadata as seriesMetadata } from "@/app/series/[[...slug]]/page";
import { generateMetadata as postsPageMetadata } from "@/app/posts/[...slug]/page";
import { generateMetadata as aboutSubMetadata } from "@/app/about/[...slug]/page";
import { generateMetadata as localizedMetadata } from "@/app/[lang]/[...slug]/page";
import { isSelected } from "@/lib/content/editorial-selection";
import { getSectionPostBySlug } from "@/lib/posts";
import { parseSectionPaginationSlug } from "@/lib/content/section-pagination";
import { parseTaxonomyRouteSlug, getAllTaxonomies } from "@/lib/posts";

const indices = [
  {
    section: "about",
    title: "About",
    description:
      "About the author, selected projects, work experience, and the writing collected here.",
    metadata: async () => aboutMetadata,
  },
  {
    section: "posts",
    title: "Technical notes",
    description: "Structured technical notes and references.",
    metadata: async () => postsMetadata,
  },
  {
    section: "blog",
    title: "Blog",
    description: "Long-form publishing and editorial writing.",
    metadata: () => blogMetadata({ params: Promise.resolve({ slug: [] }) }),
  },
  {
    section: "til",
    title: "TIL",
    description:
      "A day-by-day stream of technical notes and working knowledge.",
    metadata: () => tilMetadata({ params: Promise.resolve({ slug: [] }) }),
  },
  {
    section: "categories",
    title: "Categories",
    description: "Structured category discovery across the archive.",
    metadata: () =>
      categoriesMetadata({ params: Promise.resolve({ slug: [] }) }),
  },
  {
    section: "tags",
    title: "Tags",
    description: "Topic-level discovery across the archive.",
    metadata: () => tagsMetadata({ params: Promise.resolve({ slug: [] }) }),
  },
  {
    section: "series",
    // The default-language landing is the Korean page.
    title: "테스트 시리즈",
    description: "테스트 소개",
    metadata: () => seriesMetadata({ params: Promise.resolve({ slug: [] }) }),
  },
];

describe("default-language index metadata", () => {
  it.each(["ko", "en"] as const)(
    "keeps %s portfolio social metadata consistent with WebPage JSON-LD",
    async (language) => {
      const urlPath = `${language === "ko" ? "" : "/en"}/about/skills/`;
      vi.mocked(getSectionPostBySlug).mockResolvedValueOnce({
        urlPath,
        meta: { title: "Skills", description: "Tools I use." },
      } as never);
      vi.mocked(isSelected).mockReturnValueOnce(true);
      const metadata =
        language === "ko"
          ? await aboutSubMetadata({
              params: Promise.resolve({ slug: ["skills"] }),
            })
          : await localizedMetadata({
              params: Promise.resolve({
                lang: "en",
                slug: ["about", "skills"],
              }),
            });
      expect(metadata.openGraph).toMatchObject({ type: "website" });
      expect(metadata.alternates?.canonical).toBe(urlPath);
    },
  );
  it.each([
    ["posts", postsPageMetadata],
    ["blog", blogMetadata],
    ["til", tilMetadata],
  ] as const)(
    "/$section page two owns its canonical instead of inheriting page one",
    async (section, generate) => {
      vi.mocked(parseSectionPaginationSlug).mockReturnValueOnce(2);
      const metadata = await generate({
        params: Promise.resolve({ slug: ["page", "2"] }),
      });
      expect(metadata.alternates?.canonical).toBe(`/${section}/page/2/`);
      expect(metadata.openGraph?.url).toBe(`${baseURL}${section}/page/2/`);
    },
  );
  it.each([
    ["categories", categoriesMetadata],
    ["tags", tagsMetadata],
  ] as const)(
    "%s scope pagination agrees with its structured-data URL",
    async (taxonomy, generate) => {
      vi.mocked(parseTaxonomyRouteSlug).mockReturnValueOnce({
        term: "systems",
        section: "blog",
        page: 2,
      });
      vi.mocked(getAllTaxonomies).mockResolvedValueOnce([
        { slug: "systems" },
      ] as never);
      const metadata = await generate({
        params: Promise.resolve({ slug: ["systems", "blog", "page", "2"] }),
      });
      expect(metadata.alternates?.canonical).toBe(
        `/${taxonomy}/systems/blog/page/2/`,
      );
      expect(new URL(String(metadata.openGraph?.url), baseURL).pathname).toBe(
        `/${taxonomy}/systems/blog/page/2/`,
      );
    },
  );
  it.each(indices)(
    "/$section/ owns its canonical and Open Graph URL",
    async ({ section, title, description, metadata: readMetadata }) => {
      const metadata: Metadata = await readMetadata();
      const canonicalPath = `/${section}/`;
      const canonical = metadata.alternates?.canonical;
      const ogURL = metadata.openGraph?.url;

      expect.soft(metadata.title).toBe(title);
      expect.soft(metadata.description).toBe(description);
      expect.soft(metadata.openGraph).toMatchObject({ title, description });
      expect.soft(metadata.twitter).toMatchObject({ title, description });
      expect.soft(canonical).toBeTruthy();
      if (canonical !== undefined && canonical !== null) {
        const url =
          typeof canonical === "object" && !(canonical instanceof URL)
            ? canonical.url
            : canonical;
        expect(new URL(String(url), baseURL).pathname).toBe(canonicalPath);
      }
      expect.soft(ogURL).toBeTruthy();
      if (ogURL !== undefined && ogURL !== null) {
        expect(new URL(String(ogURL), baseURL).pathname).toBe(canonicalPath);
      }

      for (const alternate of Object.values(
        metadata.alternates?.languages ?? {},
      )) {
        const entries = Array.isArray(alternate) ? alternate : [alternate];
        for (const entry of entries) {
          if (entry === null) continue;
          const url =
            typeof entry === "object" && !(entry instanceof URL)
              ? entry.url
              : entry;
          expect([canonicalPath, `/en/${section}/`]).toContain(
            new URL(String(url), baseURL).pathname,
          );
        }
      }
    },
  );
});
