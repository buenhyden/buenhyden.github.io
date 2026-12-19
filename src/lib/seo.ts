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

export const SITE_METADATA_BASE = new URL(SITE_ORIGIN);

const TOPIC_OG_ASSET_ID: Record<TopicId, string> = {
  daily: "07",
  travel: "09",
  learning: "11",
  tech: "13",
  making: "35",
  culture: "37",
};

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
    (options.topic ? TOPIC_OG_ASSET_ID[options.topic] : "01");
  const entry = manifest[assetId] ?? manifest["01"];
  return entry?.src ?? "/images/parallax/home/layer-0-light-1600w.webp";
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
  tags?: readonly string[];
}): Metadata {
  const siteName =
    input.locale === "en"
      ? "buenhyden — The Greatest Risk is Comfort"
      : "buenhyden — 안주하지 않는 학습과 일상의 기록";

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
      ...(input.tags && input.tags.length > 0 ? { tags: [...input.tags] } : {}),
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 630,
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
