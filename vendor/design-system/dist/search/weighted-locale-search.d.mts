/**
 * `@buenhyden/design-system/search/weighted-locale-search`
 * Pure, framework-agnostic O(1) inverted token/prefix index with weighted multi-field ranking
 * for Korean/English (CJK + Latin) static editorial & portfolio archives.
 *
 * Zero external imports — safe in both RSC/Node build scripts and browser clients.
 */
interface WeightedSearchDocument<TGroup extends string = string> {
    id: string;
    group: TGroup;
    title: string;
    subtitle?: string;
    badge?: string;
    keywords?: string;
    tags?: readonly string[];
    href?: string;
    locale?: string;
}
interface WeightedSearchWeights {
    titleExact: number;
    titlePrefix: number;
    titleSubstring: number;
    tagMatch: number;
    subtitleMatch: number;
    keywordMatch: number;
    badgeMatch: number;
}
declare const DEFAULT_SEARCH_WEIGHTS: Readonly<WeightedSearchWeights>;
interface WeightedSearchIndexEntry<T extends WeightedSearchDocument = WeightedSearchDocument> {
    item: T;
    normTitle: string;
    normSubtitle: string;
    normBadge: string;
    normTags: string;
    normKeywords: string;
    haystack: string;
}
interface WeightedLocaleSearchIndex<T extends WeightedSearchDocument = WeightedSearchDocument> {
    locale: string;
    entries: WeightedSearchIndexEntry<T>[];
    invertedTokens: Map<string, number[]>;
}
interface WeightedSearchMatch<T extends WeightedSearchDocument = WeightedSearchDocument> {
    item: T;
    score: number;
    matchedTokens: string[];
}
interface WeightedSearchQueryOptions<TGroup extends string = string> {
    scope?: 'All' | TGroup | readonly TGroup[];
    limit?: number;
    weights?: Partial<WeightedSearchWeights>;
}
/**
 * Strips a trailing Korean postposition particle from a Hangul token when the remaining
 * stem has at least 2 characters, improving recall for inflected CJK queries.
 */
declare function stripKoreanParticles(token: string): string;
/**
 * Normalizes a text string for case-insensitive, locale-aware matching (CJK + Latin).
 */
declare function normalizeLocaleSearchText(text: string): string;
/**
 * Splits a raw query or corpus fragment into normalized, deduplicated tokens.
 */
declare function tokenizeLocaleQuery(rawText: string): string[];
/**
 * Builds an O(1) inverted token + 2..12-char prefix index for a collection of documents.
 */
declare function createWeightedLocaleSearchIndex<T extends WeightedSearchDocument>(items: readonly T[], locale?: string): WeightedLocaleSearchIndex<T>;
/**
 * Executes a weighted, token-intersected query against a prebuilt locale search index
 * and returns scored matches sorted descending by relevance (preserving source order on ties).
 */
declare function queryWeightedLocaleSearchIndex<T extends WeightedSearchDocument<TGroup>, TGroup extends string = T['group']>(index: WeightedLocaleSearchIndex<T>, rawQuery: string, options?: WeightedSearchQueryOptions<TGroup>): WeightedSearchMatch<T>[];
/**
 * Convenience wrapper returning ranked document items directly.
 */
declare function searchWeightedLocaleDocuments<T extends WeightedSearchDocument<TGroup>, TGroup extends string = T['group']>(index: WeightedLocaleSearchIndex<T>, rawQuery: string, options?: WeightedSearchQueryOptions<TGroup>): T[];

export { DEFAULT_SEARCH_WEIGHTS, type WeightedLocaleSearchIndex, type WeightedSearchDocument, type WeightedSearchIndexEntry, type WeightedSearchMatch, type WeightedSearchQueryOptions, type WeightedSearchWeights, createWeightedLocaleSearchIndex, normalizeLocaleSearchText, queryWeightedLocaleSearchIndex, searchWeightedLocaleDocuments, stripKoreanParticles, tokenizeLocaleQuery };
