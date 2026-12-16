import type { LanguageCode } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { notFound } from "next/navigation";

/** The non-default languages a business page is exported in. */
export function businessLanguageParams() {
  const siteConfig = loadSiteConfig();
  return siteConfig.params.supportedLanguages
    .filter((lang) => lang !== siteConfig.params.defaultLanguageCode)
    .map((lang) => ({ lang }));
}

/** Narrows a route's `lang` segment to an exported non-default language. */
export function businessRouteLanguage(lang: string): LanguageCode {
  const siteConfig = loadSiteConfig();
  const match = siteConfig.params.supportedLanguages.find(
    (language) =>
      language === lang && language !== siteConfig.params.defaultLanguageCode,
  );
  if (!match) notFound();
  return match;
}
