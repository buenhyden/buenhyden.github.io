import {
  loadClassificationDictionary,
  buildSeriesLookup,
} from "../../../scripts/lib/content/classification-dictionary.mjs";
import { taxonomySlugFor } from "@/lib/content/taxonomy-slug";

export type SeriesMember = Readonly<{
  source_path: string;
  locale: string;
  translation_key: string;
  authored_order: number;
}>;

export type SeriesRecord = Readonly<{
  id: string;
  slug: string;
  title: string;
  localized_titles: Readonly<Record<string, string>>;
  aliases: readonly string[];
  members: readonly SeriesMember[];
}>;

type SeriesIndex = Readonly<{ resolve(title: string): SeriesRecord | null }>;

/**
 * Indexes the dictionary series catalog by title, localized titles and aliases.
 * Two records claiming the same key fail closed instead of merging.
 */
export function buildSeriesIndex(records: readonly SeriesRecord[]): SeriesIndex {
  return buildSeriesLookup([...records]) as SeriesIndex;
}

let catalogIndex: SeriesIndex | undefined;

function catalog(): SeriesIndex {
  catalogIndex ??= buildSeriesIndex(
    (loadClassificationDictionary().series ?? []) as SeriesRecord[],
  );
  return catalogIndex;
}

export function resolveSeries(title: string): SeriesRecord | null {
  return catalog().resolve(title);
}

/**
 * Catalog slug for a series title; unknown titles fall back to the legacy route
 * slug. An unresolvable title yields null so one bad value cannot break every
 * page that merely compares series; getAllSeries still fails loudly at build.
 */
export function seriesSlugForTitle(title: string): string | null {
  const record = resolveSeries(title);
  if (record) return record.slug;
  try {
    return taxonomySlugFor(title, "series") || null;
  } catch {
    return null;
  }
}

type SeriesSortable = Readonly<{ source: string; date: string | number; title: string }>;

/** One comparator for landing and navigation: authored order, then date, then title. */
export function compareSeriesMembers(
  record: SeriesRecord | null,
  left: SeriesSortable,
  right: SeriesSortable,
): number {
  const order = (item: SeriesSortable) =>
    record?.members.find((member) => member.source_path === item.source)
      ?.authored_order ?? Number.POSITIVE_INFINITY;
  const time = (item: SeriesSortable) => {
    const value = new Date(item.date).getTime();
    return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
  };
  return (
    order(left) - order(right) ||
    time(left) - time(right) ||
    left.title.localeCompare(right.title)
  );
}
