import { type LanguageCode } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { renderAboutLandingPage } from "@/lib/content/about-page";
import type { Metadata } from "next";
import { buildSectionLandingMetadata } from "@/lib/metadata/localized-page-metadata";

export const metadata: Metadata = buildSectionLandingMetadata(
  loadSiteConfig(),
  "about",
  {
    title: "About",
    description:
      "About the author, selected projects, work experience, and the writing collected here.",
  },
);

export default async function AboutMePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: pathLang } = await params;
  const siteConfig = loadSiteConfig();
  const lang =
    (pathLang as LanguageCode) || siteConfig.params.defaultLanguageCode;
  return renderAboutLandingPage(lang);
}
