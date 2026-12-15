// A body wikilink links to a document the editorial profile selects, or shows text.
// Pure functions over the route map, shared by the renderer and the search index.
import { isNodeSelected } from "./content-selection.mjs";

const WIKILINK = /(?<!!)\[\[([^\]\n]+)\]\]/gu;

const stripMd = (value) => value.replace(/\.md$/u, "");
const baseName = (value) => value.slice(value.lastIndexOf("/") + 1);
// A source may be written as a path or as a wikilink to one.
const zkPath = (value) =>
  stripMd(
    String(value)
      .trim()
      .replace(/^\[\[|\]\]$/gu, "")
      .split("|")[0],
  );

/**
 * Index the canonical documents of a route map by language-neutral source path and
 * by representative source (`zk_sources[0]`, or `zk_source`, the historical public key).
 * Alias nodes are skipped; each document keeps one node per locale.
 */
export function buildWikilinkIndex(routeMap, { defaultLang, profile }) {
  if (profile !== "development" && profile !== "production") {
    throw new TypeError("buildWikilinkIndex needs profile development or production");
  }
  const nodes = Object.values(routeMap).filter((node) => !node.isAlias);
  const langs = new Set(nodes.map((node) => node.lang));
  const documentKey = (sourcePath) => {
    const key = stripMd(sourcePath);
    const suffix = key.slice(key.lastIndexOf(".") + 1);
    return key.includes(".") && langs.has(suffix) ? key.slice(0, -suffix.length - 1) : key;
  };
  const documents = new Map();
  const byZkPath = new Map();
  const byZkName = new Map();
  const add = (map, key, value) => map.set(key, new Set(map.get(key)).add(value));
  for (const node of nodes) {
    const key = documentKey(node.sourcePath);
    documents.set(key, (documents.get(key) ?? new Map()).set(node.lang, node));
    const source = node.meta?.zk_sources?.[0] ?? node.meta?.zk_source;
    if (typeof source === "string" && source.trim()) {
      const path = zkPath(source);
      add(byZkPath, path, key);
      add(byZkName, baseName(path), key);
    }
  }
  return { documents, byZkPath, byZkName, defaultLang, documentKey, profile };
}

// Topics and Blog/TIL articles share content/entries/<key>/index.md; the type tells them apart.
const isTopicKey = (index, key) =>
  [...(index.documents.get(key)?.values() ?? [])].some((node) => node.meta?.type === "content/topic");

/**
 * Resolve the inside of `[[…]]` to `{ href?, text }`. `href` is set only for an
 * http(s) target or a document the profile selects in the page locale (default-locale
 * fallback, also when the page-locale version is not selected). A note shared by several
 * documents resolves to its posts topic when exactly one is a topic. The text is the
 * alias, the document title, or the file name without extension — never a Vault path.
 */
export function resolveWikilink(inner, index, { lang } = {}) {
  const [rawTarget, ...aliasParts] = inner.split(/\\?\|/u);
  const alias = aliasParts.join("|").trim();
  const target = rawTarget.trim();
  if (/^https?:\/\//iu.test(target)) return { href: target, text: alias || target };

  const [pathPart, ...fragment] = target.split("#");
  const path = stripMd(pathPart.trim());
  let keys = [];
  if (path.startsWith("content/")) {
    const key = index.documentKey(path.slice("content/".length));
    if (index.documents.has(key)) keys = [key];
  } else if (path.startsWith("20_ZK/")) {
    keys = [...(index.byZkPath.get(path) ?? [])];
  } else if (!path.includes("/") && path.startsWith("ZK-")) {
    keys = [...(index.byZkName.get(path) ?? [])];
  }
  // A note shared by a posts topic and Blog/TIL pages resolves to its topic.
  if (keys.length > 1) keys = keys.filter((key) => isTopicKey(index, key));
  const locales = keys.length === 1 ? index.documents.get(keys[0]) : undefined;
  // The page-locale version, else the default-locale one when it is missing or a draft.
  const candidates = locales
    ? [locales.get(lang), locales.get(index.defaultLang)].filter(Boolean)
    : [];
  const published = candidates.find((node) => isNodeSelected(node, index.profile));
  const node = published ?? candidates[0];
  const title = typeof node?.meta?.title === "string" ? node.meta.title.trim() : "";
  const text = alias || title || baseName(path) || fragment.join("#").trim();
  return published ? { href: published.routePath, text } : { text };
}

/**
 * Replace every wikilink (not embeds) outside code with `textFor(inner)`. Fenced
 * blocks and inline code spans keep `[[…]]` as written, as on the page.
 */
export function wikilinksToText(markdown, textFor) {
  let fence = null;
  return markdown
    .split("\n")
    .map((line) => {
      const marker = /^\s*(`{3,}|~{3,})/u.exec(line)?.[1];
      if (fence) {
        if (marker && marker[0] === fence[0] && marker.length >= fence.length) fence = null;
        return line;
      }
      if (marker) {
        fence = marker;
        return line;
      }
      return line
        .split(/(`+[^`]*?`+)/u)
        .map((part, i) => (i % 2 ? part : part.replace(WIKILINK, (_, inner) => textFor(inner))))
        .join("");
    })
    .join("\n");
}

export { WIKILINK };
