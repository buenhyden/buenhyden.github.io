// @vitest-environment node
/**
 * C7: shared draft selection — selected asset scope.
 *
 * `selectedAssetSources` must exclude a draft-only asset (fixture M, the
 * image `entries/b-draft/index.md` alone references) from the production
 * profile while keeping it in development, and the build-time copy step
 * (`process-content-images.mjs`) must copy exactly that set instead of every
 * asset under content/. A required-but-missing asset must fail the step
 * rather than being silently skipped.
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
const M_ONLY_PNG = path.join(contentRoot, "entries/b-draft/m-only.png");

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
let routeMap: RouteMap;
const tmpDirs: string[] = [];

function makeTmpDir(prefix: string): string {
  const dir = path.resolve(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  tmpDirs.push(dir);
  return dir;
}

beforeAll(async () => {
  mutableEnv.CONTENT_ROOT = contentRoot;
  vi.resetModules();
  const { generateRouteMap } = await import("../../../src/lib/indexer");
  routeMap = generateRouteMap();
});

afterAll(() => {
  if (savedContentRoot === undefined) delete mutableEnv.CONTENT_ROOT;
  else mutableEnv.CONTENT_ROOT = savedContentRoot;
  for (const dir of tmpDirs) fs.rmSync(dir, { recursive: true, force: true });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("selectedAssetSources", () => {
  it.each([
    "./draft.md::$DATA",
    "./draft.md%3a%3a%24data",
    "./draft.md:notes",
    "C:relative.pdf",
    "./C%3Arelative.pdf",
  ])(
    "rejects local colon/stream/drive syntax before asset resolution: %s",
    async (target) => {
      const { selectedAssetSources } =
        await import("../../../scripts/build/content-asset-scope.mjs");
      const root = makeTmpDir("asset182-colon-");
      fs.writeFileSync(
        path.join(root, "index.md"),
        `---\ntitle: Published\ndraft: false\n---\n[File](${target})\n`,
      );
      const published = {
        ...Object.values(routeMap)[0],
        sourcePath: "index.md",
        routePath: "/",
        meta: { title: "Published", date: "2026-01-01", draft: false },
      };
      expect(() =>
        selectedAssetSources({ "/": published }, "production", {
          contentRoot: root,
        }),
      ).toThrow(/Unsafe local asset path/u);
    },
  );

  it.each([
    "./draft.md",
    "./draft%2emd",
    "./draft%2EMD",
    "./draft.%6d%64?download=1#body",
    "./%64raft%2e%6d%64",
  ])(
    "never selects a decoded Markdown document as a downloadable asset: %s",
    async (target) => {
      const { selectedAssetSources } =
        await import("../../../scripts/build/content-asset-scope.mjs");
      const root = makeTmpDir("asset180-markdown-");
      const directory = path.join(root, "entries", "published");
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(
        path.join(directory, "index.md"),
        `---\ntitle: Published\ndraft: false\n---\n[Draft](${target})\n`,
      );
      const draftName = target.endsWith("MD") ? "draft.MD" : "draft.md";
      fs.writeFileSync(
        path.join(directory, draftName),
        "---\ntitle: Inert draft\ndraft: true\n---\nSynthetic draft body.\n",
      );
      const published = {
        ...Object.values(routeMap)[0],
        sourcePath: "entries/published/index.md",
        routePath: "/posts/published/",
        bundleDir: "entries/published",
        meta: { title: "Published", date: "2026-01-01", draft: false },
      };
      expect([
        ...selectedAssetSources(
          { [published.routePath]: published },
          "production",
          { contentRoot: root },
        ),
      ]).toEqual([]);
    },
  );

  it("excludes the draft-only asset in production and includes it in development", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");
    const production = selectedAssetSources(routeMap, "production", {
      contentRoot,
    });
    const development = selectedAssetSources(routeMap, "development", {
      contentRoot,
    });
    expect(production.has(M_ONLY_PNG)).toBe(false);
    expect(development.has(M_ONLY_PNG)).toBe(true);
  });
});

describe("selectedAssetSources: shared/global resolution", () => {
  it("treats a reference the renderer would serve from a global root as resolved but not content-owned", async () => {
    const { selectedAssetSources } =
      await import("../../../scripts/build/content-asset-scope.mjs");

    const tmp = makeTmpDir("content-asset-scope-global-");
    fs.mkdirSync(path.join(tmp, "entries", "global-ref"), { recursive: true });
    fs.writeFileSync(
      path.join(tmp, "entries", "global-ref", "index.md"),
      [
        "---",
        'title: "Global Ref"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        // avatar/editorial-avatar.png has no local counterpart in this temp root, but the
        // renderer's global-root fallback serves it from images.
        "References a shared global asset: ![avatar](avatar/editorial-avatar.png)",
        "",
      ].join("\n"),
    );
    const globalRouteMap: RouteMap = {
      "/posts/global-ref/": {
        kind: "page",
        routePath: "/posts/global-ref/",
        segments: ["posts", "global-ref"],
        bundleDir: "entries/global-ref",
        lang: "ko",
        meta: { draft: false, title: "Global Ref" },
        isIndex: true,
        isBranch: false,
        sourcePath: "entries/global-ref/index.md",
      } as RouteMap[string],
    };

    const sources = selectedAssetSources(globalRouteMap, "production", {
      contentRoot: tmp,
    });
    // Resolved, but not a content-owned asset: nothing under `tmp` is added.
    expect(sources.size).toBe(0);
  });
});

describe("processContentImages", () => {
  it("copies exactly the profile's selected assets to a temp output dir, at the lexical destination", async () => {
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");
    const mOnlyDest = path.join("entries/b-draft", "m-only.png");

    const prodDir = makeTmpDir("process-content-images-prod-");
    processContentImages({
      routeMap,
      profile: "production",
      contentRoot,
      publicMediaDir: prodDir,
      log: () => undefined,
    });
    expect(fs.existsSync(path.join(prodDir, mOnlyDest))).toBe(false);

    const devDir = makeTmpDir("process-content-images-dev-");
    processContentImages({
      routeMap,
      profile: "development",
      contentRoot,
      publicMediaDir: devDir,
      log: () => undefined,
    });
    // Explicit destination path: the lexical relative path under contentRoot,
    // not a realpath-derived one.
    expect(fs.existsSync(path.join(devDir, mOnlyDest))).toBe(true);
    expect(
      fs
        .readFileSync(path.join(devDir, mOnlyDest))
        .equals(fs.readFileSync(M_ONLY_PNG)),
    ).toBe(true);
  });

  it("rejects a symlinked contentRoot before copying a selected asset", async () => {
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");

    const base = makeTmpDir("process-content-images-symlinked-root-");
    const real = path.join(base, "real-content");
    fs.mkdirSync(path.join(real, "entries", "a"), { recursive: true });
    fs.writeFileSync(path.join(real, "entries", "a", "a.png"), "asset bytes");
    fs.writeFileSync(
      path.join(real, "entries", "a", "index.md"),
      [
        "---",
        'title: "A"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "![A](./a.png)",
      ].join("\n"),
    );
    const linked = path.join(base, "content-link");
    fs.symlinkSync(real, linked, "dir");

    const symlinkedRootRouteMap: RouteMap = {
      "/posts/a/": {
        kind: "page",
        routePath: "/posts/a/",
        segments: ["posts", "a"],
        bundleDir: "entries/a",
        lang: "ko",
        meta: { draft: false, title: "A" },
        isIndex: true,
        isBranch: false,
        sourcePath: "entries/a/index.md",
      } as RouteMap[string],
    };

    const outDir = makeTmpDir("process-content-images-symlinked-root-out-");
    expect(() =>
      processContentImages({
        routeMap: symlinkedRootRouteMap,
        profile: "production",
        contentRoot: linked,
        publicMediaDir: outDir,
        log: () => undefined,
      }),
    ).toThrow(/Asset reference contains a symlink/u);
    expect(fs.existsSync(path.join(outDir, "entries", "a", "a.png"))).toBe(
      false,
    );
  });

  it("throws (does not silently skip) when a selected node's asset is an in-root symlink", async () => {
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");

    const contentDir = makeTmpDir("process-content-images-symlink-inroot-");
    fs.mkdirSync(path.join(contentDir, "about", "page"), { recursive: true });
    fs.writeFileSync(
      path.join(contentDir, "about", "page", "index.md"),
      [
        "---",
        'title: "Page"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
      ].join("\n"),
    );
    fs.writeFileSync(path.join(contentDir, "about", "real.png"), "real bytes");
    fs.symlinkSync(
      path.join(contentDir, "about", "real.png"),
      path.join(contentDir, "about", "page", "alias.png"),
    );
    fs.appendFileSync(
      path.join(contentDir, "about", "page", "index.md"),
      "![Alias](./alias.png)\n",
    );
    const symlinkRouteMap: RouteMap = {
      "/about/page/": {
        kind: "page",
        routePath: "/about/page/",
        segments: ["about", "page"],
        bundleDir: "about/page",
        lang: "ko",
        meta: { draft: false, title: "Page" },
        isIndex: true,
        isBranch: false,
        sourcePath: "about/page/index.md",
      } as RouteMap[string],
    };

    expect(() =>
      processContentImages({
        routeMap: symlinkRouteMap,
        profile: "production",
        contentRoot: contentDir,
        publicMediaDir: makeTmpDir(
          "process-content-images-symlink-inroot-out-",
        ),
        log: () => undefined,
      }),
    ).toThrow(/contains a symlink/);
  });

  it("fails the step when a selected page references a missing asset", async () => {
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");

    const missingRoot = makeTmpDir("process-content-images-missing-");
    fs.mkdirSync(path.join(missingRoot, "entries", "broken"), {
      recursive: true,
    });
    fs.writeFileSync(
      path.join(missingRoot, "entries", "broken", "index.md"),
      [
        "---",
        'title: "Broken"',
        "date: 2026-01-01",
        "draft: false",
        "---",
        "",
        "References a missing asset: ![missing](./nope.png)",
        "",
      ].join("\n"),
    );
    const brokenRouteMap: RouteMap = {
      "/posts/broken/": {
        kind: "page",
        routePath: "/posts/broken/",
        segments: ["posts", "broken"],
        bundleDir: "entries/broken",
        lang: "ko",
        meta: { draft: false, title: "Broken" },
        isIndex: true,
        isBranch: false,
        sourcePath: "entries/broken/index.md",
      } as RouteMap[string],
    };

    expect(() =>
      processContentImages({
        routeMap: brokenRouteMap,
        profile: "production",
        contentRoot: missingRoot,
        publicMediaDir: makeTmpDir("process-content-images-missing-out-"),
        log: () => undefined,
      }),
    ).toThrow(/nope\.png/);
  });
});

function copyPlanFixture(
  directories = ["safe", "danger"],
  fileNames: string[] = [],
) {
  const root = makeTmpDir("content-copy-plan-");
  const selectedRoot = path.join(root, "content");
  const publicMediaDir = path.join(root, "public-media");
  const selectedRoutes: RouteMap = {};
  for (const [index, directory] of directories.entries()) {
    const fileName = fileNames[index] ?? "asset.png";
    const sourceDir = path.join(selectedRoot, directory);
    fs.mkdirSync(sourceDir, { recursive: true });
    fs.writeFileSync(path.join(sourceDir, fileName), `asset ${index}`);
    fs.writeFileSync(
      path.join(sourceDir, "page.md"),
      `![asset](./${fileName})\n`,
    );
    selectedRoutes[`/posts/${index}/`] = {
      kind: "page",
      routePath: `/posts/${index}/`,
      segments: ["posts", String(index)],
      bundleDir: directory,
      lang: "ko",
      meta: { draft: false, title: `Page ${index}` },
      isIndex: false,
      isBranch: false,
      sourcePath: `${directory}/page.md`,
    } as RouteMap[string];
  }
  return { root, selectedRoot, publicMediaDir, selectedRoutes };
}

describe("processContentImages: complete destination plan", () => {
  it("creates a safe missing destination parent and preserves a regular existing file", async () => {
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");
    const fixture = copyPlanFixture(["safe"]);
    const options = {
      routeMap: fixture.selectedRoutes,
      profile: "production",
      contentRoot: fixture.selectedRoot,
      publicMediaDir: fixture.publicMediaDir,
      log: () => undefined,
    };

    expect(processContentImages(options).assetCount).toBe(1);
    const destination = path.join(fixture.publicMediaDir, "safe", "asset.png");
    expect(fs.readFileSync(destination, "utf8")).toBe("asset 0");
    fs.writeFileSync(destination, "retained existing file");
    expect(processContentImages(options).assetCount).toBe(0);
    expect(fs.readFileSync(destination, "utf8")).toBe("retained existing file");
  });

  it("rejects a later unsafe destination before copying an earlier safe source", async () => {
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");
    const fixture = copyPlanFixture();
    const outside = path.join(fixture.root, "outside");
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, "asset.png"), "outside marker");
    fs.mkdirSync(fixture.publicMediaDir);
    fs.symlinkSync(outside, path.join(fixture.publicMediaDir, "danger"), "dir");

    expect(() =>
      processContentImages({
        routeMap: fixture.selectedRoutes,
        profile: "production",
        contentRoot: fixture.selectedRoot,
        publicMediaDir: fixture.publicMediaDir,
        log: () => undefined,
      }),
    ).toThrow(/unsafe|symbolic|regular|directory/i);
    expect(fs.existsSync(path.join(fixture.publicMediaDir, "safe"))).toBe(
      false,
    );
    expect(fs.readFileSync(path.join(outside, "asset.png"), "utf8")).toBe(
      "outside marker",
    );
  });

  it.each([
    "root link",
    "leaf link",
    "dangling link",
    "directory leaf",
    "file parent",
  ])("rejects a %s before creating an earlier output", async (kind) => {
    const { processContentImages } =
      await import("../../../scripts/build/process-content-images.mjs");
    const fixture = copyPlanFixture();
    const outside = path.join(fixture.root, "outside");
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, "asset.png"), "outside marker");
    if (kind === "root link") {
      fs.symlinkSync(outside, fixture.publicMediaDir, "dir");
    } else {
      fs.mkdirSync(fixture.publicMediaDir);
      const danger = path.join(fixture.publicMediaDir, "danger");
      if (kind === "file parent") {
        fs.writeFileSync(danger, "parent marker");
      } else {
        fs.mkdirSync(danger);
        const leaf = path.join(danger, "asset.png");
        if (kind === "directory leaf") fs.mkdirSync(leaf);
        else
          fs.symlinkSync(
            kind === "leaf link"
              ? path.join(outside, "asset.png")
              : path.join(outside, "missing.png"),
            leaf,
          );
      }
    }

    expect(() =>
      processContentImages({
        routeMap: fixture.selectedRoutes,
        profile: "production",
        contentRoot: fixture.selectedRoot,
        publicMediaDir: fixture.publicMediaDir,
        log: () => undefined,
      }),
    ).toThrow(/unsafe|symbolic|regular|directory/i);
    if (kind !== "root link") {
      expect(fs.existsSync(path.join(fixture.publicMediaDir, "safe"))).toBe(
        false,
      );
    } else {
      expect(fs.existsSync(path.join(outside, "safe"))).toBe(false);
    }
    expect(fs.readFileSync(path.join(outside, "asset.png"), "utf8")).toBe(
      "outside marker",
    );
    expect(fs.existsSync(path.join(outside, "missing.png"))).toBe(false);
  });

  it.each([
    ["case-fold", ["A B", "A-B"], ["Asset.png", "asset.png"]],
    ["slug", ["A B", "A-B"], ["asset.png", "asset.png"]],
  ] as const)(
    "rejects a %s collision before any copy",
    async (_name, dirs, names) => {
      const { processContentImages } =
        await import("../../../scripts/build/process-content-images.mjs");
      const fixture = copyPlanFixture([...dirs], [...names]);

      expect(() =>
        processContentImages({
          routeMap: fixture.selectedRoutes,
          profile: "production",
          contentRoot: fixture.selectedRoot,
          publicMediaDir: fixture.publicMediaDir,
          log: () => undefined,
        }),
      ).toThrow(/collision/i);
      expect(fs.existsSync(fixture.publicMediaDir)).toBe(false);
    },
  );
});
