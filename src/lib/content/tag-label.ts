import { REPO_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import {
  loadTagRegistry,
  tagIndex,
} from "../../../scripts/lib/content/tag-registry.mjs";

type TagEntry = { labels?: { ko?: string; en?: string } };
let index:
  | { entries: Map<string, TagEntry>; aliases: Map<string, string> }
  | undefined;

/**
 * A tag slug's display name: the registry label in the page language. An alias
 * shows its canonical entry's label; a missing or empty label shows the slug.
 */
export function tagDisplayName(slug: string, lang?: string): string {
  index ??= tagIndex(loadTagRegistry(REPO_ROOT));
  const labels = index.entries.get(index.aliases.get(slug) ?? slug)?.labels;
  return (lang === "en" ? labels?.en : labels?.ko) || slug;
}

/** A tag page needs this many posts in its language before it is indexed. */
export const TAG_INDEX_MIN_POSTS = 2;

/** Robots metadata for a tag page listing `postCount` posts in one language. */
export function tagPageRobots(postCount: number) {
  return postCount < TAG_INDEX_MIN_POSTS
    ? { index: false, follow: true }
    : undefined;
}
