/**
 * Contextual Reader Stream Navigation (`?from=all` vs `?from=<topic>`) (`src/lib/streams.ts`).
 * Pure helpers computing Previous / Next entries for an article based on the reader's entry stream,
 * and the latest entries of the same topic.
 */

import type { LocaleCode, TopicId } from "./content-loader";

export interface StreamEntryStub {
  slug: string;
  title: string;
  topic: TopicId;
  date: string;
  numberCode?: string;
}

export interface ContextualPrevNextResult {
  streamMode: "all" | TopicId;
  archiveHref: string;
  prev: (StreamEntryStub & { href: string }) | null;
  next: (StreamEntryStub & { href: string }) | null;
}

const VALID_TOPICS: ReadonlySet<string> = new Set([
  "daily",
  "travel",
  "learning",
  "tech",
  "making",
  "culture",
]);

/** The two latest entries of the same topic outside the series of the entry, from entries sorted latest first. */
export function sameTopicEntries<T extends { slug: string; topic: string }>(
  slug: string,
  allSeries: readonly { entries: readonly string[] }[],
  entries: readonly T[],
): T[] {
  const topic = entries.find((entry) => entry.slug === slug)?.topic;
  const parts = allSeries
    .filter((item) => item.entries.includes(slug))
    .flatMap((item) => item.entries);
  return entries
    .filter(
      (entry) =>
        entry.topic === topic &&
        entry.slug !== slug &&
        !parts.includes(entry.slug),
    )
    .slice(0, 2);
}

export function resolveContextualStream(input: {
  entries: readonly StreamEntryStub[];
  currentSlug: string;
  currentTopic: TopicId;
  locale: LocaleCode;
  fromParam?: string | null;
}): ContextualPrevNextResult {
  const normalizedFrom = (input.fromParam ?? "").trim().toLowerCase();
  const streamMode: "all" | TopicId =
    normalizedFrom === "all"
      ? "all"
      : VALID_TOPICS.has(normalizedFrom)
        ? (normalizedFrom as TopicId)
        : input.currentTopic;

  const pool =
    streamMode === "all"
      ? [...input.entries]
      : input.entries.filter((e) => e.topic === streamMode);

  const index = pool.findIndex((e) => e.slug === input.currentSlug);
  const querySuffix = `?from=${streamMode}`;

  // Pool is sorted newest-first: index + 1 is older (Previous), index - 1 is newer (Next)
  const prevItem =
    index >= 0 && index + 1 < pool.length ? pool[index + 1] : null;
  const nextItem = index > 0 ? pool[index - 1] : null;

  const archiveHref =
    streamMode === "all"
      ? `/${input.locale}/archive/`
      : `/${input.locale}/archive/?topic=${streamMode}`;

  return {
    streamMode,
    archiveHref,
    prev: prevItem
      ? {
          ...prevItem,
          href: `/${input.locale}/entries/${prevItem.slug}/${querySuffix}`,
        }
      : null,
    next: nextItem
      ? {
          ...nextItem,
          href: `/${input.locale}/entries/${nextItem.slug}/${querySuffix}`,
        }
      : null,
  };
}
