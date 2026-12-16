// @vitest-environment node
/**
 * C7: shared draft selection — referenced assets and source containment.
 * Split from content-asset-scope.unit.test.ts for the module size
 * limit; the fixture and site-config mock match that file.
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
  const dir = path.resolve(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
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

describe("selectedAssetSources: asset containment", () => {
  it("throws instead of resolving a `../` traversal outside contentRoot", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-traversal-");
    fs.mkdirSync(path.join(tmp, "entries", "escape"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "entries", "escape", "index.md"),
      [
        "---",
        'title: "Escape"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "Traversal attempt: ![x](../../../../../../../../etc/hostname)",
        "",
      ].join("\n"),
    );
    const escapeRouteMap: RouteMap = {
      "/posts/escape/": {
        kind: "page",
        routePath: "/posts/escape/",
        segments: ["posts", "escape"],
        bundleDir: "entries/escape",
        lang: "ko",
        meta: { draft: false, title: "Escape" },
        isIndex: true,
        isBranch: false,
        sourcePath: "entries/escape/index.md",
      } as RouteMap[string],
    };

    expect(() =>
      selectedAssetSources(escapeRouteMap, "production", { contentRoot: tmp }),
    ).toThrow(/does not resolve/);
  });

  it("throws for a reference through a symlink that escapes contentRoot", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-symlink-ref-");
    const outside = makeTmpDir("content-asset-scope-outside-");
    const secretFile = path.join(outside, "secret.png");
    fs.writeFileSync(secretFile, "not a real image");

    const contentDir = path.join(tmp, "content");
    fs.mkdirSync(path.join(contentDir, "entries", "escape"), {
      recursive: true,
    });
    fs.symlinkSync(
      secretFile,
      path.join(contentDir, "entries", "escape", "escape-link.png"),
    );
    fs.writeFileSync(
      path.join(contentDir, "entries", "escape", "index.md"),
      [
        "---",
        'title: "Symlink Escape"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "Symlink escape attempt: ![x](./escape-link.png)",
        "",
      ].join("\n"),
    );
    const escapeRouteMap: RouteMap = {
      "/posts/escape/": {
        kind: "page",
        routePath: "/posts/escape/",
        segments: ["posts", "escape"],
        bundleDir: "entries/escape",
        lang: "ko",
        meta: { draft: false, title: "Symlink Escape" },
        isIndex: true,
        isBranch: false,
        sourcePath: "entries/escape/index.md",
      } as RouteMap[string],
    };

    expect(() =>
      selectedAssetSources(escapeRouteMap, "production", {
        contentRoot: contentDir,
      }),
    ).toThrow(/contains a symlink/);
  });

  it("throws for an in-root symlink reference (points inside contentRoot, not escaping)", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const contentDir = makeTmpDir("content-asset-scope-symlink-inroot-ref-");
    fs.mkdirSync(path.join(contentDir, "entries", "other"), {
      recursive: true,
    });
    fs.mkdirSync(path.join(contentDir, "entries", "alias-ref"), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(contentDir, "entries", "other", "real.png"),
      "real bytes",
    );
    fs.symlinkSync(
      path.join(contentDir, "entries", "other", "real.png"),
      path.join(contentDir, "entries", "alias-ref", "alias.png"),
    );
    fs.writeFileSync(
      path.join(contentDir, "entries", "alias-ref", "index.md"),
      [
        "---",
        'title: "In-root Symlink"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "In-root symlink reference: ![x](./alias.png)",
        "",
      ].join("\n"),
    );
    const inRouteMap: RouteMap = {
      "/posts/alias-ref/": {
        kind: "page",
        routePath: "/posts/alias-ref/",
        segments: ["posts", "alias-ref"],
        bundleDir: "entries/alias-ref",
        lang: "ko",
        meta: { draft: false, title: "In-root Symlink" },
        isIndex: true,
        isBranch: false,
        sourcePath: "entries/alias-ref/index.md",
      } as RouteMap[string],
    };

    expect(() =>
      selectedAssetSources(inRouteMap, "production", {
        contentRoot: contentDir,
      }),
    ).toThrow(/contains a symlink/);
  });

  it("throws for a bundle-index directory entry that is a symlink escaping contentRoot", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-symlink-bundle-");
    const outside = makeTmpDir("content-asset-scope-bundle-outside-");
    const secretFile = path.join(outside, "secret.png");
    fs.writeFileSync(secretFile, "not a real image");

    const contentDir = path.join(tmp, "content");
    const bundleDir = path.join(contentDir, "about", "bundle-page");
    fs.mkdirSync(bundleDir, { recursive: true });
    fs.writeFileSync(
      path.join(bundleDir, "index.md"),
      [
        "---",
        'title: "Bundle Page"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
      ].join("\n"),
    );
    fs.symlinkSync(secretFile, path.join(bundleDir, "escape.png"));
    fs.appendFileSync(
      path.join(bundleDir, "index.md"),
      "![Escape](./escape.png)\n",
    );
    fs.writeFileSync(path.join(bundleDir, "safe.png"), "real asset bytes");

    const bundleRouteMap: RouteMap = {
      "/about/bundle-page/": {
        kind: "page",
        routePath: "/about/bundle-page/",
        segments: ["about", "bundle-page"],
        bundleDir: "about/bundle-page",
        lang: "ko",
        meta: { draft: false, title: "Bundle Page" },
        isIndex: true,
        isBranch: false,
        sourcePath: "about/bundle-page/index.md",
      } as RouteMap[string],
    };

    expect(() =>
      selectedAssetSources(bundleRouteMap, "production", {
        contentRoot: contentDir,
      }),
    ).toThrow(/contains a symlink/);
  });

  it("throws for an in-root bundle-index directory entry that is a symlink (not escaping)", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const contentDir = makeTmpDir("content-asset-scope-symlink-bundle-inroot-");
    const bundleDir = path.join(contentDir, "about", "bundle-page");
    fs.mkdirSync(path.join(contentDir, "other"), { recursive: true });
    fs.mkdirSync(bundleDir, { recursive: true });
    fs.writeFileSync(path.join(contentDir, "other", "real.png"), "real bytes");
    fs.writeFileSync(
      path.join(bundleDir, "index.md"),
      [
        "---",
        'title: "Bundle Page"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
      ].join("\n"),
    );
    fs.symlinkSync(
      path.join(contentDir, "other", "real.png"),
      path.join(bundleDir, "alias.png"),
    );
    fs.appendFileSync(
      path.join(bundleDir, "index.md"),
      "![Alias](./alias.png)\n",
    );

    const bundleRouteMap: RouteMap = {
      "/about/bundle-page/": {
        kind: "page",
        routePath: "/about/bundle-page/",
        segments: ["about", "bundle-page"],
        bundleDir: "about/bundle-page",
        lang: "ko",
        meta: { draft: false, title: "Bundle Page" },
        isIndex: true,
        isBranch: false,
        sourcePath: "about/bundle-page/index.md",
      } as RouteMap[string],
    };

    expect(() =>
      selectedAssetSources(bundleRouteMap, "production", {
        contentRoot: contentDir,
      }),
    ).toThrow(/contains a symlink/);
  });
});

describe("selectedAssetSources: referenced assets in shared directories", () => {
  it("rejects a planned file that is another planned destination's parent before writing", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");
    const root = makeTmpDir("content-asset-parent-collision-");
    const selectedRoot = path.join(root, "content");
    const publicMediaDir = path.join(root, "public-media");
    const flatSourceDir = path.join(selectedRoot, "A B");
    const nestedSourceDir = path.join(selectedRoot, "A-B", "nested");
    fs.mkdirSync(flatSourceDir, { recursive: true });
    fs.mkdirSync(nestedSourceDir, { recursive: true });
    fs.writeFileSync(
      path.join(flatSourceDir, "page.md"),
      "![file](./nested)\n",
    );
    fs.writeFileSync(path.join(flatSourceDir, "nested"), "flat image");
    fs.writeFileSync(
      path.join(selectedRoot, "A-B", "page.md"),
      "![nested](./nested/asset.png)\n",
    );
    fs.writeFileSync(path.join(nestedSourceDir, "asset.png"), "nested image");
    const outside = path.join(root, "outside-marker");
    fs.writeFileSync(outside, "outside marker");
    const map: RouteMap = {
      "/flat/": {
        kind: "page",
        routePath: "/flat/",
        segments: ["flat"],
        bundleDir: "A B",
        lang: "ko",
        meta: { draft: false, title: "Flat" },
        isIndex: false,
        isBranch: false,
        sourcePath: "A B/page.md",
      } as RouteMap[string],
      "/nested/": {
        kind: "page",
        routePath: "/nested/",
        segments: ["nested"],
        bundleDir: "A-B",
        lang: "ko",
        meta: { draft: false, title: "Nested" },
        isIndex: false,
        isBranch: false,
        sourcePath: "A-B/page.md",
      } as RouteMap[string],
    };

    expect([
      ...selectedAssetSources(map, "production", { contentRoot: selectedRoot }),
    ]).toEqual([
      path.join(flatSourceDir, "nested"),
      path.join(nestedSourceDir, "asset.png"),
    ]);
    expect(() =>
      processContentImages({
        routeMap: map,
        profile: "production",
        contentRoot: selectedRoot,
        publicMediaDir,
        log: () => undefined,
      }),
    ).toThrow(/collision/i);
    expect(fs.existsSync(publicMediaDir)).toBe(false);
    expect(fs.readFileSync(outside, "utf8")).toBe("outside marker");
  });

  it("a selected flat page does not claim its unselected sibling's bundle assets", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");
    const root = makeTmpDir("content-asset-flat-sibling-");
    const directory = path.join(root, "Sec");
    fs.mkdirSync(directory);
    fs.writeFileSync(
      path.join(directory, "selected.md"),
      "![own](./own.png)\n",
    );
    fs.writeFileSync(
      path.join(directory, "draft.md"),
      "![draft](./draft.png)\n",
    );
    fs.writeFileSync(path.join(directory, "own.png"), "selected");
    fs.writeFileSync(path.join(directory, "draft.png"), "draft");
    fs.writeFileSync(path.join(directory, "extra.png"), "unreferenced");
    const map: RouteMap = {
      "/sec/selected/": {
        kind: "page",
        routePath: "/sec/selected/",
        segments: ["sec", "selected"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Selected" },
        isIndex: false,
        isBranch: false,
        sourcePath: "Sec/selected.md",
      } as RouteMap[string],
      "/sec/draft/": {
        kind: "page",
        routePath: "/sec/draft/",
        segments: ["sec", "draft"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: true, title: "Draft" },
        isIndex: false,
        isBranch: false,
        sourcePath: "Sec/draft.md",
      } as RouteMap[string],
    };

    expect([
      ...selectedAssetSources(map, "production", { contentRoot: root }),
    ]).toEqual([path.join(directory, "own.png")]);
  });

  // Profile membership selects source documents, whose explicit references
  // select assets. It never grants ownership of neighboring bundle files.

  it("T-a: selects a draft sibling's referenced asset only in development and never selects its unreferenced neighbor", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-shared-dir-ta-");
    fs.mkdirSync(path.join(tmp, "Sec"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "_index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "---",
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
        "Draft-only asset: ![d](./d-only.png)",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(tmp, "Sec", "d-only.png"), "draft asset bytes");
    // A selected index cannot make this unreferenced neighbor public.
    fs.writeFileSync(path.join(tmp, "Sec", "extra.png"), "extra asset bytes");

    const taRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/_index.md",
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
      } as RouteMap[string],
    };

    const dOnlyPng = path.join(tmp, "Sec", "d-only.png");
    const extraPng = path.join(tmp, "Sec", "extra.png");
    const production = selectedAssetSources(taRouteMap, "production", {
      contentRoot: tmp,
    });
    const development = selectedAssetSources(taRouteMap, "development", {
      contentRoot: tmp,
    });
    expect(production.has(dOnlyPng)).toBe(false);
    expect(development.has(dOnlyPng)).toBe(true);
    // Both profiles leave unreferenced assets private.
    expect(production.has(extraPng)).toBe(false);
    expect(development.has(extraPng)).toBe(false);
  });

  it("T-b: includes a published flat sibling's referenced asset in production while still excluding the draft-only asset", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-shared-dir-tb-");
    fs.mkdirSync(path.join(tmp, "Sec"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec", "_index.md"),
      [
        "---",
        'title: "Sec"',
        "date: 2026-01-01",
        "draft: false",
        "---",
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
        "Draft-only asset: ![d](./d-only.png)",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(tmp, "Sec", "d-only.png"), "draft asset bytes");
    fs.writeFileSync(
      path.join(tmp, "Sec", "p.md"),
      [
        "---",
        'title: "Published"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "Published asset: ![p](./p.png)",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(tmp, "Sec", "p.png"), "published asset bytes");

    const tbRouteMap: RouteMap = {
      "/sec/": {
        kind: "page",
        routePath: "/sec/",
        segments: ["sec"],
        bundleDir: "Sec",
        lang: "ko",
        meta: { draft: false, title: "Sec" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec/_index.md",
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
      } as RouteMap[string],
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
      } as RouteMap[string],
    };

    const dOnlyPng = path.join(tmp, "Sec", "d-only.png");
    const pPng = path.join(tmp, "Sec", "p.png");
    const production = selectedAssetSources(tbRouteMap, "production", {
      contentRoot: tmp,
    });
    expect(production.has(pPng)).toBe(true);
    expect(production.has(dOnlyPng)).toBe(false);
  });

  it("T-c: excludes a draft translation index's asset from a published translation bundle's shared directory in production, includes it in development", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-shared-dir-tc-");
    fs.mkdirSync(path.join(tmp, "B"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "B", "index.md"),
      ["---", 'title: "B"', "date: 2026-01-01", "draft: false", "---", ""].join(
        "\n",
      ),
    );
    fs.writeFileSync(
      path.join(tmp, "B", "index.en.md"),
      [
        "---",
        'title: "B EN"',
        "date: 2026-01-01",
        "draft: true",
        "---",
        "",
        "English-only asset: ![en](./en-only.png)",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(tmp, "B", "en-only.png"), "en asset bytes");

    const tcRouteMap: RouteMap = {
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
      } as RouteMap[string],
    };

    const enOnlyPng = path.join(tmp, "B", "en-only.png");
    const production = selectedAssetSources(tcRouteMap, "production", {
      contentRoot: tmp,
    });
    const development = selectedAssetSources(tcRouteMap, "development", {
      contentRoot: tmp,
    });
    expect(production.has(enOnlyPng)).toBe(false);
    expect(development.has(enOnlyPng)).toBe(true);
  });

  it("T-d: a published bundle does not claim unreferenced directory assets", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-shared-dir-td-");
    fs.mkdirSync(path.join(tmp, "C"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "C", "index.md"),
      ["---", 'title: "C"', "date: 2026-01-01", "draft: false", "---", ""].join(
        "\n",
      ),
    );
    fs.writeFileSync(path.join(tmp, "C", "extra.png"), "extra asset bytes");

    const tdRouteMap: RouteMap = {
      "/c/": {
        kind: "page",
        routePath: "/c/",
        segments: ["c"],
        bundleDir: "C",
        lang: "ko",
        meta: { draft: false, title: "C" },
        isIndex: true,
        isBranch: false,
        sourcePath: "C/index.md",
      } as RouteMap[string],
    };

    const extraPng = path.join(tmp, "C", "extra.png");
    const production = selectedAssetSources(tdRouteMap, "production", {
      contentRoot: tmp,
    });
    expect(production.has(extraPng)).toBe(false);
  });

  it("T-e: selected membership never grants implicit ownership of unreferenced files", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    // Even when every document in a directory is selected, no document
    // references extra.png, so the asset must remain private.
    const tmp = makeTmpDir("content-asset-scope-shared-dir-te-");
    fs.mkdirSync(path.join(tmp, "Sec2"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "Sec2", "_index.md"),
      [
        "---",
        'title: "Sec2"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(
      path.join(tmp, "Sec2", "p.md"),
      [
        "---",
        'title: "Sec2 Page"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "No image reference here.",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(tmp, "Sec2", "extra.png"), "extra asset bytes");

    const teRouteMap: RouteMap = {
      "/sec2/": {
        kind: "page",
        routePath: "/sec2/",
        segments: ["sec2"],
        bundleDir: "Sec2",
        lang: "ko",
        meta: { draft: false, title: "Sec2" },
        isIndex: true,
        isBranch: false,
        sourcePath: "Sec2/_index.md",
      } as RouteMap[string],
      "/sec2/p/": {
        kind: "page",
        routePath: "/sec2/p/",
        segments: ["sec2", "p"],
        bundleDir: "Sec2",
        lang: "ko",
        meta: { draft: false, title: "Sec2 Page" },
        isIndex: false,
        isBranch: false,
        sourcePath: "Sec2/p.md",
      } as RouteMap[string],
    };

    const extraPng = path.join(tmp, "Sec2", "extra.png");
    const production = selectedAssetSources(teRouteMap, "production", {
      contentRoot: tmp,
    });
    expect(production.has(extraPng)).toBe(false);
  });
});
