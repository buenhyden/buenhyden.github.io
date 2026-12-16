import { SearchLanding } from "@/components/surfaces/search/SearchLanding";
import { getLocalizedString } from "@/lib/config/localized";
import type { LanguageCode } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { buildLocalizedMetadata } from "@/lib/metadata/localized-page-metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

interface LocalizedSearchPageProps {
  params: Promise<{ lang: string }>;
}

export const dynamicParams = false;

function SearchFallback() {
  return <section aria-busy="true" data-surface="search" />;
}

function isSupportedNonDefaultLanguage(
  language: string,
  siteConfig: ReturnType<typeof loadSiteConfig>,
): language is LanguageCode {
  return (
    siteConfig.params.supportedLanguages.includes(language as LanguageCode) &&
    language !== siteConfig.params.defaultLanguageCode
  );
}

export async function generateStaticParams() {
  const siteConfig = loadSiteConfig();
  return siteConfig.params.supportedLanguages
    .filter((language) => language !== siteConfig.params.defaultLanguageCode)
    .map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LocalizedSearchPageProps): Promise<Metadata> {
  const { lang } = await params;
  const siteConfig = loadSiteConfig();
  if (!isSupportedNonDefaultLanguage(lang, siteConfig)) return {};
  const text = siteConfig.params.uiText.searchPage;

  return buildLocalizedMetadata({
    language: lang,
    title: getLocalizedString(text.title, lang),
    description: getLocalizedString(text.description, lang),
    canonicalPath: `/${lang}/search/`,
    baseUrl: siteConfig.baseURL,
    type: "website",
    alternates: {
      canonical: `/${lang}/search/`,
      languages: {
        [siteConfig.params.defaultLanguageCode]: "/search/",
        [lang]: `/${lang}/search/`,
      },
    },
  });
}

export default async function LocalizedSearchPage({
  params,
}: LocalizedSearchPageProps) {
  const { lang } = await params;
  const siteConfig = loadSiteConfig();
  if (!isSupportedNonDefaultLanguage(lang, siteConfig)) notFound();

  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchLanding
        language={lang}
        defaultLanguage={siteConfig.params.defaultLanguageCode}
        pageText={siteConfig.params.uiText.searchPage}
        sectionText={siteConfig.params.uiText.searchSections}
      />
    </Suspense>
  );
}
