import type { LanguageCode } from "@/lib/config/site-config";
import { isDateBucketSection } from "../../../scripts/build/discovery-index-policy.mjs";
import { isNodeSelected } from "../../../scripts/lib/content/content-selection.mjs";
import { sectionFallbackHref, type LocalizedRouteAvailability, type LocalizedRouteAvailabilityEntry } from "./localized-route-target.ts";
export { resolveLocalizedRouteTarget, type LocalizedRouteAvailability, type LocalizedRouteAvailabilityEntry, type LocalizedRouteTarget } from "./localized-route-target.ts";

interface AvailabilityRouteNode {
  routePath: string;
  segments: string[];
  kind?: string;
  lang: string;
  meta?: Readonly<Record<string, unknown>>;
  sourcePath?: string;
  bundleDir?: string;
  isAlias?: boolean;
}

function routeIdentity(segments: readonly string[]): string {
  return segments.filter(Boolean).join("/") || "$root";
}

function sourceIdentity(node: AvailabilityRouteNode): string {
  if (node.segments[0] !== "posts" || node.segments.length === 1) {
    return routeIdentity(node.segments);
  }
  const source = node.bundleDir || node.sourcePath?.replace(/\/(?:_?index)(?:\.[a-z]{2})?\.md$/, "");
  return source ? `posts:source:${source}` : routeIdentity(node.segments);
}

export function buildLocalizedRouteAvailability(
  routeMap: Record<string, AvailabilityRouteNode>,
  {
    defaultLanguage,
    supportedLanguages,
    profile,
    areaSlugs = [],
  }: {
    defaultLanguage: LanguageCode;
    supportedLanguages: readonly LanguageCode[];
    areaSlugs?: readonly string[];
    profile: "development" | "production";
  },
): LocalizedRouteAvailability {
  const supported = new Set<string>(supportedLanguages);
  const groups: Record<string, LocalizedRouteAvailabilityEntry> = {};
  const appRoutes = [
    [], ["search"], ["series"], ["tags"], ["categories"],
    ...areaSlugs.map((slug) => ["posts", "areas", slug]),
  ];
  for (const segments of appRoutes) {
    groups[routeIdentity(segments)] = {
      section: segments[0] ?? "",
      locales: Object.fromEntries(
        supportedLanguages.map((language) => [
          language,
          sectionFallbackHref(segments.join("/"), language, defaultLanguage),
        ]),
      ) as Partial<Record<LanguageCode, string>>,
    };
  }

  for (const node of Object.values(routeMap).sort((left, right) =>
    left.routePath.localeCompare(right.routePath, "en"),
  )) {
    if (
      node.isAlias === true ||
      isDateBucketSection(node) ||
      !supported.has(node.lang) ||
      !isNodeSelected(node, profile)
    ) {
      continue;
    }

    const identity = sourceIdentity(node);
    const section = node.segments[0] ?? "";
    const existing = groups[identity] ?? { section, locales: {} };
    existing.locales[node.lang as LanguageCode] = node.routePath;
    groups[identity] = existing;
  }

  return {
    schemaVersion: 1,
    defaultLanguage,
    routes: Object.fromEntries(Object.values(groups).map((entry) => [
      entry.locales[defaultLanguage] ?? Object.values(entry.locales)[0]!, entry,
    ])),
  };
}
