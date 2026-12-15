import {
  buildCollectionPageJsonLd,
  renderSectionIndexPage,
  resolveLocalizedIndexDescription,
  resolveCollectionKind,
  selectCollectionRepresentative,
  toCollectionEntry,
  toCollectionSurfaceModel,
} from "@/components/content/SectionIndexPage";
import type { CollectionEntry } from "@/components/surfaces/collections/CollectionSurface.types";
import type { Post } from "@/lib/posts";
import { parseFragment } from "parse5";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

function collectionEntry(
  overrides: Partial<CollectionEntry> & { key: string },
): CollectionEntry {
  return {
    title: "Entry",
    href: `/blog/${overrides.key}/`,
    content: "",
    categories: [],
    tags: [],
    section: "blog",
    ...overrides,
  };
}

describe("selectCollectionRepresentative", () => {
  it("selects the first inspected media on this page without extending its public DTO", () => {
    const entries = [
      collectionEntry({ key: "first" }),
      collectionEntry({ key: "second" }),
    ];
    const media = {
      src: "/images/editorial/fixture.png",
      width: 1200,
      height: 800,
      alt: "Field sketch",
      semanticRole: "informative" as const,
      origin: "authored" as const,
    };
    const inspected = new Map([
      ["first", null],
      ["second", media],
      ["other-page", media],
    ]);
    expect(selectCollectionRepresentative(entries, inspected)).toEqual({
      entryKey: "second",
      thumbnail: media,
    });
    expect(
      selectCollectionRepresentative(
        [collectionEntry({ key: "first" })],
        inspected,
      ),
    ).toBeNull();
  });
  it("does not fabricate a representative from a form", () => {
    const representative = selectCollectionRepresentative([
      collectionEntry({ key: "first", contentKind: "essay" }),
      collectionEntry({ key: "second", contentKind: "review" }),
    ]);

    expect(representative).toBeNull();
  });

  it("cannot reach past the page it was given", () => {
    // The caller passes the current pagination page only, so page 2 must
    // resolve from its own first entry rather than the collection's.
    const pageTwo = selectCollectionRepresentative([
      collectionEntry({ key: "third", contentKind: "essay" }),
    ]);

    expect(pageTwo).toBeNull();
  });

  it("has nothing to represent on an empty page", () => {
    expect(selectCollectionRepresentative([])).toBeNull();
  });

  it("does not infer representative approval from area or section", () => {
    // Area outranks form, and a classification slot admits no authored
    // media even when the entry would otherwise carry one.
    const representative = selectCollectionRepresentative([
      collectionEntry({
        key: "first",
        section: "posts",
        area: "artificial-intelligence",
        contentKind: "note",
      }),
    ]);

    expect(representative).toBeNull();
  });
});

describe("SectionIndexPage model", () => {
  it.each([
    ["posts", "posts"],
    ["blog", "blog"],
    ["til", "til"],
  ] as const)("maps %s to an explicit %s dispatch", (section, expected) => {
    expect(resolveCollectionKind(section)).toBe(expected);
  });

  it("keeps visual layout flags out of the neutral model", () => {
    const model = toCollectionSurfaceModel({
      kind: "posts",
      language: "ko",
      title: "Posts",
      description: "기술 노트",
      entries: [],
      representative: null,
      taxonomyLinks: [{ label: "Tags", href: "/tags/?scope=posts" }],
      breadcrumbItems: [{ label: "Posts", href: "/posts/", active: true }],
      pagination: { page: 1, totalPages: 1, totalItems: 0 },
    });

    expect(model.kind).toBe("posts");
    expect(model).not.toHaveProperty("family");
    expect(model).not.toHaveProperty("layout");
    expect(model).not.toHaveProperty("showToc");
    expect(model).not.toHaveProperty("cardVariant");
  });

  it("normalizes raw posts into collection data without source or build fields", () => {
    const post: Post = {
      section: "posts",
      slug: "collection-boundary",
      slugSegments: ["collection-boundary"],
      urlPath: "/posts/collection-boundary/",
      sourcePath: "content/entries/collection-boundary/index.md",
      sourceDir: "content/entries",
      content: "A compact preview.",
      wordCount: 3,
      meta: {
        title: "Collection boundary",
        description: "Shared data without shared presentation.",
        date: "2026-07-28",
        categories: ["Architecture"],
        tags: ["Next.js"],
        series: "Quiet systems",
        type: "content/topic",
        content_kind: "note",
        content_subkind: "architecture-analysis",
        thumbnail: "/media/editorial-diagram.webp",
        thumbnail_origin: "editorial",
        zk_sources: ["20_ZK/23_Permanent/private.md"],
        assignment_id: "private-assignment",
      },
      isIndex: false,
      isBranch: false,
      lang: "en",
      ogImagePath: "/og/collection-boundary.png",
    };

    const model = toCollectionSurfaceModel({
      kind: "posts",
      language: "en",
      title: "Posts",
      description: "Technical notes",
      entries: [post],
      representative: null,
      breadcrumbItems: [{ label: "Posts", href: "/posts/", active: true }],
      pagination: { page: 1, totalPages: 1, totalItems: 1 },
    });

    expect(model.entries).toEqual([
      {
        key: "en::/posts/collection-boundary/",
        title: "Collection boundary",
        href: "/posts/collection-boundary/",
        sourceLocale: "en",
        description: "Shared data without shared presentation.",
        date: "2026-07-28",
        content: "A compact preview.",
        categories: ["Architecture"],
        tags: ["Next.js"],
        // An unregistered category shows as stored.
        subjectLabel: "Architecture",
        series: "Quiet systems",
        section: "posts",
        contentKind: "note",
        contentSubkind: "architecture-analysis",
      },
    ]);
    expect(model.entries[0]).not.toHaveProperty("sourcePath");
    expect(model.entries[0]).not.toHaveProperty("zk_sources");
    expect(model.entries[0]).not.toHaveProperty("assignment_id");
    expect(model.entries[0]).not.toHaveProperty("sourceDir");
    expect(model.entries[0]).not.toHaveProperty("ogImagePath");
    expect(model.entries[0]).not.toHaveProperty("wordCount");
    expect(model.entries[0]).not.toHaveProperty("meta");
    expect(model.entries[0]).not.toHaveProperty("thumbnail");
    expect(model.entries[0]).not.toHaveProperty("type");
    expect(model.representative).toBeNull();
  });

  it("omits invalid dates and takes the Area from the checked public DTO", () => {
    const basePost: Post = {
      section: "posts",
      slug: "entry",
      slugSegments: ["mobile-cross-platform", "entry"],
      urlPath: "/posts/mobile-cross-platform-physics-mechanics/entry/",
      sourcePath: "content/entries/entry/index.md",
      sourceDir: "content/entries",
      content: "",
      wordCount: 0,
      meta: { title: "Entry", date: "not-a-date" },
      isIndex: false,
      isBranch: false,
      lang: "ko",
      ogImagePath: null,
    };

    const invalidString = toCollectionEntry(basePost);
    const invalidDate = toCollectionEntry({
      ...basePost,
      meta: { ...basePost.meta, date: new Date(Number.NaN) },
    });
    const withArea = toCollectionEntry(
      {
        ...basePost,
        meta: {
          ...basePost.meta,
          date: "2026-07-26",
          categories: ["security"],
        },
      },
      {
        href: basePost.urlPath,
        title: "Entry",
        sourceLocale: "ko",
        classification: {
          primaryArea: "specialized-platform-development",
          relatedAreas: [],
          views: [],
          form: "note",
          role: "content/topic",
          completeness: "complete",
        },
      },
    );

    expect(invalidString).not.toHaveProperty("date");
    expect(invalidDate).not.toHaveProperty("date");
    expect(invalidString).toMatchObject({
      key: "ko::/posts/mobile-cross-platform-physics-mechanics/entry/",
    });
    // A retired Pillar route segment and raw category do not authorize an Area.
    expect(invalidString).not.toHaveProperty("area");
    expect(withArea).toHaveProperty("area", "specialized-platform-development");
    expect(withArea.classification?.role).toBe("content/topic");
    expect(withArea).toHaveProperty("date", "2026-07-26");
  });

  it("rejects Korean landing metadata on an English index without replacing valid localized copy", () => {
    const fallback = "Structured technical notes and references.";

    expect(
      resolveLocalizedIndexDescription({
        description:
          "컴퓨터 과학 및 공학 전체 구조와 학습 경로를 설명하는 루트 노드입니다.",
        fallback,
        language: "en",
      }),
    ).toBe(fallback);
    expect(
      resolveLocalizedIndexDescription({
        description: "A structured map of computer science and engineering.",
        fallback,
        language: "en",
      }),
    ).toBe("A structured map of computer science and engineering.");
    expect(
      resolveLocalizedIndexDescription({
        description: "구조를 따라 읽을 수 있는 기술 노트입니다.",
        fallback: "기술 노트",
        language: "ko",
      }),
    ).toBe("구조를 따라 읽을 수 있는 기술 노트입니다.");
  });

  it("keeps CollectionPage JSON-LD owned by the index orchestrator", () => {
    expect(
      buildCollectionPageJsonLd({
        title: "Blog",
        description: "Longer writing.",
        baseUrl: "https://example.test/",
        path: "/en/blog/page/2/",
        entries: [
          {
            title: "An essay",
            href: "/en/blog/an-essay/",
          },
        ],
      }),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": "https://example.test/en/blog/page/2/",
      name: "Blog",
      description: "Longer writing.",
      url: "https://example.test/en/blog/page/2/",
      isPartOf: { "@id": "https://example.test/#website" },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            url: "https://example.test/en/blog/an-essay/",
            name: "An essay",
          },
        ],
      },
    });
  });
});

describe("SectionIndexPage JSON-LD", { timeout: 30_000 }, () => {
  it.each(["ko", "en"] as const)(
    "passes the complete %s TIL root body to the ledger without repeating it on page 2",
    async (language) => {
      const posts = await import("@/lib/posts");
      const composer = await import("@/lib/content/current-link-context");
      const body = {
        html: `<p>${language} authored introduction.</p><p>${language} learning workflow.</p><p>${language} evidence and provenance.</p>`,
        sourceLocale: language,
      };
      const bodySpy = vi
        .spyOn(composer, "renderCurrentLandingBody")
        .mockResolvedValue(body);
      const postsSpy = vi.spyOn(posts, "getSectionPosts").mockResolvedValue([]);
      try {
        const first = await renderSectionIndexPage("til", 1, language);
        expect.soft(bodySpy).toHaveBeenCalledWith("til", language);
        expect.soft(first.props.children[1].props.landingBody).toEqual(body);
        const host = document.createElement("main");
        host.innerHTML = renderToStaticMarkup(first);
        expect(host.querySelector('nav[aria-label="Breadcrumb"]')).toBeNull();
        expect(
          JSON.parse(
            host.querySelector('script[type="application/ld+json"]')!
              .textContent!,
          ),
        ).not.toHaveProperty("breadcrumb");
        for (const paragraph of [
          "authored introduction.",
          "learning workflow.",
          "evidence and provenance.",
        ])
          expect.soft(host.textContent).toContain(`${language} ${paragraph}`);
        expect(host.querySelectorAll("h1")).toHaveLength(1);
        bodySpy.mockClear();
        const second = await renderSectionIndexPage("til", 2, language);
        expect(bodySpy).not.toHaveBeenCalled();
        expect(renderToStaticMarkup(second)).not.toContain(
          "authored introduction.",
        );
      } finally {
        bodySpy.mockRestore();
        postsSpy.mockRestore();
      }
    },
  );

  it("keeps the collection description and nested entry title inside one parsed server script", async () => {
    const posts = await import("@/lib/posts");
    const originalEntries = await posts.getSectionPosts("blog", { lang: "ko" });
    const originalEntry = originalEntries.find(
      (entry) => entry.slugSegments.length > 0,
    );
    expect(originalEntry).toBeDefined();
    const sentinel =
      '</script><span data-jsonld-breakout="yes"></span><script>';
    const description = `한국어 ${sentinel} English`;
    const entryTitle = `Nested ${sentinel}`;
    const landing = posts.getSectionLanding("blog", { lang: "ko" });
    const landingSpy = vi
      .spyOn(posts, "getSectionLanding")
      .mockReturnValueOnce({
        ...landing!,
        meta: { ...landing?.meta, description },
      } as never);
    const postsSpy = vi.spyOn(posts, "getSectionPosts").mockResolvedValueOnce([
      {
        ...originalEntry!,
        meta: { ...originalEntry!.meta, title: entryTitle },
      },
    ]);
    const composer = await import("@/lib/content/current-link-context");
    const bodySpy = vi
      .spyOn(composer, "renderCurrentLandingBody")
      .mockResolvedValueOnce(null);

    try {
      const html = renderToStaticMarkup(
        await renderSectionIndexPage("blog", 1, "ko"),
      );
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
        "@type": "CollectionPage",
        description,
        mainEntity: { itemListElement: [{ name: entryTitle }] },
      });
    } finally {
      landingSpy.mockRestore();
      postsSpy.mockRestore();
      bodySpy.mockRestore();
    }
  });
});
