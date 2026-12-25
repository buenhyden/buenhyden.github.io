import type { LoadedEntry, TopicId } from "@/lib/content-loader";

export interface TopicFilterValue {
  id: string;
  label: string;
}

type Filterable = Pick<LoadedEntry, "topic" | "techDomain" | "facet">;

/** The value that filters an entry in its topic. */
export const topicFacetOf = ({ topic, techDomain, facet }: Filterable) =>
  topic === "tech" ? techDomain : facet;

/**
 * The values of a topic that have entries, with their counts. A topic without a list, which is travel, takes the
 * names as its entries write them.
 */
export function topicFilterOptions(
  topic: TopicId,
  entries: readonly Filterable[],
  known?: readonly TopicFilterValue[],
): (TopicFilterValue & { count: number })[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    const value = entry.topic === topic && topicFacetOf(entry);
    if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  const values = known ?? [...counts.keys()].map((id) => ({ id, label: id }));
  return values.flatMap((value) => {
    const count = counts.get(value.id);
    return count ? [{ ...value, count }] : [];
  });
}

/** Every tag with the number of its entries, the most used first. */
export function tagCounts(
  entries: readonly Pick<LoadedEntry, "tags">[],
): [tag: string, count: number][] {
  const counts = new Map<string, number>();
  for (const tag of entries.flatMap(({ tags }) => tags))
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
