// Public category/tag/series slug rules for new values.
// Pure module: safe for site and script callers. Existing valid slugs pass unchanged;
// display text never produces a hash or random suffix. Aliases are passed in by the
// caller (dictionary `slug_aliases`); this module reads no file.

// Reserved at the root route namespace. A taxonomy value lives below its own
// prefix, so /tags/search/ does not occupy /search/. `_next` is unreachable
// because `_` is a separator.
export const RESERVED_PUBLIC_SLUGS = new Set([
  "api",
  "media",
  "search",
  "feed",
  "sitemap",
  "robots",
  "index",
  "404",
  "entries",
  "collections",
  "pages",
  "categories",
  "tags",
  "series",
  "about",
  "en",
]);

export const MAX_PUBLIC_SLUG_LENGTH = 80;

export function isTaxonomyNamespace(value) {
  return value === "categories" || value === "tags" || value === "series";
}

function applyAliases(text, aliases) {
  let result = ` ${text} `;
  for (const [from, to] of aliases) {
    const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(`(?<=[\\s_/-])${escaped}(?=[\\s_/-])`, "gu"), to);
  }
  return result.trim();
}

/**
 * @param {unknown} input
 * @param {{ legacy?: boolean, aliases?: [string, string][], namespace?: "root" | "categories" | "tags" | "series" }} [options]
 */
export function normalizePublicSlug(
  input,
  { legacy = false, aliases = [], namespace = "root" } = {},
) {
  if (namespace !== "root" && !isTaxonomyNamespace(namespace)) {
    return { error: "unknown-namespace" };
  }
  const text = String(input ?? "")
    .normalize("NFKC")
    .trim()
    .toLowerCase();
  if (!text) return { diagnostic: "empty" };
  // Non-ASCII punctuation, symbols and spaces (for example `·` or `—`) are
  // separators; `+`, `#` and `&` keep their own rules.
  const separated = text.replace(/(?![+#&])[\p{P}\p{S}\p{Z}]/gu, (char) =>
    char.codePointAt(0) <= 0x7f ? char : " ",
  );
  const aliased = applyAliases(separated, aliases);
  // eslint-disable-next-line no-control-regex -- the ASCII boundary is the rule under test
  if (/[^\x00-\x7F]/u.test(aliased)) return { diagnostic: "alias-required" };
  if (/[+#]/u.test(aliased)) return { diagnostic: "unresolved-symbol" };
  const slug = aliased
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) return { diagnostic: "empty" };
  if (namespace === "root" && RESERVED_PUBLIC_SLUGS.has(slug)) return { error: "reserved" };
  if (slug.length > MAX_PUBLIC_SLUG_LENGTH && !legacy) return { error: "too-long" };
  return { slug };
}

/** Existing taxonomy routes retain their historical environment adapters.
 * New taxonomy values still use normalizePublicSlug's reviewed contract.
 * @param {string} input
 * @param {"build" | "runtime"} adapter
 */
export function legacyTaxonomySlug(input, adapter) {
  if (adapter !== "build" && adapter !== "runtime") {
    throw new TypeError("Unknown taxonomy slug adapter");
  }
  const normalized = input.trim();
  if (!normalized) return { slug: "" };
  const asciiSource = normalized
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  // eslint-disable-next-line no-control-regex -- existing ASCII route boundary
  const hasNonAsciiText = /[^\x00-\x7F]/.test(asciiSource);
  if (adapter === "runtime" && hasNonAsciiText) {
    const reviewed = normalizePublicSlug(normalized);
    return {
      diagnostic: "diagnostic" in reviewed ? reviewed.diagnostic : "alias-required",
      needsAlias: true,
    };
  }
  const slug = asciiSource
    .replace(/^\d{1,2}[\s.-]+/, "")
    .replace(/&/g, "and")
    .replace(adapter === "build" ? /[\s_]+/g : /[ _]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (adapter === "runtime") return slug ? { slug } : { diagnostic: "empty" };
  let hash = 2166136261;
  for (const char of normalized) {
    hash ^= char.codePointAt(0) || 0;
    hash = Math.imul(hash, 16777619);
  }
  const fallback = (hash >>> 0).toString(36);
  return {
    slug: hasNonAsciiText
      ? slug
        ? `${slug}-${fallback}`
        : `term-${fallback}`
      : slug || `term-${fallback}`,
  };
}

/** Route slug for a category, tag or series value, by normalizePublicSlug.
 * @param {string} value
 * @param {{ aliases?: [string, string][], namespace?: "root" | "categories" | "tags" | "series" }} [options]
 */
export function taxonomySlug(value, { aliases = [], namespace = "root" } = {}) {
  if (namespace !== "root" && !isTaxonomyNamespace(namespace)) {
    return { error: "unknown-namespace" };
  }
  return normalizePublicSlug(value, { aliases, namespace });
}

/** Values that share one slug; every such group is an error.
 * @param {string[]} values
 * @param {{ aliases?: [string, string][], namespace?: "root" | "categories" | "tags" | "series" }} [options]
 */
export function findSlugCollisions(values, { aliases = [], namespace = "root" } = {}) {
  if (namespace !== "root" && !isTaxonomyNamespace(namespace)) {
    throw new TypeError("Unknown public slug namespace");
  }
  const bySlug = new Map();
  for (const value of new Set(values.map((entry) => String(entry ?? "").trim()))) {
    if (!value) continue;
    const { slug } = taxonomySlug(value, { aliases, namespace });
    if (!slug) continue;
    if (!bySlug.has(slug)) bySlug.set(slug, []);
    bySlug.get(slug).push(value);
  }
  return [...bySlug]
    .filter(([, group]) => group.length > 1)
    .map(([slug, group]) => ({ code: "slug-collision", slug, severity: "error", values: group.sort() }))
    .sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}
