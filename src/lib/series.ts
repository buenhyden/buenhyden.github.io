import type { LoadedEntry, LoadedSeries } from "@/lib/content-loader";

export interface SeriesPart {
  slug: string;
  title: string;
}

/** The parts of a series that are published, in reading order. */
export function publishedParts(
  series: Pick<LoadedSeries, "entries">,
  entries: readonly Pick<LoadedEntry, "slug" | "title">[],
): SeriesPart[] {
  return series.entries.flatMap((slug) => {
    const entry = entries.find((item) => item.slug === slug);
    return entry ? [{ slug, title: entry.title }] : [];
  });
}

/** The series with more than one published part, each with those parts. */
export function readableSeries<T extends Pick<LoadedSeries, "entries">>(
  allSeries: readonly T[],
  entries: readonly Pick<LoadedEntry, "slug" | "title">[],
): (T & { parts: SeriesPart[] })[] {
  return allSeries
    .map((item) => ({ ...item, parts: publishedParts(item, entries) }))
    .filter((item) => item.parts.length > 1);
}

/** The place of an entry in its series, such as `1/4`. */
export function partLabel(
  ...args: Parameters<typeof seriesOfEntry>
): string | undefined {
  const parts = seriesOfEntry(...args)?.parts;
  return (
    parts &&
    `${parts.findIndex((part) => part.slug === args[0]) + 1}/${parts.length}`
  );
}

/** The series of an entry, or null when it has no other published part. */
export function seriesOfEntry(
  slug: string,
  allSeries: readonly Pick<LoadedSeries, "title" | "entries">[],
  entries: readonly Pick<LoadedEntry, "slug" | "title">[],
): { title: string; parts: SeriesPart[] } | null {
  const series = allSeries.find((item) => item.entries.includes(slug));
  if (!series) return null;
  const parts = publishedParts(series, entries);
  return parts.length > 1 && parts.some((part) => part.slug === slug)
    ? { title: series.title, parts }
    : null;
}
