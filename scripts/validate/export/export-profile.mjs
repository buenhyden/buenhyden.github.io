import fs from "node:fs/promises";
import path from "node:path";
import {
  parseContentSource,
  normalizeSourceDate,
} from "../../../src/lib/content/content-date-policy.ts";
import { slugify } from "../../../src/lib/content/slugify.ts";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";
import { readExportFile } from "./export-file.mjs";

// This oracle reads authored source rather than using the generator's selection.
function sourceRoute(data, locale, isRoot) {
  if (isRoot) return locale === "en" ? "/en/" : "/";
  if (typeof data.url !== "string" || !data.url.trim())
    throw new TypeError("Missing source URL.");
  const parts = decodeURIComponent(data.url)
    .trim()
    .replace(/^\/+|\/+$/gu, "")
    .split("/");
  if (["ko", "en"].includes(parts[0])) {
    if (parts.shift() !== locale || ["ko", "en"].includes(parts[0]))
      throw new TypeError("Invalid URL locale.");
  }
  const segments = parts.map(slugify);
  const prefix = locale === "en" ? "/en" : "";
  if (segments[0] === "posts") {
    if (segments.length === 1) return `${prefix}/posts/`;
    if (
      typeof data.slug !== "string" ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(data.slug)
    )
      throw new TypeError("Invalid source slug.");
    return `${prefix}/posts/entries/${data.slug}/`;
  }
  return `${prefix}/${segments.join("/")}/`;
}

async function sourceFiles(root, dir = root) {
  assertSafeAssetPath(dir, true);
  const result = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) result.push(...(await sourceFiles(root, file)));
    else if (
      entry.isFile() &&
      /^(?:_?index|[a-z0-9]+(?:-[a-z0-9]+)*)(?:\.[a-z]{2})?\.md$/u.test(
        entry.name,
      )
    ) {
      assertSafeAssetPath(file);
      result.push(file);
    } else if (entry.isSymbolicLink())
      throw new TypeError("Linked source entry.");
    else if (entry.isFile() && /\.md$/iu.test(entry.name))
      throw new TypeError("Unexpected Markdown input.");
  }
  return result;
}

/** Checks source/map identity, rendered source routes and search identity only. */
export async function validateExportProfile({
  contentRoot,
  routeMap,
  exportDir,
  profile,
}) {
  if (!["development", "production"].includes(profile))
    throw new TypeError("Invalid profile.");
  assertSafeAssetPath(contentRoot, true);
  assertSafeAssetPath(exportDir, true);
  const sources = await sourceFiles(contentRoot);
  const expected = new Map();
  for (const file of sources) {
    const relative = path.relative(contentRoot, file).split(path.sep).join("/");
    const filename = path.basename(file);
    const locale = filename.match(/\.([a-z]{2})\.md$/u)?.[1] ?? "ko";
    if (!["ko", "en"].includes(locale))
      throw new TypeError("Invalid source locale.");
    const { data } = parseContentSource(
      (await readExportFile(file)).toString("utf8"),
      `content/${relative}`,
    );
    if (data.locale !== undefined && data.locale !== locale)
      throw new TypeError("Invalid source locale.");
    normalizeSourceDate(data, relative);
    if (!Object.hasOwn(data, "draft")) throw new TypeError("Missing draft.");
    const draft = data.draft;
    if (typeof draft !== "boolean") throw new TypeError("Invalid draft.");
    const route = sourceRoute(data, locale, path.dirname(file) === contentRoot);
    if (expected.has(route)) throw new TypeError("Duplicate source route.");
    const bare = route.replace(/^\/en(?=\/)/u, "");
    const segments = bare.split("/").filter(Boolean);
    const bucket =
      filename.startsWith("_index") &&
      segments.length > 1 &&
      segments.slice(1).every((part) => /^\d{1,4}$/u.test(part));
    const searchable =
      segments.length > 0 &&
      segments[0] !== "about" &&
      !bucket &&
      (!filename.startsWith("_index") || segments.length > 1);
    expected.set(route, {
      relative,
      locale,
      draft,
      selected: profile === "development" || !draft,
      bucket,
      searchable,
    });
  }
  const entries = Object.entries(routeMap);
  if (entries.length !== expected.size)
    throw new TypeError("Source/map count differs.");
  for (const [route, node] of entries) {
    const source = expected.get(route);
    if (
      !source ||
      node?.routePath !== route ||
      node.sourcePath !== source.relative ||
      node.lang !== source.locale ||
      node.meta?.draft !== source.draft
    )
      throw new TypeError("Source/map identity differs.");
  }
  for (const [route, source] of expected) {
    const file = path.join(
      exportDir,
      ...route.split("/").filter(Boolean),
      "index.html",
    );
    try {
      assertSafeAssetPath(file);
      await readExportFile(file);
      if (!source.selected || source.bucket)
        throw new TypeError("Unexpected source output.");
    } catch (error) {
      if (error.code === "ENOENT" && (!source.selected || source.bucket))
        continue;
      throw error;
    }
  }
  const searchPath = path.join(exportDir, "search-index.json");
  assertSafeAssetPath(searchPath);
  const search = JSON.parse(
    (await readExportFile(searchPath)).toString("utf8"),
  );
  if (!Array.isArray(search)) throw new TypeError("Invalid search index.");
  const expectedSearch = new Set(
    [...expected]
      .filter(([, s]) => s.selected && s.searchable)
      .map(([route]) => route),
  );
  const actualSearch = new Set();
  for (const entry of search) {
    if (
      typeof entry?.urlPath !== "string" ||
      actualSearch.has(entry.urlPath) ||
      !expectedSearch.has(entry.urlPath) ||
      entry.lang !== expected.get(entry.urlPath)?.locale
    )
      throw new TypeError("Search identity differs.");
    actualSearch.add(entry.urlPath);
  }
  if (actualSearch.size !== expectedSearch.size)
    throw new TypeError("Search count differs.");
  return {
    sourceCount: sources.length,
    selectedCount: [...expected.values()].filter((s) => s.selected).length,
    searchCount: actualSearch.size,
    scope: "source-route-map-expected-html-presence-search-identity",
    expectations: [...expected].map(([route, source]) => ({
      route,
      selected: source.selected,
      bucket: source.bucket,
      locale: source.locale,
      identity: source.relative.replace(/\.en\.md$/u, ".md"),
    })),
  };
}
