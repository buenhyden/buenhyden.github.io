/**
 * Related-posts ("이어서 읽기") relevance scoring.
 *
 * One rule for every section (일관성): a candidate earns points for sharing
 * the post's series, categories, tags, and title topic keywords. Only candidates at or
 * above the configured minimum score appear. Weights and the threshold live in
 * config/_default/params.toml under [article.related]; there is no
 * recency filler, so an empty rail means "nothing related enough".
 */
export interface RelatedCandidate {
  urlPath: string;
  lang?: string;
  meta: {
    title: string;
    date?: unknown;
    categories?: string[];
    tags?: string[];
    series?: unknown;
  };
}

export interface RelatedWeights {
  seriesWeight: number;
  categoryWeight: number;
  tagWeight: number;
  titleWeight: number;
  minScore: number;
}

export const DEFAULT_RELATED_WEIGHTS: RelatedWeights = {
  seriesWeight: 3,
  categoryWeight: 2,
  tagWeight: 1,
  titleWeight: 1,
  minScore: 2,
};

function toTime(date: unknown): number {
  if (typeof date !== "string" && !(date instanceof Date)) return 0;
  const time = new Date(date as string | Date).getTime();
  return Number.isFinite(time) ? time : 0;
}

export const GENERIC_TAXONOMY_TERMS = new Set([
  "learning",
  "general",
  "permanent",
  "til",
  "blog",
  "posts",
  "uncategorized",
  "note",
  "notes",
  "misc",
  "tech",
  "cs",
  "knowledge",
  "document",
  "documentation",
  "archive",
  "article",
  "articles",
  "guide",
  "guides",
  "tutorial",
  "tutorials",
  "study",
  "summary",
  "overview",
  "intro",
  "introduction",
  "memo",
  "memos",
  "reference",
  "references",
  "resource",
  "resources",
  "draft",
  "active",
  "completed",
  "learning-log",
  "daily",
  "daily-log",
  "journal",
]);

function isGenericTaxonomyTerm(term: string): boolean {
  if (GENERIC_TAXONOMY_TERMS.has(term)) return true;
  if (/^\d{1,4}$/.test(term)) return true;
  return false;
}

function normalizedList(values: string[] | undefined): string[] {
  return (values ?? [])
    .map((value) => value.trim().toLowerCase())
    .filter((val) => val.length > 0 && !isGenericTaxonomyTerm(val));
}

function sharedCount(a: string[], b: string[]): number {
  const set = new Set(a);
  return b.filter((value) => set.has(value)).length;
}

function normalizedSeries(post: RelatedCandidate): string {
  return typeof post.meta.series === "string"
    ? post.meta.series.trim().toLowerCase()
    : "";
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "using",
  "how",
  "what",
  "why",
  "note",
  "notes",
  "guide",
  "intro",
  "overview",
  "summary",
  "study",
  "part",
  "page",
  "년",
  "월",
  "일",
  "관한",
  "노트",
  "정리",
  "기록",
  "작성",
  "방법",
  "개념",
  "이해",
  "소개",
  "기초",
  "입문",
  "실전",
  "사용법",
  "가이드",
  "개요",
  "연습",
  "풀이",
  "모음",
]);

function extractTitleTokens(title: string): Set<string> {
  const tokens = title
    .toLowerCase()
    .replace(/[^\w가-힣\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t) && !/^\d+$/.test(t));
  return new Set(tokens);
}

function computeTokenOverlap(titleA: string, titleB: string): number {
  const setA = extractTitleTokens(titleA);
  const setB = extractTitleTokens(titleB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let matches = 0;
  for (const token of setB) {
    if (setA.has(token)) matches++;
  }
  return matches;
}

export function scoreRelatedCandidate(
  post: RelatedCandidate,
  candidate: RelatedCandidate,
  weights: RelatedWeights,
): number {
  // Enforce language isolation when language is available
  if (post.lang && candidate.lang && post.lang !== candidate.lang) {
    return 0;
  }

  const series = normalizedSeries(post);
  const sameSeries =
    series.length > 0 && normalizedSeries(candidate) === series;

  const categoryScore =
    sharedCount(
      normalizedList(post.meta.categories),
      normalizedList(candidate.meta.categories),
    ) * weights.categoryWeight;

  const tagScore =
    sharedCount(
      normalizedList(post.meta.tags),
      normalizedList(candidate.meta.tags),
    ) * weights.tagWeight;

  const titleScore =
    computeTokenOverlap(post.meta.title || "", candidate.meta.title || "") *
    (weights.titleWeight ?? 1);

  const seriesScore = sameSeries ? weights.seriesWeight : 0;

  return seriesScore + categoryScore + tagScore + titleScore;
}

export function selectRelatedPosts<T extends RelatedCandidate>(
  post: T,
  candidates: T[],
  limit: number,
  weights: RelatedWeights = DEFAULT_RELATED_WEIGHTS,
): T[] {
  return candidates
    .filter((candidate) => candidate.urlPath !== post.urlPath)
    .map((candidate) => ({
      candidate,
      score: scoreRelatedCandidate(post, candidate, weights),
    }))
    .filter((entry) => entry.score >= weights.minScore)
    .sort(
      (a, b) =>
        b.score - a.score ||
        toTime(b.candidate.meta.date) - toTime(a.candidate.meta.date),
    )
    .slice(0, limit)
    .map((entry) => entry.candidate);
}
