/**
 * Unit tests for web/src/lib/indexer.ts
 *
 * Covers the four exported pure functions:
 *   - processDate
 *   - applyLanguagePolicy
 *   - buildRoutePath
 *   - processThumbnail
 *
 * generateRouteMap (fs-dependent) is covered separately in indexer.node.unit.test.ts.
 *
 * Mock strategy:
 *   - loadSiteConfig is vi.mock()ed at file top (hoisted) so all test cases share
 *     the same module-level mock by default.
 *   - getPreferredImageSrc is NOT mocked; the real implementation is used so that
 *     thumbnail path rewriting (.png/.webp → .avif) is tested end-to-end.
 *   - The _cachedConfig singleton is cleared between tests via vi.resetModules()
 *     only in describe blocks that vary mock config (processThumbnail CRITICAL path).
 *   - Date normalization uses explicit UTC instants.
 *
 * Default mock config:
 *   defaultLanguageCode: "ko"
 *   supportedLanguages:  ["ko", "en", "ja"]
 *   imageOptimization:   { enabled: true, preferredFormats: ["avif", "webp"] }
 *   image.defaultThumbnail:          "/images/thumbnails/catalogue/global/default.webp"
 *   blog.defaultThumbnail:           "/thumbnails/blog-default.webp"
 *   documentation.defaultThumbnail:  "/thumbnails/docs-default.webp"
 *
 * getPreferredImageSrc behaviour (real implementation):
 *   sourceExtensions defaults: ["png", "jpg", "jpeg"]
 *   preferredFormats config:   ["avif", "webp"]
 *   A path ending in a sourceExtension OR a preferredFormat is convertible.
 *   The first preferredFormat ("avif") is the target extension.
 *   So .png, .jpg, .jpeg, .webp → .avif; .avif stays .avif.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SiteConfig } from "../../../../src/lib/config/site-config";
import type { PostMeta } from "../../../../src/lib/indexer";

// ---------------------------------------------------------------------------
// Hoisted mock: loadSiteConfig
// This mock is picked up on the initial module import. Tests that need a
// different config must call vi.resetModules() + dynamic re-import.
// ---------------------------------------------------------------------------
vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Canonical mock config shared across all standard tests
// ---------------------------------------------------------------------------
const MOCK_CONFIG = {
  params: {
    defaultLanguageCode: "ko",
    supportedLanguages: ["ko", "en", "ja"],
    imageOptimization: {
      enabled: true,
      preferredFormats: ["avif", "webp"],
    },
    image: {
      defaultThumbnail: "/images/thumbnails/catalogue/global/default.webp",
    },
    blog: {
      defaultThumbnail: "/thumbnails/blog-default.webp",
    },
    documentation: {
      defaultThumbnail: "/thumbnails/docs-default.webp",
    },
  },
} as unknown as SiteConfig;

// ---------------------------------------------------------------------------
// Minimal PostMeta factory
// ---------------------------------------------------------------------------
function makeFm(overrides: Partial<PostMeta> = {}): PostMeta {
  return { title: "Test Post", date: "2024-01-01", ...overrides };
}

// ---------------------------------------------------------------------------
// Setup: wire default mock return before every test
// ---------------------------------------------------------------------------
beforeEach(async () => {
  const configLoader =
    await import("../../../../src/lib/config/site-config-loader");
  vi.mocked(configLoader.loadSiteConfig).mockReturnValue(MOCK_CONFIG);
});

afterEach(() => {
  vi.useRealTimers();
});

// ===========================================================================
// processDate
// ===========================================================================
describe("processDate", () => {
  it("leaves an absent optional value absent", async () => {
    const { processDate } = await import("../../../../src/lib/indexer");
    expect(processDate(undefined)).toBeUndefined();
  });

  it.each([
    null,
    "",
    false,
    true,
    "invalid-string",
    NaN,
    Infinity,
    {},
    [],
    "2020",
    "March 1, 2026",
    "2026-02-29T12:00:00Z",
  ])("rejects invalid present authored value %j", async (value) => {
    const { processDate } = await import("../../../../src/lib/indexer");
    expect(() => processDate(value)).toThrow(/date/i);
  });

  it.each([
    ["2024-05-20", "2024-05-20T00:00:00.000Z"],
    [new Date("2024-01-01T15:00:00Z"), "2024-01-01T15:00:00.000Z"],
    ["2024-01-01T00:30:00+09:00", "2023-12-31T15:30:00.000Z"],
    ["2024-01-01 23:30:00.123", "2024-01-01T23:30:00.123Z"],
    [1706745600000, "2024-02-01T00:00:00.000Z"],
    [0, "1970-01-01T00:00:00.000Z"],
  ])(
    "normalizes compatible value %j to its UTC instant",
    async (value, expected) => {
      const { processDate } = await import("../../../../src/lib/indexer");
      expect(processDate(value)).toBe(expected);
    },
  );
});

// ===========================================================================
// applyLanguagePolicy
// ===========================================================================
describe("applyLanguagePolicy", () => {
  // Import once; mock is already wired in beforeEach.
  let applyLanguagePolicy: (segments: string[], lang: string) => string[];

  beforeEach(async () => {
    ({ applyLanguagePolicy } = await import("../../../../src/lib/indexer"));
  });

  // -- Empty segment cases ---------------------------------------------------

  it("ALP-01: [] + 'ko' (default) → [] (no prefix needed)", () => {
    expect(applyLanguagePolicy([], "ko")).toEqual([]);
  });

  it("ALP-02: [] + 'en' → ['en'] (non-default, prepend only lang)", () => {
    expect(applyLanguagePolicy([], "en")).toEqual(["en"]);
  });

  it("ALP-02b: [] + 'ja' → ['ja'] (third supported language)", () => {
    expect(applyLanguagePolicy([], "ja")).toEqual(["ja"]);
  });

  // -- Happy path, no existing lang prefix -----------------------------------

  it("ALP-03: ['blog', 'post-1'] + 'ko' → segments unchanged", () => {
    expect(applyLanguagePolicy(["blog", "post-1"], "ko")).toEqual([
      "blog",
      "post-1",
    ]);
  });

  it("ALP-04: ['blog', 'post-1'] + 'en' → prepends 'en'", () => {
    expect(applyLanguagePolicy(["blog", "post-1"], "en")).toEqual([
      "en",
      "blog",
      "post-1",
    ]);
  });

  // -- Existing lang prefix scenarios ----------------------------------------

  it("ALP-05: ['ko', 'blog'] + 'ko' → strips default-lang prefix", () => {
    expect(applyLanguagePolicy(["ko", "blog"], "ko")).toEqual(["blog"]);
  });

  it("ALP-06: ['en', 'blog'] + 'ko' → strips non-default prefix for default-lang request", () => {
    expect(applyLanguagePolicy(["en", "blog"], "ko")).toEqual(["blog"]);
  });

  it("ALP-07: ['en', 'blog'] + 'en' → keeps correct non-default prefix unchanged", () => {
    expect(applyLanguagePolicy(["en", "blog"], "en")).toEqual(["en", "blog"]);
  });

  it("ALP-08: ['ja', 'blog'] + 'en' → replaces mismatched lang prefix", () => {
    expect(applyLanguagePolicy(["ja", "blog"], "en")).toEqual(["en", "blog"]);
  });

  it("ALP-09: ['ko', 'blog'] + 'en' → replaces default-lang prefix with non-default", () => {
    expect(applyLanguagePolicy(["ko", "blog"], "en")).toEqual(["en", "blog"]);
  });

  // -- Case and slugification are NOT applyLanguagePolicy's responsibility ---

  it("ALP-10: ['BLOG', 'Post-1'] + 'ko' → returned as-is (lowercase is buildRoutePath's job)", () => {
    expect(applyLanguagePolicy(["BLOG", "Post-1"], "ko")).toEqual([
      "BLOG",
      "Post-1",
    ]);
  });

  // -- Single-segment that is itself a lang code -----------------------------

  it("ALP-11: ['en'] + 'ko' → [] (single lang-code segment stripped)", () => {
    expect(applyLanguagePolicy(["en"], "ko")).toEqual([]);
  });

  it("ALP-12: ['en'] + 'en' → ['en'] (single lang-code segment kept for non-default)", () => {
    expect(applyLanguagePolicy(["en"], "en")).toEqual(["en"]);
  });

  it("ALP-13: ['ko'] + 'ko' → [] (single default-lang segment stripped)", () => {
    expect(applyLanguagePolicy(["ko"], "ko")).toEqual([]);
  });

  // -- Undocumented: unsupported lang code -----------------------------------

  it("ALP-14: ['blog'] + 'fr' → ['fr', 'blog'] (unsupported lang prepended, no guard exists)", () => {
    // 'fr' is not in supportedLanguages; isLanguageSegment('blog') returns false,
    // and the function falls through to return [lang, ...segments].
    expect(applyLanguagePolicy(["blog"], "fr")).toEqual(["fr", "blog"]);
  });
});

// ===========================================================================
// buildRoutePath
// ===========================================================================
describe("buildRoutePath", () => {
  let buildRoutePath: (segments: string[], lang: string) => string;

  beforeEach(async () => {
    ({ buildRoutePath } = await import("../../../../src/lib/indexer"));
  });

  it("BRP-01: lowercase applied but NO slugify – spaces pass through lowercased", () => {
    // Design note: buildRoutePath only calls .toLowerCase() on the joined result.
    // It does NOT slugify. Callers (traverseDirectory) are responsible for slugifying
    // before passing segments in. This test documents the intentional behaviour.
    expect(buildRoutePath(["blog", "My Post"], "ko")).toBe("/blog/my post/");
  });

  it("BRP-02: non-default lang path has prefix and trailing slash", () => {
    expect(buildRoutePath(["blog", "my-post"], "en")).toBe("/en/blog/my-post/");
  });

  it("BRP-03: empty default-language segments resolve to the canonical Home path", () => {
    expect(buildRoutePath([], "ko")).toBe("/");
  });

  it("BRP-04: [] + 'en' → '/en/' (root path for non-default lang)", () => {
    expect(buildRoutePath([], "en")).toBe("/en/");
  });

  it("BRP-05: single segment, default lang", () => {
    expect(buildRoutePath(["blog"], "ko")).toBe("/blog/");
  });

  it("BRP-06: single segment, non-default lang", () => {
    expect(buildRoutePath(["blog"], "en")).toBe("/en/blog/");
  });

  it("BRP-07: uppercase segments are lowercased", () => {
    expect(buildRoutePath(["A", "B", "C"], "ko")).toBe("/a/b/c/");
  });

  it("BRP-08: ['ko', 'blog'] + 'ko' → '/blog/' (strips redundant default-lang prefix)", () => {
    expect(buildRoutePath(["ko", "blog"], "ko")).toBe("/blog/");
  });

  it("BRP-09: deep nesting with non-default lang", () => {
    expect(buildRoutePath(["posts", "2024", "my-post"], "ja")).toBe(
      "/ja/posts/2024/my-post/",
    );
  });

  it("BRP-10: result always starts and ends with '/' and has no double slashes", () => {
    const result = buildRoutePath(["section", "sub"], "ko");
    expect(result).toMatch(/^\//);
    expect(result).toMatch(/\/$/);
    expect(result).not.toContain("//");
  });

  it("BRP-11: mixed-case non-default lang path is fully lowercased", () => {
    expect(buildRoutePath(["Blog", "MyPost"], "en")).toBe("/en/blog/mypost/");
  });
});

// ===========================================================================
// processThumbnail — standard config
// ===========================================================================
describe("processThumbnail (standard config)", () => {
  let processThumbnail: (
    fm: PostMeta,
    routePath: string,
    mediaBasePath: string,
  ) => string | undefined;

  beforeEach(async () => {
    ({ processThumbnail } = await import("../../../../src/lib/indexer"));
  });

  // -- External URL passthrough ----------------------------------------------

  it("keeps the Projects illustration as an editorial thumbnail", () => {
    const fm = makeFm({
      thumbnail: "/images/editorial/projects-editorial.png",
    });
    expect(
      processThumbnail(
        fm,
        "/about/projects/example/",
        "/about/projects/example/",
      ),
    ).toBe("/images/editorial/projects-editorial.avif");
    expect(fm.thumbnail_source).toBe(
      "/images/editorial/projects-editorial.png",
    );
    expect(fm.thumbnail_origin).toBe("editorial");
  });

  it("preserves a project's distinct authored illustration", () => {
    const fm = makeFm({ thumbnail: "/images/custom-project.png" });
    expect(
      processThumbnail(
        fm,
        "/about/projects/example/",
        "/about/projects/example/",
      ),
    ).toBe("/images/custom-project.avif");
    expect(fm.thumbnail_source).toBe("/images/custom-project.png");
  });

  it("PT-01: https:// URL returned as-is (no transformation)", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "https://cdn.example.com/img.png" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("https://cdn.example.com/img.png");
  });

  it("PT-02: http:// URL returned as-is", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "http://cdn.example.com/img.png" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("http://cdn.example.com/img.png");
  });

  // -- Absolute path → getPreferredImageSrc (real) ---------------------------

  it("PT-03: absolute /…png path → converted to .avif by getPreferredImageSrc", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "/images/hero.png" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("/images/hero.avif");
  });

  it("PT-04: absolute /…webp path → converted to .avif (webp is a preferredFormat, so convertible)", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "/images/hero.webp" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("/images/hero.avif");
  });

  it("PT-05: absolute /…avif path → returned as-is (already first preferred format)", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "/images/hero.avif" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("/images/hero.avif");
  });

  // -- Bundle-relative paths -------------------------------------------------

  it("PT-06: './local.png' → /media<mediaBasePath>local.avif", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "./local.png" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("/media/blog/post/local.avif");
  });

  it("PT-07: 'bare.png' (no ./ prefix) → /media<mediaBasePath>bare.avif", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "bare.png" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("/media/blog/post/bare.avif");
  });

  it("PT-08: './img.webp' → already-preferred-format path mapped under /media, converted to avif", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "./img.webp" }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toBe("/media/blog/post/img.avif");
  });

  it("PT-09: 'image.jpg' bare path → /media<mediaBasePath>image.avif", () => {
    expect(
      processThumbnail(
        makeFm({ thumbnail: "image.jpg" }),
        "/posts/my-post/",
        "/posts/my-post/",
      ),
    ).toBe("/media/posts/my-post/image.avif");
  });

  // -- Alternative frontmatter keys ------------------------------------------

  it("PT-10: fm.image used when fm.thumbnail absent", () => {
    const fm = makeFm({ image: "/images/from-image.png" } as PostMeta & {
      image: string;
    });
    expect(processThumbnail(fm, "/blog/post/", "/blog/post/")).toBe(
      "/images/from-image.avif",
    );
  });

  it("PT-11: fm.featured used when fm.thumbnail and fm.image absent", () => {
    const fm = makeFm({
      featured: "/images/from-featured.png",
    } as PostMeta & { featured: string });
    expect(processThumbnail(fm, "/blog/post/", "/blog/post/")).toBe(
      "/images/from-featured.avif",
    );
  });

  it("PT-12: fm.featuredImage used when thumbnail/image/featured absent", () => {
    const fm = makeFm({
      featuredImage: "/images/from-featured-image.png",
    } as PostMeta & { featuredImage: string });
    expect(processThumbnail(fm, "/blog/post/", "/blog/post/")).toBe(
      "/images/from-featured-image.avif",
    );
  });

  it("PT-13: fm.thumbnail takes precedence over fm.image (priority order: thumbnail > image > featured > featuredImage)", () => {
    const fm = makeFm({
      thumbnail: "/images/thumb.png",
      image: "/images/img.png",
      featured: "/images/feat.png",
      featuredImage: "/images/featImg.png",
    } as PostMeta & { image: string; featured: string; featuredImage: string });
    expect(processThumbnail(fm, "/blog/post/", "/blog/post/")).toBe(
      "/images/thumb.avif",
    );
    expect(fm.thumbnail_origin).toBe("editorial");
  });

  it("PT-13A: explicitly authored thumbnail paths preserve their authored origin", () => {
    const fm = makeFm({ thumbnail: "/thumbnails/sample.png" });

    expect(
      processThumbnail(
        fm,
        "/about/projects/example/",
        "/about/projects/example/",
      ),
    ).toBe("/thumbnails/sample.avif");
    expect(fm.thumbnail_origin).toBe("editorial");
  });

  it.each([
    "/blog/post/",
    "/til/entry/",
    "/posts/post/",
    "/about/",
    "/tags/tag-1/",
    "/categories/tech/",
  ])(
    "leaves absent media text-only on %s regardless of legacy defaults",
    (route) => {
      const fm = makeFm();
      expect(processThumbnail(fm, route, route)).toBeUndefined();
      expect(fm.thumbnail_origin).toBe("none");
      expect(fm.thumbnail_source).toBeUndefined();
    },
  );
  it.each(["", null])(
    "treats empty optional authored media %j as absent",
    (thumbnail) => {
      expect(
        processThumbnail(
          makeFm({ thumbnail: thumbnail as unknown as string }),
          "/blog/post/",
          "/blog/post/",
        ),
      ).toBeUndefined();
    },
  );
  it("rejects non-string authored media instead of falling through", () => {
    expect(() =>
      processThumbnail(
        makeFm({ thumbnail: 42 as unknown as string }),
        "/blog/post/",
        "/blog/post/",
      ),
    ).toThrow("Invalid authored thumbnail");
  });
});

// ===========================================================================
// processThumbnail — CRITICAL throw when no fallback exists
// ===========================================================================
describe("processThumbnail (no-fallback config — optional absence)", () => {
  // This describe block varies the mock config so we must clear the singleton.
  beforeEach(async () => {
    vi.resetModules();
    const configLoader =
      await import("../../../../src/lib/config/site-config-loader");
    vi.mocked(configLoader.loadSiteConfig).mockReturnValue({
      params: {
        defaultLanguageCode: "ko",
        supportedLanguages: ["ko", "en", "ja"],
        imageOptimization: {
          enabled: true,
          preferredFormats: ["avif", "webp"],
        },
        // image.defaultThumbnail intentionally omitted
        image: {},
        // blog and documentation intentionally omitted
      },
    } as unknown as SiteConfig);
  });

  it("PT-24: no thumbnail and no global fallback stays absent", async () => {
    const { processThumbnail } = await import("../../../../src/lib/indexer");
    expect(processThumbnail(makeFm(), "/about/", "/about/")).toBeUndefined();
  });

  it("PT-25: unknown route does not gain fallback media", async () => {
    const { processThumbnail } = await import("../../../../src/lib/indexer");
    expect(
      processThumbnail(makeFm(), "/unknown-section/", "/unknown-section/"),
    ).toBeUndefined();
  });

  it("PT-26: blog without authored media stays absent", async () => {
    const { processThumbnail } = await import("../../../../src/lib/indexer");
    expect(
      processThumbnail(makeFm(), "/blog/post/", "/blog/post/"),
    ).toBeUndefined();
  });
});

// ===========================================================================
// processThumbnail — config with blog default absent but global present
// ===========================================================================
describe("processThumbnail (blog default absent, global present)", () => {
  beforeEach(async () => {
    vi.resetModules();
    const configLoader =
      await import("../../../../src/lib/config/site-config-loader");
    vi.mocked(configLoader.loadSiteConfig).mockReturnValue({
      params: {
        defaultLanguageCode: "ko",
        supportedLanguages: ["ko", "en", "ja"],
        imageOptimization: {
          enabled: true,
          preferredFormats: ["avif", "webp"],
        },
        image: {
          defaultThumbnail: "/thumbnails/global-only.webp",
        },
        // blog and documentation sections intentionally omitted
      },
    } as unknown as SiteConfig);
  });

  it("PT-27: blog never inherits a configured global default", async () => {
    const { processThumbnail } = await import("../../../../src/lib/indexer");
    expect(processThumbnail(makeFm(), "/blog/post/", "/blog/post/")).toBe(
      undefined,
    );
  });

  it("PT-28: docs never inherit a configured global default", async () => {
    const { processThumbnail } = await import("../../../../src/lib/indexer");
    expect(processThumbnail(makeFm(), "/posts/post/", "/posts/post/")).toBe(
      undefined,
    );
  });
});
