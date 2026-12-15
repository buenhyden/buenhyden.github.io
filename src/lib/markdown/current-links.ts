import { createHash } from "node:crypto";
import type { Root } from "hast";
import { visit } from "unist-util-visit";
import {
  resolveCurrentSourceLocator,
  type CurrentSourceIndex,
} from "../content/current-source-index";
import type { RouteNode } from "../posts";

declare module "hast" {
  interface ElementData {
    /** Set only after the contained attachment resolver has inspected a file. */
    resolvedAssetHref?: string;
  }
}

export interface CurrentLinkContext {
  readonly index: CurrentSourceIndex;
  readonly source: Pick<RouteNode, "lang" | "routePath" | "sourcePath">;
  readonly canonicalRoutePath: string;
  readonly siteOrigins: ReadonlySet<string>;
  readonly targets: ReadonlyMap<string, ReadonlySet<string>>;
}

export interface CurrentLinkDiagnostic {
  readonly reason: "target" | "anchor";
  readonly occurrenceCount: number;
  readonly firstTargetSha256: string;
}

type LinkResult =
  | { kind: "internal"; href: string }
  | { kind: "external"; href: string }
  | { kind: "unavailable"; reason: "target" | "anchor" };

const PRIVATE =
  /(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets)[\\/]/i;
function hasControl(value: string): boolean {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function inspect(target: string): void {
  if (!target || hasControl(target) || /%(?![a-f\d]{2})/i.test(target))
    throw new TypeError("Invalid authored link target");
  try {
    decodeURIComponent(target);
  } catch {
    throw new TypeError("Malformed authored link encoding");
  }
  let decoded = target;
  for (let pass = 0; pass < 8; pass++) {
    if (hasControl(decoded) || PRIVATE.test(decoded))
      throw new TypeError("Unsafe authored link target");
    if (!/%[a-f\d]{2}/i.test(decoded)) return;
    const next = decoded.replace(/%([a-f\d]{2})/gi, (_match, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
    if (next === decoded) return;
    decoded = next;
  }
  throw new TypeError("Excessively encoded authored link target");
}

function splitTarget(target: string): {
  path: string;
  query: string;
  fragment: string;
} {
  const hashAt = target.indexOf("#");
  const beforeHash = hashAt < 0 ? target : target.slice(0, hashAt);
  const fragment = hashAt < 0 ? "" : target.slice(hashAt + 1);
  const queryAt = beforeHash.indexOf("?");
  return {
    path: queryAt < 0 ? beforeHash : beforeHash.slice(0, queryAt),
    query: queryAt < 0 ? "" : beforeHash.slice(queryAt),
    fragment,
  };
}

function canonicalPath(path: string): string {
  const decoded = decodeURIComponent(path);
  if (
    !decoded.startsWith("/") ||
    decoded.includes("//") ||
    decoded.includes("\\") ||
    decoded.split("/").some((part) => part === "." || part === "..")
  )
    throw new TypeError("Unsafe authored route path");
  return decoded.endsWith("/") ? decoded : decoded + "/";
}

export function resolveAuthoredLink(
  target: string,
  context: CurrentLinkContext,
): LinkResult {
  inspect(target);
  let local = target;
  if (target.startsWith("//")) local = "https:" + target;
  if (/^[a-z][a-z\d+.-]*:/i.test(local)) {
    if (!/^(https?:|mailto:|tel:)/i.test(local))
      throw new TypeError("Unsupported authored link scheme");
    if (!/^https?:/i.test(local)) return { kind: "external", href: local };
    if (!/^https?:\/\//i.test(local) || local.split(/[?#]/u)[0].includes("\\"))
      throw new TypeError("Malformed authored link URL");
    let url: URL;
    try {
      url = new URL(local);
    } catch {
      throw new TypeError("Malformed authored link URL");
    }
    if (url.username || url.password)
      throw new TypeError("Authored link credentials are forbidden");
    if (!context.siteOrigins.has(url.origin))
      return { kind: "external", href: local };
    // URL normalizes dot segments, so validate the original path first.
    const rawPath = local.replace(/^https?:\/\/[^/?#]+/i, "").split(/[?#]/u)[0];
    canonicalPath(rawPath || "/");
    local = url.pathname + url.search + url.hash;
  } else if (/^[a-z]:/i.test(local)) {
    throw new TypeError("Unsupported authored link scheme");
  }

  const { path: encodedPath, query, fragment } = splitTarget(local);
  if (decodeURIComponent(encodedPath).includes(":"))
    throw new TypeError("Unsafe local link path.");
  // Normalize only the document extension; encoded path traversal stays guarded.
  const path = encodedPath.replace(
    /(?:\.|%2e)(?:m|%6d)(?:d|%64)$/iu,
    (extension) => decodeURIComponent(extension),
  );
  const direct = path
    ? path.startsWith("/")
      ? canonicalPath(path)
      : null
    : context.canonicalRoutePath;
  let located: RouteNode | null = null;
  if (path) {
    located = resolveCurrentSourceLocator(context.index, path, context.source);
    if (
      direct &&
      located &&
      direct !== located.routePath &&
      context.targets.has(direct)
    )
      throw new TypeError("Ambiguous authored link target");
  }
  const canonical =
    located?.routePath ??
    (direct && context.targets.has(direct) ? direct : null);
  if (!canonical || !context.targets.has(canonical))
    return { kind: "unavailable", reason: "target" };
  if (fragment) {
    const decoded = decodeURIComponent(fragment);
    if (!context.targets.get(canonical)?.has(decoded))
      return { kind: "unavailable", reason: "anchor" };
  }
  return {
    kind: "internal",
    href: canonical + query + (fragment ? "#" + fragment : ""),
  };
}

export function adaptCurrentLinks(
  tree: Root,
  context: CurrentLinkContext | undefined,
  lang: "ko" | "en",
  siteOrigins: ReadonlySet<string> = new Set(),
): { tree: Root; diagnostics: readonly CurrentLinkDiagnostic[] } {
  const clone = structuredClone(tree);
  const grouped = new Map<
    "target" | "anchor",
    { count: number; first: string }
  >();
  visit(clone, "element", (node, index, parent) => {
    if (node.tagName !== "a") return;
    let href = String(node.properties?.href ?? "");
    if (href.startsWith("//")) {
      href = "https:" + href;
      node.properties.href = href;
    }
    const unavailable = (reason: "target" | "anchor") => {
      const previous = grouped.get(reason);
      grouped.set(reason, {
        count: (previous?.count ?? 0) + 1,
        first:
          previous?.first ?? createHash("sha256").update(href).digest("hex"),
      });
      if (!parent || index === undefined) return;
      parent.children.splice(index, 1, {
        type: "element",
        tagName: "span",
        properties: {},
        children: [
          ...node.children,
          {
            type: "text",
            value: lang === "en" ? " (unavailable)" : " (사용할 수 없는 링크)",
          },
        ],
      });
    };
    const externalWithoutContext = () => {
      inspect(href);
      if (/^https?:/i.test(href)) {
        if (
          !/^https?:\/\//i.test(href) ||
          href.split(/[?#]/u)[0].includes("\\")
        )
          throw new TypeError("Malformed authored link URL");
        let url: URL;
        try {
          url = new URL(href);
        } catch {
          throw new TypeError("Malformed authored link URL");
        }
        if (url.username || url.password)
          throw new TypeError("Authored link credentials are forbidden");
        if (siteOrigins.has(url.origin))
          throw new Error(
            "Current link context required for internal Markdown link",
          );
        node.properties.href = href;
        return;
      }
      if (/^(mailto:|tel:)/i.test(href)) return;
      throw new Error(
        "Current link context required for internal Markdown link",
      );
    };
    const data = node.data as
      { resolvedWikilink?: boolean; resolvedAssetHref?: string } | undefined;
    if (data?.resolvedAssetHref === href) {
      inspect(href);
      delete data.resolvedAssetHref;
      const path = decodeURIComponent(splitTarget(href).path);
      if (path.includes(":")) throw new TypeError("Unsafe local link path.");
      if (!/\.md$/iu.test(path)) return;
    }
    if (data?.resolvedWikilink === true) {
      delete data.resolvedWikilink;
      if (!context) {
        externalWithoutContext();
        return;
      }
      inspect(href);
      if (href.startsWith("/")) {
        const { path, fragment } = splitTarget(href);
        if (!context.targets.has(path)) unavailable("target");
        else if (
          fragment &&
          !context.targets.get(path)?.has(decodeURIComponent(fragment))
        )
          unavailable("anchor");
        return;
      }
      const result = resolveAuthoredLink(href, context);
      if (result.kind === "internal" || result.kind === "external")
        node.properties.href = result.href;
      else unavailable(result.reason);
      return;
    }
    if (!href && !Object.hasOwn(node.properties ?? {}, "href")) return;
    if (!context) {
      externalWithoutContext();
      return;
    }
    const parsed = splitTarget(href);
    if (PRIVATE.test(parsed.path) && !parsed.query) {
      unavailable("target");
      return;
    }
    const result = resolveAuthoredLink(href, context);
    if (result.kind === "internal" || result.kind === "external") {
      node.properties.href = result.href;
      return;
    }
    unavailable(result.reason);
  });
  return {
    tree: clone,
    diagnostics: [...grouped].map(([reason, entry]) => ({
      reason,
      occurrenceCount: entry.count,
      firstTargetSha256: entry.first,
    })),
  };
}
