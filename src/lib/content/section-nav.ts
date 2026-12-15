import type { FolderTreeNode } from "@/lib/posts";
import { categoryDisplayName } from "@/lib/content/category-label";

/**
 * Section-aware sidebar navigation trees (detail-page renewal, stage 2).
 *
 * The storage tree mirrors vault folders (til/2026/04/...), which is the
 * wrong reading affordance. Each section gets the shape its content calls
 * for:
 * - til: date buckets stay as non-link groups (the log is the
 *   point); pages sit directly under year > month, with no topic level.
 * - blog: pure topic groups.
 * - everything else keeps the storage tree (posts' folder hierarchy is
 *   already topical).
 *
 * Group folders intentionally carry no urlPath: the year/month index routes
 * no longer exist, and topic groups are groupings, not destinations.
 */
export interface SectionNavPost {
  urlPath: string;
  slug: string;
  meta: {
    title: string;
    date?: unknown;
    categories?: string[];
  };
}

function toTime(date: unknown): number {
  if (typeof date !== "string" && !(date instanceof Date)) return 0;
  const time = new Date(date as string | Date).getTime();
  return Number.isFinite(time) ? time : 0;
}

function byDateDesc(a: SectionNavPost, b: SectionNavPost): number {
  return toTime(b.meta.date) - toTime(a.meta.date);
}

function primaryCategory(post: SectionNavPost, fallback: string): string {
  const category = post.meta.categories?.find(
    (value) => typeof value === "string" && value.trim().length > 0,
  );
  return category?.trim() ?? fallback;
}

function fileNode(post: SectionNavPost): FolderTreeNode {
  return {
    name: post.meta.title,
    title: post.meta.title,
    type: "file",
    slug: post.slug,
    urlPath: post.urlPath,
  };
}

export function buildCategoryGroups(
  posts: SectionNavPost[],
  options?: { fallbackLabel?: string; lang?: string },
): FolderTreeNode[] {
  const fallback = options?.fallbackLabel ?? "Uncategorized";
  const groups = new Map<string, SectionNavPost[]>();
  for (const post of [...posts].sort(byDateDesc)) {
    const key = primaryCategory(post, fallback);
    const bucket = groups.get(key);
    if (bucket) bucket.push(post);
    else groups.set(key, [post]);
  }
  // Insertion order == latest-post-first, so active topics lead the tree.
  return Array.from(groups.entries()).map(([category, grouped]) => ({
    name: category,
    title:
      category === fallback
        ? category
        : categoryDisplayName(category, options?.lang),
    type: "folder" as const,
    slug: category,
    children: grouped.map(fileNode),
  }));
}

function dateParts(post: SectionNavPost): { year: string; month: string } {
  const time = toTime(post.meta.date);
  if (time === 0) return { year: "", month: "" };
  const date = new Date(time);
  return {
    year: String(date.getUTCFullYear()),
    month: String(date.getUTCMonth() + 1).padStart(2, "0"),
  };
}

export function buildDateTopicTree(
  posts: SectionNavPost[],
  options?: {
    fallbackLabel?: string;
    undatedLabel?: string;
    lang?: string;
    /** When false, months list their pages directly (no topic level). */
    topicGroups?: boolean;
  },
): FolderTreeNode[] {
  const undated = options?.undatedLabel ?? "—";
  // year > month nesting, both newest-first (the sort below feeds Map
  // insertion order for the year and month levels alike).
  const years = new Map<string, Map<string, SectionNavPost[]>>();
  for (const post of [...posts].sort(byDateDesc)) {
    const { year, month } = dateParts(post);
    const yearKey = year || undated;
    const monthKey = month || undated;
    if (!years.has(yearKey)) years.set(yearKey, new Map());
    const months = years.get(yearKey)!;
    if (!months.has(monthKey)) months.set(monthKey, []);
    months.get(monthKey)!.push(post);
  }
  return Array.from(years.entries()).map(([year, months]) => ({
    name: year,
    title: year,
    type: "folder" as const,
    slug: year,
    children: Array.from(months.entries()).map(([month, grouped]) => ({
      name: month,
      title: month,
      type: "folder" as const,
      slug: `${year}-${month}`,
      children:
        options?.topicGroups === false
          ? grouped.map(fileNode)
          : buildCategoryGroups(grouped, options),
    })),
  }));
}

export function buildSectionNavTree(
  section: string,
  posts: SectionNavPost[],
  storageTree: FolderTreeNode[],
  options?: { fallbackLabel?: string; undatedLabel?: string; lang?: string },
): FolderTreeNode[] {
  if (section === "til") {
    // TIL reads day-by-day: pages sit directly under year > month.
    const tree = buildDateTopicTree(posts, { ...options, topicGroups: false });
    if (storageTree && storageTree.length > 0) {
      for (const yearNode of storageTree) {
        if (!yearNode.children) continue;
        let targetYear = tree.find((y) => y.name === yearNode.name);
        if (!targetYear) {
          targetYear = {
            name: yearNode.name,
            title: yearNode.title || yearNode.name,
            type: "folder",
            slug: yearNode.slug,
            children: [],
          };
          tree.push(targetYear);
        }
        for (const monthNode of yearNode.children) {
          const monthName = monthNode.name;
          const existingMonth = targetYear.children?.find(
            (m) => m.name === monthName || m.slug.endsWith(`-${monthName}`),
          );
          if (!existingMonth) {
            targetYear.children?.push({
              name: monthNode.name,
              title: monthNode.title || monthNode.name,
              type: "folder",
              slug: monthNode.slug,
              urlPath: monthNode.urlPath,
              children: monthNode.children || [],
            });
          } else if (monthNode.urlPath && !existingMonth.urlPath) {
            existingMonth.urlPath = monthNode.urlPath;
          }
        }
        targetYear.children?.sort((a, b) => b.name.localeCompare(a.name));
      }
      tree.sort((a, b) => b.name.localeCompare(a.name));
    }
    return tree;
  }
  // blog carries its topics on the list cards and the article meta line
  // (no sidebar tree); everything else keeps the storage tree.
  return storageTree;
}
