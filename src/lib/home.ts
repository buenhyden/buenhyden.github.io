import type { LoadedEntry } from "@/lib/content-loader";

const PICKED_ENTRIES = 6;

/**
 * The entries of the home page, from entries sorted latest first: the latest one marked `featuredOnHome`
 * (or else the latest), then the latest of each topic, filled up with the latest of the rest.
 */
export function homeEntries(entries: readonly LoadedEntry[]): {
  featured?: LoadedEntry;
  picked: LoadedEntry[];
} {
  const featured = entries.find((entry) => entry.featuredOnHome) ?? entries[0];
  const rest = entries.filter((entry) => entry !== featured);
  const latestOfTopics = rest.filter(
    (entry, i) => rest.findIndex((e) => e.topic === entry.topic) === i,
  );
  const byPreference = [...new Set([...latestOfTopics, ...rest])];
  const chosen = new Set(byPreference.slice(0, PICKED_ENTRIES));
  return { featured, picked: rest.filter((entry) => chosen.has(entry)) };
}
