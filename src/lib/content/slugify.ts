import { isTaxonomyNamespace, normalizePublicSlug } from "../../../scripts/lib/content/public-slug.mjs";

/**
 * Shared Slugification Logic
 * Ensures consistency between Indexer (Path Generation) and Client (Path Resolution).
 */
export function slugify(input: string): string {
  if (typeof input !== "string" || input.length === 0) return "";

  // A non-ASCII letter or digit (for example Hangul) would be dropped silently below;
  // that loses meaning, so the author must supply a reviewed ASCII slug instead.
  if (/(?!\p{ASCII})[\p{L}\p{N}]/u.test(input)) {
    throw new Error(
      `Slug input "${input}" contains non-ASCII letters that would be dropped. Provide a 'slug' or 'url' in frontmatter, or a reviewed alias.`,
    );
  }

  const result = input
    .toLowerCase()
    .replace(/^\d{1,2}[\s.-]+/, "") // Remove prefix numbers like '01.'
    .replace(/&/g, "and")
    .replace(/[ _]+/g, "-") // space/_ -> -
    .replace(/[^a-z0-9-]/g, "") // Lowercase slug: only a-z0-9-
    .replace(/-{2,}/g, "-") // Collapse -
    .trim()
    .replace(/^-+|-+$/g, ""); // Trim -

  if (result.length === 0) {
    throw new Error(
      `Invalid slug generated from "${input}". Slugs must contain English [a-z0-9-] characters. Provide a 'slug' or 'url' in frontmatter.`,
    );
  }

  return result;
}

export function normalizeSectionSlug(input: string): string {
  return slugify(input);
}

export type TaxonomyNamespace = Exclude<
  NonNullable<Parameters<typeof normalizePublicSlug>[1]>["namespace"],
  "root" | undefined
>;

export type TaxonomySlugOptions = {
  namespace: TaxonomyNamespace;
  aliases?: [string, string][];
};

/**
 * Route slug for a category, tag or series value. The pure public normalizer
 * accepts only caller-supplied current aliases and fails on unresolved values.
 * This module stays fs-free so client components can import it.
 */
export function normalizeTaxonomySlug(
  input: string,
  options: TaxonomySlugOptions,
): string {
  if (!isTaxonomyNamespace(options?.namespace))
    throw new TypeError("Unknown taxonomy namespace.");
  if (typeof input !== "string")
    throw new TypeError("Taxonomy value must be a string.");
  const normalized = input.trim();
  if (!normalized) return "";
  const result = normalizePublicSlug(normalized, {
    namespace: options.namespace,
    aliases: options.aliases ?? [],
  });
  if (typeof result.slug !== "string")
    throw new TypeError(
      `Taxonomy value "${normalized}" needs a reviewed ASCII alias: ${result.diagnostic ?? result.error}`,
    );
  return result.slug;
}

/**
 * Standardizes relative path joins.
 */
export function joinPathSegments(...segments: string[]): string {
  return segments
    .filter(Boolean)
    .flatMap((s: string) => s.split("/"))
    .filter(Boolean)
    .join("/");
}
