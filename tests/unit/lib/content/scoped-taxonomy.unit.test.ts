import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resetEditorialProfileForTests } from "../../../../src/lib/content/editorial-selection";
import { resolveSeries } from "../../../../src/lib/content/series-catalog";
import type { Post } from "../../../../src/lib/posts";
import {
  buildNowEntries,
  buildScopedTaxonomyIndex,
  filterStatsByScope,
  formatSectionLabel,
  normalizeTaxonomyParams,
  resolveSectionRegistry,
  selectFeaturedPost,
  sortTermStats,
} from "../../../../src/lib/content/scoped-taxonomy";
import type { ScopedTermStat } from "../../../../src/lib/content/scoped-taxonomy";

const createMockPost = (overrides: Partial<Post> = {}): Post => ({
  section: "blog",
  slug: "test-post",
  slugSegments: ["test-post"],
  urlPath: "/blog/test-post/",
  sourcePath: "/abs/path/to/test-post.md",
  content: "Content",
  wordCount: 1,
  isIndex: false,
  isBranch: false,
  lang: "ko",
  ogImagePath: null,
  sourceDir: "/abs/path/to/",
  ...overrides,
  // Explicitly published unless a case authors `draft: true`.
  meta: {
    draft: false,
    ...(overrides.meta ?? { title: "Test Post", date: "2024-01-01" }),
  },
});

// These cases pin the production selection; development keeps every valid
// draft (tests/unit/lib/content/selection-consumers.unit.test.ts covers both).
const mutableEnv = process.env as Record<string, string | undefined>;
const savedBlogEnv = mutableEnv.BLOG_ENV;
beforeEach(() => {
  mutableEnv.BLOG_ENV = "production";
  resetEditorialProfileForTests();
});
afterEach(() => {
  if (savedBlogEnv === undefined) delete mutableEnv.BLOG_ENV;
  else mutableEnv.BLOG_ENV = savedBlogEnv;
  resetEditorialProfileForTests();
});

const REGISTRY_IDS = ["blog", "posts", "til"];

describe("resolveSectionRegistry", () => {
  it("derives section definitions with id and route from config ids", () => {
    const registry = resolveSectionRegistry(REGISTRY_IDS);
    expect(registry.map((s) => s.id)).toEqual(REGISTRY_IDS);
    expect(registry.find((s) => s.id === "til")?.route).toBe("/til");
  });

  it("normalizes casing/whitespace and drops duplicates and empties", () => {
    const registry = resolveSectionRegistry([" Blog ", "blog", "", "TIL"]);
    expect(registry.map((s) => s.id)).toEqual(["blog", "til"]);
  });

  it("UT-007: an added section flows through with no component edits", () => {
    const registry = resolveSectionRegistry([...REGISTRY_IDS, "reviews"]);
    expect(registry.map((s) => s.id)).toContain("reviews");
    const posts = [
      createMockPost({
        section: "reviews",
        slug: "r1",
        urlPath: "/reviews/r1/",
        meta: { title: "R1", date: "2024-03-01", tags: ["Film"] },
      }),
    ];
    const index = buildScopedTaxonomyIndex(posts, registry);
    expect(index.tags[0].bySection).toEqual({ reviews: 1 });
  });
});

describe("buildScopedTaxonomyIndex", () => {
  const registry = resolveSectionRegistry(REGISTRY_IDS);
  const posts = [
    createMockPost({
      section: "blog",
      slug: "a",
      meta: {
        title: "A",
        date: "2024-01-01",
        tags: ["Python"],
        categories: ["Web"],
        series: "Design Tokens",
      },
    }),
    createMockPost({
      section: "til",
      slug: "b",
      urlPath: "/til/b/",
      meta: { title: "B", date: "2024-02-01", tags: ["python"] },
    }),
    createMockPost({
      section: "blog",
      slug: "c",
      meta: { title: "C", date: "2024-01-15", tags: ["python"] },
    }),
  ];

  it("UT-001: computes per-section counts and total per term", () => {
    const index = buildScopedTaxonomyIndex(posts, registry);
    const python = index.tags.find((t) => t.slug === "python");
    expect(python?.bySection).toEqual({ blog: 2, til: 1 });
    expect(python?.total).toBe(3);
  });

  it("UT-002: lastUpdated is the newest entry date in the term", () => {
    const index = buildScopedTaxonomyIndex(posts, registry);
    const python = index.tags.find((t) => t.slug === "python");
    expect(python?.lastUpdated).toBe("2024-02-01");
  });

  it("collects categories and series alongside tags", () => {
    const index = buildScopedTaxonomyIndex(posts, registry);
    expect(index.categories.map((c) => c.slug)).toEqual(["web"]);
    expect(index.series.map((s) => s.slug)).toEqual(["design-tokens"]);
  });

  it("keys a catalog-registered series with non-ASCII punctuation by the injected catalog slug resolver instead of throwing", () => {
    const catalogPost = createMockPost({
      section: "blog",
      slug: "catalog-series-post",
      urlPath: "/blog/catalog-series-post/",
      meta: {
        title: "Catalog Series Post",
        date: "2024-03-01",
        series: "System Architecture \u00b7 Architectural Evolution",
      },
    });
    const options = {
      seriesSlug: (title: string) => resolveSeries(title)?.slug ?? undefined,
    };
    expect(() =>
      buildScopedTaxonomyIndex([catalogPost], registry, options),
    ).not.toThrow();
    const index = buildScopedTaxonomyIndex(
      [catalogPost],
      registry,
      options,
    );
    const series = index.series.find(
      (s) => s.term === "System Architecture \u00b7 Architectural Evolution",
    );
    expect(series?.slug).toBe(
      "system-architecture-architectural-evolution-5wxt9a",
    );
  });

  it("without a seriesSlug resolver, still fails loudly for an unknown non-ASCII series (matches getAllSeries)", () => {
    const uncataloguedPost = createMockPost({
      section: "blog",
      slug: "uncatalogued-series-post",
      urlPath: "/blog/uncatalogued-series-post/",
      meta: {
        title: "Uncatalogued Series Post",
        date: "2024-03-01",
        series: "\uce74\ud0c8\ub85c\uadf8\uc5d0 \uc5c6\ub294 \uc2dc\ub9ac\uc988",
      },
    });
    expect(() =>
      buildScopedTaxonomyIndex([uncataloguedPost], registry),
    ).toThrow(/needs a reviewed ASCII alias/);
  });

  it("collects categories only from the canonical categories array", () => {
    const categorySources = [
      createMockPost({
        section: "blog",
        slug: "legacy",
        meta: {
          title: "Legacy",
          date: "2024-04-01",
          category: "Legacy Only",
        },
      }),
      createMockPost({
        section: "blog",
        slug: "canonical",
        meta: {
          title: "Canonical",
          date: "2024-04-02",
          categories: ["Canonical Category"],
        },
      }),
    ];

    const index = buildScopedTaxonomyIndex(categorySources, registry);
    expect(index.categories.map((category) => category.slug)).toEqual([
      "canonical-category",
    ]);
  });

  it("UT-008: excludes draft posts from counts", () => {
    const withDraft = [
      ...posts,
      createMockPost({
        section: "blog",
        slug: "d",
        meta: { title: "D", date: "2024-05-01", tags: ["python"], draft: true },
      }),
    ];
    const index = buildScopedTaxonomyIndex(withDraft, registry);
    const python = index.tags.find((t) => t.slug === "python");
    expect(python?.total).toBe(3);
    expect(python?.lastUpdated).toBe("2024-02-01");
  });
});

describe("sortTermStats", () => {
  const stats: ScopedTermStat[] = [
    {
      term: "나비",
      slug: "nabi",
      total: 2,
      bySection: { blog: 2 },
      lastUpdated: "2024-03-01",
    },
    {
      term: "Apple",
      slug: "apple",
      total: 5,
      bySection: { blog: 5 },
      lastUpdated: "2024-01-01",
    },
    {
      term: "Zebra",
      slug: "zebra",
      total: 2,
      bySection: { til: 2 },
      lastUpdated: "2024-02-01",
    },
  ];

  it("UT-003: sorts by lastUpdated descending", () => {
    expect(sortTermStats(stats, "updated").map((s) => s.slug)).toEqual([
      "nabi",
      "zebra",
      "apple",
    ]);
  });

  it("UT-004: sorts by count descending with name tiebreak", () => {
    expect(sortTermStats(stats, "count").map((s) => s.slug)).toEqual([
      "apple",
      "zebra",
      "nabi",
    ]);
  });

  it("UT-005: sorts by name locale-aware ascending", () => {
    expect(sortTermStats(stats, "name").map((s) => s.slug)).toEqual([
      "apple",
      "zebra",
      "nabi",
    ]);
  });

  it("does not mutate the input array", () => {
    const before = stats.map((s) => s.slug);
    sortTermStats(stats, "count");
    expect(stats.map((s) => s.slug)).toEqual(before);
  });
});

describe("normalizeTaxonomyParams", () => {
  const registry = resolveSectionRegistry(REGISTRY_IDS);

  it("UT-006: falls back to defaults on unknown values", () => {
    expect(
      normalizeTaxonomyParams({ scope: "bogus", sort: "???" }, registry),
    ).toEqual({ scope: "all", sort: "updated" });
  });

  it("accepts registered scope and known sort", () => {
    expect(
      normalizeTaxonomyParams({ scope: "til", sort: "count" }, registry),
    ).toEqual({ scope: "til", sort: "count" });
  });

  it("treats missing params as defaults", () => {
    expect(normalizeTaxonomyParams({}, registry)).toEqual({
      scope: "all",
      sort: "updated",
    });
  });
});

describe("buildNowEntries", () => {
  const registry = resolveSectionRegistry(REGISTRY_IDS);
  const posts = [
    createMockPost({
      section: "til",
      slug: "n1",
      urlPath: "/til/n1/",
      meta: { title: "N1", date: "2024-04-03" },
    }),
    createMockPost({
      section: "blog",
      slug: "n2",
      meta: { title: "N2", date: "2024-04-05" },
    }),
    createMockPost({
      section: "posts",
      slug: "n3",
      urlPath: "/posts/n3/",
      meta: { title: "N3", date: undefined },
    }),
    createMockPost({
      section: "blog",
      slug: "n4",
      meta: { title: "N4", date: "2024-04-06", draft: true },
    }),
  ];

  it("UT-009: orders by date descending and caps the list", () => {
    const entries = buildNowEntries(posts, registry, 2);
    expect(entries.map((e) => e.href)).toEqual([
      "/blog/test-post/",
      "/til/n1/",
    ]);
    expect(entries).toHaveLength(2);
  });

  it("selects one representative per reading path before date-based fill", () => {
    const entries = buildNowEntries(posts, registry, 3, [
      "posts",
      "blog",
      "til",
    ]);

    expect(entries.map((entry) => entry.sectionId)).toEqual([
      "posts",
      "blog",
      "til",
    ]);
    expect(entries.map((entry) => entry.title)).toEqual(["N3", "N2", "N1"]);
    expect(entries[0].date).toBeUndefined();
  });

  it("UT-008/009: excludes drafts and unregistered sections", () => {
    const withUnknown = [
      ...posts,
      createMockPost({
        section: "secret",
        slug: "s1",
        urlPath: "/secret/s1/",
        meta: { title: "S1", date: "2024-04-09" },
      }),
    ];
    const entries = buildNowEntries(withUnknown, registry, 10);
    expect(entries.some((e) => e.sectionId === "secret")).toBe(false);
    expect(entries.some((e) => e.title === "N4")).toBe(false);
  });
});

describe("formatSectionLabel", () => {
  it("title-cases hyphenated ids and upper-cases known acronyms", () => {
    expect(formatSectionLabel("blog")).toBe("Blog");
    expect(formatSectionLabel("til")).toBe("TIL");
    expect(formatSectionLabel("release-notes")).toBe("Release Notes");
  });
});

describe("filterStatsByScope", () => {
  const stats: ScopedTermStat[] = [
    {
      term: "Python",
      slug: "python",
      total: 3,
      bySection: { blog: 2, til: 1 },
      lastUpdated: "2024-02-01",
    },
    {
      term: "Web",
      slug: "web",
      total: 1,
      bySection: { blog: 1 },
      lastUpdated: "2024-01-01",
    },
  ];

  it("returns stats unchanged for the all scope", () => {
    expect(filterStatsByScope(stats, "all")).toEqual(stats);
  });

  it("keeps only terms present in the scope with scoped totals", () => {
    const scoped = filterStatsByScope(stats, "til");
    expect(scoped).toHaveLength(1);
    expect(scoped[0].slug).toBe("python");
    expect(scoped[0].total).toBe(1);
  });

  it("returns an empty list for a scope with no terms", () => {
    expect(filterStatsByScope(stats, "reviews")).toEqual([]);
  });
});

describe("selectFeaturedPost", () => {
  const posts = [
    createMockPost({
      slug: "old",
      urlPath: "/blog/old/",
      meta: { title: "Old", date: "2024-01-01" },
    }),
    createMockPost({
      slug: "new",
      urlPath: "/blog/new/",
      meta: { title: "New", date: "2024-06-01" },
    }),
    createMockPost({
      slug: "draft",
      urlPath: "/blog/draft/",
      meta: { title: "Draft", date: "2024-07-01", draft: true },
    }),
  ];

  it("UT-010: leaves the lead empty when no editorial pin is configured", () => {
    expect(selectFeaturedPost(posts, undefined)).toBeNull();
    expect(selectFeaturedPost([], undefined)).toBeNull();
  });

  it("prefers the pinned urlPath when present", () => {
    expect(selectFeaturedPost(posts, "/blog/old/")?.slug).toBe("old");
  });

  it("rejects a pin that matches no published post", () => {
    expect(() => selectFeaturedPost(posts, "/blog/missing/")).toThrow(
      /featured post.*not found/i,
    );
  });

  it("rejects an empty configured pin", () => {
    expect(() => selectFeaturedPost(posts, "")).toThrow(
      /featured post.*not found/i,
    );
  });

  it("rejects a pin that resolves only to a draft", () => {
    expect(() => selectFeaturedPost([posts[2]], "/blog/draft/")).toThrow(
      /featured post.*not found/i,
    );
  });
});

/**
 * The taxonomy and locale "use client" components use pure presentation helpers,
 * so their transitive import graphs must stay bundleable for the browser. This
 * regression previously broke `next build --webpack`: series-catalog.ts pulls
 * in scripts/lib/workspace/repository-layout.mjs, which reads node:url.
 * Statically walk relative/alias imports (skipping type-only imports, which
 * TypeScript erases) so a future import can't silently reintroduce the escape.
 */
describe("taxonomy and locale client-safe import graphs", () => {
  const WEB_ROOT = path.resolve(__dirname, "../../../..");
  const SRC_ROOT = path.join(WEB_ROOT, "src");
  const ENTRIES = [
    "components/features/taxonomy/ScopedTaxonomyExplorer.tsx",
    "components/features/taxonomy/ScopedSeriesExplorer.tsx",
    "components/system/compositions/TaxonomyScopeControls.tsx",
    "components/layout/LanguageSwitcher.tsx",
  ].map((entry) => path.join(SRC_ROOT, entry));
  const FORBIDDEN_FILE = path.join(
    WEB_ROOT,
    "..",
    "..",
    "scripts",
    "lib",
    "workspace",
    "repository-layout.mjs",
  );
  const IMPORT_LINE =
    /^(?!.*\bimport\s+type\b)(?:.*\b(?:from|require\(|import\())\s*["']([^"']+)["']/gmu;
  const RESOLVE_EXTS = [
    "",
    ".ts",
    ".tsx",
    ".js",
    ".mjs",
    ".cjs",
    "/index.ts",
    "/index.tsx",
  ];

  function resolveSpec(fromFile: string, spec: string): string | null {
    let base: string;
    if (spec.startsWith(".")) {
      base = path.resolve(path.dirname(fromFile), spec);
    } else if (spec.startsWith("@/")) {
      base = path.join(SRC_ROOT, spec.slice(2));
    } else {
      return null; // bare package specifier; not part of our own graph
    }
    for (const ext of RESOLVE_EXTS) {
      const candidate = base + ext;
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    }
    return null;
  }

  it("never reaches scripts/lib/workspace/repository-layout.mjs or a node: builtin", () => {
    const nodeBuiltinHits: string[] = [];
    const forbiddenFileHits: string[] = [];
    const visited = new Set<string>();
    const queue = [...ENTRIES];

    while (queue.length > 0) {
      const file = queue.shift() as string;
      if (visited.has(file)) continue;
      visited.add(file);
      const text = fs.readFileSync(file, "utf8");
      for (const match of text.matchAll(IMPORT_LINE)) {
        const spec = match[1];
        if (spec.startsWith("node:")) {
          nodeBuiltinHits.push(`${path.relative(WEB_ROOT, file)} -> ${spec}`);
          continue;
        }
        const resolved = resolveSpec(file, spec);
        if (!resolved) continue;
        if (resolved === FORBIDDEN_FILE) {
          forbiddenFileHits.push(
            `${path.relative(WEB_ROOT, file)} -> ${spec}`,
          );
          continue;
        }
        queue.push(resolved);
      }
    }

    expect(nodeBuiltinHits).toEqual([]);
    expect(forbiddenFileHits).toEqual([]);
  });
});

describe("scoped taxonomy namespaces", () => {
  it("passes actual categories and tags to the injected server callback", () => {
    const calls: Array<[string, string]> = [];
    const index = buildScopedTaxonomyIndex([
      createMockPost({ meta: { title: "Namespace probe", date: "2026-10-22", categories: ["api"], tags: ["search"], series: "general" } }),
    ], resolveSectionRegistry(["blog"]), {
      taxonomySlug: (term, namespace) => { calls.push([term, namespace]); return term; },
    });
    expect(calls).toEqual([["api", "categories"], ["search", "tags"]]);
    expect(index.series[0]?.slug).toBe("general");
  });

  it("uses each namespace in the pure fallback", () => {
    const index = buildScopedTaxonomyIndex([
      createMockPost({ meta: { title: "Namespace probe", date: "2026-10-22", categories: ["api"], tags: ["search"], series: "index" } }),
    ], resolveSectionRegistry(["blog"]));
    expect(index.categories[0]?.slug).toBe("api");
    expect(index.tags[0]?.slug).toBe("search");
    expect(index.series[0]?.slug).toBe("index");
  });
});
