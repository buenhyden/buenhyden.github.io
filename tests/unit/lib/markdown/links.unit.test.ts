import { buildCurrentSourceIndex } from "@/lib/content/current-source-index";
import { markdownToHtml, renderPreparedHast } from "@/lib/markdown";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import type { CurrentLinkContext } from "@/lib/markdown/current-links";
import type { RouteNode } from "@/lib/posts";
import type { Root } from "hast";
import { describe, expect, it } from "vitest";

const TIMEOUT = 20000;

function selectedContext(): CurrentLinkContext {
  const source: RouteNode = {
    kind: "page",
    lang: "ko",
    routePath: "/blog/article/",
    segments: ["blog", "article"],
    bundleDir: "entries/article",
    sourcePath: "entries/article/index.md",
    meta: { title: "Article", date: "2026-10-23", draft: false },
    isIndex: true,
    isBranch: false,
    mediaBasePath: "/blog/article/",
  };
  return {
    index: buildCurrentSourceIndex([source]),
    source,
    canonicalRoutePath: source.routePath,
    siteOrigins: new Set(["https://buenhyden.github.io"]),
    targets: new Map([
      ["/blog/article/", new Set(["section"])],
      ["/tags/llm/", new Set<string>()],
    ]),
  };
}

describe("published link policy", () => {
  it.each(["./draft.md::$DATA", "./draft.md%3A%3A%24data", "C:relative.pdf"])(
    "rejects local stream and drive-relative syntax before file lookup: %s",
    async (target) => {
      await expect(
        markdownToHtml(
          `[Local](${target})`,
          "/blog/article/",
          undefined,
          "en",
          undefined,
          { context: selectedContext() },
        ),
      ).rejects.toThrow(/Unsafe local (?:asset|link) path/u);
    },
  );

  it("keeps external HTTPS and mail protocol colons", async () => {
    const html = await markdownToHtml(
      "[HTTPS](https://external.example.test/file.pdf?q=a:b#c:d) [Mail](mailto:reader@example.test)",
      "/blog/article/",
      undefined,
      "en",
      undefined,
      { context: selectedContext() },
    );
    expect(html).toContain(
      'href="https://external.example.test/file.pdf?q=a:b#c:d"',
    );
    expect(html).toContain('href="mailto:reader@example.test"');
  });

  it.each([".md", "%2emd", ".%6d%64", "%2E%6D%64"])(
    "applies the same selected-document availability to extension %s",
    async (extension) => {
      const context = selectedContext();
      const source = context.index.files.get("entries/article/index.md")!;
      const draft = {
        ...source,
        sourcePath: "entries/article/draft.md",
        routePath: "/blog/draft/",
        meta: { ...source.meta, draft: true },
      };
      const selected = {
        ...context,
        index: buildCurrentSourceIndex([source, draft]),
      };
      const html = await markdownToHtml(
        `[Selected](./index${extension}?view=full#section) [Draft](./draft${extension}?download=1)`,
        "/blog/article/",
        undefined,
        "en",
        undefined,
        { context: selected },
      );
      expect(html).toContain('href="/blog/article/?view=full#section"');
      expect(html).toContain("Draft (unavailable)");
      expect(html).not.toContain("/media/");
      expect(html).not.toContain('href="/blog/draft/');
    },
  );

  it("requires current context for an authored internal link", async () => {
    await expect(
      markdownToHtml("[article](/blog/current-article/)", "blog"),
    ).rejects.toThrow(/current.*context|context.*current/i);
  });

  it(
    "unwraps .md and vault-root targets to plain text",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "[wiki index](./00_System/Wiki/wiki-index.md) and [zk note](20_ZK/note)",
        "til",
        undefined,
        "ko",
        undefined,
        { context: selectedContext() },
      );
      expect(html).toContain("wiki index");
      expect(html).toContain("zk note");
      expect(html).not.toContain("00_System");
      expect(html).not.toContain("20_ZK");
    },
  );

  it("unwraps relative vault references", { timeout: TIMEOUT }, async () => {
    const html = await markdownToHtml(
      "[ZK-rag-architecture](./ZK-rag-architecture) stays text",
      "til",
      undefined,
      "ko",
      undefined,
      { context: selectedContext() },
    );
    expect(html).toContain("ZK-rag-architecture");
    expect(html).not.toContain('href="./ZK-rag-architecture"');
  });

  it(
    "keeps selected site-absolute, external, and presented hash links",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "[tag](/tags/llm/) [ext](https://example.com) [jump](#section)",
        "blog",
        undefined,
        "en",
        undefined,
        { context: selectedContext() },
      );
      expect(html).toContain('href="/tags/llm/"');
      expect(html).toContain('href="https://example.com"');
      expect(html).toContain('href="/blog/article/#section"');
    },
  );

  it(
    "keeps labels and localized unavailable cues for missing targets and anchors",
    { timeout: TIMEOUT },
    async () => {
      const html = await markdownToHtml(
        "[Missing](/posts/removed/) [Gone](/blog/article/#gone)",
        "blog",
        undefined,
        "en",
        undefined,
        { context: selectedContext() },
      );
      expect(html).toContain("Missing");
      expect(html).toContain("Gone");
      expect(html).not.toContain('href="/posts/removed/"');
      expect(html).not.toContain('href="/blog/article/#gone"');
      expect(html).toMatch(/unavailable/i);
      expect(html).not.toContain("entries/article/index.md");
    },
  );

  it(
    "requires a supported display language when current context is supplied",
    { timeout: TIMEOUT },
    async () => {
      const context = selectedContext();
      await expect(
        markdownToHtml(
          "[article](#section)",
          "blog",
          undefined,
          undefined,
          undefined,
          { context },
        ),
      ).rejects.toThrow(/lang|language/i);
      await expect(
        markdownToHtml(
          "[article](#section)",
          "blog",
          undefined,
          "fr",
          undefined,
          { context },
        ),
      ).rejects.toThrow(/lang|language/i);
    },
  );

  it("requires current context for configured same-site links and normalizes external protocol-relative links", async () => {
    const origin = new URL(loadSiteConfig().baseURL).origin;
    const productionHost = new URL(
      loadSiteConfig({ env: "production" }).baseURL,
    ).host;
    for (const href of [
      `${origin}/blog/article/`,
      `//${productionHost}/blog/article/`,
    ]) {
      await expect(markdownToHtml(`[site](${href})`, "blog")).rejects.toThrow(
        /current.*context|context.*current/i,
      );
    }
    const html = await markdownToHtml("[external](//example.net/out)", "blog");
    expect(html).toContain('href="https://example.net/out"');
  });

  it("requires display language and current context at the prepared HAST boundary", async () => {
    const tree: Root = {
      type: "root",
      children: [
        {
          type: "element",
          tagName: "a",
          properties: { href: "#section" },
          children: [{ type: "text", value: "section" }],
        },
      ],
    };
    await expect(
      renderPreparedHast(tree, { context: selectedContext() }),
    ).rejects.toThrow(/lang|language/i);
    await expect(renderPreparedHast(tree)).rejects.toThrow(
      /current.*context|context.*current/i,
    );
  });
});
