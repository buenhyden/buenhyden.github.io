import { CONTENT_ROOT } from "../../scripts/lib/workspace/repository-layout.mjs";
import { createHash } from "crypto";
import fs from "fs";
import matter from "gray-matter";
import path from "path";
import type { LanguageCode } from "./config/site-config";
import { loadSiteConfig } from "./config/site-config-loader";
import type { ContentKind, GeoMetadata } from "./content/content-metadata";
import {
  normalizeSourceDate,
  parseContentSource,
} from "./content/content-date-policy";
import { normalizeContentForm } from "./content/editorial-form";
import { categoryDisplayName } from "./content/category-label";
import { tagDisplayName } from "./content/tag-label";
import {
  compareSeriesMembers,
  resolveSeries,
  seriesSlugForTitle,
  type SeriesRecord,
} from "./content/series-catalog";
import { isDateBucketSection } from "./content/routing";
import { selectRelatedPosts } from "./content/related";
import { editorialProfile, isSelected } from "./content/editorial-selection";
import {
  joinPathSegments as internalJoinPaths,
  slugify as internalSlugify,
} from "./content/slugify.ts";

export interface PostResource {
  content: string;
  [key: string]: unknown;
}

export interface PostMeta {
  title: string;
  date: unknown;
  reviewed?: string | Date;
  corrections?: { date: string | Date; summary: string }[];
  type?:
    | "content/blog"
    | "content/til"
    | "content/topic"
    | "content/about"
    | "content/home";
  status?: "active";
  draft?: boolean;
  content_kind?: ContentKind;
  content_subkind?: string;
  categories?: string[];
  tags?: string[];
  description?: string;
  thumbnail?: string;
  /**
   * The authored path before image optimization rewrote its extension.
   * `thumbnail` addresses the delivered artifact under `public`; this
   * addresses the reviewed original in the repository image tree. Resolution
   * reads this one, delivery reads `thumbnail`.
   */
  thumbnail_source?: string;
  thumbnail_origin?: "editorial" | "type-fallback" | "none";
  toc?: boolean;
  comments?: boolean;
  aliases?: string[];
  /** Ordered ZK Permanent sources; the first entry is the representative. */
  zk_sources?: string[];
  series?: string;
  series_part?: string;
  weight?: number | "None";
  order?: number;
  location?: string;
  geo?: GeoMetadata;
  resources?: Record<string, PostResource>;
  [key: string]: unknown;
}

export interface Post {
  section: string;
  slug: string;
  slugSegments: string[];
  urlPath: string;
  sourcePath: string;
  /** Build-only identity copied from the route node, stable across profile workspaces. */
  logicalSourceIdentity?: string;
  content: string;
  wordCount: number;
  meta: PostMeta;
  isIndex: boolean;
  isBranch: boolean;
  lang: string;
  /** 빌드타임 OG 이미지 웹 경로. public/og/{urlPath}.png 미존재 시 null. */
  ogImagePath: string | null;
  /** 소스 파일이 위치한 디렉토리의 절대 경로 (애셋 로컬 해상도를 위해 필요) */
  sourceDir: string;
}

export interface SectionLanding {
  section: string;
  urlPath: string;
  content: string;
  meta: PostMeta;
  lang: string;
  /** 소스 파일이 위치한 디렉토리의 절대 경로 */
  sourceDir: string;
}

const contentDir = CONTENT_ROOT;
// Keyed by profile, map version and route, so no read is reused across either.
const productionPostCache = new Map<string, Post>();

export interface RouteNode {
  kind: "section" | "page" | "term";
  routePath: string;
  segments: string[];
  bundleDir: string;
  lang: string;
  meta: PostMeta;
  isIndex: boolean;
  isBranch: boolean;
  sourcePath: string;
  /** Language-neutral media base the renderer prefixes thumbnail/media URLs
   * with (indexer.ts's buildMediaPath), e.g. "/sec/". Alias nodes inherit
   * this from their canonical node. */
  mediaBasePath: string;
  isAlias?: boolean;
  canonicalRoutePath?: string;
}

export type RouteMap = Record<string, RouteNode>;

import routeMapData from "@/generated/route-map.json";

const globalRouteMap = routeMapData as unknown as RouteMap;
const ROUTE_MAP_DIGEST = createHash("sha1")
  .update(JSON.stringify(routeMapData))
  .digest("hex");

/** The only map-owned meta keys; every other key is the author's and comes from the source. */
export const DERIVED_META_KEYS = [
  "thumbnail",
  "thumbnail_origin",
  "thumbnail_source",
] as const;

export function getRouteMap(): RouteMap {
  return globalRouteMap;
}

type ReadOptions = {
  lang?: string;
};

function getDefaultLanguageCode(): LanguageCode {
  return loadSiteConfig().params.defaultLanguageCode;
}

function isLanguageCode(value: string | undefined): value is LanguageCode {
  const supportedLanguages = loadSiteConfig().params.supportedLanguages;
  return Boolean(value && supportedLanguages.includes(value as LanguageCode));
}

function buildLocalizedSegments(segments: string[], lang: string): string[] {
  const defaultLang = getDefaultLanguageCode();
  if (lang === defaultLang) return segments;
  return [lang, ...segments];
}

function buildRoutePathForLanguage(segments: string[], lang: string): string {
  return `/${internalJoinPaths(...buildLocalizedSegments(segments, lang))}/`.replace(
    /\/+/g,
    "/",
  );
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export function toComparableTime(value: unknown): number {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? 0 : value.getTime();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

export function parseNumericWeight(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim();
    if (normalized.length === 0 || normalized.toLowerCase() === "none") {
      return undefined;
    }

    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

function compareComparableDates(left: unknown, right: unknown): number {
  const leftTime = toComparableTime(left);
  const rightTime = toComparableTime(right);

  if (leftTime === rightTime) return 0;
  if (leftTime === 0) return 1;
  if (rightTime === 0) return -1;

  return rightTime - leftTime;
}

function getStableHierarchyLabel(title: unknown, fallback: string): string {
  if (typeof title === "string" && title.trim().length > 0) {
    return title.trim().toLocaleLowerCase();
  }

  return fallback.toLocaleLowerCase();
}

export type HierarchySortable = {
  meta: PostMeta;
  slug?: string;
  urlPath?: string;
  routePath?: string;
  segments?: string[];
};

export function compareHierarchyEntries(
  left: HierarchySortable,
  right: HierarchySortable,
): number {
  const leftWeight = parseNumericWeight(left.meta.weight);
  const rightWeight = parseNumericWeight(right.meta.weight);

  if (leftWeight != null && rightWeight != null && leftWeight !== rightWeight) {
    return leftWeight - rightWeight;
  }

  if (leftWeight != null && rightWeight == null) return -1;
  if (leftWeight == null && rightWeight != null) return 1;

  const leftFallback =
    left.slug ||
    left.urlPath ||
    left.routePath ||
    internalJoinPaths(...(left.segments || []));
  const rightFallback =
    right.slug ||
    right.urlPath ||
    right.routePath ||
    internalJoinPaths(...(right.segments || []));

  const titleResult = getStableHierarchyLabel(
    left.meta.title,
    leftFallback,
  ).localeCompare(getStableHierarchyLabel(right.meta.title, rightFallback));

  if (titleResult !== 0) return titleResult;

  const dateResult = compareComparableDates(left.meta.date, right.meta.date);
  if (dateResult !== 0) return dateResult;

  return leftFallback.localeCompare(rightFallback);
}

export function sortPostsForHierarchy<T extends Post>(posts: T[]): T[] {
  return [...posts].sort(compareHierarchyEntries);
}

export { normalizeSectionSlug, normalizeTaxonomySlug } from "./content/slugify";
import { normalizeSectionSlug } from "./content/slugify";
import { taxonomySlugFor } from "./content/taxonomy-slug";

function normalizeSegment(input: string): string {
  return internalSlugify(input);
}

function shouldIncludePost(post: Post, options?: ReadOptions): boolean {
  return !options?.lang || post.lang === options.lang;
}

export function isListableContentNode(node: RouteNode): boolean {
  if (node.kind === "page") return true;
  if (node.kind !== "section") return false;
  if (isDateBucketSection(node)) return false;
  return !node.isBranch || node.segments.length > 1;
}

/**
 * Read a node's post, or null when the editorial profile does not select it.
 * Selection reads the author's current source frontmatter, so a stale map
 * never keeps its own draft decision. Only selected posts are cached.
 */
function readPostFromRouteNode(node: RouteNode): Post | null {
  // NODE_ENV is the Next process mode, not editorial policy.
  const cacheEnabled = process.env.NODE_ENV === "production";
  const cacheKey = `${editorialProfile()}\u0000${ROUTE_MAP_DIGEST}\u0000${node.routePath}`;
  if (cacheEnabled) {
    const cached = productionPostCache.get(cacheKey);
    if (cached) return cached;
  }

  const absSourcePath = path.join(contentDir, node.sourcePath);
  const fileContents = fs.readFileSync(absSourcePath, "utf8");
  if (!/^(?:\uFEFF)?---\r?\n/u.test(fileContents)) {
    throw new Error("content input requires YAML frontmatter opening");
  }
  const { data, content } = parseContentSource(fileContents, absSourcePath);
  const nodeMeta = node.meta as Record<string, unknown>;
  const derived = Object.fromEntries(
    DERIVED_META_KEYS.filter((key) => key in nodeMeta).map((key) => [
      key,
      nodeMeta[key],
    ]),
  );
  const mergedMeta = {
    ...(data as Record<string, unknown>),
    ...derived,
    date: normalizeSourceDate(data, node.sourcePath),
    resources: collectResources(
      path.join(contentDir, node.bundleDir),
      node.routePath,
      node.isIndex,
    ),
  } as PostMeta;
  if (!isSelected({ ...node, meta: mergedMeta })) return null;

  const section = node.segments[0] || "posts";
  const form = normalizeContentForm(
    mergedMeta.content_kind,
    mergedMeta.content_subkind,
  );
  if (form) {
    mergedMeta.content_kind = form.kind;
    mergedMeta.content_subkind = form.subkind;
  }

  const post = {
    section,
    slug: internalJoinPaths(...node.segments.slice(1)),
    slugSegments: node.segments.slice(1),
    urlPath: node.routePath,
    sourcePath: absSourcePath,
    logicalSourceIdentity: node.sourcePath,
    content,
    wordCount: content.trim().split(/\s+/).length,
    meta: mergedMeta,
    isIndex: node.isIndex,
    isBranch: node.isBranch,
    lang: node.lang,
    ogImagePath: resolveOgImageWebPath(node.routePath),
    sourceDir: path.dirname(absSourcePath),
  };
  if (cacheEnabled) productionPostCache.set(cacheKey, post);
  return post;
}

/**
 * A flat page shares its directory with sibling posts, so it takes no markdown
 * resource; a bundle index takes only frontmatter-less markdown (a post is
 * never a resource). Images are collected either way.
 */
export function collectResources(
  bundleDir: string,
  routePath: string,
  isBundleIndex: boolean,
): Record<string, PostResource> {
  const resources: Record<string, PostResource> = {};
  if (!fs.existsSync(bundleDir) || !fs.statSync(bundleDir).isDirectory()) {
    return resources;
  }

  const entries = fs.readdirSync(bundleDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (
        entry.name === "index.md" ||
        entry.name === "_index.md" ||
        entry.name.match(/^(index|_index)\.[a-z]{2}\.md$/)
      ) {
        continue;
      }

      const filePath = path.join(bundleDir, entry.name);
      if (ext === ".md") {
        if (!isBundleIndex) continue;
        const source = fs.readFileSync(filePath, "utf8");
        if (
          /^(?:\uFEFF)?---(?!-)/u.test(source) &&
          !/^(?:\uFEFF)?---\r?\n/u.test(source)
        ) {
          throw new Error("content input requires YAML frontmatter opening");
        }
        const { data, content } = matter(source);
        if (Object.keys(data).length > 0) continue;
        resources[entry.name] = {
          ...(data as Record<string, unknown>),
          content,
          type: "content",
        };
      } else if (
        [".png", ".jpg", ".jpeg", ".gif", ".svg", ".webp"].includes(ext)
      ) {
        const blurFile = `${filePath}.blur.txt`;
        resources[entry.name] = {
          content: "",
          name: entry.name,
          ext,
          url: `${routePath}/${entry.name}`.replace(/\/+/g, "/"),
          type: "image",
          blurDataURL: fs.existsSync(blurFile)
            ? fs.readFileSync(blurFile, "utf8")
            : "",
        };
      }
    }
  }
  return resources;
}

export function getAvailableSections(): Array<{ slug: string; name: string }> {
  return [
    { slug: "posts", name: "Technical notes" },
    // Fallback names only; they match the configured section labels.
    { slug: "blog", name: "Essays & journal" },
    { slug: "til", name: "TIL" },
    { slug: "series", name: "Series" },
    { slug: "about", name: "About" },
  ];
}

export async function getSectionPosts(
  section: string,
  options?: ReadOptions & { allVariants?: boolean },
): Promise<Post[]> {
  const map = getRouteMap();
  const res: Post[] = [];
  const normalizedSection = normalizeSectionSlug(section);
  const collapsePosts = normalizedSection === "posts" && !options?.allVariants;

  for (const node of Object.values(map)) {
    if (node.isAlias) continue;

    if (isListableContentNode(node)) {
      const postSection = node.segments[0];
      if (!postSection) continue;
      const normalizedPostSection = normalizeSectionSlug(postSection);

      if (normalizedPostSection === normalizedSection) {
        if (!collapsePosts && options?.lang && node.lang !== options.lang)
          continue;

        const post = readPostFromRouteNode(node);
        if (post && (collapsePosts || shouldIncludePost(post, options))) {
          res.push(post);
        }
      }
    }
  }

  if (!options?.allVariants) {
    const grouped: Record<string, Record<string, Post>> = {};
    for (const p of res) {
      const base =
        normalizedSection === "posts" ? path.dirname(p.sourcePath) : p.slug;
      if (!grouped[base])
        grouped[base] = collapsePosts ? Object.create(null) : {};
      grouped[base][p.lang] = p;
    }

    const filtered: Post[] = [];
    const defaultLang = getDefaultLanguageCode();
    const requestedLang = options?.lang || defaultLang;
    for (const base in grouped) {
      const variants = grouped[base];
      const selected =
        variants[requestedLang] ||
        variants[defaultLang] ||
        Object.values(variants)[0];
      filtered.push(selected);
    }
    return filtered.sort((a, b) => {
      const tA = toComparableTime(a.meta.date);
      const tB = toComparableTime(b.meta.date);
      return tB - tA;
    });
  }

  return res.sort((a, b) => {
    const tA = toComparableTime(a.meta.date);
    const tB = toComparableTime(b.meta.date);
    return tB - tA;
  });
}

export async function getSectionPostVariants(
  section: string,
  slug: string[],
): Promise<Record<string, Post> | null> {
  const map = getRouteMap();
  const baseSlug = internalJoinPaths(...slug);
  const normalizedSection = normalizeSectionSlug(section);
  const candidates = Object.values(map).filter(
    (node) => !node.isAlias && node.segments[0] === normalizedSection,
  );
  const matches = candidates.filter(
    (node) => internalJoinPaths(...node.segments.slice(1)) === baseSlug,
  );
  const identities = new Set(matches.map((node) => node.bundleDir));
  if (normalizedSection === "posts" && identities.size > 1)
    throw new TypeError("Ambiguous current source variants");
  const variants: Record<string, Post> = {};
  for (const node of candidates) {
    if (
      normalizedSection === "posts"
        ? identities.has(node.bundleDir)
        : internalJoinPaths(...node.segments.slice(1)) === baseSlug
    ) {
      const post = readPostFromRouteNode(node);
      if (post) variants[post.lang] = post;
    }
  }

  return Object.keys(variants).length > 0 ? variants : null;
}

export function getSectionLanding(
  section: string,
  options?: ReadOptions & { slug?: string[] },
): SectionLanding | null {
  // This function is not async, so it cannot await getRouteMap().
  // Assuming getRouteMap() is still synchronous for this specific call,
  // or that the user intends to make this function async as well,
  // but the instruction only specified changes for async functions.
  // For now, keeping it synchronous and calling the original getRouteMap.
  const map = globalRouteMap; // Directly use globalRouteMap as getRouteMap is now async.
  const normalizedSection = normalizeSectionSlug(section);
  const baseSegments = [
    normalizedSection,
    ...(options?.slug ? options.slug : []),
  ]
    .filter(Boolean)
    .map(normalizeSegment);
  const requestedLang = options?.lang || getDefaultLanguageCode();
  const routePathCandidates = [
    buildRoutePathForLanguage(baseSegments, requestedLang),
    buildRoutePathForLanguage(baseSegments, getDefaultLanguageCode()),
    `/${internalJoinPaths(...baseSegments)}/`,
  ];
  const node = routePathCandidates
    .map((candidate) => map[candidate] ?? map[candidate.replace(/\/+$/, "")])
    .find((candidate): candidate is RouteNode => Boolean(candidate));

  // A list page, or a single page beside one (an About profile page).
  if (!node) return null;

  const post = readPostFromRouteNode(node);
  if (!post) return null;
  return {
    section,
    urlPath: post.urlPath,
    content: post.content,
    meta: post.meta,
    lang: post.lang,
    sourceDir: post.sourceDir,
  };
}

export async function getAllContentPosts(
  options?: ReadOptions,
): Promise<Post[]> {
  const map = getRouteMap();
  const res: Post[] = [];

  for (const node of Object.values(map)) {
    if (node.isAlias) continue;

    if (isListableContentNode(node)) {
      const post = readPostFromRouteNode(node);
      if (post && shouldIncludePost(post, options)) {
        res.push(post);
      }
    }
  }

  return res.sort((a, b) => {
    const tA = toComparableTime(a.meta.date);
    const tB = toComparableTime(b.meta.date);
    return tB - tA;
  });
}

export async function getSectionPostBySlug(
  section: string,
  slug: string[],
  lang?: string,
): Promise<Post | null> {
  const decoded = slug.map((segment) => {
    const value = decodeURIComponent(segment);
    if (
      !value ||
      Array.from(value).some(
        (character) =>
          character.charCodeAt(0) <= 32 ||
          [127, 47, 92, 63, 35, 37].includes(character.charCodeAt(0)),
      ) ||
      value === "." ||
      value === ".."
    ) {
      throw new TypeError("Invalid canonical route segment");
    }
    return value;
  });
  const parsedLang = isLanguageCode(decoded[0]) ? decoded[0] : undefined;
  const currentLang = lang || parsedLang || getDefaultLanguageCode();
  if (
    !isLanguageCode(currentLang) ||
    (parsedLang && parsedLang !== currentLang)
  )
    return null;
  const segments = [
    normalizeSectionSlug(section),
    ...(parsedLang ? decoded.slice(1) : decoded),
  ];
  const node = getRouteMap()[buildRoutePathForLanguage(segments, currentLang)];
  return node && !node.isAlias && node.lang === currentLang
    ? readPostFromRouteNode(node)
    : null;
}

export async function getTaxonomyIndex(options?: ReadOptions): Promise<{
  tags: TaxonomyItem[];
  categories: TaxonomyItem[];
  series: TaxonomyItem[];
  localized: Record<
    string,
    { tags: TaxonomyItem[]; categories: TaxonomyItem[]; series: TaxonomyItem[] }
  >;
}> {
  const primaryOptions = {
    ...options,
    lang: options?.lang ?? getDefaultLanguageCode(),
  };
  const langs = Array.from(
    new Set([
      getDefaultLanguageCode(),
      ...Object.values(getRouteMap()).map((node) => node.lang),
    ]),
  ).sort();
  const localized: Record<
    string,
    { tags: TaxonomyItem[]; categories: TaxonomyItem[]; series: TaxonomyItem[] }
  > = {};

  for (const l of langs) {
    const seriesEntries = await getAllSeries({ ...options, lang: l });
    localized[l] = {
      tags: (await getAllTaxonomies("tags", { ...options, lang: l })).filter(
        (item) => item.count >= 2,
      ),
      categories: await getAllTaxonomies("categories", { ...options, lang: l }),
      series: seriesEntries.map((s) => ({
        name: s.title,
        slug: s.slug,
        count: s.postCount,
        representativePost: s.posts[0]
          ? {
              urlPath: s.posts[0].urlPath,
              ogImagePath: s.posts[0].ogImagePath,
            }
          : null,
        taxonomyCoverPath: s.coverImagePath,
      })),
    };
  }

  const tags = (await getAllTaxonomies("tags", primaryOptions)).filter(
    (item) => item.count >= 2,
  );
  const categories = await getAllTaxonomies("categories", primaryOptions);
  const rawSeries = await getAllSeries(primaryOptions);
  const series = rawSeries.map((s) => ({
    name: s.title,
    slug: s.slug,
    count: s.postCount,
    representativePost: s.posts[0]
      ? {
          urlPath: s.posts[0].urlPath,
          ogImagePath: s.posts[0].ogImagePath,
        }
      : null,
    taxonomyCoverPath: s.coverImagePath,
  }));

  return {
    tags,
    categories,
    series,
    localized,
  };
}

export async function getAllTaxonomies(
  type: "categories" | "tags",
  options?: ReadOptions,
): Promise<TaxonomyItem[]> {
  // getAllContentPosts returns posts sorted by date desc — first encounter = most recent post
  const posts = await getAllContentPosts(options);
  const grouped: Record<
    string,
    { name: string; count: number; representativeUrlPath: string }
  > = Object.create(null);

  posts.forEach((post: Post) => {
    const items = type === "categories" ? post.meta.categories : post.meta.tags;
    if (Array.isArray(items)) {
      items.forEach((item) => {
        if (typeof item === "string" && item.trim()) {
          const normalizedName = item.trim();
          const slug = taxonomySlugFor(normalizedName, type);
          if (!slug) return;
          if (!grouped[slug]) {
            grouped[slug] = {
              name: normalizedName,
              count: 1,
              representativeUrlPath: post.urlPath,
            };
            return;
          }
          grouped[slug].count += 1;
          const currentName = grouped[slug].name;
          if (normalizedName.localeCompare(currentName) < 0) {
            grouped[slug].name = normalizedName;
          }
        }
      });
    }
  });

  const lang = options?.lang ?? getDefaultLanguageCode();
  return Object.entries(grouped)
    .map(([slug, data]) => ({
      // A category shows its dictionary label; a tag its registry label.
      name:
        type === "categories"
          ? categoryDisplayName(data.name, lang)
          : tagDisplayName(slug, lang),
      count: data.count,
      slug,
      representativePost: {
        urlPath: data.representativeUrlPath,
        ogImagePath: resolveOgImageWebPath(data.representativeUrlPath),
      },
      taxonomyCoverPath: resolveOgImageWebPath(`/${type}/${slug}/`),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function seriesSortable(post: Post) {
  const source = path
    .join("content", path.relative(CONTENT_ROOT, post.sourcePath))
    .split(path.sep)
    .join("/");
  return {
    source,
    date: String(post.meta.date ?? ""),
    title: post.meta.title ?? "",
  };
}

export async function getAllSeries(
  options?: ReadOptions,
): Promise<SeriesEntry[]> {
  const posts = await getAllContentPosts(options);
  const defaultLang = getDefaultLanguageCode();
  const requestedLang = options?.lang || defaultLang;
  const grouped: Record<
    string,
    {
      title: string;
      record: SeriesRecord | null;
      postsBySlug: Record<string, Record<string, Post>>;
      sections: Set<string>;
    }
  > = Object.create(null);

  for (const post of posts) {
    const seriesTitle =
      typeof post.meta.series === "string" ? post.meta.series.trim() : "";
    if (!seriesTitle) continue;

    // The catalog owns the stable series slug; a title change never moves the URL.
    const record = resolveSeries(seriesTitle);
    const slug = record?.slug ?? taxonomySlugFor(seriesTitle, "series");
    if (!slug) continue;

    if (!grouped[slug]) {
      grouped[slug] = {
        title: record
          ? (record.localized_titles?.[requestedLang] ?? record.title)
          : seriesTitle,
        record,
        postsBySlug: Object.create(null),
        sections: new Set(),
      };
    }

    const postSlug = post.slug;
    if (!grouped[slug].postsBySlug[postSlug]) {
      grouped[slug].postsBySlug[postSlug] = Object.create(null);
    }
    grouped[slug].postsBySlug[postSlug][post.lang] = post;
    grouped[slug].sections.add(post.section);

    // Uncatalogued series keep the earliest alphabetical title.
    if (!record && seriesTitle.localeCompare(grouped[slug].title) < 0) {
      grouped[slug].title = seriesTitle;
    }
  }

  return Object.entries(grouped)
    .filter(([, data]) => Object.keys(data.postsBySlug).length >= 1)
    .map(([slug, data]) => {
      const selectedPosts = Object.values(data.postsBySlug).map((variants) => {
        return (
          variants[requestedLang] ||
          variants[defaultLang] ||
          Object.values(variants)[0]
        );
      });

      const sortedPosts = selectedPosts.sort((a, b) =>
        compareSeriesMembers(data.record, seriesSortable(a), seriesSortable(b)),
      );

      const sections = [...data.sections].sort();
      const firstPost = sortedPosts[0];

      return {
        slug,
        title: data.title,
        postCount: sortedPosts.length,
        sections,
        posts: sortedPosts,
        coverImagePath:
          resolveOgImageWebPath(`/series/${slug}/`) ??
          (firstPost ? resolveOgImageWebPath(firstPost.urlPath) : null),
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

export async function getPostsByTaxonomy(
  taxonomy: "tags" | "categories",
  slug: string,
  options?: ReadOptions,
): Promise<Post[]> {
  const normalized = taxonomySlugFor(slug, taxonomy);
  const posts = await getAllContentPosts(options);

  if (taxonomy === "tags") {
    return posts.filter((post: Post) =>
      toStringArray(post.meta.tags).some(
        (tag: string) => taxonomySlugFor(tag, taxonomy) === normalized,
      ),
    );
  }

  return posts.filter((post: Post) =>
    toStringArray(post.meta.categories).some(
      (category: string) => taxonomySlugFor(category, taxonomy) === normalized,
    ),
  );
}

export interface TaxonomyRouteSelection {
  term: string;
  section: string | null;
  page: number;
}

function parsePageSegment(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : null;
}

// slug patterns: [term] | [term,"page",n] | [term,section] | [term,section,"page",n]
export function parseTaxonomyRouteSlug(
  slug: string[],
): TaxonomyRouteSelection | null {
  if (!Array.isArray(slug) || slug.length === 0 || slug.length > 4) {
    return null;
  }
  const [term, ...rest] = slug;
  if (!term) return null;

  if (rest.length === 0) return { term, section: null, page: 1 };

  if (rest[0] === "page") {
    if (rest.length !== 2) return null;
    const page = parsePageSegment(rest[1]);
    return page === null ? null : { term, section: null, page };
  }

  const section = rest[0];
  if (!section) return null;
  if (rest.length === 1) return { term, section, page: 1 };
  if (rest.length === 3 && rest[1] === "page") {
    const page = parsePageSegment(rest[2]);
    return page === null ? null : { term, section, page };
  }
  return null;
}

/** Posts a tag page lists in one language, optionally within one section. */
export async function countTagPagePosts(
  term: string,
  section: string | null | undefined,
  lang: string,
): Promise<number> {
  const posts = await getPostsByTaxonomy("tags", term, { lang });
  return filterPostsBySection(posts, section).length;
}

export function filterPostsBySection<T extends Post>(
  posts: T[],
  section?: string | null,
): T[] {
  if (!section) return posts;
  const normalized = normalizeSectionSlug(section);
  if (!normalized) return posts;
  return posts.filter(
    (post) => normalizeSectionSlug(post.section) === normalized,
  );
}

export function buildTaxonomySectionCounts(
  posts: Post[],
  taxonomy: "tags" | "categories",
): Record<string, Record<string, number>> {
  const counts: Record<string, Record<string, number>> = Object.create(null);
  for (const post of posts) {
    const sectionSlug = normalizeSectionSlug(post.section);
    if (!sectionSlug) continue;
    const terms =
      taxonomy === "tags"
        ? toStringArray(post.meta.tags)
        : toStringArray(post.meta.categories);
    const termSlugs = new Set(
      terms.map((term) => taxonomySlugFor(term, taxonomy)).filter(Boolean),
    );
    for (const termSlug of termSlugs) {
      counts[termSlug] ??= Object.create(null);
      counts[termSlug][sectionSlug] = (counts[termSlug][sectionSlug] ?? 0) + 1;
    }
  }
  return counts;
}

export interface SeriesNavigation {
  seriesTitle: string;
  currentIndex: number;
  total: number;
  prev: Post | null;
  next: Post | null;
}

export async function getSeriesNavigation(
  post: Post,
): Promise<SeriesNavigation | null> {
  const seriesTitle =
    typeof post.meta.series === "string" ? post.meta.series.trim() : "";
  if (!seriesTitle) return null;

  // Same catalog slug and comparator as getAllSeries, across sections.
  const record = resolveSeries(seriesTitle);
  const seriesSlug = seriesSlugForTitle(seriesTitle);
  if (!seriesSlug) return null;
  const allPosts = await getAllContentPosts({ lang: post.lang });
  const seriesPosts = allPosts
    .filter(
      (p) =>
        typeof p.meta.series === "string" &&
        p.meta.series.trim().length > 0 &&
        seriesSlugForTitle(p.meta.series.trim()) === seriesSlug,
    )
    .sort((a, b) =>
      compareSeriesMembers(record, seriesSortable(a), seriesSortable(b)),
    );

  if (seriesPosts.length < 2) return null;

  const currentIdx = seriesPosts.findIndex((p) => p.urlPath === post.urlPath);
  if (currentIdx === -1) return null;

  return {
    seriesTitle,
    currentIndex: currentIdx + 1,
    total: seriesPosts.length,
    prev: currentIdx > 0 ? seriesPosts[currentIdx - 1] : null,
    next:
      currentIdx < seriesPosts.length - 1 ? seriesPosts[currentIdx + 1] : null,
  };
}

export async function getRelatedPosts(post: Post, limit = 5): Promise<Post[]> {
  const siteConfig = loadSiteConfig();
  const all = await getAllContentPosts({ lang: post.lang });
  const candidates = all.filter(
    (candidate: Post) =>
      candidate.section !== "about" && candidate.slugSegments.length > 0,
  );
  return selectRelatedPosts(
    post,
    candidates,
    limit,
    siteConfig.params.article?.related,
  );
}

export function paginatePosts<T>(
  posts: T[],
  currentPage: number,
  perPage: number,
): {
  page: number;
  perPage: number;
  totalItems: number;
  totalPages: number;
  items: T[];
} {
  const safePerPage = Math.max(1, perPage);
  const safeCurrentPage = Number.isFinite(currentPage)
    ? Math.floor(currentPage)
    : 1;
  const totalItems = posts.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePerPage));
  const page = Math.min(Math.max(1, safeCurrentPage), totalPages);
  const start = (page - 1) * safePerPage;
  return {
    page,
    perPage: safePerPage,
    totalItems,
    totalPages,
    items: posts.slice(start, start + safePerPage),
  };
}

export async function getPostBySlug(slug: string[]): Promise<Post | null> {
  return await getSectionPostBySlug("posts", slug);
}

export async function getAllPosts(): Promise<Post[]> {
  return await getSectionPosts("posts");
}

export interface FolderTreeNode {
  name: string;
  type: "folder" | "file";
  slug: string;
  urlPath?: string;
  title?: string;
  children?: FolderTreeNode[];
  lang?: string;
}

export function getSectionTree(
  section: string,
  options?: ReadOptions,
): FolderTreeNode[] {
  const map = getRouteMap();
  const normalizedSection = normalizeSectionSlug(section);
  const currentLang = options?.lang || getDefaultLanguageCode();

  const nodes = Object.values(map).filter(
    (n) =>
      !n.isAlias &&
      isSelected(n) &&
      n.segments[0] === normalizedSection &&
      n.lang === currentLang,
  );

  const buildTreeItems = (parentSegments: string[]): FolderTreeNode[] => {
    return nodes
      .filter((n) => {
        const nodeParts = n.segments;
        return (
          nodeParts.length === parentSegments.length + 1 &&
          parentSegments.every((seg, idx) => nodeParts[idx] === seg)
        );
      })
      .sort(compareHierarchyEntries)
      .map((n) => {
        // Node shape, not the folder bundle, decides the tree type: a storage-root
        // leaf is an index.md bundle yet still a page.
        const isFolder = n.isBranch || n.kind === "section";
        return {
          name: n.meta.title || n.segments[n.segments.length - 1],
          title: n.meta.title,
          type: isFolder ? "folder" : "file",
          slug: internalJoinPaths(...n.segments.slice(1)),
          urlPath: n.routePath,
          children: isFolder ? buildTreeItems(n.segments) : undefined,
          lang: n.lang,
        };
      });
  };

  return buildTreeItems([normalizedSection]);
}

export function getAllSectionsTree(
  options?: ReadOptions,
): Record<string, FolderTreeNode[]> {
  const sections = getAvailableSections();
  const result: Record<string, FolderTreeNode[]> = {};
  for (const s of sections) {
    result[s.slug] = getSectionTree(s.slug, options);
  }
  return result;
}

export function getBreadcrumbTitle(
  section: string,
  segments: string[],
  lang?: string,
): string {
  const map = getRouteMap();
  const siteConfig = loadSiteConfig();
  const normalizedSection = normalizeSectionSlug(section);
  const normalizedSegments = segments.map(normalizeSegment);
  const targetLang = lang || getDefaultLanguageCode();
  const routePathCandidates = [
    buildRoutePathForLanguage(
      [normalizedSection, ...normalizedSegments],
      targetLang,
    ),
    buildRoutePathForLanguage(
      [normalizedSection, ...normalizedSegments],
      getDefaultLanguageCode(),
    ),
    `/${internalJoinPaths(normalizedSection, ...normalizedSegments)}/`,
  ].map((candidate) => candidate.toLowerCase());
  const node = routePathCandidates
    .map((candidate) => map[candidate])
    .find((candidate): candidate is RouteNode => Boolean(candidate));
  if (node && node.meta.title) return node.meta.title;

  if (segments.length === 0) {
    const menu = siteConfig.menus?.main?.find(
      (m) =>
        m.url.replace(/\//g, "").toLowerCase() === section.toLowerCase() ||
        m.identifier?.toLowerCase() === section.toLowerCase(),
    );
    if (menu) return menu.name;
    const available = getAvailableSections().find((s) => s.slug === section);
    if (available) return available.name;
  }

  const last = segments[segments.length - 1];
  if (!last) return section;
  return last.charAt(0).toUpperCase() + last.slice(1).replace(/-/g, " ");
}

export interface TaxonomyItem {
  name: string;
  count: number;
  slug: string;
  /** 최신 글 날짜(ISO). taxonomy-index.json에서 제공; 업데이트순 정렬용. */
  updated?: string;
  /** 대표 포스트 OG 이미지 (빌드타임 fs.existsSync 확인). P0 단계. */
  representativePost: {
    urlPath: string;
    /** `/og/{path}.png` 웹 경로. 파일 미존재 시 null. */
    ogImagePath: string | null;
  } | null;
  /** P3: Satori로 생성된 taxonomy 전용 커버 이미지 경로. P3 전까지 null. */
  taxonomyCoverPath: string | null;
}

export interface SeriesEntry {
  slug: string;
  title: string;
  postCount: number;
  /** 포함된 섹션 목록 (알파벳 오름차순). `sections[0]`을 family 결정에 사용. */
  sections: string[];
  /** 시리즈 내 포스트 (meta.order ASC → meta.date ASC). order 없으면 Infinity 취급. */
  posts: Post[];
  /** 첫 포스트(posts[0]) OG 이미지 웹 경로. 파일 미존재 시 null. */
  coverImagePath: string | null;
}

/**
 * urlPath에 대응하는 빌드된 OG 이미지의 웹 경로를 반환. 파일 미존재 시 null.
 * optimize-images.mjs 파이프라인과 통합: AVIF → WebP → PNG 순서로 최적 포맷 반환.
 */
function resolveOgImageWebPath(urlPath: string): string | null {
  const normalized = urlPath.replace(/^\/|\/$/g, "");
  if (!normalized) return null;
  const basePath = path.join(process.cwd(), "public", "og", normalized);
  for (const ext of ["avif", "webp", "png"]) {
    if (fs.existsSync(`${basePath}.${ext}`)) return `/og/${normalized}.${ext}`;
  }
  return null;
}
