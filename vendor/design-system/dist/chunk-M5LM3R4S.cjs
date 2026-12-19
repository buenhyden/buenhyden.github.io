'use strict';

// design-system/search/weighted-locale-search.ts
var DEFAULT_SEARCH_WEIGHTS = {
  titleExact: 120,
  titlePrefix: 72,
  titleSubstring: 44,
  tagMatch: 38,
  subtitleMatch: 24,
  keywordMatch: 14,
  badgeMatch: 10
};
var TOKEN_SEPARATOR_RE = /[#·(),./:;\-_[\]{}|\\!?'"`~@#$%^&*+=<>]+/g;
var HANGUL_SYLLABLE_RE = /[\uAC00-\uD7A3]/;
var KOREAN_PARTICLE_SUFFIXES = [
  "\uC5D0\uC11C",
  "\uC73C\uB85C",
  "\uAE4C\uC9C0",
  "\uBD80\uD130",
  "\uCC98\uB7FC",
  "\uBCF4\uB2E4",
  "\uC5D0\uAC8C",
  "\uD55C\uD14C",
  "\uC740",
  "\uB294",
  "\uC774",
  "\uAC00",
  "\uC744",
  "\uB97C",
  "\uC758",
  "\uC5D0",
  "\uB85C",
  "\uC640",
  "\uACFC",
  "\uB3C4",
  "\uB9CC",
  "\uAED8"
];
function stripKoreanParticles(token) {
  if (!token || token.length < 3 || !HANGUL_SYLLABLE_RE.test(token)) {
    return token;
  }
  for (const suffix of KOREAN_PARTICLE_SUFFIXES) {
    if (token.endsWith(suffix) && token.length - suffix.length >= 2) {
      return token.slice(0, token.length - suffix.length);
    }
  }
  return token;
}
function normalizeLocaleSearchText(text) {
  return text.normalize("NFKC").toLowerCase().trim();
}
function tokenizeLocaleQuery(rawText) {
  const normalized = normalizeLocaleSearchText(rawText).replace(
    TOKEN_SEPARATOR_RE,
    " "
  );
  if (!normalized) return [];
  const seen = /* @__PURE__ */ new Set();
  const tokens = [];
  for (const part of normalized.split(/\s+/)) {
    const clean = part.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    tokens.push(clean);
  }
  return tokens;
}
function createWeightedLocaleSearchIndex(items, locale = "ko") {
  const invertedTokens = /* @__PURE__ */ new Map();
  const entries = items.map((item, idx) => {
    const normTitle = normalizeLocaleSearchText(item.title);
    const normSubtitle = normalizeLocaleSearchText(item.subtitle ?? "");
    const normBadge = normalizeLocaleSearchText(item.badge ?? "");
    const normTags = normalizeLocaleSearchText((item.tags ?? []).join(" "));
    const normKeywords = normalizeLocaleSearchText(item.keywords ?? "");
    const haystack = [
      normTitle,
      normSubtitle,
      normTags,
      normKeywords,
      normBadge
    ].filter(Boolean).join(" ");
    const seenPrefixes = /* @__PURE__ */ new Set();
    const words = tokenizeLocaleQuery(haystack);
    for (const word of words) {
      const variants = [word];
      const stem = stripKoreanParticles(word);
      if (stem !== word) {
        variants.push(stem);
      }
      for (const variant of variants) {
        const maxPrefixLen = Math.min(variant.length, 12);
        const minPrefixLen = Math.min(2, variant.length);
        for (let len = minPrefixLen; len <= maxPrefixLen; len += 1) {
          seenPrefixes.add(variant.slice(0, len));
        }
        seenPrefixes.add(variant);
      }
    }
    for (const tok of seenPrefixes) {
      const bucket = invertedTokens.get(tok);
      if (bucket) {
        bucket.push(idx);
      } else {
        invertedTokens.set(tok, [idx]);
      }
    }
    return {
      item,
      normTitle,
      normSubtitle,
      normBadge,
      normTags,
      normKeywords,
      haystack
    };
  });
  return {
    locale,
    entries,
    invertedTokens
  };
}
function matchesScope(group, scope) {
  if (!scope || scope === "All") return true;
  if (Array.isArray(scope)) {
    return scope.includes(group);
  }
  return group === scope;
}
function scoreEntry(entry, normalizedQuery, tokens, weights) {
  let score = 0;
  if (entry.normTitle === normalizedQuery) {
    score += weights.titleExact;
  } else if (entry.normTitle.startsWith(normalizedQuery)) {
    score += weights.titlePrefix;
  } else if (entry.normTitle.includes(normalizedQuery)) {
    score += weights.titleSubstring;
  }
  for (const rawTok of tokens) {
    const stem = stripKoreanParticles(rawTok);
    const tok = entry.haystack.includes(rawTok) || stem === rawTok ? rawTok : stem;
    if (entry.normTitle === tok) {
      score += weights.titleExact * 0.5;
    } else if (entry.normTitle.startsWith(tok)) {
      score += weights.titlePrefix * 0.6;
    } else if (entry.normTitle.includes(tok)) {
      score += weights.titleSubstring * 0.6;
    }
    if (entry.normTags && entry.normTags.includes(tok)) {
      score += weights.tagMatch;
    }
    if (entry.normSubtitle && entry.normSubtitle.includes(tok)) {
      score += weights.subtitleMatch;
    }
    if (entry.normKeywords && entry.normKeywords.includes(tok)) {
      score += weights.keywordMatch;
    }
    if (entry.normBadge && entry.normBadge.includes(tok)) {
      score += weights.badgeMatch;
    }
  }
  return score;
}
function queryWeightedLocaleSearchIndex(index, rawQuery, options = {}) {
  const { scope = "All", limit, weights: weightOverrides } = options;
  const weights = {
    ...DEFAULT_SEARCH_WEIGHTS,
    ...weightOverrides
  };
  const normalizedQuery = normalizeLocaleSearchText(rawQuery);
  if (!normalizedQuery) {
    const base = index.entries.filter((entry) => matchesScope(entry.item.group, scope)).map((entry) => ({
      item: entry.item,
      score: 0,
      matchedTokens: []
    }));
    return typeof limit === "number" ? base.slice(0, limit) : base;
  }
  const tokens = tokenizeLocaleQuery(normalizedQuery);
  if (tokens.length === 0) {
    const fallback = index.entries.filter(
      (entry) => matchesScope(entry.item.group, scope) && entry.haystack.includes(normalizedQuery)
    ).map((entry) => ({
      item: entry.item,
      score: scoreEntry(entry, normalizedQuery, [normalizedQuery], weights),
      matchedTokens: [normalizedQuery]
    })).sort((a, b) => b.score - a.score);
    return typeof limit === "number" ? fallback.slice(0, limit) : fallback;
  }
  const tokenStems = tokens.map((tok) => ({
    raw: tok,
    stem: stripKoreanParticles(tok)
  }));
  let candidateSet = null;
  for (const { raw, stem } of tokenStems) {
    const rawHits = index.invertedTokens.get(raw);
    const stemHits = stem !== raw ? index.invertedTokens.get(stem) : void 0;
    if (!rawHits && !stemHits) {
      candidateSet = null;
      break;
    }
    const mergedHits = /* @__PURE__ */ new Set();
    if (rawHits) {
      for (const id of rawHits) mergedHits.add(id);
    }
    if (stemHits) {
      for (const id of stemHits) mergedHits.add(id);
    }
    if (candidateSet === null) {
      candidateSet = mergedHits;
    } else {
      const next = /* @__PURE__ */ new Set();
      for (const id of mergedHits) {
        if (candidateSet.has(id)) next.add(id);
      }
      candidateSet = next;
    }
  }
  const candidates = candidateSet !== null ? Array.from(candidateSet).map((i) => index.entries[i]) : index.entries;
  const ranked = [];
  for (const entry of candidates) {
    if (!matchesScope(entry.item.group, scope)) continue;
    if (!tokenStems.every(
      ({ raw, stem }) => entry.haystack.includes(raw) || stem !== raw && entry.haystack.includes(stem)
    )) {
      continue;
    }
    const score = scoreEntry(entry, normalizedQuery, tokens, weights);
    ranked.push({
      item: entry.item,
      score,
      matchedTokens: tokens
    });
  }
  ranked.sort((a, b) => b.score - a.score);
  return typeof limit === "number" ? ranked.slice(0, limit) : ranked;
}
function searchWeightedLocaleDocuments(index, rawQuery, options = {}) {
  return queryWeightedLocaleSearchIndex(index, rawQuery, options).map(
    (match) => match.item
  );
}

exports.DEFAULT_SEARCH_WEIGHTS = DEFAULT_SEARCH_WEIGHTS;
exports.createWeightedLocaleSearchIndex = createWeightedLocaleSearchIndex;
exports.normalizeLocaleSearchText = normalizeLocaleSearchText;
exports.queryWeightedLocaleSearchIndex = queryWeightedLocaleSearchIndex;
exports.searchWeightedLocaleDocuments = searchWeightedLocaleDocuments;
exports.stripKoreanParticles = stripKoreanParticles;
exports.tokenizeLocaleQuery = tokenizeLocaleQuery;
//# sourceMappingURL=chunk-M5LM3R4S.cjs.map
