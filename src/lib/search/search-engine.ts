import type { LanguageCode } from "@/lib/config/site-config";
import {
  CONTENT_KIND_KEYS,
  type PublicAreaIdentity,
  type PublicViewIdentity,
  type PublicFormIdentity,
} from "@/lib/content/classification-catalogue";
import type { ContentKind } from "@/lib/content/content-metadata";
import type FuseType from "fuse.js";
import type { IFuseOptions } from "fuse.js";
import { normalizeSearchRuntimeConfig } from "@/lib/config/search-settings";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import { projectPublicThumbnail } from "../../../scripts/lib/media/common-search-media.mjs";
export {
  normalizeSearchRuntimeConfig,
  type SearchRuntimeConfig,
} from "@/lib/config/search-settings";

export interface SearchDocument {
  key: string;
  title: string;
  urlPath: string;
  description?: string;
  section: string;
  lang: string;
  contentKind?: ContentKind;
  contentSubkind?: string;
  date?: string;
  knowledgeAreas?: readonly string[];
  thumbnail?: ResolvedThumbnail;
}

/**
 * A scope is a classification, never a free-text facet. Its key is validated
 * against the catalogue so a stale or hand-edited link degrades to the full
 * corpus rather than to an empty result set.
 */
export type SearchScope =
  | { family: "form"; key: ContentKind }
  | { family: "area" | "view"; key: string };
export type SearchCatalogue = Readonly<{
  areas: readonly PublicAreaIdentity[];
  views: readonly PublicViewIdentity[];
  forms: readonly PublicFormIdentity[];
}>;

export interface SearchOptions {
  language: LanguageCode;
  scope?: SearchScope | readonly SearchScope[];
  catalogue?: SearchCatalogue;
  limit?: number | "all";
}

export interface SearchEngine {
  search(query: string, options: SearchOptions): SearchDocument[];
}

type SearchDocumentCandidate = {
  title?: unknown;
  urlPath?: unknown;
  url?: unknown;
  description?: unknown;
  content?: unknown;
  tags?: unknown;
  categories?: unknown;
  section?: unknown;
  lang?: unknown;
  segments?: unknown;
  contentKind?: unknown;
  contentSubkind?: unknown;
  date?: unknown;
  knowledgeAreas?: unknown;
  knowledgeArea?: unknown;
  thumbnail?: unknown;
};

type IndexedSearchDocument = SearchDocument & {
  content?: string;
  tags: string[];
  categories: string[];
};

const FUSE_OPTIONS: IFuseOptions<IndexedSearchDocument> = {
  keys: [
    { name: "title", weight: 0.55 },
    { name: "description", weight: 0.2 },
    { name: "content", weight: 0.1 },
    { name: "tags", weight: 0.075 },
    { name: "categories", weight: 0.075 },
  ],
  threshold: 0.3,
  ignoreLocation: true,
};

let indexPromise: Promise<unknown> | null = null;

export const SEARCH_QUERY_MAX_LENGTH = 200;

export function normalizeSearchQuery(value: unknown): string {
  if (typeof value !== "string") return "";
  return Array.from(value.trim().replace(/\s+/g, " "))
    .slice(0, SEARCH_QUERY_MAX_LENGTH)
    .join("");
}

function normalizeText(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
}

function normalizeTextList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .map(normalizeText)
    .filter((item): item is string => item !== undefined);
}

function normalizePath(value: unknown): string | undefined {
  const normalized = normalizeText(value);
  if (!normalized) return undefined;
  if (/^https?:\/\//i.test(normalized)) return normalized;

  const segments = normalized
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);

  return segments.length === 0 ? "/" : `/${segments.join("/")}/`;
}

function normalizeSection(value: unknown, segments: unknown): string {
  const explicit = normalizeText(value);
  if (explicit) return explicit;

  if (Array.isArray(segments)) {
    const firstSegment = normalizeText(segments[0]);
    if (firstSegment) return firstSegment;
  }

  return "archive";
}

function normalizeLanguage(value: unknown): string {
  return normalizeText(value)?.toLowerCase() ?? "en";
}

function normalizeIndexedSearchDocuments(
  value: unknown,
): IndexedSearchDocument[] {
  if (!Array.isArray(value)) return [];

  const deduped = new Map<string, IndexedSearchDocument>();

  for (const rawItem of value) {
    if (typeof rawItem !== "object" || rawItem === null) continue;

    const item = rawItem as SearchDocumentCandidate;
    const title = normalizeText(item.title);
    const urlPath = normalizePath(item.urlPath ?? item.url);
    if (!title || !urlPath) continue;

    const lang = normalizeLanguage(item.lang);
    const key = `${lang}::${urlPath}`;
    if (deduped.has(key)) continue;

    deduped.set(key, {
      key,
      title,
      thumbnail:
        item.thumbnail === undefined
          ? undefined
          : (projectPublicThumbnail(
              item.thumbnail,
              (item.thumbnail as ResolvedThumbnail)?.origin,
            ) as ResolvedThumbnail),
      urlPath,
      description: normalizeText(item.description),
      content: normalizeText(item.content),
      tags: normalizeTextList(item.tags),
      categories: normalizeTextList(item.categories),
      section: normalizeSection(item.section, item.segments),
      lang,
      contentKind: normalizeContentKind(item.contentKind),
      contentSubkind: normalizeText(item.contentSubkind),
      date: normalizeText(item.date),
      knowledgeAreas: normalizeTextList(
        item.knowledgeAreas ?? (item.knowledgeArea ? [item.knowledgeArea] : []),
      ),
    });
  }

  return [...deduped.values()];
}

function normalizeContentKind(value: unknown): ContentKind | undefined {
  const candidate = normalizeText(value);
  return candidate && CONTENT_KIND_KEYS.includes(candidate as ContentKind)
    ? (candidate as ContentKind)
    : undefined;
}

/**
 * Returns the corpus unchanged when no scope is given, and also when the scope
 * names something outside the catalogue. An unrecognized scope is normalized
 * away rather than applied, so a stale link reads as the full corpus instead of
 * as a search that found nothing.
 */
export function isSearchScopeRegistered(
  scope: SearchScope,
  catalogue?: SearchCatalogue,
): boolean {
  if (scope.family === "form")
    return catalogue
      ? catalogue.forms.some((form) => form.key === scope.key)
      : CONTENT_KIND_KEYS.includes(scope.key);
  if (scope.family === "area")
    return catalogue?.areas.some((area) => area.slug === scope.key) ?? false;
  if (scope.family === "view")
    return catalogue?.views.some((view) => view.key === scope.key) ?? false;
  return false;
}

function applyScope(
  documents: readonly IndexedSearchDocument[],
  scope: SearchOptions["scope"],
  catalogue?: SearchCatalogue,
): readonly IndexedSearchDocument[] {
  if (!scope) return documents;

  const scopes: readonly SearchScope[] = Array.isArray(scope)
    ? scope
    : [scope as SearchScope];
  return scopes
    .filter((item) => isSearchScopeRegistered(item, catalogue))
    .reduce<readonly IndexedSearchDocument[]>((items, facet) => {
      if (facet.family === "area")
        return items.filter((item) => item.knowledgeAreas?.includes(facet.key));
      if (facet.family === "view") {
        const members = catalogue!.views.find(
          (view) => view.key === facet.key,
        )!.members;
        return items.filter((item) =>
          item.knowledgeAreas?.some((area) => members.includes(area)),
        );
      }
      return items.filter((item) => item.contentKind === facet.key);
    }, documents);
}

function toSearchDocument(item: IndexedSearchDocument): SearchDocument {
  return {
    key: item.key,
    title: item.title,
    urlPath: item.urlPath,
    description: item.description,
    section: item.section,
    lang: item.lang,
    contentKind: item.contentKind,
    contentSubkind: item.contentSubkind,
    date: item.date,
    knowledgeAreas: item.knowledgeAreas,
    ...(item.thumbnail ? { thumbnail: item.thumbnail } : {}),
  };
}

export function normalizeSearchDocuments(value: unknown): SearchDocument[] {
  return normalizeIndexedSearchDocuments(value).map(toSearchDocument);
}

export async function createSearchEngine(
  rawIndex: unknown,
  runtimeConfig?: unknown,
): Promise<SearchEngine> {
  if (!Array.isArray(rawIndex)) {
    throw new TypeError("Search index must be an array");
  }
  const { limit: configuredLimit, ...config } =
    normalizeSearchRuntimeConfig(runtimeConfig);

  const [{ default: Fuse }, documents] = await Promise.all([
    import("fuse.js"),
    Promise.resolve(normalizeIndexedSearchDocuments(rawIndex)),
  ]);
  const fuse = new Fuse(documents, {
    ...FUSE_OPTIONS,
    ...config,
    keys: config.keys ? [...config.keys] : FUSE_OPTIONS.keys,
    ignoreLocation:
      config.location === undefined && config.distance === undefined,
    getFn: (document, path) => {
      const field = Array.isArray(path) ? path.join(".") : path;
      const value = document[field as keyof IndexedSearchDocument];
      if (typeof value === "string") return value.normalize("NFC");
      return Array.isArray(value)
        ? value.map((item) => String(item).normalize("NFC"))
        : [];
    },
  }) as FuseType<IndexedSearchDocument>;

  return {
    search(query, { language, scope, catalogue, limit }) {
      // The corpus is scoped first and ranked second. An empty query used to
      // short-circuit ahead of any filtering, which made a scope-only search
      // — the whole point of a classification link — return nothing.
      const scoped = applyScope(documents, scope, catalogue).filter(
        (item) => item.lang === language,
      );
      const normalizedQuery = normalizeSearchQuery(query).normalize("NFC");

      const ordered = normalizedQuery
        ? fuse
            .search(normalizedQuery)
            .map(({ item }) => item)
            .filter((item) => scoped.includes(item))
        : scoped;

      const resultLimit = limit ?? configuredLimit;
      return (
        typeof resultLimit === "number"
          ? ordered.slice(0, resultLimit)
          : ordered
      ).map(toSearchDocument);
    },
  };
}

export async function loadSearchEngine(
  fetcher: typeof fetch = fetch,
  runtimeConfig?: unknown,
): Promise<SearchEngine> {
  const config = normalizeSearchRuntimeConfig(runtimeConfig);
  indexPromise ??= fetcher("/search-index.json").then((response) => {
    if (!response.ok) {
      throw new Error(`Failed to load search index: ${response.status}`);
    }
    return response.json();
  });
  const pending = indexPromise;
  try {
    return await createSearchEngine(await pending, config);
  } catch (error) {
    if (indexPromise === pending) indexPromise = null;
    throw error;
  }
}

export function resetSearchEngineCacheForTests(): void {
  indexPromise = null;
}
