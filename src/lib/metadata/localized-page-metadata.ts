import type { LanguageCode, SiteConfig } from "@/lib/config/site-config";
import { getLocalizedString } from "@/lib/config/localized";
import type { Metadata } from "next";
import { getRouteAlternates } from "./route-alternates";

interface LocalizedMetadataInput {
  language: LanguageCode;
  title: string;
  description: string;
  canonicalPath: string;
  baseUrl: string;
  type: "website" | "article";
  alternates?: Metadata["alternates"];
  images?: Array<
    | string
    | URL
    | {
        url: string | URL;
        width?: number;
        height?: number;
        alt?: string;
      }
  >;
}

export function buildLocalizedMetadata({
  language,
  title,
  description,
  canonicalPath,
  baseUrl,
  type,
  alternates,
  images,
}: LocalizedMetadataInput): Metadata {
  const url = new URL(canonicalPath, baseUrl).toString();
  const sharedOpenGraph = {
    title,
    description,
    locale: language === "ko" ? "ko_KR" : "en_US",
    url,
    ...(images ? { images } : {}),
  };

  return {
    title,
    description,
    alternates: alternates ?? getRouteAlternates(canonicalPath),
    openGraph:
      type === "article"
        ? { type: "article", ...sharedOpenGraph }
        : { type: "website", ...sharedOpenGraph },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(images ? { images } : {}),
    },
  };
}

/**
 * Metadata for a default-language section landing (`/blog/`, `/posts/` …).
 * Its title and description come from the section label in the site config,
 * the same source the `/en/` landings read, so each language names the
 * section in its own words. The fallback covers a config without the section.
 * A `page` above 1 gives the paginated list its own title and canonical URL,
 * worded like the visible pagination rail ("페이지 N").
 */
export function buildSectionLandingMetadata(
  siteConfig: Pick<SiteConfig, "attributes" | "baseURL">,
  section: string,
  fallback: { title: string; description: string },
  page?: number,
): Metadata {
  const language: LanguageCode = "ko";
  const attribute = siteConfig.attributes?.[section];
  const label = attribute
    ? getLocalizedString(attribute.label, language)
    : fallback.title;
  const paged = page !== undefined && page > 1;
  const description = attribute?.description
    ? getLocalizedString(attribute.description, language)
    : fallback.description;
  return buildLocalizedMetadata({
    language,
    title: paged ? `${label} - 페이지 ${page}` : label,
    description,
    canonicalPath: paged ? `/${section}/page/${page}/` : `/${section}/`,
    baseUrl: siteConfig.baseURL,
    type: "website",
  });
}
