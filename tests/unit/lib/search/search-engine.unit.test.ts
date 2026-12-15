import {
  SEARCH_QUERY_MAX_LENGTH,
  createSearchEngine,
  loadSearchEngine,
  normalizeSearchDocuments,
  normalizeSearchQuery,
  resetSearchEngineCacheForTests,
  normalizeSearchRuntimeConfig,
  type SearchScope,
} from "@/lib/search/search-engine";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadSiteConfig } from "@/lib/config/site-config-loader";

const fixture = Array.from({ length: 10 }, (_, index) => ({
  title: `Alpha note ${String(index + 1).padStart(2, "0")}`,
  urlPath: `/posts/alpha-${index + 1}/`,
  description: "alpha systems",
  section: "posts",
  lang: "en",
})).concat([
  {
    title: "Alpha 한국어",
    urlPath: "/posts/alpha-ko/",
    description: "",
    section: "posts",
    lang: "ko",
  },
  {
    title: "Alpha note 01 duplicate",
    urlPath: "/posts/alpha-1",
    description: "",
    section: "posts",
    lang: "en",
  },
]);

afterEach(() => {
  resetSearchEngineCacheForTests();
});

function doc(overrides: Record<string, unknown>) {
  return {
    title: `Doc ${String(overrides.key ?? "")}`,
    urlPath: `/posts/${String(overrides.key ?? "x")}/`,
    section: "posts",
    lang: "ko",
    ...overrides,
  };
}

describe("configured search runtime", () => {
  it("projects only public thumbnail fields and rejects unsafe supplied media", () => {
    const thumbnail = {
      src: "/images/common/form-essay.webp",
      width: 512,
      height: 512,
      alt: "",
      semanticRole: "decorative",
      origin: "registered",
      registration: "private-canary",
    };
    const [result] = normalizeSearchDocuments([{ ...fixture[0], thumbnail }]);
    expect(Object.keys(result.thumbnail!).sort()).toEqual([
      "alt",
      "height",
      "origin",
      "semanticRole",
      "src",
      "width",
    ]);
    expect(JSON.stringify(result)).not.toContain("private-canary");
    for (const src of [
      "//outside/art.webp",
      "/images/../private.webp",
      "/images/evil\u0000.webp",
    ])
      expect(() =>
        normalizeSearchDocuments([
          { ...fixture[0], thumbnail: { ...thumbnail, src } },
        ]),
      ).toThrow();
  });
  it("makes the authored 0.4 threshold observably different from the pure engine's 0.3 default", async () => {
    const index = [doc({ key: "threshold", title: "abcdefghij" })];
    const original = await createSearchEngine(index);
    const authored = await createSearchEngine(index, {
      threshold: 0.4,
      keys: ["title"],
    });
    expect(original.search("abcxxxxhij", { language: "ko" })).toHaveLength(0);
    expect(authored.search("abcxxxxhij", { language: "ko" })).toHaveLength(1);
  });
  it("projects only supported public fields and explicit legacy aliases", () => {
    expect(
      normalizeSearchRuntimeConfig({
        isCaseSensitive: false,
        shouldSort: true,
        location: 0,
        distance: 1000,
        threshold: 0.4,
        minMatchCharLength: 0,
        keys: ["title", "permalink", "summary", "content"],
        limit: 10,
      }),
    ).toEqual({
      isCaseSensitive: false,
      shouldSort: true,
      location: 0,
      distance: 1000,
      threshold: 0.4,
      minMatchCharLength: 0,
      keys: ["title", "urlPath", "description", "content"],
      limit: 10,
    });
    expect(normalizeSearchRuntimeConfig(undefined)).toEqual({});
  });

  it.each([
    null,
    [],
    "search",
    { unknown: true },
    { fuseOpts: { threshold: 0.2 } },
    { threshold: { value: 0.2 } },
    { isCaseSensitive: "false" },
    { shouldSort: 1 },
    { threshold: -0.1 },
    { threshold: 1.1 },
    { threshold: NaN },
    { distance: -1 },
    { distance: Infinity },
    { location: 0.5 },
    { minMatchCharLength: -1 },
    { minMatchCharLength: "2" },
    { limit: 0 },
    { limit: 1.5 },
    { keys: [] },
    { keys: "title" },
    { keys: ["zk_source"] },
    { keys: ["meta.title"] },
    { keys: ["summary", "description"] },
    { keys: [{ name: "title", weight: 1 }] },
  ])("rejects invalid or misplaced options %#", (value) => {
    expect(() => normalizeSearchRuntimeConfig(value)).toThrow(/fuseOpts/);
  });

  it("uses configured threshold and case sensitivity in actual matching", async () => {
    const index = [doc({ key: "a", title: "Alpha" })];
    const strict = await createSearchEngine(index, {
      keys: ["title"],
      threshold: 0,
      isCaseSensitive: true,
    });
    const forgiving = await createSearchEngine(index, {
      keys: ["title"],
      threshold: 0.4,
      isCaseSensitive: false,
    });
    expect(strict.search("alpha", { language: "ko" })).toHaveLength(0);
    expect(forgiving.search("alpha", { language: "ko" })).toHaveLength(1);
    expect(strict.search("Alphx", { language: "ko" })).toHaveLength(0);
    expect(forgiving.search("Alphx", { language: "ko" })).toHaveLength(1);
  });

  it("uses configured sorting, minimum match length and keys", async () => {
    const index = [
      doc({
        key: "a",
        title: "axpha",
        content: "specialtoken",
        description: "abstracttoken",
      }),
      doc({ key: "b", title: "alpha" }),
    ];
    const sorted = await createSearchEngine(index, {
      keys: ["title"],
      shouldSort: true,
    });
    const authoredOrder = await createSearchEngine(index, {
      keys: ["title"],
      shouldSort: false,
    });
    expect(sorted.search("alpha", { language: "ko" })[0].urlPath).toBe(
      "/posts/b/",
    );
    expect(authoredOrder.search("alpha", { language: "ko" })[0].urlPath).toBe(
      "/posts/a/",
    );
    const minimum = await createSearchEngine(index, {
      keys: ["title"],
      minMatchCharLength: 5,
    });
    expect(sorted.search("al", { language: "ko" })).not.toHaveLength(0);
    expect(minimum.search("al", { language: "ko" })).toHaveLength(0);
    expect(sorted.search("specialtoken", { language: "ko" })).toHaveLength(0);
    const body = await createSearchEngine(index, { keys: ["content"] });
    expect(body.search("specialtoken", { language: "ko" })).toHaveLength(1);
    const aliases = await createSearchEngine(index, {
      keys: ["summary", "permalink"],
      threshold: 0,
    });
    expect(aliases.search("abstracttoken", { language: "ko" })).toHaveLength(1);
    expect(aliases.search("/posts/a/", { language: "ko" })).toHaveLength(1);
  });

  it("honours explicit location and distance instead of ignoring them", async () => {
    const index = [doc({ key: "a", title: `${"x".repeat(60)}alpha` })];
    const nearStart = await createSearchEngine(index, {
      keys: ["title"],
      location: 0,
      distance: 1,
      threshold: 0.2,
    });
    const atMatch = await createSearchEngine(index, {
      keys: ["title"],
      location: 60,
      distance: 1,
      threshold: 0.2,
    });
    const wideDistance = await createSearchEngine(index, {
      keys: ["title"],
      location: 0,
      distance: 1000,
      threshold: 0.2,
    });
    expect(nearStart.search("alpha", { language: "ko" })).toHaveLength(0);
    expect(atMatch.search("alpha", { language: "ko" })).toHaveLength(1);
    expect(wideDistance.search("alpha", { language: "ko" })).toHaveLength(1);
  });

  it("uses configured limits while preserving an explicit per-search override", async () => {
    const engine = await createSearchEngine(fixture, { limit: 3 });
    expect(engine.search("alpha", { language: "en" })).toHaveLength(3);
    expect(engine.search("", { language: "en", limit: 1 })).toHaveLength(1);
    expect(
      (await createSearchEngine(fixture)).search("alpha", { language: "en" }),
    ).toHaveLength(10);
  });

  it("shares fetched data without pinning later engines to the first settings", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => fixture });
    const first = await loadSearchEngine(fetcher, { limit: 1 });
    const second = await loadSearchEngine(fetcher, { limit: 4 });
    expect(first.search("alpha", { language: "en" })).toHaveLength(1);
    expect(second.search("alpha", { language: "en" })).toHaveLength(4);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});

describe("search scope", () => {
  it("combines Area, form and registered View membership without a query", async () => {
    const catalogue = {
      areas: [
        { id: "sec", slug: "security", label: { ko: "보안", en: "Security" } },
        {
          id: "dm",
          slug: "data-management",
          label: { ko: "데이터", en: "Data" },
        },
      ],
      forms: [
        { key: "reference", code: "R", label: { ko: "참조", en: "Reference" } },
      ],
      views: [
        {
          key: "data",
          label: { ko: "데이터", en: "Data" },
          members: ["data-management"],
        },
      ],
    };
    const engine = await createSearchEngine([
      doc({
        key: "a",
        contentKind: "reference",
        knowledgeAreas: ["security", "data-management"],
      }),
      doc({
        key: "b",
        contentKind: "essay",
        knowledgeAreas: ["data-management"],
      }),
      doc({
        key: "c",
        contentKind: "reference",
        knowledgeAreas: ["security"],
        views: ["data"],
      }),
      doc({
        key: "en",
        contentKind: "reference",
        knowledgeAreas: ["security", "data-management"],
        lang: "en",
      }),
    ]);
    const korean = { language: "ko" as const, catalogue };
    expect(engine.search("", korean).map(({ urlPath }) => urlPath)).toEqual([
      "/posts/a/",
      "/posts/b/",
      "/posts/c/",
    ]);
    for (const family of ["area", "view"] as const) {
      expect(
        engine
          .search("", {
            ...korean,
            scope: {
              family,
              key: family === "area" ? "data-management" : "data",
            },
          })
          .map(({ urlPath }) => urlPath),
      ).toEqual(["/posts/a/", "/posts/b/"]);
    }
    for (const family of ["area", "view", "form"] as const) {
      expect(
        engine
          .search("", {
            ...korean,
            scope: { family, key: "unregistered-fixture" } as SearchScope,
          })
          .map(({ urlPath }) => urlPath),
      ).toEqual(["/posts/a/", "/posts/b/", "/posts/c/"]);
    }
    expect(
      engine
        .search("", {
          language: "ko",
          catalogue,
          scope: [
            { family: "area", key: "security" },
            { family: "form", key: "reference" },
            { family: "view", key: "data" },
          ],
        })
        .map(({ urlPath }) => urlPath),
    ).toEqual(["/posts/a/"]);
    expect(
      engine
        .search("", {
          language: "en",
          catalogue,
          scope: { family: "view", key: "data" },
        })
        .map(({ urlPath }) => urlPath),
    ).toEqual(["/posts/en/"]);
  });
  it("filters by a typed scope with no text query", async () => {
    const engine = await createSearchEngine([
      doc({ key: "a", contentKind: "reference" }),
      doc({ key: "b", contentKind: "essay" }),
    ]);

    const scoped = engine.search("", {
      language: "ko",
      scope: { family: "form", key: "reference" },
    });
    expect(scoped.map(({ urlPath }) => urlPath)).toEqual(["/posts/a/"]);
    // A source without a projected representative does not acquire one at runtime.
    expect(scoped.every((result) => !("thumbnail" in result))).toBe(true);

    const unscoped = engine.search("", { language: "ko" });
    expect(unscoped).toHaveLength(2);
  });

  it("normalizes a malformed scope to the unfiltered corpus", async () => {
    // An unrecognized scope must never behave as a filter that matches
    // nothing, which would read to a user as "no results" rather than
    // "bad link".
    const engine = await createSearchEngine([
      doc({ key: "a", contentKind: "technical" }),
    ]);

    expect(
      engine.search("", {
        language: "ko",
        // The retired Pillar family is no longer a scope.
        scope: { family: "pillar", key: "machine-learning-ai" } as never,
      }),
    ).toHaveLength(1);
  });

  it("still ranks by relevance when a query accompanies a scope", async () => {
    const engine = await createSearchEngine([
      doc({ key: "a", title: "Gradient descent", contentKind: "technical" }),
      doc({ key: "b", title: "Gradient descent", contentKind: "essay" }),
    ]);

    const scoped = engine.search("gradient", {
      language: "ko",
      scope: { family: "form", key: "essay" },
    });

    expect(scoped.map(({ urlPath }) => urlPath)).toEqual(["/posts/b/"]);
  });

  it("keeps the language filter under a scope", async () => {
    const engine = await createSearchEngine([
      doc({ key: "ko", contentKind: "essay", lang: "ko" }),
      doc({ key: "en", contentKind: "essay", lang: "en" }),
    ]);

    const scoped = engine.search("", {
      language: "en",
      scope: { family: "form", key: "essay" },
    });

    expect(scoped.map(({ urlPath }) => urlPath)).toEqual(["/posts/en/"]);
  });
});

describe("shared search engine", () => {
  it("retrieves late body and metadata with the active search configuration", async () => {
    const engine = await createSearchEngine(
      [
        {
          title: "Unrelated",
          urlPath: "/posts/one/",
          lang: "ko",
          content: `${"x".repeat(2400)} 희귀어`,
          tags: ["unregistered-tag"],
          categories: ["special-category"],
        },
      ],
      loadSiteConfig().params.fuseOpts,
    );
    for (const query of ["희귀어", "unregistered-tag", "special-category"])
      expect(engine.search(query, { language: "ko" })).toHaveLength(1);
  });

  it("matches canonical Unicode variants without changing displayed title or URL identity", async () => {
    const title = "한국어".normalize("NFD");
    const urlPath = `/posts/${title}/`;
    const engine = await createSearchEngine([{ title, urlPath, lang: "ko" }]);
    expect(engine.search("한국어", { language: "ko" })).toEqual([
      expect.objectContaining({ title, urlPath, key: `ko::${urlPath}` }),
    ]);
  });

  it("matches a canonical Unicode URL variant without changing URL or identity", async () => {
    const urlPath = `/posts/${"한국어".normalize("NFD")}/`;
    const engine = await createSearchEngine(
      [{ title: "Unrelated", urlPath, lang: "ko" }],
      { keys: ["permalink"] },
    );
    expect(engine.search("한국어", { language: "ko" })).toEqual([
      expect.objectContaining({ urlPath, key: `ko::${urlPath}` }),
    ]);
  });

  it("allows a caller to request all results while preserving configured numeric limits", async () => {
    const engine = await createSearchEngine(
      Array.from({ length: 25 }, (_, i) => ({
        title: `Result ${i}`,
        urlPath: `/posts/${i}/`,
        lang: "en",
      })),
      { limit: 10 },
    );
    expect(engine.search("", { language: "en" })).toHaveLength(10);
    expect(engine.search("", { language: "en", limit: 3 })).toHaveLength(3);
    expect(engine.search("", { language: "en", limit: "all" })).toHaveLength(
      25,
    );
  });
  it("normalizes whitespace before every search surface uses a query", () => {
    expect(normalizeSearchQuery("  alpha   beta \n gamma  ")).toBe(
      "alpha beta gamma",
    );
    expect(normalizeSearchQuery(" \n\t ")).toBe("");
    expect(normalizeSearchQuery(null)).toBe("");
  });

  it("caps normalized queries by Unicode code point without splitting emoji", () => {
    const oversizedQuery = "🙂".repeat(SEARCH_QUERY_MAX_LENGTH + 50);
    const normalized = normalizeSearchQuery(oversizedQuery);

    expect(Array.from(normalized)).toHaveLength(SEARCH_QUERY_MAX_LENGTH);
    expect(normalized).toBe("🙂".repeat(SEARCH_QUERY_MAX_LENGTH));
    expect(normalizeSearchQuery(`  ${"a ".repeat(250)}  `)).toBe(
      Array.from("a ".repeat(250).trim().replace(/\s+/g, " "))
        .slice(0, SEARCH_QUERY_MAX_LENGTH)
        .join(""),
    );
  });

  it("normalizes once and gives the modal the stable page prefix", async () => {
    const normalized = normalizeSearchDocuments(fixture);
    expect(normalized).toHaveLength(11);
    expect(normalized[0]).toMatchObject({
      key: "en::/posts/alpha-1/",
      urlPath: "/posts/alpha-1/",
    });

    const engine = await createSearchEngine(fixture);
    const full = engine.search("alpha", { language: "en" });
    const modal = engine.search("alpha", { language: "en", limit: 8 });

    expect(full).toHaveLength(10);
    expect(modal).toEqual(full.slice(0, 8));
    expect(full.every((item) => item.lang === "en")).toBe(true);
    expect(new Set(full.map((item) => item.key)).size).toBe(full.length);
    expect(engine.search("alpha", { language: "en" })).toEqual(full);
  });

  it("retrieves published notes by body, tag, and category metadata", async () => {
    const engine = await createSearchEngine([
      {
        title: "A deliberately unrelated title",
        urlPath: "/posts/retrieval-contract/",
        description: "",
        content: "The body explains cooperative cancellation.",
        tags: ["structured-concurrency"],
        categories: ["Operating Systems"],
        section: "posts",
        lang: "en",
      },
    ]);

    for (const query of [
      "cooperative cancellation",
      "structured-concurrency",
      "Operating Systems",
    ]) {
      expect(engine.search(query, { language: "en" })).toEqual([
        expect.objectContaining({
          urlPath: "/posts/retrieval-contract/",
        }),
      ]);
    }
  });

  it("preserves absolute URLs and the first normalized entry", () => {
    expect(
      normalizeSearchDocuments([
        { title: "External", url: "https://example.com/notes" },
        { title: "External duplicate", urlPath: "https://example.com/notes" },
      ]),
    ).toEqual([
      expect.objectContaining({
        key: "en::https://example.com/notes",
        title: "External",
        urlPath: "https://example.com/notes",
      }),
    ]);
  });

  it("clears a rejected shared load so a reader can explicitly retry", async () => {
    const failingFetcher = vi
      .fn()
      .mockResolvedValue({ ok: false, status: 503 });
    await expect(loadSearchEngine(failingFetcher)).rejects.toThrow("503");

    const retryFetcher = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => fixture,
    });
    const engine = await loadSearchEngine(retryFetcher);

    expect(retryFetcher).toHaveBeenCalledTimes(1);
    expect(engine.search("alpha", { language: "ko" })).toEqual([
      expect.objectContaining({ title: "Alpha 한국어", lang: "ko" }),
    ]);
  });

  it("rejects a malformed search-index root instead of reporting a false empty corpus", async () => {
    await expect(createSearchEngine({ documents: fixture })).rejects.toThrow(
      "Search index must be an array",
    );
  });
});
