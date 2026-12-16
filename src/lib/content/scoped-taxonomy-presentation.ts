import { normalizeSectionSlug } from "./slugify";

export interface SectionDefinition {
  id: string;
  route: string;
}

export interface ScopedTermStat {
  term: string;
  slug: string;
  total: number;
  bySection: Record<string, number>;
  lastUpdated: string;
}

export interface ScopedTaxonomyIndex {
  categories: ScopedTermStat[];
  tags: ScopedTermStat[];
  series: ScopedTermStat[];
}

export type TaxonomyScope = "all" | (string & {});
export type TaxonomySort = "updated" | "count" | "name";

const TAXONOMY_SORTS: readonly TaxonomySort[] = ["updated", "count", "name"];
const nameCollator = new Intl.Collator("en");

export function resolveSectionRegistry(sectionIds: readonly string[]): SectionDefinition[] {
  const seen = new Set<string>();
  const registry: SectionDefinition[] = [];
  for (const raw of sectionIds) {
    if (typeof raw !== "string") continue;
    const id = normalizeSectionSlug(raw.trim());
    if (!id || seen.has(id)) continue;
    seen.add(id);
    registry.push({ id, route: `/${id}` });
  }
  return registry;
}

export function sortTermStats(stats: readonly ScopedTermStat[], sort: TaxonomySort): ScopedTermStat[] {
  const copy = [...stats];
  switch (sort) {
    case "count":
      return copy.sort((a, b) => b.total - a.total || nameCollator.compare(a.term, b.term));
    case "name":
      return copy.sort((a, b) => nameCollator.compare(a.term, b.term));
    case "updated":
      return copy.sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated) || nameCollator.compare(a.term, b.term));
  }
}

const SECTION_LABEL_ACRONYMS = new Set(["til"]);

export function formatSectionLabel(sectionId: string): string {
  return sectionId.split("-").filter(Boolean).map((part) =>
    SECTION_LABEL_ACRONYMS.has(part) ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1),
  ).join(" ");
}

const SECTION_LABELS: Record<string, { ko: string; en: string }> = {
  posts: { ko: "기술 노트", en: "Technical notes" },
  blog: { ko: "에세이와 기록", en: "Blog" },
  til: { ko: "TIL", en: "TIL" },
};

export function resolveSectionLabel(sectionId: string, language: "ko" | "en"): string {
  const slug = normalizeSectionSlug(sectionId);
  return SECTION_LABELS[slug]?.[language] ?? formatSectionLabel(slug);
}

export function filterStatsByScope(stats: readonly ScopedTermStat[], scope: TaxonomyScope): ScopedTermStat[] {
  if (scope === "all") return [...stats];
  const result: ScopedTermStat[] = [];
  for (const stat of stats) {
    const scopedCount = stat.bySection[scope];
    if (!scopedCount) continue;
    result.push({ ...stat, total: scopedCount });
  }
  return result;
}

export function normalizeTaxonomyParams(
  params: { scope?: string; sort?: string },
  registry: readonly SectionDefinition[],
): { scope: TaxonomyScope; sort: TaxonomySort } {
  const registered = new Set(registry.map((section) => section.id));
  const scope = params.scope && registered.has(params.scope) ? params.scope : "all";
  const sort = TAXONOMY_SORTS.includes(params.sort as TaxonomySort) ? (params.sort as TaxonomySort) : "updated";
  return { scope, sort };
}
