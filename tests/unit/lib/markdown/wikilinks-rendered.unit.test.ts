import { buildCurrentSourceIndex } from "@/lib/content/current-source-index";
import {
  isSelected,
  resetEditorialProfileForTests,
} from "@/lib/content/editorial-selection";
import { markdownToHtml as renderMarkdownToHtml } from "@/lib/markdown";
import type { CurrentLinkContext } from "@/lib/markdown/current-links";
import { getRouteMap, type RouteNode } from "@/lib/posts";
import { afterEach, describe, expect, it, vi } from "vitest";

// Wikilink rendering against a hand-written route map, not live content.
vi.mock("@/generated/route-map.json", () => ({
  default: {
    "/posts/pub/": {
      kind: "page",
      routePath: "/posts/pub/",
      lang: "ko",
      sourcePath: "entries/pub/index.md",
      meta: {
        title: "공개 문서",
        draft: false,
        zk_source: "20_ZK/23_Permanent/ZK-pub.md",
      },
    },
    "/posts/wip/": {
      kind: "page",
      routePath: "/posts/wip/",
      lang: "ko",
      sourcePath: "entries/wip/index.md",
      meta: { title: "초안 문서", draft: true },
    },
    "/posts/dual/": {
      kind: "page",
      routePath: "/posts/dual/",
      lang: "ko",
      sourcePath: "entries/dual/index.md",
      meta: { title: "이중 문서", draft: false },
    },
    "/en/posts/dual/": {
      kind: "page",
      routePath: "/en/posts/dual/",
      lang: "en",
      sourcePath: "entries/dual/index.en.md",
      meta: { title: "Dual page", draft: false },
    },
  },
}));

const TIMEOUT = 20000;

function selectedContext(lang: "ko" | "en" = "ko"): CurrentLinkContext {
  const nodes = Object.values(getRouteMap()).filter(isSelected) as RouteNode[];
  const index = buildCurrentSourceIndex(nodes);
  const source = nodes.find((node) => node.lang === lang) ?? nodes[0];
  return {
    index,
    source,
    canonicalRoutePath: source.routePath,
    siteOrigins: new Set(["https://buenhyden.github.io"]),
    targets: new Map(nodes.map((node) => [node.routePath, new Set<string>()])),
  };
}

function markdownToHtml(
  markdown: string,
  basePath?: string,
  sourceDir?: string,
  lang: "ko" | "en" = "ko",
) {
  return renderMarkdownToHtml(markdown, basePath, sourceDir, lang, undefined, {
    context: selectedContext(lang),
  });
}

function useProfile(profile: "development" | "production") {
  vi.stubEnv("BLOG_ENV", profile);
  resetEditorialProfileForTests();
}

afterEach(() => {
  vi.unstubAllEnvs();
  resetEditorialProfileForTests();
});

describe("rendered wikilinks against a fixture route map", () => {
  it(
    "links a published target site-absolute",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      const html = await markdownToHtml(
        "See [[ZK-pub]] and [[content/entries/pub/index|여기]].",
        "posts",
      );
      expect(html).toContain('<a href="/posts/pub/">공개 문서</a>');
      expect(html).toContain('<a href="/posts/pub/">여기</a>');
    },
  );

  it(
    "links a valid draft target in development",
    { timeout: TIMEOUT },
    async () => {
      useProfile("development");
      const html = await markdownToHtml(
        "See [[content/entries/wip/index]].",
        "posts",
      );
      expect(html).toContain('<a href="/posts/wip/">초안 문서</a>');
    },
  );

  it(
    "does not nest a resolved wikilink inside a link",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "[*[[ZK-pub]]* more](https://example.com)",
        "posts",
      );
      expect(html.match(/<a /gu)).toHaveLength(1);
      expect(html).toContain("공개 문서");
    },
  );

  // Review L6: GFM autolink trailing punctuation does not split a wikilink.
  it(
    "keeps an autolinked target inside its wikilink",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "A [[https://example.com/a.]] and [[https://example.com/b|b]].",
        "posts",
      );
      expect(html).not.toContain("[[");
      expect(html).toContain('href="https://example.com/a."');
      expect(html).toMatch(/<a href="https:\/\/example\.com\/b"[^>]*>b<\/a>/u);
    },
  );

  // Review L8: a wikilink split by emphasis stays raw, and production fails closed.
  it(
    "fails closed on a wikilink split by emphasis",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      await expect(
        markdownToHtml("See [[20_ZK/__draft__/ZK-x]].", "posts"),
      ).rejects.toThrow(/20_ZK\//u);
    },
  );

  it(
    "shows a heading-only wikilink as its heading",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml("See [[#Intro]].", "posts");
      expect(html).toContain("See Intro.");
    },
  );

  // The page locale is the fourth argument; it picks the route, never the markup.
  it(
    "links the page-locale route when the target has one",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      const source = "See [[content/entries/dual/index]].";
      const en = await markdownToHtml(source, "/en/posts", undefined, "en");
      expect(en).toContain('<a href="/en/posts/dual/">Dual page</a>');
      const ko = await markdownToHtml(source, "posts", undefined, "ko");
      expect(ko).toContain('<a href="/posts/dual/">이중 문서</a>');
    },
  );

  it(
    "falls back to the default locale when the page locale has no route",
    { timeout: TIMEOUT },
    async () => {
      useProfile("production");
      const html = await markdownToHtml(
        "See [[content/entries/pub/index]].",
        "/en/posts",
        undefined,
        "en",
      );
      expect(html).toContain('<a href="/posts/pub/">공개 문서</a>');
      expect(html).not.toContain("/en/posts/pub/");
    },
  );

  it("uses current selected wiki metadata and strips private provenance", async () => {
    useProfile("production");
    const nodes = Object.values(getRouteMap()).filter(isSelected);
    const old = nodes.find((node) => node.routePath === "/posts/pub/");
    expect(old).toBeDefined();
    const current = {
      ...old!,
      meta: {
        ...old!.meta,
        title: "Current title",
        zk_source: "20_ZK/23_Permanent/ZK-current.md",
      },
    };
    const context = {
      ...selectedContext(),
      index: buildCurrentSourceIndex(
        nodes.map((node) => (node === old ? current : node)),
      ),
    };
    const html = await renderMarkdownToHtml(
      "See [[ZK-current]].",
      "posts",
      undefined,
      "ko",
      undefined,
      { context },
    );
    expect(html).toContain('<a href="/posts/pub/">Current title</a>');
    expect(html).not.toContain("resolvedWikilink");
    expect(html).not.toContain("20_ZK/");
    expect(html).not.toContain("ZK-pub");
  });

  it("still resolves an external HTTP wikilink without internal context", async () => {
    const html = await renderMarkdownToHtml(
      "See [[https://example.com|external]].",
    );
    expect(html).toContain('href="https://example.com"');
  });
});
