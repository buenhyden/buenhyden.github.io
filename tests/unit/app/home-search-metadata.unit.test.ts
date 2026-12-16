import type { SiteConfig } from "@/lib/config/site-config";
import { describe, expect, it, vi } from "vitest";

const { loadSiteConfig } = vi.hoisted(() => ({ loadSiteConfig: vi.fn() }));

vi.mock("@/lib/config/site-config-loader", () => ({ loadSiteConfig }));
vi.mock("@/components/surfaces/home/HomeLanding", () => ({
  HomeLanding: vi.fn(),
}));
vi.mock("@/components/surfaces/search/SearchLanding", () => ({
  SearchLanding: vi.fn(),
}));

import { generateMetadata as homeMetadata } from "@/app/[lang]/page";
import { generateMetadata as searchMetadata } from "@/app/search/page";

type MetadataConfig = Pick<SiteConfig, "baseURL" | "title" | "description"> & {
  params: Pick<
    SiteConfig["params"],
    "defaultLanguageCode" | "supportedLanguages"
  > & {
    uiText: {
      searchPage: Pick<
        SiteConfig["params"]["uiText"]["searchPage"],
        "title" | "description"
      >;
    };
  };
};

function configure(baseURL: string) {
  const config: MetadataConfig = {
    baseURL,
    title: { default: "Fixture home", ko: "테스트 홈", en: "English home" },
    description: {
      default: "Fixture home description",
      ko: "테스트 홈 설명",
      en: "English home description",
    },
    params: {
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en"],
      uiText: {
        searchPage: {
          title: { default: "Search", ko: "검색", en: "Search" },
          description: {
            default: "Search published notes",
            ko: "공개 노트 검색",
            en: "Search published notes",
          },
        },
      },
    },
  };
  loadSiteConfig.mockReturnValue(config);
}

describe.each(["https://metadata.example/", "https://metadata.example"])(
  "home and search metadata with baseURL %s",
  (baseURL) => {
    it("gives the English home one canonical and Open Graph identity", async () => {
      configure(baseURL);
      const metadata = await homeMetadata({
        params: Promise.resolve({ lang: "en" }),
      });

      expect(metadata.alternates?.canonical).toBe("/en/");
      expect(metadata.alternates?.languages).toEqual({ ko: "/", en: "/en/" });
      expect.soft(metadata.openGraph?.url).toBe(new URL("/en/", baseURL).href);
      expect(metadata.title).toBe("English home");
      expect(metadata.description).toBe("English home description");
      expect(metadata.openGraph).toMatchObject({
        type: "website",
        title: "English home",
        description: "English home description",
        locale: "en_US",
      });
      expect(metadata.twitter).toMatchObject({
        card: "summary_large_image",
        title: "English home",
        description: "English home description",
      });
    });

    it("gives search its own social identity and preserves language alternates", async () => {
      configure(baseURL);
      const metadata = await searchMetadata();

      expect(metadata.title).toBe("검색");
      expect(metadata.description).toBe("공개 노트 검색");
      expect(metadata.alternates).toEqual({
        canonical: "/search/",
        languages: { ko: "/search/", en: "/en/search/" },
      });
      expect
        .soft(metadata.openGraph?.url)
        .toBe(new URL("/search/", baseURL).href);
      expect.soft(metadata.openGraph).toMatchObject({
        type: "website",
        title: "검색",
        description: "공개 노트 검색",
        locale: "ko_KR",
      });
      expect.soft(metadata.twitter).toMatchObject({
        card: "summary_large_image",
        title: "검색",
        description: "공개 노트 검색",
      });
    });
  },
);
