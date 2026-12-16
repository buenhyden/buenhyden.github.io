import { beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { HomeLanding } from "@/components/surfaces/home/HomeLanding";
import { renderToStaticMarkup } from "react-dom/server";
import { parseFragment } from "parse5";

// ---------------------------------------------------------------------------
// Module mocks — all values must be inlined in factory (vi.mock is hoisted)
// ---------------------------------------------------------------------------

vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn().mockReturnValue({
    title: { default: "Test Blog", en: "Test Blog", ko: "테스트 블로그" },
    description: { default: "A test blog", en: "A test blog" },
    baseURL: "https://example.com/",
    buildDrafts: false,
    params: {
      defaultLanguageCode: "en",
      home: {
        featuredPost: {
          default: "/blog/life-routine-reflection/",
          ko: "/blog/life-routine-reflection/",
          en: "/en/blog/just-like/",
        },
        nowEntryCap: 3,
      },
      sections: [],
      socialIcons: [{ name: "github", url: "https://github.com/test" }],
      assets: { apple_touch_icon: "/icons/apple.png" },
    },
  }),
}));

vi.mock("@/lib/posts", () => ({
  getAllContentPosts: vi.fn().mockResolvedValue([
    {
      section: "blog",
      slug: "hello",
      slugSegments: ["hello"],
      urlPath: "/blog/hello/",
      sourcePath: "/abs/hello.md",
      content: "Hello world content.",
      wordCount: 3,
      meta: { title: "Hello Post", date: "2026-07-01" },
      isIndex: false,
      isBranch: false,
      lang: "en",
      ogImagePath: null,
      sourceDir: "/abs/",
    },
  ]),
  getSectionLanding: vi.fn().mockReturnValue(null),
}));

vi.mock("@/lib/content/scoped-taxonomy", () => ({
  resolveSectionRegistry: vi.fn().mockReturnValue({}),
  selectFeaturedPost: vi.fn().mockReturnValue(null),
  buildNowEntries: vi.fn().mockReturnValue([]),
}));

vi.mock("@/lib/content/thumbnail-candidates", () => ({
  buildPostThumbnailCandidates: vi.fn().mockResolvedValue({
    sourceIdentity: "/private/lead.md",
    locale: "en",
    form: "essay",
    role: "content/blog",
    primaryArea: null,
    domain: null,
    surface: "home",
    authored: null,
  }),
}));

vi.mock("@/lib/content/current-link-context", () => ({
  renderCurrentLandingBody: vi.fn().mockResolvedValue({
    html: "<p>Current English home manuscript.</p>",
    sourceLocale: "en",
  }),
}));

vi.mock("@/components/surfaces/home/HomeSurface", () => ({
  HomeSurface: ({ currentLang }: { currentLang: string }) => (
    <div data-testid="home-surface" data-lang={currentLang} />
  ),
}));

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

const FEATURED_POST = {
  section: "blog",
  slug: "hello",
  slugSegments: ["hello"],
  urlPath: "/blog/hello/",
  sourcePath: "/abs/hello.md",
  content: "Hello world content.",
  wordCount: 3,
  meta: { title: "Hello Post", date: "2026-07-01" },
  isIndex: false,
  isBranch: false,
  lang: "en",
  ogImagePath: null,
  sourceDir: "/abs/",
};

const LOCAL_DEV_FEATURED_POST = {
  ko: "/blog/life-routine-reflection/",
  en: "/en/blog/just-like/",
} as const;

/** Renders the landing and returns the HomeSurface element it handed props to. */
async function renderSurfaceProps(lang: string) {
  const fragment = await HomeLanding({ lang });
  const children = (
    fragment as React.ReactElement<{ children: React.ReactElement[] }>
  ).props.children as React.ReactElement[];
  return children.find(
    (
      child,
    ): child is React.ReactElement<{
      featuredPost: unknown;
      nowEntries: unknown[];
      landingBody: unknown;
      editorNote: unknown;
    }> =>
      Boolean(child) &&
      typeof child.props === "object" &&
      child.props !== null &&
      "featuredPost" in child.props,
  );
}

describe("HomeLanding", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("passes the safely prepared localized manuscript to the Home surface", async () => {
    const { renderCurrentLandingBody } =
      await import("@/lib/content/current-link-context");
    const surface = await renderSurfaceProps("en");
    expect(renderCurrentLandingBody).toHaveBeenCalledWith("", "en");
    expect(surface?.props.landingBody).toEqual({
      html: "<p>Current English home manuscript.</p>",
      sourceLocale: "en",
    });
  });

  it("renders without throwing (en default)", async () => {
    const el = await HomeLanding({});
    expect(el).not.toBeNull();
  });

  it("renders with explicit lang=en", async () => {
    const el = await HomeLanding({ lang: "en" });
    expect(el).not.toBeNull();
  });

  it("renders with lang=ko (non-default: uses toAbsoluteUrl for homeUrl)", async () => {
    const el = await HomeLanding({ lang: "ko" });
    expect(el).not.toBeNull();
  });

  it("includes two JSON-LD script elements in the output", async () => {
    const fragment = await HomeLanding({ lang: "en" });
    const children = (
      fragment as React.ReactElement<{ children: React.ReactElement[] }>
    ).props.children;
    const scripts = (children as React.ReactElement[]).filter(
      (c: React.ReactElement) => c?.type === "script",
    );
    expect(scripts).toHaveLength(2);
    expect(scripts.map((s) => (s.props as { type: string }).type)).toEqual([
      "application/ld+json",
      "application/ld+json",
    ]);
  });

  it("keeps both JSON-LD scripts intact in parsed server HTML", async () => {
    const { loadSiteConfig } = await import("@/lib/config/site-config-loader");
    const sentinel =
      '</script><span data-jsonld-breakout="yes"></span><script>';
    vi.mocked(loadSiteConfig).mockReturnValueOnce({
      title: {
        default: `한국어 ${sentinel} English`,
        en: `한국어 ${sentinel} English`,
      },
      description: { default: `Nested ${sentinel}`, en: `Nested ${sentinel}` },
      baseURL: "https://example.com/",
      buildDrafts: false,
      params: {
        defaultLanguageCode: "en",
        home: {},
        sections: [],
        socialIcons: [{ name: "github", url: "https://github.com/test" }],
        assets: {},
      },
    } as never);

    const html = renderToStaticMarkup(await HomeLanding({ lang: "en" }));
    const document = parseFragment(html);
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
    visit(document as Node);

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
    expect(scripts).toHaveLength(2);
    const payloads = scripts.map((script) => {
      const text =
        script.childNodes?.map((node) => node.value ?? "").join("") ?? "";
      expect(text).not.toContain("<");
      return JSON.parse(text) as Record<string, unknown>;
    });
    expect(payloads).toMatchObject([
      {
        "@type": "WebSite",
        name: `한국어 ${sentinel} English`,
      },
      {
        "@type": "WebPage",
        name: `한국어 ${sentinel} English`,
        description: `Nested ${sentinel}`,
      },
    ]);
  });

  it("handles missing apple_touch_icon (logoUrl = undefined branch)", async () => {
    const { loadSiteConfig } = await import("@/lib/config/site-config-loader");
    vi.mocked(loadSiteConfig).mockReturnValueOnce({
      title: { default: "Test Blog" },
      description: { default: "desc" },
      baseURL: "https://example.com/",
      buildDrafts: false,
      params: {
        defaultLanguageCode: "en",
        home: {},
        sections: [],
        socialIcons: [],
        assets: {},
      },
    } as never);

    const el = await HomeLanding({});
    expect(el).not.toBeNull();
  });

  it("handles baseURL without trailing slash and logoAsset without leading slash", async () => {
    const { loadSiteConfig } = await import("@/lib/config/site-config-loader");
    vi.mocked(loadSiteConfig).mockReturnValueOnce({
      title: { default: "Test Blog" },
      description: { default: "desc" },
      baseURL: "https://example.com", // no trailing slash
      buildDrafts: false,
      params: {
        defaultLanguageCode: "en",
        home: {},
        sections: [],
        socialIcons: [],
        assets: { apple_touch_icon: "icons/apple.png" }, // no leading slash
      },
    } as never);

    const el = await HomeLanding({});
    expect(el).not.toBeNull();
  });

  it("handles absolute URL logoAsset and undefined description / url-less socialIcons", async () => {
    const { loadSiteConfig } = await import("@/lib/config/site-config-loader");
    vi.mocked(loadSiteConfig).mockReturnValueOnce({
      title: { default: "Test Blog" },
      description: undefined, // getLocalizedValue(!value) → ""
      baseURL: "https://example.com/",
      buildDrafts: false,
      params: {
        defaultLanguageCode: "en",
        home: {},
        sections: [],
        socialIcons: [{ name: "tw", url: undefined }], // filter removes undefined urls
        assets: { apple_touch_icon: "https://cdn.example.com/icon.png" }, // absolute → early return
      },
    } as never);

    const el = await HomeLanding({});
    expect(el).not.toBeNull();
  });

  it("filters posts when a featuredPost is returned (truthy ternary branch)", async () => {
    const { selectFeaturedPost } =
      await import("@/lib/content/scoped-taxonomy");
    vi.mocked(selectFeaturedPost).mockReturnValueOnce(FEATURED_POST as never);

    const el = await HomeLanding({ lang: "en" });
    expect(el).not.toBeNull();
  });

  it.each([
    ["ko", LOCAL_DEV_FEATURED_POST.ko],
    ["en", LOCAL_DEV_FEATURED_POST.en],
  ] as const)(
    "selects the configured local-dev %s lead without a latest-post fallback",
    async (lang, configuredPath) => {
      const { selectFeaturedPost } =
        await import("@/lib/content/scoped-taxonomy");

      await HomeLanding({ lang });

      expect(selectFeaturedPost).toHaveBeenLastCalledWith(
        expect.any(Array),
        configuredPath,
      );
    },
  );

  it.each(["ko", "en"] as const)(
    "reads only %s posts, so the lead never shows another locale's deck",
    async (lang) => {
      const { getAllContentPosts } = await import("@/lib/posts");

      await HomeLanding({ lang });

      expect(vi.mocked(getAllContentPosts).mock.lastCall?.[0]).toMatchObject({
        lang,
      });
    },
  );

  it("passes an omitted lead to the empty Home state", async () => {
    const { loadSiteConfig } = await import("@/lib/config/site-config-loader");
    const { selectFeaturedPost } =
      await import("@/lib/content/scoped-taxonomy");
    const config = loadSiteConfig();
    vi.mocked(loadSiteConfig).mockReturnValueOnce({
      ...config,
      params: { ...config.params, home: { nowEntryCap: 3 } },
    });

    const surface = await renderSurfaceProps("ko");

    expect(selectFeaturedPost).toHaveBeenLastCalledWith(
      expect.any(Array),
      undefined,
    );
    expect(surface?.props).toMatchObject({
      featuredPost: null,
      featuredThumbnail: null,
    });
  });

  it("keeps the lead null when the configured local-dev route is unavailable", async () => {
    const { selectFeaturedPost } =
      await import("@/lib/content/scoped-taxonomy");
    const { buildPostThumbnailCandidates } =
      await import("@/lib/content/thumbnail-candidates");
    vi.mocked(selectFeaturedPost).mockReturnValueOnce(null);

    const fragment = await HomeLanding({ lang: "ko" });
    const children = (
      fragment as React.ReactElement<{ children: React.ReactElement[] }>
    ).props.children as React.ReactElement[];
    const surface = children.find(
      (child): child is React.ReactElement<{ featuredPost: unknown }> =>
        Boolean(child) &&
        typeof child.props === "object" &&
        child.props !== null &&
        "featuredPost" in child.props,
    );

    expect(selectFeaturedPost).toHaveBeenLastCalledWith(
      expect.any(Array),
      LOCAL_DEV_FEATURED_POST.ko,
    );
    expect(buildPostThumbnailCandidates).not.toHaveBeenCalled();
    expect(surface?.props).toMatchObject({
      featuredPost: null,
      featuredThumbnail: null,
    });
  });

  it("refuses a catalogue plate on the cover even when classification candidates exist", async () => {
    const { selectFeaturedPost } =
      await import("@/lib/content/scoped-taxonomy");
    vi.mocked(selectFeaturedPost).mockReturnValueOnce(FEATURED_POST as never);

    const surface = await renderSurfaceProps("en");

    // The default candidate mock carries area, form, and section but no
    // authored source. The common chain would have turned any one of those
    // into a catalogue plate; the cover resolves explicit-only, so the only
    // admissible answer is no image at all.
    expect(surface?.props).toMatchObject({ featuredThumbnail: null });
  });

  it("resolves an explicitly illustrated lead into an authored cover image", async () => {
    const { selectFeaturedPost } =
      await import("@/lib/content/scoped-taxonomy");
    const { buildPostThumbnailCandidates } =
      await import("@/lib/content/thumbnail-candidates");
    vi.mocked(selectFeaturedPost).mockReturnValueOnce(FEATURED_POST as never);
    vi.mocked(buildPostThumbnailCandidates).mockResolvedValueOnce({
      authored: {
        src: "/images/authored/lead.png",
        width: 1200,
        height: 800,
        alt: "",
        semanticRole: "decorative",
      },
      sourceIdentity: "/private/lead.md",
      locale: "en",
      form: "essay",
      role: "content/blog",
      primaryArea: null,
      domain: null,
      surface: "home",
    });

    const surface = await renderSurfaceProps("en");

    expect(surface?.props).toMatchObject({
      featuredThumbnail: {
        origin: "authored",
        src: "/images/authored/lead.png",
        semanticRole: "decorative",
      },
    });
  });

  it("propagates an unreadable authored thumbnail source on the lead", async () => {
    const { selectFeaturedPost } =
      await import("@/lib/content/scoped-taxonomy");
    const { buildPostThumbnailCandidates } =
      await import("@/lib/content/thumbnail-candidates");
    vi.mocked(selectFeaturedPost).mockReturnValueOnce(FEATURED_POST as never);
    vi.mocked(buildPostThumbnailCandidates).mockRejectedValueOnce(
      new TypeError("Unreadable explicit thumbnail source"),
    );

    await expect(HomeLanding({ lang: "en" })).rejects.toThrow(
      "Unreadable explicit thumbnail source",
    );
    expect(selectFeaturedPost).toHaveBeenLastCalledWith(
      expect.any(Array),
      LOCAL_DEV_FEATURED_POST.en,
    );
  });

  it("builds the cover ledger in reading-path order instead of global date order", async () => {
    const { buildNowEntries } = await import("@/lib/content/scoped-taxonomy");

    await HomeLanding({ lang: "en" });

    expect(buildNowEntries).toHaveBeenLastCalledWith(
      expect.any(Array),
      expect.anything(),
      3,
      ["posts", "blog", "til"],
    );
  });

  it("passes the configured eight-entry cap through to the home ledger", async () => {
    const { loadSiteConfig } = await import("@/lib/config/site-config-loader");
    const { getAllContentPosts } = await import("@/lib/posts");
    const { buildNowEntries } = await import("@/lib/content/scoped-taxonomy");
    const config = vi.mocked(loadSiteConfig)();
    vi.mocked(loadSiteConfig).mockReturnValueOnce({
      ...config,
      params: {
        ...config.params,
        home: { ...config.params.home, nowEntryCap: 8 },
      },
    });
    vi.mocked(getAllContentPosts).mockResolvedValueOnce(
      Array.from({ length: 5 }, (_, index) => ({
        ...FEATURED_POST,
        slug: `entry-${index + 1}`,
        slugSegments: [`entry-${index + 1}`],
        urlPath: `/blog/entry-${index + 1}/`,
        meta: { ...FEATURED_POST.meta, title: `Entry ${index + 1}` },
      })) as never,
    );
    vi.mocked(buildNowEntries).mockImplementationOnce((candidates, _, cap) =>
      candidates.slice(0, cap).map((candidate) => ({
        sectionId: candidate.section,
        title: String(candidate.meta.title),
        href: candidate.urlPath,
      })),
    );

    const surface = await renderSurfaceProps("en");

    expect(vi.mocked(buildNowEntries).mock.lastCall?.[2]).toBe(8);
    expect(surface?.props.nowEntries).toHaveLength(5);
  });

  it("honors a lower home ledger cap", async () => {
    const { loadSiteConfig } = await import("@/lib/config/site-config-loader");
    const { buildNowEntries } = await import("@/lib/content/scoped-taxonomy");
    const config = vi.mocked(loadSiteConfig)();
    vi.mocked(loadSiteConfig).mockReturnValueOnce({
      ...config,
      params: {
        ...config.params,
        home: { ...config.params.home, nowEntryCap: 1 },
      },
    });

    await HomeLanding({ lang: "en" });

    expect(vi.mocked(buildNowEntries).mock.lastCall?.[2]).toBe(1);
  });

  it("keeps section landings out of the ledger when a reading path has no page posts", async () => {
    const { getSectionLanding } = await import("@/lib/posts");
    const { buildNowEntries } = await import("@/lib/content/scoped-taxonomy");
    vi.mocked(getSectionLanding).mockImplementation(() => ({
      section: "posts",
      urlPath: "/posts/",
      content: "Evergreen technical map",
      meta: { title: "Technical map", date: "2026-03-11" },
      lang: "en",
      sourceDir: "/abs/posts",
    }));
    try {
      await HomeLanding({ lang: "en" });
      const candidates = vi.mocked(buildNowEntries).mock.lastCall?.[0] ?? [];
      expect(candidates.some((post) => post.urlPath === "/posts/")).toBe(false);
    } finally {
      vi.mocked(getSectionLanding).mockReset();
    }
  });

  it.each([
    ["ko", undefined],
    ["en", "Same-locale deck"],
  ] as const)(
    "takes the editor note from the %s Home manuscript and shows its deck only in the same locale",
    async (landingLang, expectedDescription) => {
      const { getSectionLanding } = await import("@/lib/posts");
      vi.mocked(getSectionLanding).mockImplementationOnce(() => ({
        section: "",
        urlPath: "/",
        content: "Body",
        meta: {
          title: "Notes and reflections",
          date: "2026-10-23",
          description:
            landingLang === "ko" ? "한국어 소개 문장" : "Same-locale deck",
        },
        lang: landingLang,
        sourceDir: "/abs",
      }));

      const surface = await renderSurfaceProps("en");

      expect(getSectionLanding).toHaveBeenCalledWith("", { lang: "en" });
      expect(surface?.props.editorNote).toEqual({
        title: "Notes and reflections",
        description: expectedDescription,
        lang: landingLang,
      });
    },
  );
});
