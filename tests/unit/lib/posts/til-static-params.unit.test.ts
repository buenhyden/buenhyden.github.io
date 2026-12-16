import { afterEach, describe, expect, it, vi } from "vitest";
import type { RouteMap, RouteNode } from "@/lib/posts";

const fixture = vi.hoisted(() => ({ map: {} as RouteMap }));

vi.mock("@/generated/route-map.json", () => ({ default: fixture.map }));
vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    baseURL: "https://til-fixture.example/",
    paginate: 10,
    params: { defaultLanguageCode: "ko", supportedLanguages: ["ko", "en"] },
  }),
}));
vi.mock("@/components/content/SectionPostPage", () => ({
  renderSectionPostPage: vi.fn(),
}));
vi.mock("@/components/content/SectionIndexPage", () => ({
  getPostsAreaDescriptors: async () => [],
  renderSectionIndexPage: vi.fn(),
}));
vi.mock("@/components/content/TaxonomyPage", () => ({ TaxonomyPage: vi.fn() }));
vi.mock("@/lib/content/about-page", () => ({
  renderAboutLandingPage: vi.fn(),
  renderAboutProjectsIndexPage: vi.fn(),
}));
vi.mock("@/lib/posts", () => ({
  getTaxonomyIndex: async () => ({ localized: {} }),
  getSectionPosts: async () => [],
  getSectionPostBySlug: vi.fn(),
  getAllContentPosts: async () => [],
  getAllTaxonomies: async () => [],
  getAllSeries: async () => [],
  buildTaxonomySectionCounts: vi.fn(),
  countTagPagePosts: vi.fn(),
  parseTaxonomyRouteSlug: vi.fn(),
}));

function addNode(
  lang: "ko" | "en",
  segments: string[],
  kind: RouteNode["kind"],
  options: { draft?: boolean; isAlias?: boolean } = {},
) {
  const routePath = `/${lang === "en" ? "en/" : ""}${segments.join("/")}/`;
  fixture.map[routePath] = {
    kind,
    routePath,
    segments,
    bundleDir: segments.join("/"),
    lang,
    sourcePath: `${segments.join("/")}/${kind === "section" ? "_index" : "index"}${lang === "en" ? ".en" : ""}.md`,
    meta: {
      title: "TIL fixture",
      date: "2026-03-17",
      draft: options.draft ?? false,
    },
    isIndex: true,
    isBranch: kind === "section",
    mediaBasePath: routePath,
    ...(options.isAlias ? { isAlias: true } : {}),
  };
}

function populate() {
  for (const lang of ["ko", "en"] as const) {
    addNode(lang, ["til"], "section");
    addNode(lang, ["til", "2026"], "section");
    addNode(lang, ["til", "2026", "03"], "section");
    addNode(lang, ["til", "2026", "03", "reading"], "page");
    addNode(lang, ["til", "2026", "03", "17"], "page");
    addNode(lang, ["til", "2026", "03", "notes"], "section");
    addNode(lang, ["til", "2026", "03", "draft"], "page", { draft: true });
    addNode(lang, ["til", "2026", "03", "alias"], "page", { isAlias: true });
  }
  addNode("en", ["blog", "essay"], "page");
}

afterEach(() => {
  for (const key of Object.keys(fixture.map)) delete fixture.map[key];
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("TIL exported route parameters", () => {
  it("excludes default-language date sections while retaining real numeric pages and named branches", async () => {
    vi.stubEnv("BLOG_ENV", "production");
    populate();
    const { generateStaticParams } =
      await import("../../../../src/app/til/[[...slug]]/page");
    const params = await generateStaticParams();
    expect(params.map(({ slug }) => slug.join("/"))).toEqual([
      "",
      "2026/03/reading",
      "2026/03/17",
      "2026/03/notes",
    ]);
  });

  it("excludes localized date sections without losing localized section roots or unrelated articles", async () => {
    vi.stubEnv("BLOG_ENV", "production");
    populate();
    const { generateStaticParams } =
      await import("../../../../src/app/[lang]/[...slug]/page");
    const params = await generateStaticParams();
    expect(
      params
        .filter(({ slug }) => slug[0] === "til")
        .map(({ lang, slug }) => `${lang}/${slug.join("/")}`),
    ).toEqual([
      "en/til",
      "en/til/2026/03/reading",
      "en/til/2026/03/17",
      "en/til/2026/03/notes",
    ]);
    expect(
      params.some(
        ({ lang, slug }) => lang === "en" && slug.join("/") === "blog/essay",
      ),
    ).toBe(true);
    expect(params.every(({ lang }) => lang === "en")).toBe(true);
  });

  it("retains the development draft policy while excluding storage-only sections in both generators", async () => {
    vi.stubEnv("BLOG_ENV", "development");
    populate();
    const defaultRoute =
      await import("../../../../src/app/til/[[...slug]]/page");
    const localizedRoute =
      await import("../../../../src/app/[lang]/[...slug]/page");
    const defaultParams = await defaultRoute.generateStaticParams();
    const localizedParams = await localizedRoute.generateStaticParams();
    expect(defaultParams.map(({ slug }) => slug.join("/"))).toEqual([
      "",
      "2026/03/reading",
      "2026/03/17",
      "2026/03/notes",
      "2026/03/draft",
    ]);
    expect(
      localizedParams
        .filter(({ slug }) => slug[0] === "til")
        .map(({ slug }) => slug.join("/")),
    ).toEqual([
      "til",
      "til/2026/03/reading",
      "til/2026/03/17",
      "til/2026/03/notes",
      "til/2026/03/draft",
    ]);
  });
});
