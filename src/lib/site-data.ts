/**
 * Build-time cached data accessors for Next.js App Router Server Components (`src/lib/site-data.ts`).
 * Reads `config/site/author.config.json`, `src/generated/image-manifest.json`, and
 * partitioned bilingual Markdown bundles without bundling raw config/schema JSON into client JS.
 */

import fs from "node:fs";
import path from "node:path";
import { cache } from "react";
import {
  loadImageManifest,
  loadLocaleContent,
  type ImageManifest,
  type LoadedEntry,
  type LocaleCode,
  type LocaleContentBundle,
  type TopicId,
} from "./content-loader";

export interface AuthorConfig {
  handle: string;
  displayName: Record<LocaleCode, string>;
  role: Record<LocaleCode, string>;
  bio: Record<LocaleCode, string>;
  antiHarvesting: {
    obfuscatedEmail: boolean;
    requireInteraction: boolean;
    hideRawMailtoInHtml: boolean;
    emailParts: {
      user: string;
      domain: string;
      tld: string;
    };
  };
  social: Array<{
    id: string;
    label: Record<LocaleCode, string>;
    url: string;
    public: boolean;
  }>;
}

export const getCachedLocaleBundle = cache(
  async (locale: LocaleCode): Promise<LocaleContentBundle> => {
    return loadLocaleContent(locale);
  },
);

export const getCachedImageManifest = cache((): ImageManifest => {
  return loadImageManifest();
});

export const getCachedAuthorConfig = cache((): AuthorConfig => {
  const filePath = path.join(
    process.cwd(),
    "config",
    "site",
    "author.config.json",
  );
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as AuthorConfig;
});

export function computeTopicCounts(
  entries: readonly LoadedEntry[],
): Record<TopicId, number> {
  const counts: Record<TopicId, number> = {
    daily: 0,
    travel: 0,
    learning: 0,
    tech: 0,
    making: 0,
    culture: 0,
  };
  for (const entry of entries) {
    if (entry.topic in counts) {
      counts[entry.topic] += 1;
    }
  }
  return counts;
}

export function isValidLocale(raw: string): raw is LocaleCode {
  return raw === "ko" || raw === "en";
}
