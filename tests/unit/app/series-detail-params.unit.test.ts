import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";
import type { RouteMap, RouteNode } from "@/lib/posts";

const DEFAULT_LANGUAGE = "ko";
const saved = {
  BLOG_ENV: process.env.BLOG_ENV,
  NODE_ENV: process.env.NODE_ENV,
  CONTENT_ROOT: process.env.CONTENT_ROOT,
};
let tmpRoot: string | undefined;

vi.mock("@/components/surfaces/taxonomy/SeriesDetailSurface", () => ({
  SeriesDetailSurface: () => null,
}));

function mockSiteConfig() {
  vi.doMock("@/lib/config/site-config-loader", () => ({
    loadSiteConfig: () => ({
      params: {
        defaultLanguageCode: DEFAULT_LANGUAGE,
        supportedLanguages: ["ko", "en"],
        uiText: {
          seriesPage: {
            title: { default: "Series" },
            intro: { default: "Selected series" },
          },
        },
      },
    }),
  }));
}

async function generateWithSeries(
  seriesFor: (options?: { lang?: string }) => Promise<Array<{ slug: string }>>,
) {
  vi.resetModules();
  mockSiteConfig();
  vi.doMock("@/lib/posts", () => ({ getAllSeries: seriesFor }));
  const { generateStaticParams } =
    await import("@/app/series/[[...slug]]/page");
  return generateStaticParams();
}

function addSource(
  map: RouteMap,
  id: string,
  lang: "ko" | "en",
  title: string,
  draft: boolean,
) {
  if (!tmpRoot) throw new Error("fixture root missing");
  const routePath = `/${lang === "en" ? "en/" : ""}posts/${id}/`;
  const bundleDir = `entries/${id}`;
  const sourcePath = `${bundleDir}/index${lang === "en" ? ".en" : ""}.md`;
  const meta: RouteNode["meta"] = {
    title,
    date: "2026-10-22",
    draft,
    series: title,
  };
  const source = path.join(tmpRoot, sourcePath);
  fs.mkdirSync(path.dirname(source), { recursive: true });
  fs.writeFileSync(
    source,
    `---\n${Object.entries(meta)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join("\n")}\n---\n\nFixture body.\n`,
  );
  map[routePath] = {
    kind: "page",
    routePath,
    segments: ["posts", id],
    bundleDir,
    lang,
    meta,
    isIndex: true,
    isBranch: false,
    sourcePath,
    mediaBasePath: routePath,
  };
}

afterEach(() => {
  vi.unstubAllEnvs();
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  vi.doUnmock("@/lib/posts");
  vi.doUnmock("@/lib/config/site-config-loader");
  vi.doUnmock("@/generated/route-map.json");
  vi.doUnmock("../../../scripts/lib/workspace/repository-layout.mjs");
  vi.doUnmock("../../../scripts/lib/content/classification-dictionary.mjs");
  vi.resetModules();
  if (tmpRoot) fs.rmSync(tmpRoot, { recursive: true, force: true });
  tmpRoot = undefined;
});

describe("default-language series routes", () => {
  it("requests the default language and omits foreign or draft-only candidates", async () => {
    const seriesFor = vi.fn(async (options?: { lang?: string }) =>
      options?.lang === DEFAULT_LANGUAGE
        ? [{ slug: "ko-only" }]
        : [{ slug: "ko-only" }, { slug: "en-only" }, { slug: "draft-only" }],
    );
    expect(await generateWithSeries(seriesFor)).toEqual([
      { slug: [] },
      { slug: ["ko-only"] },
    ]);
    expect(seriesFor).toHaveBeenCalledWith({ lang: DEFAULT_LANGUAGE });
  });

  it("emits only the real landing when the default language has no series", async () => {
    const seriesFor = vi.fn(async (options?: { lang?: string }) =>
      options?.lang === DEFAULT_LANGUAGE
        ? []
        : [{ slug: "en-only" }, { slug: "draft-only" }],
    );
    expect(await generateWithSeries(seriesFor)).toEqual([{ slug: [] }]);
    expect(seriesFor).toHaveBeenCalledWith({ lang: DEFAULT_LANGUAGE });
  });

  it("matches real production series selection over public Korean, English-only and draft Korean sources", async () => {
    vi.resetModules();
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "series-detail-params-"));
    process.env.CONTENT_ROOT = tmpRoot;
    process.env.BLOG_ENV = "production";
    vi.stubEnv("NODE_ENV", "test");
    const map: RouteMap = {};
    addSource(map, "ko-public", "ko", "Fixture Korean Series", false);
    addSource(map, "en-public", "en", "Fixture English Series", false);
    addSource(map, "ko-draft", "ko", "Fixture Draft Series", true);
    mockSiteConfig();
    vi.doUnmock("@/lib/posts");
    vi.doMock("@/generated/route-map.json", () => ({ default: map }));
    vi.doMock(
      "../../../scripts/lib/workspace/repository-layout.mjs",
      async (importOriginal) => ({
        ...(await importOriginal<Record<string, unknown>>()),
        CONTENT_ROOT: tmpRoot,
      }),
    );
    vi.doMock(
      "../../../scripts/lib/content/classification-dictionary.mjs",
      async (importOriginal) => ({
        ...(await importOriginal<Record<string, unknown>>()),
        loadClassificationDictionary: () => ({ series: [], slug_aliases: [] }),
      }),
    );

    const { getAllSeries } = await import("@/lib/posts");
    const { resetEditorialProfileForTests } =
      await import("@/lib/content/editorial-selection");
    const { generateStaticParams } =
      await import("@/app/series/[[...slug]]/page");
    const slugs = async (lang?: string) =>
      (await getAllSeries(lang ? { lang } : {}))
        .map((entry) => entry.slug)
        .sort();

    expect(await slugs()).toEqual([
      "fixture-english-series",
      "fixture-korean-series",
    ]);
    expect(await slugs("ko")).toEqual(["fixture-korean-series"]);
    expect(await slugs("en")).toEqual(["fixture-english-series"]);
    expect(await generateStaticParams()).toEqual([
      { slug: [] },
      { slug: ["fixture-korean-series"] },
    ]);

    process.env.BLOG_ENV = "development";
    resetEditorialProfileForTests();
    expect(await slugs("ko")).toEqual([
      "fixture-draft-series",
      "fixture-korean-series",
    ]);
  });
});
