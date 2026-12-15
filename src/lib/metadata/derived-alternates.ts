import path from "node:path";
import type { LanguageCode } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { resolveSeries } from "@/lib/content/series-catalog";
import { buildTaxonomyStaticParams } from "@/lib/content/taxonomy-static-params";
import {
  buildTaxonomySectionCounts,
  filterPostsBySection,
  getAllContentPosts,
  getAllSeries,
  getAllTaxonomies,
  getPostsByTaxonomy,
  paginatePosts,
} from "@/lib/posts";

type Evidence = {
  href: string;
  identities: string[];
  pageIdentities: string[];
  valid: boolean;
};

/** Compare ordered source identities, never just translated labels or slugs. */
export function matchedDerivedAlternates(
  canonical: string,
  currentLanguage: string,
  evidence: Readonly<Record<string, Evidence>>,
): { canonical: string; languages?: Record<string, string> } {
  const current = evidence[currentLanguage];
  if (
    !current?.valid ||
    current.href !== canonical ||
    !current.identities.length
  )
    return { canonical };
  const same = (a: string[], b: string[]) =>
    a.length === b.length && a.every((value, index) => value === b[index]);
  const languages = Object.fromEntries(
    Object.entries(evidence)
      .filter(
        ([, candidate]) =>
          candidate.valid &&
          same(current.identities, candidate.identities) &&
          same(current.pageIdentities, candidate.pageIdentities),
      )
      .map(([language, candidate]) => [language, candidate.href]),
  );
  return Object.keys(languages).length > 1
    ? { canonical, languages }
    : { canonical };
}

type Selection = { term: string; section: string | null; page: number };
const identity = (post: { sourcePath: string }) =>
  path.dirname(post.sourcePath);
const prefix = (lang: string, defaultLanguage: string) =>
  lang === defaultLanguage ? "" : `/${lang}`;
const selectionSegments = (selection: Selection) => [
  selection.term,
  ...(selection.section ? [selection.section] : []),
  ...(selection.page > 1 ? ["page", String(selection.page)] : []),
];

export async function getTaxonomyAlternates(
  canonical: string,
  currentLanguage: LanguageCode,
  taxonomy: "tags" | "categories",
  selection: Selection,
) {
  const config = loadSiteConfig();
  const pageSize = config.paginate || 10;
  const segments = selectionSegments(selection);
  const entries = await Promise.all(
    config.params.supportedLanguages.map(async (lang) => {
      const posts = await getAllContentPosts({ lang });
      const allItems = await getAllTaxonomies(taxonomy, { lang });
      const items =
        taxonomy === "tags"
          ? allItems.filter((item) => item.count >= 2)
          : allItems;
      const params = buildTaxonomyStaticParams(
        items,
        buildTaxonomySectionCounts(posts, taxonomy),
        pageSize,
      );
      const exists = params.some(
        ({ slug }) =>
          slug.length === segments.length &&
          slug.every((part, index) => part === segments[index]),
      );
      const chosen = filterPostsBySection(
        await getPostsByTaxonomy(taxonomy, selection.term, { lang }),
        selection.section,
      );
      const paged = paginatePosts(chosen, selection.page, pageSize);
      const ids = chosen.map(identity);
      return [
        lang,
        {
          href: `${prefix(lang, config.params.defaultLanguageCode)}/${taxonomy}/${segments.join("/")}/`,
          identities: ids,
          pageIdentities: paged.items.map(identity),
          valid:
            exists &&
            chosen.every((post) => post.lang === lang) &&
            new Set(ids).size === ids.length,
        },
      ] as const;
    }),
  );
  return matchedDerivedAlternates(
    canonical,
    currentLanguage,
    Object.fromEntries(entries),
  );
}

export async function getSeriesAlternates(
  canonical: string,
  currentLanguage: LanguageCode,
  slug: string,
) {
  const config = loadSiteConfig();
  const entries = await Promise.all(
    config.params.supportedLanguages.map(async (lang) => {
      const item = (await getAllSeries({ lang })).find(
        (candidate) => candidate.slug === slug,
      );
      const record = item && resolveSeries(item.title);
      const ids = item?.posts.map(identity) ?? [];
      return [
        lang,
        {
          href: `${prefix(lang, config.params.defaultLanguageCode)}/series/${slug}/`,
          identities: record ? [record.id, ...ids] : [],
          pageIdentities: ids,
          valid:
            !!record &&
            record.slug === slug &&
            !!item &&
            item.posts.every((post) => post.lang === lang) &&
            new Set(ids).size === ids.length,
        },
      ] as const;
    }),
  );
  return matchedDerivedAlternates(
    canonical,
    currentLanguage,
    Object.fromEntries(entries),
  );
}
