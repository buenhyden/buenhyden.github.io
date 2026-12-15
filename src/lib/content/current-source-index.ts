// Build/server lookup over validated, profile-selected nodes. No source reads.
import type { RouteNode } from "../posts.ts";

export interface CurrentSourceIndex {
  readonly locators: ReadonlyMap<string, RouteNode>;
  readonly files: ReadonlyMap<string, RouteNode>;
}

function hasControlCharacter(value: string): boolean {
  return Array.from(value).some(
    (character) =>
      character.charCodeAt(0) <= 32 || character.charCodeAt(0) === 127,
  );
}

function decodePath(value: string): string {
  if (
    typeof value !== "string" ||
    hasControlCharacter(value) ||
    /[\\?#]/.test(value)
  ) {
    throw new TypeError("Invalid current source locator path");
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    throw new TypeError("Malformed current source locator encoding");
  }
  if (
    hasControlCharacter(decoded) ||
    /[\\?#]/.test(decoded) ||
    /%2f|%5c|%2e/i.test(value) ||
    /%(?:25)*(?:2e|2f|5c)/i.test(decoded)
  ) {
    throw new TypeError("Unsafe current source locator path");
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(decoded) || decoded.startsWith("//")) {
    throw new TypeError("Current source locator must be a local path");
  }
  return decoded;
}

function fileIdentity(value: string): string {
  const normalized = value.replace(/\\/g, "/");
  if (
    !normalized ||
    normalized.startsWith("/") ||
    /^[a-z]:/i.test(normalized) ||
    normalized.split("/").some((part) => !part || part === "." || part === "..")
  ) {
    throw new TypeError("Source file path must be contained");
  }
  return normalized;
}

function routeIdentity(
  value: string,
  language: string,
): { key: string; lang: string } {
  return decodedRouteIdentity(decodePath(value), language);
}

function decodedRouteIdentity(
  decoded: string,
  language: string,
): { key: string; lang: string } {
  if (
    !decoded.startsWith("/") ||
    decoded.split("/").some((part) => part === "." || part === "..") ||
    decoded.includes("//")
  ) {
    throw new TypeError("Invalid current url path");
  }
  const parts = decoded.split("/").filter(Boolean);
  const prefix = parts[0];
  const lang = prefix === "en" || prefix === "ko" ? parts.shift()! : language;
  if (lang !== "ko" && lang !== "en")
    throw new TypeError("Unsupported source locale");
  return { key: `${lang}:/${parts.join("/")}${parts.length ? "/" : ""}`, lang };
}

function addCandidate(
  map: Map<string, RouteNode>,
  key: string,
  node: RouteNode,
): void {
  const existing = map.get(key);
  if (
    existing &&
    fileIdentity(existing.sourcePath) !== fileIdentity(node.sourcePath)
  ) {
    throw new TypeError("Ambiguous current source locator collision");
  }
  map.set(key, node);
}

export function buildCurrentSourceIndex(
  nodes: readonly RouteNode[],
): CurrentSourceIndex {
  const locators = new Map<string, RouteNode>();
  const files = new Map<string, RouteNode>();
  for (const node of nodes) {
    if (node.isAlias) continue;
    if (node.lang !== "ko" && node.lang !== "en")
      throw new TypeError("Unsupported source locale");
    addCandidate(files, fileIdentity(node.sourcePath), node);
    for (const value of [node.routePath, node.meta.url]) {
      if (value === undefined) continue;
      if (typeof value !== "string") throw new TypeError("Invalid current url");
      const route = routeIdentity(value, node.lang);
      if (route.lang !== node.lang)
        throw new TypeError("Current url locale mismatch");
      addCandidate(locators, route.key, node);
    }
  }
  return { locators, files };
}

function relativePath(base: string[], value: string): string | null {
  const parts = [...base];
  for (const part of value.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(part);
  }
  return parts.join("/");
}

export function resolveCurrentSourceLocator(
  index: CurrentSourceIndex,
  locator: string,
  fromSource: Pick<RouteNode, "lang" | "routePath" | "sourcePath">,
): RouteNode | null {
  const decoded = decodePath(locator);
  const absolute = decoded.startsWith("/");
  const candidates = new Map<string, RouteNode>();
  if (!absolute) {
    const file = relativePath(
      fileIdentity(fromSource.sourcePath).split("/").slice(0, -1),
      decoded,
    );
    if (file === null) throw new TypeError("Source path escapes content root");
    const fileNode = index.files.get(file);
    if (fileNode && fileNode.lang === fromSource.lang)
      candidates.set(fileIdentity(fileNode.sourcePath), fileNode);
  }
  const relativeRoute = absolute
    ? null
    : relativePath(fromSource.routePath.split("/").filter(Boolean), decoded);
  const route = absolute
    ? decodedRouteIdentity(decoded, "ko")
    : relativeRoute === null
      ? null
      : decodedRouteIdentity(`/${relativeRoute}/`, fromSource.lang);
  const routeNode = route ? index.locators.get(route.key) : undefined;
  if (routeNode) candidates.set(fileIdentity(routeNode.sourcePath), routeNode);
  if (candidates.size > 1)
    throw new TypeError("Ambiguous current source locator collision");
  return candidates.values().next().value ?? null;
}
