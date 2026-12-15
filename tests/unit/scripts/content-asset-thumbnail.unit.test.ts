// @vitest-environment node
/**
 * C7: shared draft selection — frontmatter thumbnail asset scope. Split from
 * content-asset-scope.unit.test.ts for the module size limit; the fixture and
 * site-config mock match that file.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { REPO_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import type { SiteConfig } from "../../../src/lib/config/site-config";
import type { RouteMap } from "../../../src/lib/indexer";

// Literal fixture directory so fixture-consumer-ownership sees this file as
// a direct consumer.
const FIXTURE_ROOT = "tests/fixtures/content-profiles/content";
const contentRoot = path.resolve(REPO_ROOT, FIXTURE_ROOT);

vi.mock("../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn(
    () =>
      ({
        params: {
          defaultLanguageCode: "ko",
          supportedLanguages: ["ko", "en"],
          imageOptimization: { enabled: true, preferredFormats: ["webp"] },
          image: {
            defaultThumbnail:
              "/images/thumbnails/catalogue/global/default.webp",
          },
          blog: { defaultThumbnail: "/thumbnails/blog-default.webp" },
          documentation: { defaultThumbnail: "/thumbnails/docs-default.webp" },
        },
      }) as unknown as SiteConfig,
  ),
}));

const mutableEnv = process.env as Record<string, string | undefined>;
const savedContentRoot = mutableEnv.CONTENT_ROOT;
const tmpDirs: string[] = [];

function makeTmpDir(prefix: string): string {
  // Resolve the root: a drive-less TMPDIR (/tmp on Windows) or a symlinked tmpdir
  // would not match the resolved paths selectedAssetSources returns.
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  tmpDirs.push(dir);
  return dir;
}

beforeAll(() => {
  mutableEnv.CONTENT_ROOT = contentRoot;
  vi.resetModules();
});

afterAll(() => {
  if (savedContentRoot === undefined) delete mutableEnv.CONTENT_ROOT;
  else mutableEnv.CONTENT_ROOT = savedContentRoot;
  for (const dir of tmpDirs) fs.rmSync(dir, { recursive: true, force: true });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("selectedAssetSources: frontmatter thumbnail (spec G4 rev3, O-G4f'..k)", () => {
  it("O-G4f': includes a bundle index's frontmatter thumbnail beside a draft flat sibling in production and development", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-index-prod-");
    fs.mkdirSync(path.join(tmp, "Sec", "assets"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "thumbnail: ./assets/t.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(
      path.join(tmp, "Sec", "d.md"),
      [
        "---",
        'title: "Draft"',
        "date: 2026-01-01",
        "draft: true",
        "---",
        "",
        "Draft flat sibling, no thumbnail.",
        "",
      ].join("\n"),
    );
    // Nested one level below Sec/ (not a top-level bundleDir entry): in
    // development the index wholesale-claims Sec/, but that sweep only
    // reads top-level files, so this asset can only be picked up by the
    // thumbnail path itself — proving the development half is not vacuous.
    fs.writeFileSync(
      path.join(tmp, "Sec", "assets", "t.png"),
      "thumbnail asset bytes",
    );

    const indexThumbRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/index.md",
        mediaBasePath: "/sec/",
      } as RouteMap[string],
      "/sec/d/": {
        kind: "page",
        routePath: "/sec/d/",
        segments: ["sec", "d"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: true, title: "Draft" },
        isIndex: false,
        isBranch: false,
        sourcePath: "Sec/d.md",
        mediaBasePath: "/sec/d/",
      } as RouteMap[string],
    };

    const tPng = path.resolve(tmp, "Sec", "assets", "t.png");
    const production = selectedAssetSources(indexThumbRouteMap, "production", {
      contentRoot: tmp,
    });
    const development = selectedAssetSources(
      indexThumbRouteMap,
      "development",
      {
        contentRoot: tmp,
      },
    );
    expect(production.has(tPng)).toBe(true);
    expect(development.has(tPng)).toBe(true);
  });

  it("O-G4g': excludes a draft translation index's bundle-relative thumbnail from production, includes it in development", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir(
      "content-asset-scope-thumb-index-draft-translation-",
    );
    fs.mkdirSync(path.join(tmp, "B", "assets"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "B", "index.md"),
      [
        "---",
        'title: "B"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "No thumbnail here.",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(
      path.join(tmp, "B", "index.en.md"),
      [
        "---",
        'title: "B EN"',
        "date: 2026-01-01",
        "draft: true",
        "thumbnail: ./assets/en-only.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );
    // Nested one level below B/ (not a top-level bundleDir entry): in
    // development the ko index wholesale-claims B/ regardless of the
    // translation's own selection, but that sweep only reads top-level
    // files, so this asset can only be added by the thumbnail path reading
    // the DRAFT translation's own frontmatter — proving the development
    // inclusion actually exercises thumbnail handling rather than the
    // directory sweep.
    fs.writeFileSync(
      path.join(tmp, "B", "assets", "en-only.png"),
      "en thumbnail asset bytes",
    );

    const draftTranslationRouteMap: RouteMap = {
      "/b/": {
        kind: "page",
        routePath: "/b/",
        segments: ["b"],
        bundleDir: "B",
        lang: "ko",
        meta: { draft: false, title: "B" },
        isIndex: true,
        isBranch: false,
        sourcePath: "B/index.md",
        mediaBasePath: "/b/",
      } as RouteMap[string],
      "/en/b/": {
        kind: "page",
        routePath: "/en/b/",
        segments: ["en", "b"],
        bundleDir: "B",
        lang: "en",
        meta: { draft: true, title: "B EN" },
        isIndex: true,
        isBranch: false,
        sourcePath: "B/index.en.md",
        // Language-neutral: buildMediaPath uses the RAW (pre-language-policy)
        // segments, so a same-directory translation shares its default
        // sibling's media base even though its ROUTE is /en/b/.
        mediaBasePath: "/b/",
      } as RouteMap[string],
    };

    const enOnlyPng = path.resolve(tmp, "B", "assets", "en-only.png");
    const production = selectedAssetSources(
      draftTranslationRouteMap,
      "production",
      { contentRoot: tmp },
    );
    const development = selectedAssetSources(
      draftTranslationRouteMap,
      "development",
      { contentRoot: tmp },
    );
    expect(production.has(enOnlyPng)).toBe(false);
    expect(development.has(enOnlyPng)).toBe(true);
  });

  it("O-G4h': throws naming the source path and the reference for an index's unresolvable frontmatter thumbnail", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-index-missing-");
    fs.mkdirSync(path.join(tmp, "Sec"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "thumbnail: ./missing.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );

    const missingIndexRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/index.md",
        mediaBasePath: "/sec/",
      } as RouteMap[string],
    };

    let thrown: unknown;
    try {
      selectedAssetSources(missingIndexRouteMap, "production", {
        contentRoot: tmp,
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    const message = (thrown as Error).message;
    expect(message).toContain("Sec/index.md");
    expect(message).toContain("missing.png");
  });

  it("O-G4j: throws for a flat page's bundle-relative frontmatter thumbnail even when the file exists (route media base mismatch)", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-flat-");
    fs.mkdirSync(path.join(tmp, "Sec"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "p.md"),
      [
        "---",
        'title: "Published"',
        "date: 2026-01-01",
        "draft: false",
        "thumbnail: ./t.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(tmp, "Sec", "t.png"), "thumbnail asset bytes");

    const flatThumbRouteMap: RouteMap = {
      "/sec/p/": {
        kind: "page",
        routePath: "/sec/p/",
        segments: ["sec", "p"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Published" },
        isIndex: false,
        isBranch: false,
        sourcePath: "Sec/p.md",
        // Real value the indexer would compute (buildMediaPath(["sec","p"])):
        // includes the page's own slug, diverging from the slugged source
        // directory "/sec/" — the mismatch this test proves.
        mediaBasePath: "/sec/p/",
      } as RouteMap[string],
    };

    let thrown: unknown;
    try {
      selectedAssetSources(flatThumbRouteMap, "production", {
        contentRoot: tmp,
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    const message = (thrown as Error).message;
    expect(message).toContain("Sec/p.md");
    expect(message).toContain("t.png");
    // Reason: the flat page's route media base does not match its source
    // directory (its URL includes its own slug), so a bundle-relative
    // thumbnail can never resolve to the URL the page actually requests.
    expect(message).toMatch(
      /route media base|source directory|does not match/i,
    );
  });

  it("O-G4l: throws for a draft flat sibling's bundle-relative frontmatter thumbnail in development too, even inside a directory an index owns wholesale", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-flat-draft-dev-");
    fs.mkdirSync(path.join(tmp, "Sec"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "No thumbnail here.",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(
      path.join(tmp, "Sec", "d.md"),
      [
        "---",
        'title: "Draft"',
        "date: 2026-01-01",
        "draft: true",
        "thumbnail: ./t.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(tmp, "Sec", "t.png"), "thumbnail asset bytes");

    // In development every node directly in Sec/ (index + draft flat) is
    // selected, so the directory is owned wholesale by the index — but that
    // must NOT excuse the draft flat sibling's own bundle-relative
    // thumbnail: the copy still lands at /media/sec/t.png while d's page
    // would request /media/sec/d/t.png, so it must still fail the build.
    const draftFlatWholeOwnedRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/index.md",
        mediaBasePath: "/sec/",
      } as RouteMap[string],
      "/sec/d/": {
        kind: "page",
        routePath: "/sec/d/",
        segments: ["sec", "d"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: true, title: "Draft" },
        isIndex: false,
        isBranch: false,
        sourcePath: "Sec/d.md",
        // Real value: includes its own slug, so it never matches "/sec/"
        // even though it's a draft and even though the index owns Sec/
        // wholesale in development.
        mediaBasePath: "/sec/d/",
      } as RouteMap[string],
    };

    let thrown: unknown;
    try {
      selectedAssetSources(draftFlatWholeOwnedRouteMap, "development", {
        contentRoot: tmp,
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    const message = (thrown as Error).message;
    expect(message).toContain("Sec/d.md");
    expect(message).toContain("t.png");
  });

  it("throws for an index node whose frontmatter slug/url override makes its route media base diverge from its slugged source directory", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    // Mirrors content/posts/05. Programming Languages & Compilers/_index.md
    // in the real repo: its frontmatter `url:` overrides the route segments
    // the renderer builds the thumbnail URL from (buildMediaPath(segments)),
    // while the copy step still derives its destination from the SLUGGED
    // SOURCE directory (toSluggedPath(dirname(sourcePath))). "Sec & More"
    // slugifies to "sec-and-more"; the route override below sends the page
    // to "/sec-more/" instead — the same "&" -> "and" divergence the real
    // content shows. `node.isIndex` alone does not detect this: the
    // implementation must compare segments against the slugged source dir,
    // not just check isIndex.
    const tmp = makeTmpDir("content-asset-scope-thumb-index-slug-override-");
    const bundleDirName = "Sec & More";
    fs.mkdirSync(path.join(tmp, bundleDirName), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, bundleDirName, "index.md"),
      [
        "---",
        'title: "Sec & More"',
        "date: 2026-01-01",
        "draft: false",
        "url: /sec-more/",
        "thumbnail: ./t.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(
      path.join(tmp, bundleDirName, "t.png"),
      "thumbnail asset bytes",
    );

    const slugOverrideRouteMap: RouteMap = {
      "/sec-more/": {
        kind: "page",
        routePath: "/sec-more/",
        // Route media base derives from THESE segments (the url: override),
        // not from the slugified source directory ("sec-and-more").
        segments: ["sec-more"],
        bundleDir: bundleDirName,
        lang: "ko",
        meta: { draft: false, title: "Sec & More" },
        isIndex: true,
        isBranch: false,
        sourcePath: `${bundleDirName}/index.md`,
        // What indexer.ts's buildMediaPath actually computes from the url:
        // override — diverges from the slugged source dir "/sec-and-more/".
        mediaBasePath: "/sec-more/",
      } as RouteMap[string],
    };

    let thrown: unknown;
    try {
      selectedAssetSources(slugOverrideRouteMap, "production", {
        contentRoot: tmp,
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    const message = (thrown as Error).message;
    expect(message).toContain(`${bundleDirName}/index.md`);
    expect(message).toContain("t.png");
  });

  it("O-G4k: a public-root absolute, remote, or /thumbnails/ frontmatter thumbnail is not content-owned, even when a same-named local file exists", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-guard-");
    fs.mkdirSync(path.join(tmp, "Sec", "images"), { recursive: true });
    // A real candidate the wrong (locally-resolving) behaviour would pick up
    // for a naive `/images/x.png` -> local-sibling-path rewrite.
    fs.writeFileSync(
      path.join(tmp, "Sec", "images", "x.png"),
      "decoy asset bytes",
    );
    fs.writeFileSync(
      path.join(tmp, "Sec", "index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "thumbnail: /images/x.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );

    const guardRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/index.md",
      } as RouteMap[string],
    };

    const decoyPng = path.resolve(tmp, "Sec", "images", "x.png");
    const production = selectedAssetSources(guardRouteMap, "production", {
      contentRoot: tmp,
    });
    expect(production.has(decoyPng)).toBe(false);
  });

  it("O-G4k: an http… frontmatter thumbnail is not content-owned", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-guard-http-");
    fs.mkdirSync(path.join(tmp, "Sec"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "thumbnail: http://example.com/x.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );

    const httpGuardRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/index.md",
      } as RouteMap[string],
    };

    const production = selectedAssetSources(httpGuardRouteMap, "production", {
      contentRoot: tmp,
    });
    expect(production.size).toBe(0);
  });

  it("O-G4k: a /thumbnails/ frontmatter thumbnail is not content-owned, even when a same-named local file exists", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-guard-thumbnails-");
    fs.mkdirSync(path.join(tmp, "Sec", "thumbnails"), { recursive: true });
    // A real candidate the wrong (locally-resolving) behaviour would pick
    // up for a naive `/thumbnails/x.png` -> local-sibling-path rewrite.
    fs.writeFileSync(
      path.join(tmp, "Sec", "thumbnails", "x.png"),
      "decoy asset bytes",
    );
    fs.writeFileSync(
      path.join(tmp, "Sec", "index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "thumbnail: /thumbnails/x.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );

    const thumbnailsGuardRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/index.md",
      } as RouteMap[string],
    };

    const decoyPng = path.resolve(tmp, "Sec", "thumbnails", "x.png");
    const production = selectedAssetSources(
      thumbnailsGuardRouteMap,
      "production",
      {
        contentRoot: tmp,
      },
    );
    expect(production.has(decoyPng)).toBe(false);
  });

  it("O-G4h' (M2): throws for an index's frontmatter thumbnail that exists only under the global images root (no global fallback for thumbnails)", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-thumb-global-only-");
    fs.mkdirSync(path.join(tmp, "Sec"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "thumbnail: avatar/editorial-avatar.png",
        "---",
        "",
        "No body image reference here.",
        "",
      ].join("\n"),
    );
    // Deliberately NOT creating tmp/Sec/avatar/editorial-avatar.png: this value exists
    // only under the real global images root (images/avatar/editorial-avatar.png,
    // the same fixture proven resolvable in the "shared/global resolution" describe above),
    // which a body reference's global-first/local-first fallback would find
    // but a bundle-relative thumbnail must never consult (spec G4 rev3, no
    // global-root fallback for thumbnails).

    const globalOnlyRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/index.md",
        mediaBasePath: "/sec/",
      } as RouteMap[string],
    };

    let thrown: unknown;
    try {
      selectedAssetSources(globalOnlyRouteMap, "production", {
        contentRoot: tmp,
      });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    const message = (thrown as Error).message;
    expect(message).toContain("Sec/index.md");
    expect(message).toContain("avatar/editorial-avatar.png");
  });
});
