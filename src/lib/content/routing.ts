import routeMapData from "@/generated/route-map.json";
import { loadSiteConfig } from "../config/site-config-loader";
import type { LanguageCode } from "../config/site-config";
import { type RouteMap, type RouteNode } from "../indexer";
import { isSelected } from "./editorial-selection";
import { normalizeContentForm } from "./editorial-form";

export function assertRouteMapForms(map: RouteMap): RouteMap {
  for (const node of Object.values(map)) {
    const kind = node.meta?.content_kind;
    const subkind = node.meta?.content_subkind;
    if (
      typeof kind === "string" &&
      typeof subkind === "string" &&
      !normalizeContentForm(kind, subkind)
    ) {
      throw new TypeError(
        `Route map form is not registered: ${node.sourcePath} ${kind}/${subkind}`,
      );
    }
  }
  return map;
}

// The JSON cast stays, but an unregistered form fails loudly.
const routeMap = assertRouteMapForms(routeMapData as unknown as RouteMap);
const siteConfig = loadSiteConfig();
const defaultLanguageCode = siteConfig.params.defaultLanguageCode;
const supportedLanguageCodes = siteConfig.params.supportedLanguages;

function isLanguageCode(value: string | undefined): value is LanguageCode {
  return Boolean(
    value && supportedLanguageCodes.includes(value as LanguageCode),
  );
}

export function getRouteMap(): RouteMap {
  return routeMap;
}

export function getRoutesBySection(section: string): RouteNode[] {
  return Object.values(routeMap).filter(
    (node: RouteNode) => node.segments[0] === section,
  );
}

export function getAllRoutePaths(): string[][] {
  return Object.values(routeMap).filter((node) => !node.isAlias).map((node: RouteNode) => {
    if (node.lang !== defaultLanguageCode) {
      return [node.lang, ...node.segments];
    }
    return node.segments;
  });
}

export function getGeneratedRouteHref(
  routePath: string,
): string | undefined {
  const normalized = `/${routePath
    .split("/")
    .filter(Boolean)
    .join("/")}/`.replace(/^\/\/$/, "/");
  const node = routeMap[normalized];
  if (!node || node.isAlias) return undefined;
  if (!isSelected(node)) return undefined;
  return node.routePath;
}

/**
 * Date-bucket branch routes such as /til/2026/ are storage structure, not
 * reader destinations. No page is emitted for them, so they must never be
 * routed to or listed as reader-facing entries.
 */
export function isDateBucketSection(node: {
  kind: string;
  segments: string[];
}): boolean {
  const rest = node.segments.slice(1);
  return (
    node.kind === "section" &&
    rest.length > 0 &&
    rest.every((segment) => /^\d{1,4}$/.test(segment))
  );
}

export function getStaticParamsByAttribute(
  attribute: "about" | "documentation" | "blog" | "knowledge" | "posts",
): { slug: string[] }[] {
  return (
    Object.values(routeMap)
      .filter((node: RouteNode) => {
        // Map attribute to internal section slug
        if (attribute === "about" && node.segments[0] === "about") return true;
        if (attribute === "blog" && node.segments[0] === "blog") return true;
        if (attribute === "posts" && node.segments[0] === "posts") return true;
        if (attribute === "knowledge" && node.segments[0] === "til")
          return true;
        return false;
      })
      .filter((node: RouteNode) => isSelected(node))
      .filter((node: RouteNode) => !node.isAlias)
      .filter((node: RouteNode) => node.lang === defaultLanguageCode)
      // Date-bucket branch routes (/til/2026/) are
      // storage structure, not reader destinations; do not emit pages for them.
      .filter((node: RouteNode) => {
        if (attribute !== "knowledge") return true;
        return !isDateBucketSection(node);
      })
      .map((node: RouteNode) => ({ slug: node.segments.slice(1) }))
  );
}

export function getNodeBySegments(segments: string[]) {
  const first = segments[0];
  const isLangFirst = isLanguageCode(first);

  const lang = isLangFirst ? first : defaultLanguageCode;
  const actualSlugSegments = isLangFirst ? segments.slice(1) : segments;

  return Object.values(routeMap).find((node: RouteNode) => {
    if (node.isAlias) return false;
    if (node.lang !== lang) return false;
    const nodeSubSegments = node.segments;
    return (
      nodeSubSegments.length === actualSlugSegments.length &&
      nodeSubSegments.every(
        (s: string, i: number) => s === actualSlugSegments[i],
      )
    );
  });
}
