import { HomeLanding } from "@/components/surfaces/home/HomeLanding";
import { getLocalizedString } from "@/lib/config/localized";
import type { LanguageCode } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface LocalizedHomePageProps {
  params: Promise<{ lang: string }>;
}

// Unknown top-level segments (retired sections, typos) must 404, not throw
// the output:export missing-param error the dev server surfaces as a 500.
export const dynamicParams = false;

export async function generateStaticParams() {
  const siteConfig = loadSiteConfig();
  const defaultLanguageCode = siteConfig.params.defaultLanguageCode;

  return siteConfig.params.supportedLanguages
    .filter((lang) => lang !== defaultLanguageCode)
    .map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LocalizedHomePageProps): Promise<Metadata> {
  const { lang } = await params;
  const siteConfig = loadSiteConfig();
  const currentLang =
    (lang as LanguageCode) || siteConfig.params.defaultLanguageCode;
  const title = getLocalizedString(siteConfig.title, currentLang);
  const description = siteConfig.description
    ? getLocalizedString(siteConfig.description, currentLang)
    : undefined;

  return {
    title,
    description,
    alternates: {
      canonical: `/${currentLang}/`,
      languages: Object.fromEntries(
        siteConfig.params.supportedLanguages.map((language) => [
          language,
          language === siteConfig.params.defaultLanguageCode
            ? "/"
            : `/${language}/`,
        ]),
      ),
    },
    openGraph: {
      type: "website",
      url: new URL(`/${currentLang}/`, siteConfig.baseURL).toString(),
      title,
      description,
      locale: currentLang === "ko" ? "ko_KR" : "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function LocalizedHomePage({
  params,
}: LocalizedHomePageProps) {
  const { lang } = await params;
  const siteConfig = loadSiteConfig();
  const defaultLanguageCode = siteConfig.params.defaultLanguageCode;
  const supportedLanguages = siteConfig.params.supportedLanguages;

  if (
    lang === defaultLanguageCode ||
    !supportedLanguages.includes(lang as LanguageCode)
  ) {
    notFound();
  }

  // Keep root layout parity between default (/) and non-default (/<lang>/) homes.
  return <HomeLanding lang={lang} />;
}
