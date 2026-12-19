/**
 * Client-safe Weighted Multi-Token AND Search with Korean Particle Stripping (`src/lib/client-search.ts`).
 * Zero Node.js built-ins so browser CommandPaletteModal runs directly over
 * static `/search-index.ko.json` or `/search-index.en.json`, reusing
 * `@buenhyden/design-system/search/weighted-locale-search` for normalization and core particle stripping.
 */

import {
  normalizeLocaleSearchText,
  stripKoreanParticles,
} from "@buenhyden/design-system/search/weighted-locale-search";

export type ClientLocaleCode = "ko" | "en";

export interface ClientSearchDocument {
  id: string;
  kind: "entry" | "project" | "skill" | "experience" | "page";
  locale: ClientLocaleCode;
  slug: string;
  url: string;
  title: string;
  summary: string;
  topic?: string;
  domain?: string;
  track?: string;
  date?: string;
  tags: string[];
  headings: string[];
  tokens: {
    title: string[];
    tags: string[];
    headings: string[];
    summary: string[];
    body: string[];
  };
}

export interface ClientStaticSearchIndex {
  version: string;
  locale: ClientLocaleCode;
  generatedAt: string;
  weights: {
    title: number;
    tags: number;
    headings: number;
    summary: number;
    body: number;
  };
  documentCount: number;
  documents: ClientSearchDocument[];
}

export interface ClientSearchResult {
  document: ClientSearchDocument;
  score: number;
}

/**
 * Extended compound Korean particles beyond the core 22-suffix list shipped in
 * `@buenhyden/design-system/search/weighted-locale-search`.
 */
const EXTENDED_KOREAN_PARTICLES = [
  "에서는",
  "으로는",
  "에게는",
  "한테는",
  "부터는",
  "까지는",
  "에서도",
  "으로도",
  "에게도",
  "입니다",
  "합니다",
  "같이",
  "마다",
  "밖에",
  "조차",
  "마저",
  "이나",
  "이랑",
  "이며",
  "이라",
  "랑",
  "나",
];

const HANGUL_RE = /^[\uAC00-\uD7A3]+$/;
const SPLIT_RE = /[\s·•,./:;()[\]{}<>!?'"`~@#$%^&*+=|\\—–-]+/u;

export function stripKoreanParticlesClient(raw: string): string {
  const norm = normalizeLocaleSearchText(raw);
  if (!norm || !HANGUL_RE.test(norm)) return norm;
  for (const p of EXTENDED_KOREAN_PARTICLES) {
    if (norm.endsWith(p) && norm.length - p.length >= 2) {
      return norm.slice(0, norm.length - p.length);
    }
  }
  return stripKoreanParticles(norm);
}

function tokenizeQuery(raw: string, locale: ClientLocaleCode): string[] {
  const norm = normalizeLocaleSearchText(raw);
  if (!norm) return [];
  const out = new Set<string>();
  for (const part of norm.split(SPLIT_RE)) {
    const clean = part.trim();
    if (!clean) continue;
    out.add(locale === "ko" ? stripKoreanParticlesClient(clean) : clean);
  }
  return Array.from(out);
}

function matchField(token: string, fieldTokens: readonly string[]): number {
  for (const cand of fieldTokens) {
    if (cand === token) return 1.0;
  }
  for (const cand of fieldTokens) {
    if (cand.startsWith(token) || cand.includes(token)) return 0.85;
  }
  return 0;
}

export function queryClientStaticIndex(
  index: ClientStaticSearchIndex,
  rawQuery: string,
  limit = 20,
): ClientSearchResult[] {
  const tokens = tokenizeQuery(rawQuery, index.locale);
  if (tokens.length === 0) {
    return index.documents
      .slice(0, limit)
      .map((document) => ({ document, score: 0 }));
  }

  const w = index.weights;
  const ranked: ClientSearchResult[] = [];

  for (const doc of index.documents) {
    if (doc.locale !== index.locale) continue;
    let score = 0;
    let allMatched = true;

    for (const tok of tokens) {
      const s =
        w.title * matchField(tok, doc.tokens.title) +
        w.tags * matchField(tok, doc.tokens.tags) +
        w.headings * matchField(tok, doc.tokens.headings) +
        w.summary * matchField(tok, doc.tokens.summary) +
        w.body * matchField(tok, doc.tokens.body);
      if (s === 0) {
        allMatched = false;
        break;
      }
      score += s;
    }

    if (allMatched) {
      ranked.push({ document: doc, score });
    }
  }

  ranked.sort(
    (a, b) =>
      b.score - a.score ||
      (b.document.date ?? "").localeCompare(a.document.date ?? "") ||
      a.document.slug.localeCompare(b.document.slug, "en"),
  );
  return ranked.slice(0, limit);
}
