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
      const maxPrefixLen = Math.min(word.length, 12);
      const minPrefixLen = Math.min(2, word.length);
      for (let len = minPrefixLen; len <= maxPrefixLen; len += 1) {
        seenPrefixes.add(word.slice(0, len));
      }
      seenPrefixes.add(word);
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
  for (const tok of tokens) {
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
  let candidateSet = null;
  for (const tok of tokens) {
    const hits = index.invertedTokens.get(tok);
    if (!hits) {
      candidateSet = null;
      break;
    }
    if (candidateSet === null) {
      candidateSet = new Set(hits);
    } else {
      const next = /* @__PURE__ */ new Set();
      for (const id of hits) {
        if (candidateSet.has(id)) next.add(id);
      }
      candidateSet = next;
    }
  }
  const candidates = candidateSet !== null ? Array.from(candidateSet).map((i) => index.entries[i]) : index.entries;
  const ranked = [];
  for (const entry of candidates) {
    if (!matchesScope(entry.item.group, scope)) continue;
    if (!tokens.every((tok) => entry.haystack.includes(tok))) continue;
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
exports.tokenizeLocaleQuery = tokenizeLocaleQuery;
//# sourceMappingURL=weighted-locale-search.cjs.map
//# sourceMappingURL=weighted-locale-search.cjs.map