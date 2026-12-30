/**
 * Production Bilingual SEO / Open Graph / Hreflang Metadata Helpers (`src/lib/seo.ts`).
 * Emits `alternates.languages` (`ko` <-> `en`) ONLY when the translated counterpart exists.
 */

import type { Metadata } from "next";
import {
  hasTranslatedCounterpart,
  loadImageManifest,
  type LocaleCode,
  type TopicId,
} from "./content-loader";
import { SITE_ORIGIN } from "./safe-json-ld";
import { getCachedSiteConfig } from "./site-data";
import { TOPIC_BANNER_IDS } from "./topics";

export const SITE_METADATA_BASE = new URL(SITE_ORIGIN);

export function resolveOgImageUrl(options: {
  cover?: string;
  topic?: TopicId;
  pageAssetId?: string;
}): string {
  if (
    options.cover &&
    (options.cover.startsWith("/") || options.cover.startsWith("https://"))
  ) {
    return options.cover;
  }
  const manifest = loadImageManifest();
  const assetId =
    options.pageAssetId ??
    (options.topic ? TOPIC_BANNER_IDS[options.topic].day : "01");
  const entry = manifest[assetId] ?? manifest["01"];
  return entry?.src ?? "/images/parallax/home/layer-0-light-1600w.webp";
}

/** Every picture under `/images/parallax/` is 16:9 and carries its width in its name. */
export function ogImageSize(url: string): { width?: number; height?: number } {
  const match = /^\/images\/parallax\/.*-(\d+)w\.\w+$/.exec(url);
  if (!match) return {};
  const width = Number(match[1]);
  return { width, height: Math.round((width * 9) / 16) };
}

export function buildLocalizedMetadata(input: {
  locale: LocaleCode;
  title: string;
  description: string;
  canonicalPath: string;
  counterpartCheck?: {
    kind:
      | "entry"
      | "project"
      | "skill"
      | "about"
      | "experiences"
      | "privacy"
      | "home";
    slug: string;
    koPath: string;
    enPath: string;
  };
  staticAlternates?: { koPath: string; enPath: string };
  ogImage?: string;
  ogType?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  tags?: readonly string[];
}): Metadata {
  const siteConfig = getCachedSiteConfig();
  const siteName = `${siteConfig.brand.label} · ${siteConfig.title[input.locale]}`;

  const languages: Record<string, string> = {};
  if (input.counterpartCheck) {
    const { kind, slug, koPath, enPath } = input.counterpartCheck;
    if (hasTranslatedCounterpart(kind, slug, "ko")) {
      languages.ko = koPath;
    }
    if (hasTranslatedCounterpart(kind, slug, "en")) {
      languages.en = enPath;
    }
  } else if (input.staticAlternates) {
    languages.ko = input.staticAlternates.koPath;
    languages.en = input.staticAlternates.enPath;
  }

  const ogImageUrl = input.ogImage ?? resolveOgImageUrl({});

  return {
    metadataBase: SITE_METADATA_BASE,
    title: input.title,
    description: input.description,
    alternates: {
      canonical: input.canonicalPath,
      ...(Object.keys(languages).length > 0 ? { languages } : {}),
    },
    openGraph: {
      title: input.title,
      description: input.description,
      url: input.canonicalPath,
      siteName,
      locale: input.locale === "en" ? "en_US" : "ko_KR",
      type: input.ogType ?? "website",
      ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
      ...(input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
      ...(input.tags && input.tags.length > 0 ? { tags: [...input.tags] } : {}),
      images: [
        {
          url: ogImageUrl,
          ...ogImageSize(ogImageUrl),
          alt: input.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [ogImageUrl],
    },
  };
}
