/**
 * generateRouteMap draft validation and discovery diagnostics for
 * web/src/lib/indexer.ts.
 *
 * Split out of core.unit.test.ts (fix round 2 of Task C2) to keep that file
 * under the repo's 800-line module-size limit. This file exercises the
 * shared draft-selection policy at the loader (selectContent, called at
 * each node builder) and generateRouteMapWithDiagnostics's skippedTopLevel
 * reporting, against a temporary CONTENT_ROOT copied from the shared
 * fixture root web/tests/fixtures/content-profiles/content/**.
 *
 * Mock strategy mirrors core.unit.test.ts: loadSiteConfig is vi.mock()ed at
 * file top (hoisted), then vi.doMock()-reset and re-applied per test after
 * vi.resetModules(), so the dynamically re-imported indexer.ts picks up the
 * temp CONTENT_ROOT env var set in beforeEach.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SiteConfig } from "../../../../src/lib/config/site-config";
import { REPO_ROOT } from "../../../../scripts/lib/workspace/repository-layout.mjs";

vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn(),
}));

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

describe("generateRouteMap validation and discovery diagnostics", () => {
  // Each literal below is read directly by a readdirSync call in
  // buildFixtureCopy (not routed through a shared/renamed variable), so the
  // repo's fixture-consumer-ownership checker can see this file as the
  // direct consumer of every file under it — see
  // the production route-map consumer's enumeratesFixture.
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
  const FIXTURE_EXTRA_SECTION_DIR =
    "tests/fixtures/content-profiles/content/extra-section";

  function copyEntriesTo(
    sourceDir: string,
    destDir: string,
    entries: string[],
  ) {
    fs.mkdirSync(destDir, { recursive: true });
    for (const entry of entries) {
      fs.copyFileSync(path.join(sourceDir, entry), path.join(destDir, entry));
    }
  }

  function buildFixtureCopy(destRoot: string) {
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_A_PUBLIC_DIR),
      path.join(destRoot, "entries/a-public"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_A_PUBLIC_DIR)),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_B_DRAFT_DIR),
      path.join(destRoot, "entries/b-draft"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_B_DRAFT_DIR)),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_C_MISSING_DIR),
      path.join(destRoot, "entries/c-second-draft"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_C_MISSING_DIR)),
    );

    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_G_GEO_DIR),
      path.join(destRoot, "entries/g-geo"),
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_G_GEO_DIR)),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR),
      path.join(destRoot, "entries/s-sibling-draft"),
      fs.readdirSync(
        path.resolve(REPO_ROOT, FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR),
      ),
    );

    const extraSectionEntries = fs.readdirSync(
      path.resolve(REPO_ROOT, FIXTURE_EXTRA_SECTION_DIR),
    );
    copyEntriesTo(
      path.resolve(REPO_ROOT, FIXTURE_EXTRA_SECTION_DIR),
      path.join(destRoot, "extra-section"),
      extraSectionEntries,
    );
  }

  let tmpRoot: string;
  const previousContentRoot = process.env.CONTENT_ROOT;

  beforeEach(() => {
    vi.resetModules();
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "content-profiles-"));
    buildFixtureCopy(tmpRoot);
    process.env.CONTENT_ROOT = tmpRoot;
  });

  afterEach(() => {
    if (previousContentRoot === undefined) {
      delete process.env.CONTENT_ROOT;
    } else {
      process.env.CONTENT_ROOT = previousContentRoot;
    }
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  async function loadIndexer() {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => MOCK_CONFIG),
    }));
    return import("../../../../src/lib/indexer");
  }

  function writeEntry(
    key: string,
    source: { slug?: string; url: string; aliases?: string[] },
    language = "ko",
  ) {
    const filename = path.join(
      tmpRoot,
      "entries",
      key,
      language === "ko" ? "index.md" : `index.${language}.md`,
    );
    fs.mkdirSync(path.dirname(filename), { recursive: true });
    fs.writeFileSync(
      filename,
      [
        "---",
        `title: ${key}`,
        "date: 2026-01-11",
        "draft: false",
        "type: content/blog",
        "content_kind: essay",
        "content_subkind: reflection",
        ...(source.slug === undefined ? [] : [`slug: ${source.slug}`]),
        `url: ${source.url}`,
        ...(source.aliases === undefined
          ? []
          : ["aliases:", ...source.aliases.map((alias) => `  - ${alias}`)]),
        "---",
        "Current source body.",
        "",
      ].join("\n"),
    );
  }

  it.each(["---javascript\n", "---json\n", "\uFEFF---javascript\r\n"])(
    "direct route-map --check rejects root selector %j before parsing",
    (opening) => {
      fs.writeFileSync(
        path.join(tmpRoot, "_index.en.md"),
        `${opening}title: Inert CLI fixture\n---\nBody\n`,
      );
      // Replace the legacy parser before importing the actual CLI; RED never evaluates frontmatter.
      const preload = `import { createRequire } from 'node:module'; const require = createRequire(${JSON.stringify(path.join(REPO_ROOT, "package.json"))}); const matter = require('gray-matter'); for (const engine of Object.values(matter.engines)) engine.parse = () => { throw new Error('inert legacy parser reached'); };`;
      const result = spawnSync(
        process.execPath,
        [
          "--import",
          `data:text/javascript,${encodeURIComponent(preload)}`,
          path.join(REPO_ROOT, "scripts/build/generate-route-map.mjs"),
          "--check",
        ],
        {
          cwd: REPO_ROOT,
          env: { ...process.env, CONTENT_ROOT: tmpRoot },
          encoding: "utf8",
        },
      );
      expect(result.error).toBeUndefined();
      expect(result.status).toBe(1);
      expect(result.stderr).toMatch(/YAML frontmatter opening/);
      expect(result.stderr).not.toContain("inert legacy parser reached");
    },
  );

  it("GRM-01: draft: null throws '<sourcePath>: draft must be a boolean'", async () => {
    fs.mkdirSync(path.join(tmpRoot, "entries", "k-null"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, "entries", "k-null", "index.md"),
      '---\nslug: k-null\nurl: "/posts/fx-area/k-null/"\ntitle: "K Null Draft"\ndate: 2026-01-11\ndraft: null\n---\n\nInvalid draft value.\n',
    );
    const { generateRouteMap } = await loadIndexer();
    expect(() => generateRouteMap()).toThrow(
      /entries\/k-null\/index\.md: draft must be a boolean/,
    );
  });

  it("every content path must author a boolean draft", async () => {
    fs.mkdirSync(path.join(tmpRoot, "entries", "k-new"), { recursive: true });
    fs.writeFileSync(
      path.join(tmpRoot, "entries", "k-new", "index.md"),
      '---\nslug: k-new\nurl: "/posts/fx-area/k-new/"\ntitle: "K New"\ndate: 2026-01-11\n---\n\nNo draft.\n',
    );
    const { generateRouteMap } = await loadIndexer();
    expect(() => generateRouteMap()).toThrow(
      /entries\/k-new\/index\.md: content requires a boolean draft/,
    );
  });

  it("GRM-02: extra-section is reported in skippedTopLevel and absent from the map", async () => {
    const { generateRouteMapWithDiagnostics } = await loadIndexer();
    const { map, skippedTopLevel } = generateRouteMapWithDiagnostics();

    expect(skippedTopLevel).toContain("extra-section");
    expect(
      Object.values(map).some(
        (node) => node.sourcePath === "extra-section/x.md",
      ),
    ).toBe(false);
  });

  it("GRM-03: A/B/C node meta keeps its current bytes (no selectContent leakage)", async () => {
    const { generateRouteMap } = await loadIndexer();
    const map = generateRouteMap();
    const findBySource = (sourcePath: string) =>
      Object.values(map).find((node) => node.sourcePath === sourcePath);

    const a = findBySource("entries/a-public/index.md");
    const b = findBySource("entries/b-draft/index.md");
    const c = findBySource("entries/c-second-draft/index.md");

    expect(a?.meta).toMatchObject({
      title: "A Public Post",
      draft: false,
      content_kind: "tutorial",
      content_subkind: "how-to",
      tags: ["shared"],
    });
    expect(b?.meta).toMatchObject({
      title: "B Draft Post",
      draft: true,
      tags: ["b-only"],
    });
    expect(c?.meta).toMatchObject({
      title: "C Second Draft",
      draft: true,
    });

    for (const node of [a, b, c]) {
      expect(node?.meta).not.toHaveProperty("included");
      expect(node?.meta).not.toHaveProperty("effectiveDraft");
      expect(node?.meta).not.toHaveProperty("missingDraft");
    }
  });

  it("GRM-04: projects selected Posts sources to current entry routes without publishing aliases", async () => {
    const rootDir = path.join(tmpRoot, "collections", "posts-root");
    fs.mkdirSync(rootDir, { recursive: true });
    for (const name of ["_index.md", "_index.en.md"]) {
      fs.writeFileSync(
        path.join(rootDir, name),
        '---\ntitle: Posts\ndate: 2026-01-11\ndraft: false\ntype: content/topic\nurl: "/posts/"\n---\nRoot body.\n',
      );
    }
    writeEntry("current-reference", {
      slug: "current-reference",
      url: "/posts/old-area/current-reference/",
      aliases: ["/posts/retired-reference/"],
    });
    const { generateRouteMap } = await loadIndexer();
    const map = generateRouteMap();

    expect(map["/posts/"]?.sourcePath).toBe("collections/posts-root/_index.md");
    expect(map["/en/posts/"]?.sourcePath).toBe(
      "collections/posts-root/_index.en.md",
    );
    expect(map["/posts/entries/a-public/"]).toMatchObject({
      sourcePath: "entries/a-public/index.md",
      segments: ["posts", "entries", "a-public"],
      mediaBasePath: "/posts/entries/a-public/",
    });
    expect(map["/posts/entries/current-reference/"]?.sourcePath).toBe(
      "entries/current-reference/index.md",
    );
    expect(map["/en/posts/entries/b-draft/"]?.sourcePath).toBe(
      "entries/b-draft/index.en.md",
    );
    expect(map["/posts/fx-area/a-public/"]).toBeUndefined();
    expect(map["/posts/old-area/current-reference/"]).toBeUndefined();
    expect(map["/posts/retired-reference/"]).toBeUndefined();
    expect(Object.values(map).filter((node) => node.isAlias === true)).toEqual(
      [],
    );
  });

  it("GRM-05: pairs two locale sources with different current slugs and locators", async () => {
    writeEntry("translated", {
      slug: "ko-current",
      url: "/posts/old-area/ko-current/",
    });
    writeEntry(
      "translated",
      { slug: "en-current", url: "/posts/english-area/en-current/" },
      "en",
    );
    const { generateRouteMap } = await loadIndexer();
    const map = generateRouteMap();

    expect(map["/posts/entries/ko-current/"]?.sourcePath).toBe(
      "entries/translated/index.md",
    );
    expect(map["/en/posts/entries/en-current/"]?.sourcePath).toBe(
      "entries/translated/index.en.md",
    );
    expect(map["/posts/old-area/ko-current/"]).toBeUndefined();
    expect(map["/en/posts/english-area/en-current/"]).toBeUndefined();
  });

  it("projects locale-prefixed Posts before classifying their namespace", async () => {
    writeEntry(
      "prefixed-en",
      { slug: "english-current", url: "/en/posts/old-area/english-current/" },
      "en",
    );
    const { generateRouteMap } = await loadIndexer();
    const map = generateRouteMap();
    expect(map["/en/posts/entries/english-current/"]).toMatchObject({
      segments: ["posts", "entries", "english-current"],
      meta: { url: "/en/posts/old-area/english-current/" },
    });
    expect(map["/en/posts/old-area/english-current/"]).toBeUndefined();
    expect(Object.keys(map).some((route) => route.startsWith("/en/en/"))).toBe(
      false,
    );
  });

  it("requires a slug for a locale-prefixed Posts source", async () => {
    writeEntry(
      "prefixed-missing",
      { url: "/en/posts/old-area/prefixed-missing/" },
      "en",
    );
    const { generateRouteMap } = await loadIndexer();
    expect(() => generateRouteMap()).toThrow(/slug/);
  });

  it("pairs matching KO and EN prefixes without changing authored urls", async () => {
    writeEntry("prefixed-pair", {
      slug: "korean-current",
      url: "/ko/posts/old-area/korean-current/",
    });
    writeEntry(
      "prefixed-pair",
      { slug: "english-current", url: "/en/posts/old-area/english-current/" },
      "en",
    );
    const { generateRouteMap } = await loadIndexer();
    const map = generateRouteMap();
    expect(map["/posts/entries/korean-current/"]?.meta.url).toBe(
      "/ko/posts/old-area/korean-current/",
    );
    expect(map["/en/posts/entries/english-current/"]?.meta.url).toBe(
      "/en/posts/old-area/english-current/",
    );
  });

  it.each([
    ["ko", "/en/posts/old-area/mismatch/"],
    ["en", "/ko/posts/old-area/mismatch/"],
  ])("rejects locale prefix mismatch for %s", async (lang, url) => {
    writeEntry("prefix-mismatch", { slug: "prefix-mismatch", url }, lang);
    const { generateRouteMap } = await loadIndexer();
    expect(() => generateRouteMap()).toThrow(/locale|language/);
  });

  it("rejects duplicate current locators across distinct source identities", async () => {
    writeEntry("locator-one", {
      slug: "locator-one",
      url: "/posts/shared-locator/",
    });
    writeEntry("locator-two", {
      slug: "locator-two",
      url: "/posts/shared-locator/",
    });
    const { generateRouteMap } = await loadIndexer();
    expect(() => generateRouteMap()).toThrow(/collision|ambiguous/i);
  });

  it("rejects a canonical/current-locator collision rather than choosing precedence", async () => {
    writeEntry("locator-shadow", {
      slug: "locator-shadow",
      url: "/posts/entries/a-public/",
    });
    const { generateRouteMap } = await loadIndexer();
    expect(() => generateRouteMap()).toThrow(/collision|ambiguous/i);
  });

  it.each([
    "/posts/%2e%2e/private/",
    "/posts/%ZZ/",
    "https://example.com/posts/a/",
    "/posts/a/?x=1",
    "/posts/../private/",
  ])("rejects unsafe current url %s", async (url) => {
    writeEntry("unsafe-url", { slug: "unsafe-url", url });
    const { generateRouteMap } = await loadIndexer();
    expect(() => generateRouteMap()).toThrow(/url|locator|path/i);
  });

  it("checks physical containment before any source read through a junction", async () => {
    const outside = fs.mkdtempSync(path.join(os.tmpdir(), "route-outside-"));
    const junction = path.join(tmpRoot, "entries", "escape-junction");
    fs.writeFileSync(
      path.join(outside, "index.md"),
      "PRIVATE-OUTSIDE-SENTINEL",
    );
    fs.symlinkSync(outside, junction, "junction");
    const read = vi.spyOn(fs, "readFileSync");
    try {
      const { generateRouteMap } = await loadIndexer();
      expect(() => generateRouteMap()).toThrow(/containment|storage root/i);
      expect(
        read.mock.calls.some(([file]) =>
          String(file).includes("escape-junction"),
        ),
      ).toBe(false);
    } finally {
      read.mockRestore();
      fs.unlinkSync(junction);
      fs.rmSync(outside, { recursive: true, force: true });
    }
  });

  it("checks lexical and real containment before reading an index file", async () => {
    const escaped = path.join(tmpRoot, "entries", "a-public", "index.md");
    const actual = fs.realpathSync;
    const realpath = vi.spyOn(fs, "realpathSync");
    realpath.mockImplementation((input, ...options) =>
      path.resolve(String(input)) === path.resolve(escaped)
        ? path.join(path.dirname(tmpRoot), "outside.md")
        : actual!(input, ...options),
    );
    const read = vi.spyOn(fs, "readFileSync");
    try {
      const { generateRouteMap } = await loadIndexer();
      expect(() => generateRouteMap()).toThrow(/containment/);
      expect(
        read.mock.calls.some(
          ([file]) => path.resolve(String(file)) === path.resolve(escaped),
        ),
      ).toBe(false);
    } finally {
      realpath.mockRestore();
      read.mockRestore();
    }
  });

  it.each([
    ["missing", undefined],
    ["non-ascii", "한글"],
    ["duplicate", "a-public"],
  ])(
    "GRM-06: rejects %s source slug before producing a route map",
    async (key, slug) => {
      writeEntry(key, { slug, url: `/posts/new-area/${key}/` });
      const { generateRouteMap } = await loadIndexer();
      expect(() => generateRouteMap()).toThrow(/slug|collision/i);
    },
  );
});
