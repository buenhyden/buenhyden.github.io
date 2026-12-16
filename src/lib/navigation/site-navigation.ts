import type {
  LanguageCode,
  MenuItem,
  SiteProfile,
} from "@/lib/config/site-config";

/** The blog's primary destinations, in their default order. */
export const BLOG_PRIMARY_IDENTIFIERS = [
  "posts",
  "blog",
  "til",
  "search",
  "about",
] as const;

function menuIdentifier(item: MenuItem) {
  return item.identifier || item.url.split("/").filter(Boolean).at(-1) || "";
}

/**
 * The items the header and mobile menu show. The blog keeps its five
 * destinations and always offers search; the business site shows its own menu
 * as configured, because it has no search page to link to.
 */
export function primaryNavigationItems(
  items: readonly MenuItem[],
  site: SiteProfile,
  searchItem: MenuItem,
): MenuItem[] {
  if (site === "business") {
    return [...items].sort((a, b) => (a.weight ?? 0) - (b.weight ?? 0));
  }
  const order: readonly string[] = BLOG_PRIMARY_IDENTIFIERS;
  const primary = items.filter((item) => order.includes(menuIdentifier(item)));
  if (!primary.some((item) => menuIdentifier(item) === "search")) {
    primary.push(searchItem);
  }
  const fallbackWeight = (item: MenuItem) =>
    item.weight ?? (order.indexOf(menuIdentifier(item)) + 1) * 10;
  return primary.sort((a, b) => fallbackWeight(a) - fallbackWeight(b));
}

/** Whether this site has the search page the header shortcut opens. */
export function siteHasSearch(site: SiteProfile) {
  return site === "blog";
}

/**
 * The other site's address in the reader's language: the configured root for
 * the default language, and its `/<language>/` home otherwise.
 */
export function crossSiteHref(
  cross: MenuItem,
  language: LanguageCode,
  defaultLanguage: LanguageCode,
) {
  if (language === defaultLanguage) return cross.url;
  const root = cross.url.endsWith("/") ? cross.url : `${cross.url}/`;
  return `${root}${language}/`;
}
