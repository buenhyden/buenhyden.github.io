import { SearchLanding } from "@/components/surfaces/search/SearchLanding";
import { getLocalizedString } from "@/lib/config/localized";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { buildLocalizedMetadata } from "@/lib/metadata/localized-page-metadata";
import type { Metadata } from "next";
import { Suspense } from "react";

export const dynamic = "force-static";

function SearchFallback() {
  return <section aria-busy="true" data-surface="search" />;
}

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = loadSiteConfig();
  const language = siteConfig.params.defaultLanguageCode;
  const text = siteConfig.params.uiText.searchPage;

  return buildLocalizedMetadata({
    language,
    canonicalPath: "/search/",
    baseUrl: siteConfig.baseURL,
    type: "website",
    title: getLocalizedString(text.title, language),
    description: getLocalizedString(text.description, language),
    alternates: {
      canonical: "/search/",
      languages: {
        [language]: "/search/",
        ...Object.fromEntries(
          siteConfig.params.supportedLanguages
            .filter((item) => item !== language)
            .map((item) => [item, `/${item}/search/`]),
        ),
      },
    },
  });
}

export default function SearchPage() {
  const siteConfig = loadSiteConfig();
  const language = siteConfig.params.defaultLanguageCode;

  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchLanding
        language={language}
        defaultLanguage={siteConfig.params.defaultLanguageCode}
        pageText={siteConfig.params.uiText.searchPage}
        sectionText={siteConfig.params.uiText.searchSections}
      />
    </Suspense>
  );
}
