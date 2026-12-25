/**
 * Search of the site in the browser (`src/lib/client-search.ts`).
 * The engine is `@buenhyden/design-system/core/search`; this module owns the
 * shape of `/search-index.{ko,en}.json` and the synonyms. No Node.js built-ins.
 */

import {
  createWeightedLocaleSearchIndex,
  queryWeightedLocaleSearchIndex,
  type WeightedLocaleSearchIndex,
} from "@buenhyden/design-system/core/search";
import type { ExperienceTrack, LocaleCode, TopicId } from "./content-loader";

/** Raise it when the shape changes: the browser may still hold the file of the last deployment. */
export const SEARCH_INDEX_VERSION = "4.0.0";

export interface StaticSearchDocument {
  id: string;
  kind: "entry" | "project" | "skill" | "experience" | "page";
  locale: LocaleCode;
  slug: string;
  url: string;
  title: string;
  summary: string;
  topic?: TopicId;
  domain?: string;
  track?: ExperienceTrack;
  date?: string;
  tags: string[];
  headings: string[];
  body: string;
}

export interface StaticSearchIndex {
  version: typeof SEARCH_INDEX_VERSION;
  locale: LocaleCode;
  documentCount: number;
  documents: StaticSearchDocument[];
}

type SiteSearchItem = StaticSearchDocument & {
  group: StaticSearchDocument["kind"];
  subtitle: string;
};
export type SiteSearch = WeightedLocaleSearchIndex<SiteSearchItem>;

/** Names in the content that readers also write in the other script. */
export const SEARCH_SYNONYMS: readonly (readonly string[])[] = [
  ["kubernetes", "k8s", "쿠버네티스"],
  ["docker", "도커"],
  ["python", "파이썬"],
  ["linux", "리눅스"],
  ["prometheus", "프로메테우스"],
  ["grafana", "그라파나"],
  ["kafka", "카프카"],
  ["redis", "레디스"],
  ["django", "장고"],
  ["react", "리액트"],
  ["typescript", "타입스크립트"],
];

/** Prepares a loaded index, or returns null when it is not the one of this version and language. */
export function openSearchIndex(
  data: unknown,
  locale: LocaleCode,
): SiteSearch | null {
  const index = data as Partial<StaticSearchIndex> | null;
  if (
    index?.version !== SEARCH_INDEX_VERSION ||
    index.locale !== locale ||
    !Array.isArray(index.documents)
  ) {
    return null;
  }
  return createWeightedLocaleSearchIndex(
    index.documents.map((doc) => ({
      ...doc,
      group: doc.kind,
      subtitle: doc.summary,
    })),
    locale,
  );
}

/** All results, best first. `similar` holds the words found instead in any of them when no document has every word of the query. */
export function searchSite(search: SiteSearch, query: string) {
  const matches = queryWeightedLocaleSearchIndex(search, query, {
    synonyms: SEARCH_SYNONYMS,
  });
  return {
    matches,
    /** The kinds by their best result, so that the best result of all can stand first. Empty without a query. */
    kinds: query.trim() ? [...new Set(matches.map((m) => m.item.kind))] : [],
    similar:
      matches[0]?.matchType === "similar"
        ? [...new Set(matches.flatMap((match) => match.matchedTokens))]
        : [],
  };
}
