import { postMediaIdentity } from "./thumbnail-candidates";
import {
  resolveThumbnail,
  type ResolvedThumbnail,
} from "@/lib/content/resolve-thumbnail";
import { isSelected } from "@/lib/content/editorial-selection";
import type { Post, SeriesEntry } from "../posts";

export interface SeriesSummary {
  slug: string;
  title: string;
  postCount: number;
  sections: string[];
  /** The entry the cover was derived from, or null when none is public. */
  firstEntryKey: string | null;
  cover: ResolvedThumbnail | null;
}

/**
 * The producer has already ordered `SeriesEntry.posts` with the catalog's
 * comparator. Keep that order so cover, listing and navigation agree.
 */
function firstOrderedPublicPost(posts: readonly Post[]): Post | null {
  return posts.find((post) => isSelected(post)) ?? null;
}

export function toSeriesSummary(entry: SeriesEntry): SeriesSummary {
  const first = firstOrderedPublicPost(entry.posts ?? []);

  return {
    slug: entry.slug,
    title: entry.title,
    // Taken from the entry rather than recounted from `posts`, because the
    // caller already decided which posts belong to this series and under which
    // draft policy.
    postCount: entry.postCount,
    sections: entry.sections,
    firstEntryKey: first ? `${first.lang}::${first.urlPath}` : null,
    // A series cover needs its own current-semantic registration.
    cover: first
      ? resolveThumbnail({
          ...postMediaIdentity(first, "series"),
          authored: null,
        })
      : null,
  };
}
