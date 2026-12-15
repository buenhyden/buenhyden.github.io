import { isNodeSelected } from "../lib/content/content-selection.mjs";

/**
 * @typedef {object} DiscoverableRouteNode
 * @property {string} kind
 * @property {string} routePath
 * @property {string[]} segments
 * @property {string} lang
 * @property {boolean} isBranch
 * @property {boolean} [isAlias]
 * @property {{draft?: boolean}} [meta]
 */

/** @param {{kind?: string, segments?: string[]}} node */
export function isDateBucketSection(node) {
  const segments = Array.isArray(node.segments) ? node.segments : [];
  const descendants = segments.slice(1);

  return (
    node.kind === "section" &&
    descendants.length > 0 &&
    descendants.every((segment) => /^\d{1,4}$/.test(segment))
  );
}

/** @param {DiscoverableRouteNode} node */
function isListableContentNode(node) {
  if (node.kind === "page") return true;
  if (node.kind !== "section") return false;
  if (isDateBucketSection(node)) return false;

  const segments = Array.isArray(node.segments) ? node.segments : [];
  return !node.isBranch || segments.length > 1;
}

/**
 * @param {Record<string, DiscoverableRouteNode>} routeMap
 * @param {{profile?: "development" | "production", excludedSections?: string[]}} [options]
 */
export function selectDiscoverableNodes(routeMap, options = {}) {
  const { profile, excludedSections = [] } = options;
  const excluded = new Set(excludedSections);

  return Object.values(routeMap).filter((node) => {
    if (!node || typeof node !== "object") return false;
    if (node.isAlias) return false;
    if (!isListableContentNode(node)) return false;
    if (!isNodeSelected(node, profile)) return false;

    const section = Array.isArray(node.segments) ? node.segments[0] : undefined;
    return !section || !excluded.has(section);
  });
}
