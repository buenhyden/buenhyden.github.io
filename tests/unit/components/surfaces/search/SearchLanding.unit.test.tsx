import { describe, expect, it, vi } from "vitest";
import { SearchLanding } from "@/components/surfaces/search/SearchLanding";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import type { SiteEnv } from "@/lib/config/site-config";
import { createSearchEngine } from "@/lib/search/search-engine";
import { renderToString } from "react-dom/server";

const mocks = vi.hoisted(() => ({
  env: "production" as "production" | "development" | "test",
  suspend: false,
}));
vi.mock("@/components/surfaces/search/SearchSurface", () => ({
  SearchSurface: () => {
    if (mocks.suspend) throw new Promise(() => {});
    return null;
  },
}));
vi.mock("@/lib/config/site-config-loader", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/config/site-config-loader")>();
  return {
    ...actual,
    loadSiteConfig: (options = {}) =>
      actual.loadSiteConfig({ env: mocks.env, ...options }),
  };
});

describe("SearchLanding public runtime configuration", () => {
  it.each(["ko", "en"] as const)(
    "keeps %s structured data in server HTML while the search client suspends",
    (language) => {
      mocks.env = "production";
      const config = loadSiteConfig();
      mocks.suspend = true;
      try {
        const html = renderToString(
          SearchLanding({
            language,
            defaultLanguage: "ko",
            pageText: config.params.uiText.searchPage,
            sectionText: config.params.uiText.searchSections,
          }),
        );
        const raw = html.match(
          /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
        )?.[1];
        expect(raw).toBeDefined();
        expect(JSON.parse(raw!)).toMatchObject({
          "@type": "WebPage",
          inLanguage: language,
          url: new URL(
            `${language === "ko" ? "" : "/en"}/search/`,
            config.baseURL,
          ).href,
        });
        expect(html).toContain('aria-busy="true"');
      } finally {
        mocks.suspend = false;
      }
    },
  );
  it.each(["production", "development", "test"] as SiteEnv[])(
    "projects actual %s settings through the server producer",
    async (env) => {
      mocks.env = env;
      const config = loadSiteConfig();
      const landing = SearchLanding({
        language: "ko",
        defaultLanguage: "ko",
        pageText: config.params.uiText.searchPage,
        sectionText: config.params.uiText.searchSections,
      });
      const element = landing.props.children[1].props.children;
      expect(
        JSON.parse(
          landing.props.children[0].props.dangerouslySetInnerHTML.__html,
        ),
      ).toMatchObject({
        "@type": "WebPage",
        inLanguage: "ko",
        url: new URL("/search/", config.baseURL).href,
      });
      expect(element.props.runtimeConfig).toEqual({
        isCaseSensitive: false,
        shouldSort: true,
        threshold: 0.4,
        minMatchCharLength: 0,
        keys: [
          "title",
          "urlPath",
          "description",
          "content",
          "tags",
          "categories",
        ],
        limit: 10,
      });
      expect(JSON.stringify(element.props.runtimeConfig)).not.toMatch(
        /source_path|20_ZK|document_assignments|fuseOpts/,
      );
      const engine = await createSearchEngine(
        Array.from({ length: 12 }, (_, index) => ({
          title: `Alpha ${index}`,
          urlPath: `/posts/alpha-${index}/`,
          section: "posts",
          lang: "ko",
          tags: index === 0 ? ["uniquetagterm"] : [],
          categories: index === 0 ? ["uniquecategoryterm"] : [],
        })),
        element.props.runtimeConfig,
      );
      expect(engine.search("alpha", { language: "ko" })).toHaveLength(10);
      expect(engine.search("uniquetagterm", { language: "ko" })).toHaveLength(
        1,
      );
      expect(
        engine.search("uniquecategoryterm", { language: "ko" }),
      ).toHaveLength(1);
    },
  );
});
