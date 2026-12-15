import { readerFixture } from "../../../fixtures/recognition-media";
import { renderSectionPostPage } from "@/components/content/SectionPostPage";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import { parseFragment } from "parse5";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/content/current-link-context", () => ({
  renderCurrentArticleBody: vi.fn().mockResolvedValue({
    bodyBeforeHtml: "<p>Reader body</p>",
  }),
}));

/**
 * Every reader route in the site funnels through `renderSectionPostPage`, so
 * the media policy is asserted once here with explicit reader fixtures.
 * Publication selection is verified separately by the content gates.
 */
async function readerThumbnail(section: string, slug: string[]) {
  const element = (await renderSectionPostPage(
    section,
    slug,
  )) as React.ReactElement<{
    thumbnail: ResolvedThumbnail | null;
  }>;
  return element.props.thumbnail;
}

describe("reader TOC configuration boundary", () => {
  it.each([
    ["posts", ["machine-learning-ai", "sample"], "growing"],
    ["blog", ["sample"], undefined],
  ] as const)("reads %s maturity by public content identity; essays carry none", async (section, slug, expected) => {
    const posts = await import("@/lib/posts");
    const disclosure = await import("../../../../scripts/lib/content/checked-classification-assignment.mjs");
    const post = { ...readerFixture(section), logicalSourceIdentity: "entries/sample/index.md" };
    delete post.meta.zk_sources;
    const postSpy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce(post);
    const factsSpy = vi.spyOn(disclosure, "readCheckedContentFacts").mockReturnValueOnce({ stage: "growing" });
    try {
      const element = await renderSectionPostPage(section, [...slug], "ko") as React.ReactElement<Record<string, unknown>>;
      expect(element.props.knowledgeMaturity).toBe(expected);
      if (expected) expect(factsSpy).toHaveBeenCalledWith("content/entries/sample/index.md");
    } finally { postSpy.mockRestore(); factsSpy.mockRestore(); }
  });
  it.each(([
    "development", "production", "test",
  ] as const).flatMap((env) => [true, false].map((toc) => [env, toc] as const)))("passes %s global settings and authored TOC %s into the English reader", async (env, authoredToc) => {
    const posts = await import("@/lib/posts");
    const loader = await import("@/lib/config/site-config-loader");
    const body = await import("@/lib/content/current-link-context");
    const config = loader.loadSiteConfig({ env });
    const post = readerFixture("blog");
    post.lang = "en";
    post.meta = { ...post.meta, toc: authoredToc, params: { tocOpen: false } };
    const postSpy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce(post);
    const configSpy = vi.spyOn(loader, "loadSiteConfig").mockReturnValueOnce({
      ...config,
      params: { ...config.params, showDefault: { ...config.params.showDefault, toc: { enabled: false, tocOpen: true } } },
    });
    vi.mocked(body.renderCurrentArticleBody).mockResolvedValueOnce({
      bodyBeforeHtml: '<h2 id="first">First</h2><h2 id="second">Second</h2><h2 id="third">Third</h2><p>Preserved English body</p>',
    });
    try {
      const element = await renderSectionPostPage("blog", ["sample"], "en") as React.ReactElement<Record<string, unknown>>;
      expect(element.props).toMatchObject({ language: "en", showToc: authoredToc, tocEnabled: false, tocOpen: false });
      expect(element.props.tocItems).toHaveLength(3);
      expect(element.props.bodyBeforeHtml).toContain("Preserved English body");
      expect(element.props.title).toBe(post.meta.title);
      expect(postSpy).toHaveBeenCalledWith("blog", ["sample"], "en");
    } finally {
      postSpy.mockRestore();
      configSpy.mockRestore();
    }
  });
});

// These load real posts and measure a real image with sharp, so they need
// more headroom than the default per-test budget allows under a fully parallel run.
describe("renderSectionPostPage media policy", { timeout: 30_000 }, () => {
  it("resolves an authored reader cover from frontmatter", async () => {
    const posts = await import("@/lib/posts");
    const original = await posts.getSectionPostBySlug("about", [
      "projects",
      "project-1",
    ]);
    expect(original).not.toBeNull();
    // Supply the indexer's explicit source/delivery pair independently of
    // optional images in the current author's project prose. Sharp and the
    // reader's real thumbnail resolver still handle the existing PNG.
    const spy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce({
      ...original!,
      meta: { draft: false,
        ...original!.meta,
        thumbnail_source: "/images/editorial/projects-editorial.png",
        thumbnail: "/images/editorial/projects-editorial.webp",
        thumbnail_origin: "editorial",
      },
    });
    try {
      const thumbnail = await readerThumbnail("about", [
        "projects",
        "project-1",
      ]);
      expect(thumbnail).toMatchObject({
        origin: "authored",
        src: "/images/editorial/projects-editorial.webp",
        semanticRole: "decorative",
      });
      expect(thumbnail?.width).toBeGreaterThan(0);
      expect(thumbnail?.height).toBeGreaterThan(0);
      expect(thumbnail).not.toHaveProperty("fallbacks");
    } finally {
      spy.mockRestore();
    }
  });

  it.each([
    ["blog", ["ai-agent-memory-patterns"]],
    ["til", ["2026", "04", "binary-search-variations"]],
  ])("refuses a system plate on the %s reader", async (section, slug) => {
    const posts = await import("@/lib/posts");
    const original = readerFixture(section as "blog" | "til");
    const spy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce({
      ...original,
      meta: { draft: false,
        ...original.meta,
        categories: ["security"],
        content_kind: "essay",
      },
    });
    try {
      await expect(readerThumbnail(section, slug)).resolves.toBeNull();
    } finally {
      spy.mockRestore();
    }
  });
});

describe("renderSectionPostPage JSON-LD", { timeout: 30_000 }, () => {
  it.each(["ko", "en"])(
    "keeps public location and a provider link in %s server markup",
    async (lang) => {
      const posts = await import("@/lib/posts");
      const original = readerFixture("blog");
      const spy = vi
        .spyOn(posts, "getSectionPostBySlug")
        .mockResolvedValueOnce({
          ...original,
          lang,
          meta: { draft: false,
            ...original.meta,
            location: "  서울 & <b>Harbor</b>  ",
            location_public: true,
            geo: { latitude: 0, longitude: 0, zoom: 0 },
          },
        });
      try {
        const surface = (await renderSectionPostPage(
          "blog",
          ["example"],
          lang,
        )) as React.ReactElement<{
          map: React.ReactElement<{ children: React.ReactNode[] }>;
        }>;
        const summary = surface.props.map.props.children.find(
          (child) =>
            child &&
            typeof child === "object" &&
            "type" in child &&
            child.type === "p",
        );
        expect(summary).toBeDefined();
        const html = renderToStaticMarkup(<>{summary}</>);
        expect(html).toContain("서울 &amp; &lt;b&gt;Harbor&lt;/b&gt;");
        expect(html).toContain(
          'href="https://www.openstreetmap.org/?mlat=0&amp;mlon=0#map=0/0/0"',
        );
        expect(html).toContain(
          lang === "ko"
            ? "OpenStreetMap에서 위치 열기"
            : "Open location in OpenStreetMap",
        );
        expect(html).not.toContain("<b>");
      } finally {
        spy.mockRestore();
      }
    },
  );

  it("keeps authored title, description and location inside one parsed server script", async () => {
    const posts = await import("@/lib/posts");
    const original = readerFixture("blog");
    expect(original).not.toBeNull();
    const sentinel =
      '</script><span data-jsonld-breakout="yes"></span><script>';
    const title = `한국어 ${sentinel} English`;
    const description = `Nested ${sentinel}`;
    const location = `서울 ${sentinel} Seoul`;
    const spy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce({
      ...original!,
      meta: { draft: false,
        ...original!.meta,
        title,
        description,
        location,
        location_public: true,
        geo: undefined,
      },
    });

    try {
      const surface = (await renderSectionPostPage("blog", [
        "ai-agent-memory-patterns",
      ])) as React.ReactElement<{
        mermaid: React.ReactNode;
      }>;
      const html = renderToStaticMarkup(surface.props.mermaid);
      type Node = {
        nodeName: string;
        childNodes?: Node[];
        value?: string;
        attrs?: { name: string; value: string }[];
      };
      const nodes: Node[] = [];
      const visit = (node: Node) => {
        nodes.push(node);
        node.childNodes?.forEach(visit);
      };
      visit(parseFragment(html) as Node);

      expect(
        nodes.filter(
          (node) =>
            node.nodeName === "span" &&
            node.attrs?.some((attr) => attr.name === "data-jsonld-breakout"),
        ),
      ).toHaveLength(0);
      const scripts = nodes.filter(
        (node) =>
          node.nodeName === "script" &&
          node.attrs?.some(
            (attr) =>
              attr.name === "type" && attr.value === "application/ld+json",
          ),
      );
      expect(scripts).toHaveLength(1);
      const text =
        scripts[0].childNodes?.map((node) => node.value ?? "").join("") ?? "";
      expect(text).not.toContain("<");
      expect(JSON.parse(text)).toMatchObject({
        "@type": "BlogPosting",
        headline: title,
        description,
        contentLocation: { name: location },
      });
    } finally {
      spy.mockRestore();
    }
  });

  it("LOC: an authored location_public false leaves the place out of JSON-LD and the map", async () => {
    const posts = await import("@/lib/posts");
    const original = readerFixture("blog");
    const spy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce({
      ...original!,
      meta: { draft: false,
        ...original!.meta,
        location: "Private Place",
        location_public: false,
        geo: { latitude: 37.5665, longitude: 126.978 },
      },
    });

    try {
      const surface = (await renderSectionPostPage("blog", [
        "ai-agent-memory-patterns",
      ])) as React.ReactElement<{
        mermaid: React.ReactNode;
        map: React.ReactNode;
      }>;
      expect(surface.props.map).toBeNull();
      const html = renderToStaticMarkup(surface.props.mermaid);
      expect(html).toContain("BlogPosting");
      expect(html).not.toContain("Private Place");
      expect(html).not.toContain("contentLocation");
    } finally {
      spy.mockRestore();
    }
  });
});

describe("renderSectionPostPage tag chips", { timeout: 30_000 }, () => {
  it("shows registry tag labels per language and the slug for an unregistered tag", async () => {
    const posts = await import("@/lib/posts");
    const original = readerFixture("blog");
    const spy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce({
      ...original!,
      lang: "ko",
      meta: { draft: false,
        ...original!.meta,
        tags: ["ci", "systems", "zz-unregistered-tag"],
      },
    });

    try {
      const surface = (await renderSectionPostPage("blog", [
        "ai-agent-memory-patterns",
      ])) as React.ReactElement<{
        tags: React.ReactNode;
      }>;
      const html = renderToStaticMarkup(<>{surface.props.tags}</>);
      expect(html).toContain("지속적 통합");
      expect(html).toContain("System");
      expect(html).toContain("zz-unregistered-tag");
      expect(html).not.toContain(">ci<");
    } finally {
      spy.mockRestore();
    }
  });
});

describe("renderSectionPostPage cover alt", { timeout: 30_000 }, () => {
  it("R2: carries an authored thumbnail_alt onto the reader cover", async () => {
    const posts = await import("@/lib/posts");
    const original = readerFixture("blog");
    const postSpy = vi
      .spyOn(posts, "getSectionPostBySlug")
      .mockResolvedValueOnce({
        ...original!,
        meta: { ...original!.meta, thumbnail_source: "/images/editorial/projects-editorial.png", thumbnail: "/images/editorial/projects-editorial.webp", thumbnail_alt: "  Project desk sketch  " },
      });

    try {
      const thumbnail = await readerThumbnail("blog", [
        "ai-agent-memory-patterns",
      ]);
      expect(thumbnail).toMatchObject({ src: "/images/editorial/projects-editorial.webp", alt: "Project desk sketch", semanticRole: "informative", origin: "authored" });
    } finally {
      postSpy.mockRestore();
    }
  });
});

describe("renderSectionPostPage namespaced taxonomy links", () => {
  it("links structural api and search terms under their tag and category prefixes", async () => {
    const posts = await import("@/lib/posts");
    const original = readerFixture("blog");
    expect(original).not.toBeNull();
    const postSpy = vi
      .spyOn(posts, "getSectionPostBySlug")
      .mockResolvedValueOnce({
        ...original!,
        meta: { draft: false,
          ...original!.meta,
          tags: ["api", "search"],
          categories: ["api", "search"],
        },
      });
    const taxSpy = vi.spyOn(posts, "getTaxonomyIndex").mockResolvedValueOnce({
      tags: [{ slug: "api" }, { slug: "search" }],
      categories: [{ slug: "api" }, { slug: "search" }],
    } as Awaited<ReturnType<typeof posts.getTaxonomyIndex>>);

    try {
      const surface = (await renderSectionPostPage("blog", [
        "ai-agent-memory-patterns",
      ])) as React.ReactElement<{
        tags: React.ReactNode;
        categories: { label: string; slug?: string }[];
      }>;
      const tagHtml = renderToStaticMarkup(<>{surface.props.tags}</>);
      expect(tagHtml).toContain('href="/tags/api/"');
      expect(tagHtml).toContain('href="/tags/search/"');
      expect(surface.props.categories.map(({ slug }) => slug)).toEqual([
        "api",
        "search",
      ]);
    } finally {
      postSpy.mockRestore();
      taxSpy.mockRestore();
    }
  });
});

describe("renderSectionPostPage related count", { timeout: 30_000 }, () => {
  it("renders five configured related entries when five are selected", async () => {
    const configModule = await import("@/lib/config/site-config-loader");
    const posts = await import("@/lib/posts");
    const related = await import("@/lib/content/related");
    const original = readerFixture("blog");
    expect(original).not.toBeNull();
    const candidates = Array.from({ length: 5 }, (_, index) => ({
      ...original!,
      urlPath: `/blog/related-${index + 1}/`,
      meta: { ...original!.meta, title: `Related ${index + 1}` },
    }));
    const config = configModule.loadSiteConfig();
    const configSpy = vi
      .spyOn(configModule, "loadSiteConfig")
      .mockReturnValueOnce({
        ...config,
        params: {
          ...config.params,
          article: { ...config.params.article, relatedPostsCount: 5 },
        },
      });
    const postSpy = vi
      .spyOn(posts, "getSectionPostBySlug")
      .mockResolvedValueOnce(original);
    const relatedSpy = vi
      .spyOn(related, "selectRelatedPosts")
      .mockReturnValueOnce(candidates as never);

    try {
      const surface = (await renderSectionPostPage("blog", [
        "ai-agent-memory-patterns",
      ])) as React.ReactElement<{ relatedPosts: React.ReactNode }>;
      const html = renderToStaticMarkup(<>{surface.props.relatedPosts}</>);

      expect(relatedSpy.mock.lastCall?.[2]).toBe(5);
      expect(html.match(/href="\/blog\/related-\d+\/"/g)).toHaveLength(5);
    } finally {
      postSpy.mockRestore();
      relatedSpy.mockRestore();
      configSpy.mockRestore();
    }
  });
});

describe("renderSectionPostPage body-bearing Topic reading journey", () => {
  it.each([0, 1])("keeps Topic %i in peer navigation and related reading", async (currentIndex) => {
    const posts = await import("@/lib/posts");
    const topics = ["first-topic", "second-topic"].map((slug, index) => ({
      ...readerFixture("posts"),
      slug,
      slugSegments: [slug],
      urlPath: `/posts/entries/${slug}/`,
      sourcePath: `/abs/posts/${slug}/index.md`,
      sourceDir: `/abs/posts/${slug}/`,
      isBranch: true,
      isIndex: true,
      meta: { draft: false,
        title: `Topic ${index + 1}`,
        categories: ["algorithms"],
        date: "2026-07-26",
      },
    }));
    const current = topics[currentIndex];
    const peer = topics[1 - currentIndex];
    const postSpy = vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValueOnce(current);
    const sectionSpy = vi.spyOn(posts, "getSectionPosts").mockResolvedValueOnce(topics);
    const allSpy = vi.spyOn(posts, "getAllContentPosts").mockResolvedValueOnce(topics);
    const seriesSpy = vi.spyOn(posts, "getSeriesNavigation").mockResolvedValueOnce(null);

    try {
      const surface = await renderSectionPostPage("posts", current.slugSegments, "ko") as React.ReactElement<{
        relatedPosts: React.ReactElement<{ children: React.ReactNode[] }>;
        bodyBeforeHtml: string;
      }>;
      const [seriesNav, postNav, relatedPosts] = surface.props.relatedPosts.props.children;
      const relatedHtml = renderToStaticMarkup(<>{relatedPosts}</>);
      expect.soft(relatedHtml).toContain(`href="${peer.urlPath}"`);
      expect(seriesNav).toBeNull();
      expect(postNav).not.toBeNull();
      expect((postNav as React.ReactElement).props).toMatchObject({
        lang: "ko",
        [currentIndex === 0 ? "next" : "prev"]: {
          urlPath: peer.urlPath,
          meta: { title: peer.meta.title },
        },
        [currentIndex === 0 ? "prev" : "next"]: undefined,
      });
      expect(relatedHtml).not.toContain(`href="${current.urlPath}"`);
      expect(surface.props.bodyBeforeHtml).toContain("Reader body");
      expect(sectionSpy).toHaveBeenCalledWith("posts", { lang: "ko" });
      expect(allSpy).toHaveBeenCalledWith({ lang: "ko" });
    } finally {
      postSpy.mockRestore();
      sectionSpy.mockRestore();
      allSpy.mockRestore();
      seriesSpy.mockRestore();
    }
  });
});
