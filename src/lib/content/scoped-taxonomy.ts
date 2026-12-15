import { parseFrontmatterDateToUtc } from "../date";
import type { Post } from "../posts";
import { isSelected } from "./editorial-selection";
import { normalizeSectionSlug, normalizeTaxonomySlug, type TaxonomyNamespace } from "./slugify";

import type { SectionDefinition, ScopedTaxonomyIndex } from "./scoped-taxonomy-presentation";
export {
  resolveSectionRegistry, sortTermStats, formatSectionLabel, resolveSectionLabel,
  filterStatsByScope, normalizeTaxonomyParams,
  type SectionDefinition, type ScopedTermStat, type ScopedTaxonomyIndex,
  type TaxonomyScope, type TaxonomySort,
} from "./scoped-taxonomy-presentation";

export interface NowEntry {
  sectionId: string;
  title: string;
  href: string;
  date?: string;
  description?: string;
}

type NowCandidate = Pick<Post, "section" | "urlPath" | "meta">;

function toIsoDate(input: unknown): string | null {
  const parsed = parseFrontmatterDateToUtc(input);
  if (!parsed) return null;
  return parsed.toISOString().slice(0, 10);
}

type MutableStat = {
  term: string;
  slug: string;
  total: number;
  bySection: Record<string, number>;
  lastUpdated: string;
};

function accumulateTerm(
  bucket: Map<string, MutableStat>,
  term: string,
  namespace: TaxonomyNamespace,
  sectionId: string,
  isoDate: string | null,
  slugOverride?: string,
): void {
  const trimmed = term.trim();
  if (!trimmed) return;
  const slug = slugOverride ?? normalizeTaxonomySlug(trimmed, { namespace });
  if (!slug) return;
  const existing = bucket.get(slug);
  if (existing) {
    existing.total += 1;
    existing.bySection[sectionId] = (existing.bySection[sectionId] ?? 0) + 1;
    if (isoDate && isoDate > existing.lastUpdated) {
      existing.lastUpdated = isoDate;
    }
    return;
  }
  bucket.set(slug, {
    term: trimmed,
    slug,
    total: 1,
    bySection: { [sectionId]: 1 },
    lastUpdated: isoDate ?? "",
  });
}

export interface BuildScopedTaxonomyIndexOptions {
  /**
   * Resolves the stable catalog slug for a series title, mirroring
   * getAllSeries() in posts.ts. The server resolves this before passing DTOs
   * to the browser's pure presentation helpers. Falls back to
   * normalizeTaxonomySlug when omitted or
   * when the title isn't catalog-registered.
   */
  seriesSlug?: (title: string) => string | undefined;
  /**
   * Server-computed route slug for category and tag terms (taxonomy-slug.ts
   * reaches node:fs, so it cannot be imported here). Falls back to
   * normalizeTaxonomySlug when omitted.
   */
  taxonomySlug?: (term: string, namespace: TaxonomyNamespace) => string | undefined;
}

export function buildScopedTaxonomyIndex(
  posts: readonly Post[],
  registry: readonly SectionDefinition[],
  options?: BuildScopedTaxonomyIndexOptions,
): ScopedTaxonomyIndex {
  const registered = new Set(registry.map((section) => section.id));
  const categories = new Map<string, MutableStat>();
  const tags = new Map<string, MutableStat>();
  const series = new Map<string, MutableStat>();

  for (const post of posts) {
    if (!isSelected(post)) continue;
    const sectionId = normalizeSectionSlug(post.section);
    if (!registered.has(sectionId)) continue;
    const isoDate = toIsoDate(post.meta.date);

    const categoriesList = Array.isArray(post.meta.categories)
      ? post.meta.categories
      : [];

    for (const category of categoriesList) {
      accumulateTerm(
        categories,
        category,
        "categories",
        sectionId,
        isoDate,
        options?.taxonomySlug?.(category, "categories"),
      );
    }
    for (const tag of post.meta.tags ?? []) {
      accumulateTerm(
        tags,
        tag,
        "tags",
        sectionId,
        isoDate,
        options?.taxonomySlug?.(tag, "tags"),
      );
    }
    if (typeof post.meta.series === "string") {
      const seriesTitle = post.meta.series;
      // The catalog owns the stable series slug, matching getAllSeries so
      // ScopedSeriesExplorer/SeriesLanding join stats to entries by slug.
      const seriesSlug = options?.seriesSlug?.(seriesTitle);
      accumulateTerm(series, seriesTitle, "series", sectionId, isoDate, seriesSlug);
    }
  }

  return {
    categories: [...categories.values()],
    tags: [...tags.values()],
    series: [...series.values()],
  };
}

export function buildNowEntries(
  posts: readonly NowCandidate[],
  registry: readonly SectionDefinition[],
  cap: number,
  sectionOrder: readonly string[] = [],
): NowEntry[] {
  const registered = new Set(registry.map((section) => section.id));
  const sorted = posts
    .filter((post) => isSelected(post))
    .map((post) => ({
      post,
      sectionId: normalizeSectionSlug(post.section),
      isoDate: toIsoDate(post.meta.date),
    }))
    .filter((entry) => registered.has(entry.sectionId))
    .sort((a, b) => (b.isoDate ?? "").localeCompare(a.isoDate ?? ""));
  const normalizedOrder = sectionOrder
    .map(normalizeSectionSlug)
    .filter((sectionId, index, values) => values.indexOf(sectionId) === index);
  const representativeEntries = normalizedOrder
    .map((sectionId) => sorted.find((entry) => entry.sectionId === sectionId))
    .filter((entry): entry is (typeof sorted)[number] => entry !== undefined);
  const representativeHrefs = new Set(
    representativeEntries.map((entry) => entry.post.urlPath),
  );
  const selected =
    normalizedOrder.length === 0
      ? sorted
      : [
          ...representativeEntries,
          ...sorted.filter(
            (entry) => !representativeHrefs.has(entry.post.urlPath),
          ),
        ];

  return selected
    .slice(0, Math.max(0, cap))
    .map(({ post, sectionId, isoDate }) => ({
      sectionId,
      title: String(post.meta.title ?? ""),
      href: post.urlPath,
      date: isoDate ?? undefined,
      description:
        typeof post.meta.description === "string"
          ? post.meta.description.trim()
          : undefined,
    }));
}

export function selectFeaturedPost(
  posts: readonly Post[],
  pinnedUrlPath: string | undefined,
): Post | null {
  if (pinnedUrlPath === undefined) return null;
  const published = posts.filter((post) => isSelected(post));
  const pinned = published.find((post) => post.urlPath === pinnedUrlPath);
  if (!pinned) {
    throw new Error(
      `Featured post not found among published entries: ${pinnedUrlPath}`,
    );
  }
  return pinned;
}

export function getCategoryColorClass(sectionId: string): string {
  const normalized = normalizeSectionSlug(sectionId);
  switch (normalized) {
    case "dev":
    case "posts":
    case "blog":
      return "bg-[#3b82f6]";
    case "learning":
    case "til":
      return "bg-[#0ea5e9]";
    case "ai-ml":
    case "coding-test":
      return "bg-[#10b981]";
    case "growth":
      return "bg-[#f59e0b]";
    case "architecture":
      return "bg-[#8b5cf6]";
    case "project":
      return "bg-[#ef4444]";
    case "essay":
    default:
      return "bg-[#6b7280]";
  }
}
