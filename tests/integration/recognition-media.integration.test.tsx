import { render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { ArticleSurface } from "@/components/surfaces/article/ArticleSurface";
import { BlogIndexSurface } from "@/components/surfaces/collections/BlogIndexSurface";
import { TilIndexSurface } from "@/components/surfaces/collections/TilIndexSurface";
import type {
  CollectionEntry,
  CollectionSurfaceModel,
} from "@/components/surfaces/collections/CollectionSurface.types";
import { HomeSurface } from "@/components/surfaces/home/HomeSurface";
import { SearchSurface } from "@/components/surfaces/search/SearchSurface";
import { SeriesDetailSurface } from "@/components/surfaces/taxonomy/SeriesDetailSurface";
import { TaxonomyPage } from "@/components/content/TaxonomyPage";
import {
  THUMBNAIL_PRESENTATIONS,
  type ThumbnailSlot,
} from "@/lib/content/thumbnail-presentation";
import {
  AUTHORED_THUMBNAIL,
  SITE_CONFIG_FIXTURE,
  entryWith,
  readerFixture,
} from "../fixtures/recognition-media";

/*
 * Chrome only. Every mock here renders its children so nothing the surfaces
 * emit is hidden from the image counts below; none of them can contribute an
 * `<img>` of their own, which is what keeps those counts attributable.
 */
vi.mock("@/components/layout/Breadcrumb", () => ({
  Breadcrumb: () => <nav aria-label="Breadcrumb" />,
}));
vi.mock("@/components/layout/SidebarNav", () => ({
  SidebarNav: () => <nav data-testid="technical-hierarchy" />,
}));
vi.mock("@/components/layout/SidebarToc", () => ({
  SidebarToc: () => <aside data-testid="article-toc" />,
}));
vi.mock("@/components/layout/BlogLayout", () => ({
  BlogLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="blog-layout">{children}</div>
  ),
}));
vi.mock("@/components/layout/DocumentationLayout", () => ({
  DocumentationLayout: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="documentation-layout">{children}</div>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams("form=reference"),
  usePathname: () => "/",
  notFound: () => {
    throw new Error("NOT_FOUND");
  },
}));

vi.mock("@/lib/search/search-engine", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  loadSearchEngine: () =>
    Promise.resolve({
      search: () => [
        {
          key: "ko::/posts/entries/fixture/",
          title: "합성 검색 결과",
          urlPath: "/posts/entries/fixture/",
          section: "posts",
          lang: "ko",
          contentKind: "reference",
          thumbnail: AUTHORED_THUMBNAIL,
        },
      ],
    }),
}));

// These surfaces exercise media selection with explicit public members, not
// whichever categories and series happen to be published by the author today.
vi.mock("@/lib/posts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/posts")>();
  const { readerFixture } = await import("../fixtures/recognition-media");
  const post = readerFixture("blog");
  post.meta = {
    ...post.meta,
    draft: false,
    content_kind: "essay",
    categories: ["coding-test"],
  };
  return {
    ...actual,
    getPostsByTaxonomy: async () => [post],
    getAllSeries: async () => [
      {
        slug: "fixture-series",
        title: "Fixture series",
        postCount: 1,
        posts: [post],
        sections: ["blog"],
      },
    ],
  };
});
const REAL_CATEGORY_SLUG = "coding-test";
const REAL_SERIES_SLUG = "fixture-series";

function collectionModel(
  kind: CollectionSurfaceModel["kind"],
  entries: CollectionEntry[],
  representative: CollectionSurfaceModel["representative"],
): CollectionSurfaceModel {
  return {
    kind,
    language: "ko",
    title: kind,
    description: "설명",
    entries,
    representative,
    breadcrumbItems: [{ label: kind, href: `/${kind}/`, active: true }],
    pagination: { page: 1, totalPages: 1, totalItems: entries.length },
  };
}

const blogEntries = [
  entryWith({ key: "ko::/blog/a/", section: "blog", contentKind: "essay" }),
  entryWith({ key: "ko::/blog/b/", section: "blog", contentKind: "essay" }),
];
const tilEntries = [
  entryWith({ key: "ko::/til/2026/03/a/", section: "til", date: "2026-03-01" }),
  entryWith({ key: "ko::/til/2026/07/b/", section: "til", date: "2026-07-01" }),
];

const readerProps = {
  siteConfig: SITE_CONFIG_FIXTURE,
  tree: {},
  breadcrumbItems: [],
  title: "샘플",
  description: "설명",
  bodyBeforeHtml: "<p>본문</p>",
  date: "2026-07-26",
  readingMinutes: 5,
  language: "ko" as const,
  footerHref: "/posts/",
  footerLabel: "목록으로",
};

/**
 * Exhaustive by construction: `Record<ThumbnailSlot, …>` means a slot added to
 * the union without a surface that renders it fails to compile here. That is
 * the assertion no per-surface unit test can make.
 */
const SURFACE_FOR_SLOT: Record<
  ThumbnailSlot,
  () => ReactElement | Promise<ReactElement>
> = {
  "home-lead": () => (
    <HomeSurface
      siteConfig={SITE_CONFIG_FIXTURE}
      currentLang="ko"
      featuredPost={readerFixture("blog")}
      featuredThumbnail={AUTHORED_THUMBNAIL}
      nowEntries={[]}
      editorNote={{ title: "기록과 생각", lang: "ko" }}
    />
  ),
  "reader-lead": () => (
    <ArticleSurface
      {...readerProps}
      contentMode="technical"
      thumbnail={AUTHORED_THUMBNAIL}
    />
  ),
  "blog-representative": () => (
    <BlogIndexSurface model={collectionModel("blog", blogEntries, null)} />
  ),
  "til-representative": () => (
    <TilIndexSurface model={collectionModel("til", tilEntries, null)} />
  ),
  "search-classification": () => (
    <SearchSurface
      language="ko"
      defaultLanguage="ko"
      pageText={SEARCH_PAGE_TEXT}
      sectionText={SEARCH_SECTION_TEXT}
    />
  ),
  "search-result": () => (
    <SearchSurface
      language="ko"
      defaultLanguage="ko"
      pageText={SEARCH_PAGE_TEXT}
      sectionText={SEARCH_SECTION_TEXT}
    />
  ),
  "taxonomy-representative": () =>
    TaxonomyPage({ taxonomy: "categories", slug: REAL_CATEGORY_SLUG }),
  "series-cover": () => SeriesDetailSurface({ slug: REAL_SERIES_SLUG }),
};

const localized = (value: string) => ({ default: value, ko: value, en: value });
const SEARCH_PAGE_TEXT = {
  title: localized("검색"),
  description: localized(""),
  kicker: localized("검색"),
  heading: localized("검색"),
  intro: localized(""),
  indexedEntries: localized("개 글"),
  sections: localized("섹션"),
  loading: localized("불러오는 중"),
  retryLoad: localized("다시 불러오기"),
  resultCountOne: localized("{count}개 결과"),
  resultCount: localized("{count}개 결과"),
  recoveryLabel: localized("둘러보기"),
  recoveryCategories: localized("카테고리"),
  recoveryTags: localized("태그"),
  recoverySeries: localized("시리즈"),
  inputLabel: localized("전체 글 검색"),
  placeholder: localized("검색"),
  noResults: localized("결과가 없습니다."),
  error: localized("불러오지 못했습니다."),
  empty: localized("검색어를 입력하세요."),
};
const SEARCH_SECTION_TEXT = {
  posts: localized("기술 노트"),
  blog: localized("에세이"),
  til: localized("TIL"),
};

async function renderSurfaceForSlot(slot: ThumbnailSlot) {
  const { container } = render(await SURFACE_FOR_SLOT[slot]());
  if (slot === "search-result") {
    await waitFor(() =>
      expect(
        container.querySelector("[data-thumbnail-slot='search-result'] img"),
      ).not.toBeNull(),
    );
  }
  return {
    html: container.innerHTML,
    imageCount: container.querySelectorAll("img").length,
  };
}

/**
 * Returns the row count alongside the image count. Callers assert the row count
 * first: a selector that matches nothing would otherwise report zero images and
 * pass while proving nothing.
 */
async function countImagesWithin(
  selector: string,
  slot: ThumbnailSlot,
): Promise<{ rowCount: number; imageCount: number }> {
  const { container } = render(await SURFACE_FOR_SLOT[slot]());
  const rows = Array.from(container.querySelectorAll(selector));
  return {
    rowCount: rows.length,
    imageCount: rows.reduce(
      (total, row) => total + row.querySelectorAll("img").length,
      0,
    ),
  };
}

function renderReader(
  section: "posts" | "blog" | "til",
  options: { authored: boolean },
) {
  const { container } = render(
    <ArticleSurface
      {...readerProps}
      contentMode={
        section === "posts" ? "technical" : section === "blog" ? "essay" : "til"
      }
      title={readerFixture(section).meta.title as string}
      thumbnail={options.authored ? AUTHORED_THUMBNAIL : null}
    />,
  );
  return { imageCount: container.querySelectorAll("img").length };
}

describe("recognition media integration", { timeout: 60_000 }, () => {
  it("retains authored inline media when no cover is registered", () => {
    const container = document.createElement("div");
    container.innerHTML = renderToStaticMarkup(
      <ArticleSurface
        {...readerProps}
        contentMode="essay"
        thumbnail={null}
        bodyBeforeHtml={
          '<p>Reading text</p><img src="/media/blog/inline.png" width="960" height="640" alt="Inline field sketch" />'
        }
      />,
    );
    expect(
      container.querySelector('img[alt="Inline field sketch"]'),
    ).toHaveAttribute("src", "/media/blog/inline.png");
    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector("[data-thumbnail-slot]")).toBeNull();
  });

  it("keeps approved authored slots and holds unregistered optional art per slot", async () => {
    const slots = Object.keys(THUMBNAIL_PRESENTATIONS) as ThumbnailSlot[];
    expect(slots).toHaveLength(8);

    // Partitioned by the tier the presentation itself declares, not by a list
    // kept here: the representative tier is one plate per surface.
    const counts: Partial<Record<ThumbnailSlot, number>> = {};
    for (const slot of slots) {
      counts[slot] = (await renderSurfaceForSlot(slot)).imageCount;
      if (THUMBNAIL_PRESENTATIONS[slot].tier === "representative") {
        expect(counts[slot], slot).toBeLessThanOrEqual(1);
      }
    }

    // Every slot renders. Asserting the exact map keeps the bound above
    // honest, since a slot silently ceasing to render would otherwise pass.
    expect(counts).toEqual({
      "home-lead": 1,
      "reader-lead": 1,
      "blog-representative": 0,
      "til-representative": 0,
      "search-classification": 0,
      "search-result": 1,
      "taxonomy-representative": 0,
      "series-cover": 0,
    });
  });

  it.each([
    ["[data-blog-entry-row]", "blog-representative"],
    ["[data-til-index-row]", "til-representative"],
    ["[data-taxonomy-result-row]", "taxonomy-representative"],
  ] as const)("never places a plate on %s", async (selector, slot) => {
    const { rowCount, imageCount } = await countImagesWithin(selector, slot);

    expect(rowCount, `${selector} matched nothing`).toBeGreaterThan(0);
    expect(imageCount, selector).toBe(0);
  });

  it("keeps every reader explicit-only", () => {
    for (const reader of ["posts", "blog", "til"] as const) {
      expect(renderReader(reader, { authored: false }).imageCount, reader).toBe(
        0,
      );
      expect(renderReader(reader, { authored: true }).imageCount, reader).toBe(
        1,
      );
    }
  });
});
