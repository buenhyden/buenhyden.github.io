export interface TaxonomyStaticItem {
  slug: string;
  count: number;
}

export type TaxonomySectionCounts = Record<string, Record<string, number>>;

interface LocalizedTaxonomyStaticParamsInput {
  language: string;
  taxonomy: "tags" | "categories";
  items: readonly TaxonomyStaticItem[];
  sectionCounts: TaxonomySectionCounts;
  pageSize: number;
}

function appendPagedRoute(
  params: { slug: string[] }[],
  segments: string[],
  count: number,
  pageSize: number,
): void {
  params.push({ slug: segments });
  if (pageSize < 1) return;

  const totalPages = Math.ceil(Math.max(0, count) / pageSize);
  for (let page = 2; page <= totalPages; page += 1) {
    params.push({ slug: [...segments, "page", String(page)] });
  }
}

/**
 * Static taxonomy pages keep one canonical result for terms that belong to a
 * single section. Section-specific variants are useful only when a term
 * actually crosses section boundaries; emitting both otherwise duplicates the
 * same bibliography and multiplies the export without adding a reading path.
 */
export function buildTaxonomyStaticParams(
  items: readonly TaxonomyStaticItem[],
  sectionCounts: TaxonomySectionCounts,
  pageSize: number,
): { slug: string[] }[] {
  const safePageSize =
    Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 0;
  const params: { slug: string[] }[] = [];

  for (const item of items) {
    appendPagedRoute(params, [item.slug], item.count, safePageSize);

    const sections = Object.entries(sectionCounts[item.slug] ?? {}).filter(
      ([, count]) => count > 0,
    );
    if (sections.length <= 1) continue;

    for (const [sectionSlug, count] of sections) {
      appendPagedRoute(params, [item.slug, sectionSlug], count, safePageSize);
    }
  }

  return params;
}

export function buildLocalizedTaxonomyStaticParams({
  language,
  taxonomy,
  items,
  sectionCounts,
  pageSize,
}: LocalizedTaxonomyStaticParamsInput): { lang: string; slug: string[] }[] {
  return buildTaxonomyStaticParams(items, sectionCounts, pageSize).map(
    ({ slug }) => ({
      lang: language,
      slug: [taxonomy, ...slug],
    }),
  );
}
