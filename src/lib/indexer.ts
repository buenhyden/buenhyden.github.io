import { CONTENT_ROOT as DEFAULT_CONTENT_ROOT } from "../../scripts/lib/workspace/repository-layout.mjs";
import fs from "fs";
import path from "path";
import { selectContent } from "../../scripts/lib/content/content-selection.mjs";
import { normalizeContentDate } from "../../scripts/lib/content/content-date.mjs";
import {
  normalizeSourceDate,
  parseContentSource,
} from "./content/content-date-policy.ts";
import { slugify as internalSlugify } from "./content/slugify.ts";
import { buildCurrentSourceIndex } from "./content/current-source-index.ts";
import { projectPostsRoute } from "./content/current-route-projection.ts";
import type { PostMeta, RouteNode } from "./posts.ts";

export type { PostMeta, RouteNode };
export type RouteMap = Record<string, RouteNode>;

const CONTENT_ROOT = process.env.CONTENT_ROOT || DEFAULT_CONTENT_ROOT;

function assertUnlinkedContentRoot(): void {
  const root = path.resolve(CONTENT_ROOT);
  let current = path.parse(root).root;
  for (const part of root
    .slice(current.length)
    .split(path.sep)
    .filter(Boolean)) {
    current = path.join(current, part);
    let entry: fs.Stats;
    try {
      entry = fs.lstatSync(current);
    } catch {
      throw new TypeError("Invalid content root");
    }
    if (entry.isSymbolicLink() || !entry.isDirectory())
      throw new TypeError("Invalid content root");
  }
}

function assertContainedInput(input: string): string {
  const root = path.resolve(CONTENT_ROOT);
  const candidate = path.resolve(input);
  const contained = (base: string, target: string) => {
    const relative = path.relative(base, target);
    return (
      relative === "" ||
      (!path.isAbsolute(relative) &&
        relative !== ".." &&
        !relative.startsWith(`..${path.sep}`))
    );
  };
  if (
    !contained(root, candidate) ||
    !contained(fs.realpathSync(root), fs.realpathSync(candidate))
  ) {
    throw new TypeError("Source path escapes content root containment");
  }
  return candidate;
}

function readContainedSource(input: string): string {
  try {
    const candidate = assertContainedInput(input);
    const resolved = fs.realpathSync(candidate);
    const before = fs.statSync(candidate);
    if (!before.isFile() || before.nlink !== 1)
      throw new TypeError("Invalid content source");
    const fd = fs.openSync(
      resolved,
      fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
    );
    try {
      const opened = fs.fstatSync(fd);
      if (
        !opened.isFile() ||
        opened.nlink !== 1 ||
        opened.dev !== before.dev ||
        opened.ino !== before.ino
      )
        throw new TypeError("Invalid content source");
      const source = fs.readFileSync(fd, "utf8");
      const after = fs.statSync(candidate);
      const finalOpened = fs.fstatSync(fd);
      assertContainedInput(candidate);
      if (
        !after.isFile() ||
        after.nlink !== 1 ||
        finalOpened.nlink !== 1 ||
        opened.dev !== after.dev ||
        opened.ino !== after.ino ||
        opened.dev !== finalOpened.dev ||
        opened.ino !== finalOpened.ino ||
        opened.size !== after.size ||
        opened.size !== finalOpened.size ||
        opened.mtimeMs !== after.mtimeMs ||
        opened.mtimeMs !== finalOpened.mtimeMs ||
        fs.realpathSync(candidate) !== resolved
      )
        throw new TypeError("Invalid content source");
      return source;
    } finally {
      fs.closeSync(fd);
    }
  } catch (error) {
    if (
      error instanceof TypeError &&
      error.message === "Source path escapes content root containment"
    )
      throw error;
    // Filesystem error causes can disclose private source paths to callers.
    // eslint-disable-next-line preserve-caught-error -- preserve the public diagnostic boundary.
    throw new TypeError("Invalid content source");
  }
}

function internalJoinPaths(...segments: string[]): string {
  return segments.filter(Boolean).join("/").replace(/\/+/g, "/");
}

function slash(p: string): string {
  return p.replace(/\\/g, "/");
}

export function processDate(fmDate: unknown): string | undefined {
  return normalizeContentDate(fmDate);
}

/**
 * Ensures deterministic key order for metadata objects.
 */
function sortObjectKeys<T>(obj: T): T {
  if (obj === null || typeof obj !== "object" || Array.isArray(obj)) {
    return obj;
  }
  const sortedKeys = Object.keys(obj as any).sort((a, b) =>
    a.localeCompare(b, "en"),
  );
  const result: any = {};
  for (const key of sortedKeys) {
    result[key] = sortObjectKeys((obj as any)[key]);
  }
  return result;
}

import { loadSiteConfig } from "./config/site-config-loader.ts";
import type { LanguageCode, SiteConfig } from "./config/site-config.ts";
import { getPreferredImageSrc } from "./media/image-optimization.ts";

let _cachedConfig: SiteConfig | null = null;
// The route map is a profile-independent inventory (preflight step 1, and the
// freshness gate that diffs it byte-for-byte). Every field the indexer reads
// off site config here -- defaultLanguage/supportedLanguages, menus (layout
// attribute), and the blog/documentation/image defaultThumbnail +
// imageOptimization params -- comes from config/_default only:
// config/development and config/production each add just
// baseURL/buildDrafts/env (production also adds analytics/ads), neither adds
// a menus.toml or attributes.toml, and neither touches any field above. Pin
// an explicit layer instead of resolveEnv()/BLOG_ENV so generating the route
// map never depends on, or varies with, the editorial profile.
function getConfig() {
  if (!_cachedConfig) _cachedConfig = loadSiteConfig({ env: "development" });
  return _cachedConfig;
}

function getDefaultLanguageCode(): string {
  return getConfig().params.defaultLanguageCode;
}

function isLanguageSegment(segment: string | undefined): boolean {
  return Boolean(
    segment &&
    getConfig().params.supportedLanguages.includes(segment as LanguageCode),
  );
}

export function applyLanguagePolicy(
  segments: string[],
  lang: string,
): string[] {
  const defaultLang = getDefaultLanguageCode();
  if (segments.length === 0) return lang === defaultLang ? [] : [lang];

  const [first, ...rest] = segments;

  // Default language routes are unprefixed.
  if (lang === defaultLang) {
    if (isLanguageSegment(first)) {
      return rest;
    }
    return segments;
  }

  // Non-default routes are rooted at /<lang>/...
  if (isLanguageSegment(first)) {
    if (first === lang) return segments;
    return [lang, ...rest];
  }

  return [lang, ...segments];
}

export function buildRoutePath(segments: string[], lang: string): string {
  const localizedSegments = applyLanguagePolicy(segments, lang);
  return `/${internalJoinPaths(...localizedSegments)}/`
    .replace(/\/+/g, "/")
    .toLowerCase();
}

/**
 * Builds a language-neutral path for media assets.
 * Media assets are stored in folders matching the logical content structure,
 * regardless of the UI language prefix (e.g. /media/blog/ instead of /media/en/blog/).
 */
function buildMediaPath(segments: string[]): string {
  return `/${internalJoinPaths(...segments)}/`
    .replace(/\/+/g, "/")
    .toLowerCase();
}

export function processThumbnail(
  fm: PostMeta,
  _routePath: string,
  mediaBasePath: string,
): string | undefined {
  const config = getConfig();
  const authoredThumbnail = (fm.thumbnail ||
    fm.image ||
    fm.featured ||
    fm.featuredImage) as string | undefined;
  if (
    authoredThumbnail == null ||
    authoredThumbnail === "" ||
    (typeof authoredThumbnail === "string" && !authoredThumbnail.trim())
  ) {
    fm.thumbnail_origin = "none";
    fm.thumbnail_source = undefined;
    return undefined;
  }
  if (typeof authoredThumbnail !== "string")
    throw new TypeError("Invalid authored thumbnail.");
  const thumb = authoredThumbnail.trim();
  fm.thumbnail_origin = "editorial";
  fm.thumbnail_source = thumb;

  let resolvedThumb = thumb;

  if (resolvedThumb.startsWith("http")) return resolvedThumb;
  if (resolvedThumb.startsWith("/")) {
    return getPreferredImageSrc(
      resolvedThumb,
      config.params.imageOptimization ?? {},
    );
  }
  if (resolvedThumb.startsWith("./")) {
    // Relative to the bundle
    resolvedThumb = `/media${mediaBasePath}${resolvedThumb.slice(2)}`;
    return getPreferredImageSrc(
      resolvedThumb,
      config.params.imageOptimization ?? {},
    );
  }

  // No prefix — treat as bundle-relative (same as ./)
  resolvedThumb = `/media${mediaBasePath}${resolvedThumb}`;
  return getPreferredImageSrc(
    resolvedThumb,
    config.params.imageOptimization ?? {},
  );
}

function currentUrlSegments(url: string, lang: string): string[] {
  let decoded: string;
  try {
    decoded = decodeURIComponent(url);
  } catch {
    throw new TypeError("Invalid current url encoding");
  }
  const segments = decoded
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .split("/");
  if (segments[0] === "ko" || segments[0] === "en") {
    if (segments.shift() !== lang)
      throw new TypeError("Current url locale mismatch");
    if (segments[0] === "ko" || segments[0] === "en")
      throw new TypeError("Repeated current url locale prefix");
  }
  return segments.map(internalSlugify);
}

// File roles in a storage folder: `_index` is a list (section) page, `index`
// is a single-article bundle, and `{name}` is a single page beside an `_index`.
const LIST_INDEX_RE = /^_index(\.[a-z]{2})?\.md$/;
const ARTICLE_INDEX_RE = /^index(\.[a-z]{2})?\.md$/;
const NAMED_PAGE_RE = /^([a-z0-9]+(?:-[a-z0-9]+)*)(\.[a-z]{2})?\.md$/;

function isNamedPage(name: string): boolean {
  return NAMED_PAGE_RE.test(name) && !ARTICLE_INDEX_RE.test(name);
}

// Routes one storage document folder; traverseStorageRoot has already checked
// its file roles and urls. Returns the route paths of its `index` articles.
function traverseDirectory(dir: string, map: RouteMap): string[] {
  const entries = fs
    .readdirSync(assertContainedInput(dir), { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name, "en"));

  const listIndexFiles = entries.filter(
    (e) => e.isFile() && LIST_INDEX_RE.test(e.name),
  );
  const articleIndexFiles = entries.filter(
    (e) => e.isFile() && ARTICLE_INDEX_RE.test(e.name),
  );
  // The content root routes only its own `_index` home page.
  const namedPageFiles =
    path.resolve(dir) === path.resolve(CONTENT_ROOT)
      ? []
      : entries.filter((e) => e.isFile() && isNamedPage(e.name));
  const hasList = listIndexFiles.length > 0;
  const articleRoutes: string[] = [];

  for (const idxFile of hasList
    ? [...listIndexFiles, ...namedPageFiles]
    : articleIndexFiles) {
    const isBranch = LIST_INDEX_RE.test(idxFile.name);
    const isIndex = isBranch || ARTICLE_INDEX_RE.test(idxFile.name);
    const fullPath = path.join(dir, idxFile.name);
    const source = readContainedSource(fullPath);
    if (!/^(?:\uFEFF)?---\r?\n/u.test(source)) {
      throw new Error("content input requires YAML frontmatter opening");
    }
    const { data } = parseContentSource(source, fullPath);
    // Every content file must author a boolean draft.
    const sourcePath = slash(path.relative(CONTENT_ROOT, fullPath));
    selectContent(data, { profile: "development", sourcePath });
    // Derived metadata must not mutate authored frontmatter.
    const fm = { ...data } as PostMeta;
    // Translation review provenance stays in the source file for the content
    // validator; no runtime consumer reads it, so it never enters the route map.
    delete (fm as Record<string, unknown>).translation_review;
    fm.date = normalizeSourceDate(fm, sourcePath);

    const langMatch = idxFile.name.match(/\.([a-z]{2})\.md$/);
    const lang = langMatch ? langMatch[1] : getDefaultLanguageCode();

    const dirSegments =
      path.resolve(dir) === path.resolve(CONTENT_ROOT)
        ? []
        : currentUrlSegments(fm.url as string, lang);
    const isPosts = dirSegments[0] === "posts";
    const isPostsRoot = isPosts && dirSegments.length === 1;
    const routePath = isPosts
      ? projectPostsRoute({
          slug: fm.slug as string,
          lang: lang as "ko" | "en",
          isRoot: isPostsRoot,
        })
      : buildRoutePath(dirSegments, lang);
    const publicSegments = routePath.split("/").filter(Boolean);
    const segments = isPosts
      ? lang === getDefaultLanguageCode()
        ? publicSegments
        : publicSegments.slice(1)
      : dirSegments;
    const mediaBasePath = buildMediaPath(segments);

    if (map[routePath]) {
      throw new Error(
        `Route Collision Detected! [${routePath}] is already defined.`,
      );
    }

    fm.thumbnail = processThumbnail(fm, routePath, mediaBasePath);

    const node: RouteNode = {
      kind: isBranch ? "section" : "page",
      routePath,
      segments: [...segments],
      bundleDir: slash(path.relative(CONTENT_ROOT, dir)),
      lang,
      meta: sortObjectKeys(fm),
      isIndex,
      isBranch,
      sourcePath: slash(path.relative(CONTENT_ROOT, fullPath)),
      mediaBasePath,
    };
    map[routePath] = node;
    if (!hasList) articleRoutes.push(routePath);
  }
  return articleRoutes;
}
const STORAGE_ROOTS = ["collections", "entries", "pages"];
const STORAGE_INDEX_RE = /^_?index(\.[a-z]{2})?\.md$/;

function storageViolation(rel: string, message: string): Error {
  return new Error(`Storage Root Contract Violation! [${rel}] ${message}`);
}

// A storage document routes only by its declared url.
function traverseStorageRoot(
  rootDir: string,
  map: RouteMap,
  articleRoutes: string[],
) {
  const docs = fs
    .readdirSync(assertContainedInput(rootDir), { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name, "en"));
  for (const doc of docs) {
    const docDir = assertContainedInput(path.join(rootDir, doc.name));
    const rel = slash(path.relative(CONTENT_ROOT, docDir));
    if (!doc.isDirectory())
      throw storageViolation(
        rel,
        "a storage root holds only <stable-key>/ folders",
      );
    const children = fs.readdirSync(docDir, { withFileTypes: true });
    if (children.some((child) => child.isDirectory()))
      throw storageViolation(rel, "must not contain subdirectories");
    const markdown = children.filter((c) => c.name.endsWith(".md"));
    const stray = markdown.filter(
      (c) => !STORAGE_INDEX_RE.test(c.name) && !isNamedPage(c.name),
    );
    if (stray.length > 0)
      throw storageViolation(
        rel,
        `holds only _index, index or {name} documents; found ${stray.map((c) => c.name).join(", ")}`,
      );
    const indexes = markdown.filter((c) => STORAGE_INDEX_RE.test(c.name));
    const named = markdown.filter((c) => isNamedPage(c.name));
    // One shape per folder (A1): a branch next to a leaf would fold one locale away.
    if (new Set(indexes.map((c) => c.name.startsWith("_"))).size > 1)
      throw storageViolation(rel, "mixes _index and index documents");
    if (named.length > 0 && indexes.some((c) => ARTICLE_INDEX_RE.test(c.name)))
      throw storageViolation(
        rel,
        `an index article bundle holds no {name} pages; found ${named.map((c) => c.name).join(", ")}`,
      );
    if (named.length > 0 && indexes.length === 0)
      throw storageViolation(
        rel,
        `{name} pages need an _index list page in the same folder; found ${named.map((c) => c.name).join(", ")}`,
      );
    const declaredUrl = (name: string): string => {
      const source = readContainedSource(path.join(docDir, name));
      if (!/^(?:\uFEFF)?---\r?\n/u.test(source)) {
        throw new Error("content input requires YAML frontmatter opening");
      }
      const { data } = parseContentSource(source, path.join(docDir, name));
      const url = typeof data.url === "string" ? data.url.trim() : "";
      if (url.replace(/^\/+|\/+$/g, "").length === 0)
        throw storageViolation(
          `${rel}/${name}`,
          "must declare a non-empty url",
        );
      const langMatch = name.match(/\.([a-z]{2})\.md$/);
      const lang = langMatch ? langMatch[1] : getDefaultLanguageCode();
      return currentUrlSegments(url, lang).join("/");
    };
    const sharedUrls = (files: fs.Dirent[], label: string): Set<string> => {
      const urls = new Set(files.map((child) => declaredUrl(child.name)));
      if (
        urls.size > 1 &&
        ![...urls].every((url) => url === "posts" || url.startsWith("posts/"))
      )
        throw storageViolation(
          label,
          `locale files must share one url; got ${[...urls].join(", ")}`,
        );
      return urls;
    };
    const urls = sharedUrls(indexes, rel);
    if (urls.size === 0) throw storageViolation(rel, "has no index document");
    const pageNames = new Set(
      named.map((c) => c.name.match(NAMED_PAGE_RE)![1]),
    );
    for (const name of pageNames) {
      const twins = named.filter(
        (c) => c.name.match(NAMED_PAGE_RE)![1] === name,
      );
      for (const url of sharedUrls(twins, `${rel}/${name}`)) {
        const parent = url.split("/").slice(0, -1).join("/");
        if (!urls.has(parent))
          throw storageViolation(
            `${rel}/${name}`,
            `url must be a direct child of the folder's _index url; got ${url}`,
          );
      }
    }
    articleRoutes.push(...traverseDirectory(docDir, map));
  }
}

// An `index` article has no children: no other route may sit under its route.
function assertArticlesHaveNoChildren(map: RouteMap, articleRoutes: string[]) {
  for (const article of articleRoutes) {
    const child = Object.keys(map).find(
      (route) => route !== article && route.startsWith(article),
    );
    if (child)
      throw storageViolation(
        map[article].sourcePath,
        `an index article has no child routes; found ${child}`,
      );
  }
}

export interface RouteMapDiagnostics {
  map: RouteMap;
  skippedTopLevel: string[];
}

export function generateRouteMapWithDiagnostics(): RouteMapDiagnostics {
  assertUnlinkedContentRoot();
  const map: RouteMap = {};
  const skippedTopLevel: string[] = [];
  const articleRoutes: string[] = [];
  // Templater trigger folders: T-Blog moves each new file into a storage root,
  // so they hold no content and route nothing.
  const authoringTriggerFolders = ["Blog", "TIL"];

  const entries = fs
    .readdirSync(assertContainedInput(CONTENT_ROOT), { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name, "en"));
  if (
    entries.some(
      (entry) => entry.isFile() && /^_index(\.[a-z]{2})?\.md$/.test(entry.name),
    )
  )
    traverseDirectory(CONTENT_ROOT, map);
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (STORAGE_ROOTS.includes(entry.name)) {
      traverseStorageRoot(
        path.join(CONTENT_ROOT, entry.name),
        map,
        articleRoutes,
      );
    } else if (!authoringTriggerFolders.includes(entry.name)) {
      skippedTopLevel.push(entry.name);
    }
  }

  assertArticlesHaveNoChildren(map, articleRoutes);
  buildCurrentSourceIndex(Object.values(map));

  for (const dir of skippedTopLevel) {
    process.stderr.write(`[route-map] not routed: ${dir}\n`);
  }

  return {
    map: Object.fromEntries(
      Object.entries(map).sort(([left], [right]) =>
        left.localeCompare(right, "en"),
      ),
    ),
    skippedTopLevel,
  };
}

export function generateRouteMap(): RouteMap {
  return generateRouteMapWithDiagnostics().map;
}
