import fs from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  loadClassificationDictionary,
  buildSeriesLookup,
  slugAliases,
} from "../lib/content/classification-dictionary.mjs";
import {
  findSlugCollisions,
  normalizePublicSlug,
} from "../lib/content/public-slug.mjs";
import { resolveEditorialProfile } from "../lib/content/content-selection.mjs";
import { selectDiscoverableNodes } from "./discovery-index-policy.mjs";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, "../..");
const routeMapPath = path.join(webDir, "src", "generated", "route-map.json");
const outputPath = path.join(webDir, "public", "taxonomy-index.json");

export class UsageError extends Error {}

function resolveEnv() {
  return resolveEditorialProfile(process.env);
}

function normalizeItems(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value))
    throw new TypeError("Taxonomy terms must be an array.");
  return value
    .map((item) => {
      if (typeof item !== "string")
        throw new TypeError("Taxonomy value must be a string.");
      return item.trim();
    })
    .filter(Boolean);
}

function seriesItems(value) {
  if (value === undefined) return [];
  if (typeof value !== "string")
    throw new TypeError("Series value must be a string.");
  return normalizeItems([value]);
}

let currentDictionary;
const dictionary = () => (currentDictionary ??= loadClassificationDictionary());

function dictionarySlugOptions(source) {
  return { aliases: slugAliases(source) };
}

function slugify(input, namespace, source) {
  if (namespace === "series") {
    const record = buildSeriesLookup(source.series ?? []).resolve(input);
    if (record) return record.slug;
  }
  const result = normalizePublicSlug(input, {
    ...dictionarySlugOptions(source),
    namespace,
  });
  if (typeof result.slug !== "string") {
    throw new Error(
      `Taxonomy value "${input}" has no reviewed slug: ${result.diagnostic ?? result.error}`,
    );
  }
  return result.slug;
}

function toIsoDate(value) {
  if (typeof value !== "string" && !(value instanceof Date)) return "";
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? new Date(time).toISOString().slice(0, 10) : "";
}

function buildTaxonomy(items) {
  return Object.entries(items)
    .map(([slug, entry]) => ({
      slug,
      name: entry.name,
      count: entry.count,
      updated: entry.updated || "",
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function addItems(items, target, nodeDate, namespace, source, lang) {
  const seriesIndex =
    namespace === "series" ? buildSeriesLookup(source.series ?? []) : null;
  for (const item of items) {
    const record = seriesIndex?.resolve(item);
    const slug = record?.slug ?? slugify(item, namespace, source);
    const name = record
      ? (record.localized_titles?.[lang] ?? record.title)
      : item;
    if (!slug) continue;
    if (!target[slug]) target[slug] = { name, count: 0, updated: "" };
    target[slug].count += 1;
    if (nodeDate > target[slug].updated) target[slug].updated = nodeDate;
    if (name.localeCompare(target[slug].name) < 0) target[slug].name = name;
  }
}

export function collectTaxonomy(
  nodes,
  lang,
  { dictionary: source = dictionary() } = {},
) {
  const tags = Object.create(null);
  const categories = Object.create(null);
  const series = Object.create(null);
  for (const node of nodes) {
    if (lang && node.lang !== lang) continue;
    const nodeDate = toIsoDate(node.meta?.date);
    addItems(
      normalizeItems(node.meta?.tags),
      tags,
      nodeDate,
      "tags",
      source,
      lang,
    );
    addItems(
      normalizeItems(node.meta?.categories),
      categories,
      nodeDate,
      "categories",
      source,
      lang,
    );
    addItems(
      seriesItems(node.meta?.series),
      series,
      nodeDate,
      "series",
      source,
      lang,
    );
  }
  return {
    tags: buildTaxonomy(tags),
    categories: buildTaxonomy(categories),
    series: buildTaxonomy(series),
  };
}

// Every collision within one locale and taxonomy prefix is an error.
function reportCollisions(nodes, source) {
  const seriesIndex = buildSeriesLookup(source.series ?? []);
  const cohorts = new Map();
  for (const node of nodes) {
    if (!cohorts.has(node.lang))
      cohorts.set(node.lang, { tags: [], categories: [], series: [] });
    const values = cohorts.get(node.lang);
    values.tags.push(...normalizeItems(node.meta?.tags));
    values.categories.push(...normalizeItems(node.meta?.categories));
    values.series.push(...seriesItems(node.meta?.series));
  }
  const errors = [];
  for (const [lang, values] of cohorts) {
    for (const [kind, list] of Object.entries(values)) {
      // Collision discovery omits invalid slugs, so validate every input first.
      for (const value of list) slugify(value, kind, source);
      const identities =
        kind === "series"
          ? list.map((value) => seriesIndex.resolve(value)?.slug ?? value)
          : list;
      for (const collision of findSlugCollisions(identities, {
        ...dictionarySlugOptions(source),
        namespace: kind,
      })) {
        errors.push(
          `${lang} ${kind} slug "${collision.slug}" is shared by ${collision.values
            .map((value) => `"${value}"`)
            .join(" and ")}`,
        );
      }
    }
  }
  if (errors.length > 0) throw new Error(errors.join("; "));
}

export function buildTaxonomyPayload(
  nodes,
  { collector = collectTaxonomy, dictionary: source = dictionary() } = {},
) {
  reportCollisions(nodes, source);
  const languages = Array.from(new Set(nodes.map((node) => node.lang))).sort();
  const localized =
    /** @type {Record<string, ReturnType<typeof collectTaxonomy>>} */ ({});
  for (const lang of languages)
    localized[lang] = collector(nodes, lang, { dictionary: source });
  return { ...collector(nodes, undefined, { dictionary: source }), localized };
}

function persist({ mode, outputFile, rendered }) {
  if (mode !== "check" && mode !== "write")
    throw new UsageError("use exactly --write or --check");

  function checkPath() {
    const absolute = path.resolve(outputFile);
    const parts = absolute
      .slice(path.parse(absolute).root.length)
      .split(path.sep);
    let current = path.parse(absolute).root;
    let exists = false;
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part);
      let stat;
      try {
        stat = fs.lstatSync(current);
      } catch (error) {
        if (error.code === "ENOENT") continue;
        throw error;
      }
      const last = index === parts.length - 1;
      if (
        stat.isSymbolicLink() ||
        (last ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory())
      )
        throw new Error("Unsafe generated output path");
      if (last) exists = true;
    }
    return exists;
  }

  const current = checkPath() ? fs.readFileSync(outputFile, "utf8") : null;
  const changed = current !== rendered;
  if (mode === "check" || !changed) return { changed };
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  checkPath();
  const temporary = path.join(
    path.dirname(outputFile),
    `.${path.basename(outputFile)}.${randomUUID()}.tmp`,
  );
  let created = false;
  try {
    const fd = fs.openSync(temporary, "wx");
    created = true;
    try {
      fs.writeFileSync(fd, rendered, "utf8");
    } finally {
      fs.closeSync(fd);
    }
    checkPath();
    fs.renameSync(temporary, outputFile);
    created = false;
  } finally {
    if (created) fs.unlinkSync(temporary);
  }
  return { changed };
}

export function readRouteMapFile(file) {
  assertSafeAssetPath(file);
  const fd = fs.openSync(
    file,
    fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
  );
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile() || stat.nlink !== 1)
      throw new Error("Unsafe route map input");
    return JSON.parse(fs.readFileSync(fd, "utf8"));
  } finally {
    fs.closeSync(fd);
  }
}

export function runTaxonomyIndex({
  mode = /** @type {"write" | "check" | undefined} */ (undefined),
  outputFile = outputPath,
  routeMapExists = () => fs.existsSync(routeMapPath),
  readRouteMap = () => readRouteMapFile(routeMapPath),
  selectNodes = (routeMap) =>
    selectDiscoverableNodes(routeMap, { profile: resolveEnv() }),
  payloadBuilder = buildTaxonomyPayload,
  log = console.log,
} = {}) {
  if (!routeMapExists())
    throw new Error("Route map not found. Run generate-route-map first.");
  const payload = payloadBuilder(selectNodes(readRouteMap()));
  const result = persist({
    mode,
    outputFile,
    rendered: JSON.stringify(payload, null, 2),
  });
  log(`Taxonomy index ${result.changed ? "is stale" : "is current"}.`);
  return { payload, ...result };
}

function parseMode(args) {
  if (args.length !== 1 || !["--write", "--check"].includes(args[0])) {
    throw new UsageError("Usage: generate-taxonomy-index.mjs --write|--check");
  }
  return args[0] === "--write" ? "write" : "check";
}

export function runTaxonomyIndexCli({
  args = process.argv.slice(2),
  reportError = console.error,
  mode = /** @type {string | undefined} */ (undefined),
  ...runOptions
} = {}) {
  try {
    const selectedMode = mode ?? parseMode(args);
    const { changed } = runTaxonomyIndex({ ...runOptions, mode: selectedMode });
    if (selectedMode === "check" && changed) {
      reportError(
        "public/taxonomy-index.json is stale. Run npm run generate:taxonomy-index.",
      );
      return 1;
    }
    return 0;
  } catch (error) {
    reportError(error.message);
    return error instanceof UsageError ? 2 : 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exit(runTaxonomyIndexCli());
}
