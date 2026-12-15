import {
  topicAreaCategories,
  loadClassificationDictionary,
} from "../../../scripts/lib/content/classification-dictionary.mjs";
import {
  isNodeSelected,
  resolveEditorialProfile,
} from "../../../scripts/lib/content/content-selection.mjs";
import { isDateBucketSection } from "../../../scripts/build/discovery-index-policy.mjs";
import routeMap from "@/generated/route-map.json";
import { loadSiteConfig } from "@/lib/config/site-config-loader";

type Node = {
  routePath: string;
  segments: string[];
  lang: string;
  kind: string;
  sourcePath?: string;
  bundleDir?: string;
  isAlias?: boolean;
  meta?: Readonly<Record<string, unknown>>;
};
type Options = {
  defaultLanguage: string;
  supportedLanguages: readonly string[];
  profile: "development" | "production";
  areaSlugs: readonly string[];
};

// Locale twins share one source identity: the folder for `_index`/`index`
// documents, the folder plus name for a `{name}` page beside an `_index`.
function sourceIdentity(node: Node): string | undefined {
  return (
    node.sourcePath
      ?.replace(/(?:\.[a-z]{2})?\.md$/, "")
      .replace(/\/_?index$/, "") || node.bundleDir
  );
}

/** Only real translations of the same authored bundle are metadata alternates. */
export function resolveRouteAlternates(
  canonical: string,
  nodes: readonly Node[],
  options: Options,
): { canonical: string; languages?: Record<string, string> } {
  const fallback = { canonical };
  const supported = new Set(options.supportedLanguages);
  const rootPaths = [
    "/",
    "/search/",
    "/posts/",
    "/blog/",
    "/til/",
    "/about/",
    "/series/",
    "/tags/",
    "/categories/",
    ...options.areaSlugs.map((slug) => `/posts/areas/${slug}/`),
  ];
  for (const root of rootPaths) {
    const languages = Object.fromEntries(
      options.supportedLanguages.map((language) => [
        language,
        language === options.defaultLanguage
          ? root
          : root === "/"
            ? `/${language}/`
            : `/${language}${root}`,
      ]),
    );
    if (Object.values(languages).includes(canonical))
      return { canonical, languages };
  }
  const selected = nodes.filter(
    (node) =>
      !node.isAlias &&
      !isDateBucketSection(node) &&
      supported.has(node.lang) &&
      isNodeSelected(node, options.profile),
  );
  const matching = selected.filter((node) => node.routePath === canonical);
  if (matching.length > 1) throw new TypeError("Duplicate canonical route");
  const current = matching[0];
  if (!current) return fallback;
  const identity = sourceIdentity(current);
  if (!identity) return fallback;
  const group = selected.filter(
    (node) =>
      node.segments[0] === current.segments[0] &&
      sourceIdentity(node) === identity,
  );
  const languages: Record<string, string> = Object.create(null);
  for (const node of group) {
    if (Object.hasOwn(languages, node.lang))
      throw new TypeError("Duplicate locale for source identity");
    languages[node.lang] = node.routePath;
  }
  return Object.keys(languages).length > 1
    ? { canonical, languages }
    : fallback;
}

let cachedAreaSlugs: string[] | undefined;

export function getRouteAlternates(canonical: string) {
  const config = loadSiteConfig();
  const areaSlugs: string[] =
    cachedAreaSlugs ?? topicAreaCategories(loadClassificationDictionary());
  cachedAreaSlugs = areaSlugs;
  return resolveRouteAlternates(canonical, Object.values(routeMap) as Node[], {
    defaultLanguage: config.params.defaultLanguageCode,
    supportedLanguages: config.params.supportedLanguages,
    profile: resolveEditorialProfile(process.env),
    areaSlugs,
  });
}
