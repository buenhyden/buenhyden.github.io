import { renderSectionPostPage } from "@/components/content/SectionPostPage";
import MapClientWrapper from "@/components/features/travel/MapClientWrapper";
import { renderCurrentArticleBody } from "@/lib/content/current-link-context";
import {
  Children,
  isValidElement,
  type ReactElement,
  type ReactNode,
} from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({
  post: null as Record<string, unknown> | null,
}));

vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    baseURL: "https://example.test",
    giscus: {
      repo: "owner/repo",
      repoID: "repo-id",
      category: "General",
      categoryID: "category-id",
      mapping: "pathname",
    },
    params: {
      author: "Test author",
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en"],
      showDefault: { readingTime: false, wordCount: false, comments: false },
    },
  }),
}));
vi.mock("@/lib/posts", () => ({
  getSectionPostBySlug: async () => fixture.post,
  getSectionPosts: async () => [],
  getAllContentPosts: async () => [],
  getSeriesNavigation: async () => undefined,
  getAllSectionsTree: () => ({}),
  getRouteMap: () => ({}),
  getTaxonomyIndex: async () => ({ tags: [], categories: [] }),
  getAllSeries: async () => [],
  getBreadcrumbTitle: (section: string) => section,
}));
vi.mock("@/lib/content/routing", () => ({
  getNodeBySegments: () => undefined,
  getGeneratedRouteHref: (href: string) => href,
}));
vi.mock("@/lib/markdown", () => ({
  markdownToHtml: async () => "<p>Reader body</p>",
}));
vi.mock("@/lib/content/current-link-context", () => ({
  renderCurrentArticleBody: vi.fn().mockResolvedValue({
    bodyBeforeHtml: "<p>Reader body</p>",
    bodyAfterHtml: undefined,
  }),
}));
vi.mock("@/lib/content/thumbnail-candidates", () => ({
  buildPostThumbnailCandidates: async () => ({}),
}));
vi.mock("@/lib/content/resolve-thumbnail", () => ({
  resolveThumbnail: () => null,
}));

type MapProps = {
  geo: { lat: number; lng: number; zoom?: number };
  title: string;
  markerLabel: string;
};
type SurfaceProps = {
  map: ReactElement<{ children: ReactNode }> | null;
  mermaid: ReactElement<{
    children: ReactElement<{ dangerouslySetInnerHTML: { __html: string } }>[];
  }>;
  bodyBeforeHtml: string;
  bodyAfterHtml?: string;
  tocItems: Array<{ id: string; text: string; level: number }>;
};

function selectedPost(
  section: string,
  lang: "ko" | "en",
  title: string,
  location?: string,
  withGeo = true,
) {
  return {
    section,
    lang,
    slug: "example",
    slugSegments: ["example"],
    urlPath: `${lang === "ko" ? "" : "/en"}/${section}/example/`,
    sourceDir: "synthetic-only",
    sourcePath: "entries/example/index.md",
    content: "Reader body",
    wordCount: 2,
    isBranch: false,
    meta: {
      title,
      draft: false,
      ...(location === undefined ? {} : { location, location_public: true }),
      ...(withGeo ? { geo: { latitude: 0, longitude: 0, zoom: 0 } } : {}),
    },
  };
}

describe("reader geographic marker label", () => {
  beforeEach(() => {
    fixture.post = null;
  });

  it.each(["ko", "en"] as const)(
    "passes the actual %s article locale to the comment widget",
    async (lang) => {
      const post = selectedPost("blog", lang, "Article", undefined, false);
      fixture.post = { ...post, meta: { ...post.meta, comments: true } };
      const surface = (await renderSectionPostPage(
        "blog",
        ["example"],
        lang,
      )) as ReactElement<{
        comments: ReactElement<{
          language: string;
          config: { mapping: string; repo: string };
        }>;
      }>;
      expect(surface.props.comments.props.language).toBe(lang);
      expect(surface.props.comments.props.config).toMatchObject({
        mapping: "pathname",
        repo: "owner/repo",
      });
    },
  );

  it.each([
    ["posts", "ko", ""],
    ["blog", "en", "Article"],
    ["til", "ko", "Article"],
    ["about", "en", ""],
  ] as const)(
    "passes validated location through %s / %s with title %j",
    async (section, lang, articleTitle) => {
      fixture.post = selectedPost(
        section,
        lang,
        articleTitle,
        "  서울 & <b>Harbor</b>  ",
      );
      const surface = (await renderSectionPostPage(
        section,
        ["example"],
        lang,
      )) as ReactElement<SurfaceProps>;
      const children = Children.toArray(surface.props.map!.props.children);
      const mapChild = children.find(
        (child): child is ReactElement<MapProps> =>
          isValidElement<MapProps>(child) && child.type === MapClientWrapper,
      )!;
      expect(
        children.some(
          (child) =>
            isValidElement<{ "data-travel-map-fallback"?: boolean }>(child) &&
            child.props["data-travel-map-fallback"],
        ),
      ).toBe(true);
      expect(mapChild.props.markerLabel).toBe("서울 & <b>Harbor</b>");
      expect(mapChild.props.geo).toEqual({ lat: 0, lng: 0, zoom: 0 });
      expect(mapChild.props.title).toBe(articleTitle);
      const jsonLd = JSON.parse(
        surface.props.mermaid.props.children[0].props.dangerouslySetInnerHTML
          .__html,
      );
      expect(jsonLd.contentLocation).toMatchObject({
        name: "서울 & <b>Harbor</b>",
        geo: { latitude: 0, longitude: 0 },
      });
    },
  );

  it.each([
    ["ko", undefined, "위도·경도 0, 0"],
    ["en", "   ", "Latitude, longitude 0, 0"],
  ] as const)(
    "LOC-02=A: maps geo without a place name in %s and labels it by coordinates",
    async (lang, location, label) => {
      fixture.post = selectedPost("blog", lang, "Article", location);
      const surface = (await renderSectionPostPage(
        "blog",
        ["example"],
        lang,
      )) as ReactElement<SurfaceProps>;
      const children = Children.toArray(surface.props.map!.props.children);
      const mapChild = children.find(
        (child): child is ReactElement<MapProps> =>
          isValidElement<MapProps>(child) && child.type === MapClientWrapper,
      )!;
      expect(mapChild.props.markerLabel).toBe("0, 0");
      expect(renderToStaticMarkup(surface.props.map)).toContain(label);
      const jsonLd = JSON.parse(
        surface.props.mermaid.props.children[0].props.dangerouslySetInnerHTML
          .__html,
      );
      expect(jsonLd.contentLocation).toEqual({
        "@type": "Place",
        geo: { "@type": "GeoCoordinates", latitude: 0, longitude: 0 },
      });
    },
  );

  it.each([
    ["ko", "위치: "],
    ["en", "Location: "],
  ] as const)(
    "LOC-01=B: shows location-only content in %s with a click-only search link and no map or coordinates",
    async (lang, prefix) => {
      fixture.post = selectedPost(
        "blog",
        lang,
        "Article",
        "  Seoul, Korea  ",
        false,
      );
      const surface = (await renderSectionPostPage(
        "blog",
        ["example"],
        lang,
      )) as ReactElement<SurfaceProps>;
      expect(surface.props.map).not.toBeNull();
      const html = renderToStaticMarkup(surface.props.map);
      expect(html).toContain(`${prefix}Seoul, Korea`);
      // LOC-01=B: one plain search link, opened only by the reader's click.
      expect(html).toContain(
        'href="https://www.openstreetmap.org/search?query=Seoul%2C+Korea"',
      );
      expect(html).not.toContain("tile.openstreetmap.org");
      expect(html).not.toContain("data-travel-map-slot");
      const jsonLd = JSON.parse(
        surface.props.mermaid.props.children[0].props.dangerouslySetInnerHTML
          .__html,
      );
      expect(jsonLd.contentLocation).toEqual({
        "@type": "Place",
        name: "Seoul, Korea",
      });
    },
  );

  it("does not expose a private location-only value", async () => {
    const post = selectedPost("blog", "en", "Article", "Private place", false);
    post.meta.location_public = false;
    fixture.post = post;
    const surface = (await renderSectionPostPage(
      "blog",
      ["example"],
      "en",
    )) as ReactElement<SurfaceProps>;
    expect(surface.props.map).toBeNull();
    const jsonLd = JSON.parse(
      surface.props.mermaid.props.children[0].props.dangerouslySetInnerHTML
        .__html,
    );
    expect(jsonLd.contentLocation).toBeUndefined();
  });

  it("uses the prepared article body and its projected TOC", async () => {
    const post = selectedPost("blog", "ko", "Article", "Seoul");
    fixture.post = post;
    vi.mocked(renderCurrentArticleBody).mockResolvedValueOnce({
      bodyBeforeHtml: '<h2 id="before">Before</h2>',
      bodyAfterHtml: '<h2 id="after">After</h2>',
    });
    const surface = (await renderSectionPostPage(
      "blog",
      ["example"],
      "ko",
    )) as ReactElement<SurfaceProps>;
    expect(renderCurrentArticleBody).toHaveBeenCalledWith(post);
    expect(surface.props.bodyBeforeHtml).toContain('id="before"');
    expect(surface.props.bodyAfterHtml).toContain('id="after"');
    expect(surface.props.tocItems.map((item) => item.id)).toEqual([
      "before",
      "after",
    ]);
  });
});
