// @vitest-environment node
/**
 * Shared selection for the build generators: search, taxonomy, OG and SEO read the
 * profile-independent fixture route map and keep exactly the D/P fixture IDs.
 * Every generator writes into a temp directory, never into public/.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { REPO_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import type { SiteConfig } from "../../../src/lib/config/site-config";
import type { RouteMap } from "../../../src/lib/indexer";

type Id = "A" | "B" | "C" | "L" | "G" | "S";
type Profile = "development" | "production";

// Literal fixture directories, enumerated below so fixture-consumer-ownership
// sees this file as a direct consumer.
const FIXTURE_ROOT = "tests/fixtures/content-profiles/content";
const FIXTURE_ENTRIES_A_PUBLIC_DIR =
  "tests/fixtures/content-profiles/content/entries/a-public";
const FIXTURE_ENTRIES_B_DRAFT_DIR =
  "tests/fixtures/content-profiles/content/entries/b-draft";
const FIXTURE_ENTRIES_C_MISSING_DIR =
  "tests/fixtures/content-profiles/content/entries/c-second-draft";
const FIXTURE_ENTRIES_G_GEO_DIR =
  "tests/fixtures/content-profiles/content/entries/g-geo";
const FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR =
  "tests/fixtures/content-profiles/content/entries/s-sibling-draft";

const ID_BY_STEM: Record<string, Id> = {
  "a-public": "A",
  "b-draft": "B",
  "c-second-draft": "C",
  "b-draft.en": "L",
  "g-geo": "G",
  "s-sibling-draft": "S",
};
const EXPECTED: Record<Profile, Id[]> = {
  development: ["A", "B", "C", "G", "L", "S"],
  production: ["A", "G"],
};
const PROFILES: Profile[] = ["development", "production"];
const BASE_URL = "https://fixture.example";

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

let contentRoot: string;
let fixture: {
  root: string;
  env: Record<string, string | undefined>;
  cleanup: () => void;
};
const mutableEnv = process.env as Record<string, string | undefined>;
const saved = {
  CONTENT_ROOT: mutableEnv.CONTENT_ROOT,
  BLOG_ENV: mutableEnv.BLOG_ENV,
};
let routeMap: RouteMap;
let tmpRoot: string;

const sorted = <T>(values: Iterable<T>) => [...new Set(values)].sort();

function idsOfRoutes(routes: Iterable<string>): Id[] {
  const ids: Id[] = [];
  for (const route of routes) {
    const node = routeMap[route];
    if (!node) continue;
    // Documents (entries/<key>/index[.en].md) are keyed by the entries folder.
    const storage = /^entries\/([^/]+)\/index(\.en)?\.md$/.exec(
      node.sourcePath,
    );
    const id = storage && ID_BY_STEM[`${storage[1]}${storage[2] ?? ""}`];
    if (id) ids.push(id);
  }
  return sorted(ids);
}

function sitemapPaths(outDir: string): string[] {
  const xml = fs.readFileSync(path.join(outDir, "sitemap.xml"), "utf8");
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) =>
    match[1].slice(BASE_URL.length),
  );
}

function pngRoutes(outDir: string): string[] {
  const files = fs.readdirSync(outDir, { recursive: true }) as string[];
  return files
    .filter((file) => file.endsWith(".png"))
    .map((file) => `/${file.replace(/\\/g, "/").replace(/\.png$/, "")}/`);
}

beforeAll(async () => {
  // The fixture stems are the ID source of truth for this table.
  const entryStems = (key: string, names: string[]) =>
    names
      .filter((name) => name.endsWith(".md"))
      .map((name) => key + name.replace(/^index/, "").replace(/\.md$/, ""));
  const stems = [
    ...entryStems(
      "a-public",
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_A_PUBLIC_DIR)),
    ),
    ...entryStems(
      "b-draft",
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_B_DRAFT_DIR)),
    ),
    ...entryStems(
      "c-second-draft",
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_C_MISSING_DIR)),
    ),
    ...entryStems(
      "g-geo",
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_G_GEO_DIR)),
    ),
    ...entryStems(
      "s-sibling-draft",
      fs.readdirSync(
        path.resolve(REPO_ROOT, FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR),
      ),
    ),
  ];
  expect(sorted(stems)).toEqual(sorted(Object.keys(ID_BY_STEM)));

  const nodeRequire = createRequire(path.resolve("package.json"));
  const { createWebContentFixture } = nodeRequire(
    path.join(REPO_ROOT, "tests/support/workspace-purpose-content-fixture.mjs"),
  );
  fixture = createWebContentFixture({
    withCanonicalSearchClassification: true,
  });
  contentRoot = path.join(fixture.root, FIXTURE_ROOT);
  mutableEnv.CONTENT_ROOT = contentRoot;
  vi.resetModules();
  const { generateRouteMap } = await import("../../../src/lib/indexer");
  routeMap = generateRouteMap();
  fs.writeFileSync(
    path.join(fixture.root, "src/generated/route-map.json"),
    JSON.stringify(routeMap),
  );
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "selected-generators-"));
});

afterAll(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete mutableEnv[key];
    else mutableEnv[key] = value;
  }
  if (tmpRoot) fs.rmSync(tmpRoot, { recursive: true, force: true });
  fixture?.cleanup();
});

describe.each(PROFILES)("selected generators (%s)", (profile) => {
  it("search index holds exactly the profile's fixture IDs", async () => {
    // Execute the real generator against the isolated canonical dictionary and
    // hash-checked synthetic source, without borrowing the live dictionary.
    const generator = pathToFileURL(
      path.join(fixture.root, "scripts/build/generate-search-index.mjs"),
    ).href;
    const driver = `import fs from "node:fs"; const { buildSearchIndex } = await import(${JSON.stringify(generator)}); const map = JSON.parse(fs.readFileSync(${JSON.stringify(path.join(fixture.root, "src/generated/route-map.json"))}, "utf8")); process.stdout.write(JSON.stringify(buildSearchIndex(map, {profile: process.env.BLOG_ENV, contentRoot: process.env.CONTENT_ROOT, projectArea: () => ({primary_area: "spd", related_areas: ["af"]})})));`;
    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", driver],
      {
        env: {
          NODE_ENV: process.env.NODE_ENV,
          ...fixture.env,
          BLOG_ENV: profile,
          CONTENT_ROOT: contentRoot,
        },
        encoding: "utf8",
      },
    );
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    const entries = JSON.parse(result.stdout) as {
      url: string;
      content: string;
      section: string;
      contentKind: string;
      knowledgeAreas: string[];
      views: string[];
    }[];
    expect(idsOfRoutes(entries.map((entry) => entry.url))).toEqual(
      EXPECTED[profile],
    );
    const body = entries.map((entry) => entry.content).join("\n");
    expect(body.includes("SIBLING-SECRET")).toBe(profile === "development");
    for (const entry of entries.filter((entry) => entry.section === "posts")) {
      expect(entry.contentKind).toBe("tutorial");
      expect(entry.knowledgeAreas).toEqual([
        "specialized-platform-development",
        "algorithmic-foundations",
      ]);
      expect(entry.views).toEqual(["web-fixture"]);
    }
    expect(JSON.stringify(entries)).not.toMatch(
      /20_ZK|synthetic-web-search|SYNTHETIC SEARCH SOURCE BODY MUST NOT SHIP|source_path|observed_sha256/,
    );
  });

  it("taxonomy terms come only from selected nodes", async () => {
    mutableEnv.BLOG_ENV = profile;
    const { runTaxonomyIndex } =
      await import("../../../scripts/build/generate-taxonomy-index.mjs");
    const outputFile = path.join(tmpRoot, `${profile}-taxonomy.json`);
    const { payload, changed } = runTaxonomyIndex({
      mode: "check",
      outputFile,
      routeMapExists: () => true,
      readRouteMap: () => routeMap,
      log: () => undefined,
    });
    expect(changed).toBe(true);
    expect(fs.existsSync(outputFile)).toBe(false);
    const tags = (payload.tags as { name: string }[]).map((tag) => tag.name);
    expect(sorted(tags)).toEqual(
      profile === "development" ? ["b-only", "shared"] : ["shared"],
    );
  });

  it("OG images render exactly the profile's pages and taxonomy covers", async () => {
    const { generateOgImages } =
      await import("../../../scripts/build/generate-og-images.mjs");
    const outDir = path.join(tmpRoot, `${profile}-og`);
    await generateOgImages({
      routeMap,
      profile,
      outDir,
      contentRoot,
      siteTitle: "fixture",
      log: () => undefined,
    });
    const routes = pngRoutes(outDir);
    expect(idsOfRoutes(routes)).toEqual(EXPECTED[profile]);
    expect(routes).toContain("/tags/shared/");
    expect(routes.includes("/tags/b-only/")).toBe(profile === "development");
    // The locale path is the map's routePath, not the author's `url`.
    expect(routes.includes("/en/posts/entries/b-draft/")).toBe(
      profile === "development",
    );
  });

  it("sitemap and robots list the profile's routePaths with locale prefixes", async () => {
    const { generateSeo } =
      await import("../../../scripts/build/generate-seo.mjs");
    // The app builds a tag page only at count >= 2 (posts.ts getTaxonomyIndex).
    // No fixture tag reaches 2 in one language, so twins of A and B (same
    // meta, new routePath) lift `shared` and ko `b-only` to 2 without adding
    // a fixture doc that every other fixture table would have to learn.
    // en `b-only` (L alone) stays at 1.
    const twin = (route: string, twinRoute: string) => ({
      [twinRoute]: {
        ...routeMap[route],
        routePath: twinRoute,
        segments: twinRoute.split("/").filter(Boolean),
      },
    });
    const seoMap = {
      ...routeMap,
      ...twin("/posts/entries/a-public/", "/posts/entries/a-twin/"),
      ...twin("/posts/entries/b-draft/", "/posts/entries/b-twin/"),
    };
    const outDir = path.join(tmpRoot, `${profile}-seo`);
    generateSeo({ routeMap: seoMap, profile, baseUrl: `${BASE_URL}/`, outDir });
    const paths = sitemapPaths(outDir);
    expect(idsOfRoutes(paths)).toEqual(EXPECTED[profile]);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/tags/shared/");
    expect(paths.includes("/tags/b-only/")).toBe(profile === "development");
    // Count-1 term: en `b-only` exists only in D, and even there gets no URL.
    expect(paths.some((route) => route.startsWith("/en/tags/b-only"))).toBe(
      false,
    );
    expect(paths.includes("/en/posts/entries/b-draft/")).toBe(
      profile === "development",
    );
    expect(paths.includes("/posts/en/entries/b-draft/")).toBe(false);
    expect(fs.readFileSync(path.join(outDir, "robots.txt"), "utf8")).toContain(
      `Sitemap: ${BASE_URL}/sitemap.xml`,
    );
  });
});
