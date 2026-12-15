import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LanguageProvider } from "@/components/layout/LanguageContext";
import {
  renderAboutLandingPage,
  renderAboutProjectsIndexPage,
} from "@/lib/content/about-page";
import { renderCurrentAboutBody } from "@/lib/content/current-link-context";
import { resetEditorialProfileForTests } from "@/lib/content/editorial-selection";

const fixture = vi.hoisted(() => ({
  showLandingBody: true,
  moduleOrder: undefined as string[] | undefined,
  withExperience: false,
  featuredLinks: ["#projects", "#skills"] as string[],
  profileEnabled: undefined as boolean | undefined,
  imageTitle: undefined as
    { default: string; en: string; ko: string } | undefined,
  projectsBody: null as { html: string; sourceLocale: "ko" | "en" } | null,
  renderProjectsBody: vi.fn(),
  defaultLanguageCode: "en" as "ko" | "en",
  projectPosts: [] as Array<{
    slug: string;
    urlPath: string;
    slugSegments: string[];
    meta: Record<string, unknown>;
  }>,
}));

// Mocking dependencies to test rendering logic and data flow in about-page.tsx
vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn().mockImplementation(() => ({
    baseURL: "https://example.test/",
    title: "Test Blog",
    params: {
      defaultLanguageCode: fixture.defaultLanguageCode,
      about: {
        featuredLinks: fixture.featuredLinks,
        showLandingBody: fixture.showLandingBody,
        moduleOrder: fixture.moduleOrder,
      },
      image: {
        defaultThumbnail: "/default.jpg",
      },
      profile: {
        enabled: fixture.profileEnabled,
        title: "Test Profile",
        subtitle: "Test Subtitle",
        imageTitle: fixture.imageTitle,
      },
    },
  })),
}));

vi.mock("@/lib/posts", () => ({
  getSectionLanding: vi
    .fn()
    .mockImplementation((_section: string, options?: { slug?: string[] }) => ({
      meta:
        fixture.withExperience && options?.slug?.[0] === "experiences"
          ? {
              title: "Experience",
              experiences: [{ company: "Example Co", designation: "Engineer" }],
            }
          : { title: "About", description: "About Desc" },
      content: "Landing Content",
      sourceDir: "about",
    })),
  getSectionPosts: vi.fn().mockImplementation(async () => fixture.projectPosts),
  getRouteMap: vi.fn().mockReturnValue({}),
}));

vi.mock("@/lib/markdown", () => ({
  markdownToHtml: vi.fn().mockResolvedValue("<p>Mocked HTML</p>"),
  wikilinkPlainText: () => {
    throw new Error("stale raw-map wiki text path");
  },
}));

vi.mock("@/lib/content/current-link-context", () => ({
  renderCurrentProjectsBody: fixture.renderProjectsBody.mockImplementation(
    async () => fixture.projectsBody,
  ),
  renderCurrentAboutBody: vi.fn().mockResolvedValue({
    html: '<h2 id="visible-about">Current source body</h2>',
    plainText: "Bio Current A.",
  }),
}));

describe("about-page.tsx public functions", () => {
  it.each(["ko", "en"] as const)(
    "describes exactly the %s bibliography's selected project detail links in visible order",
    async (language) => {
      const prefix = language === "ko" ? "" : "/en";
      fixture.defaultLanguageCode = "ko";
      vi.stubEnv("BLOG_ENV", "production");
      resetEditorialProfileForTests();
      fixture.projectPosts = [
        {
          slug: "zed",
          urlPath: `${prefix}/about/projects/zed/`,
          slugSegments: ["projects", "zed"],
          meta: { title: "Zed", draft: false, weight: 1 },
        },
        {
          slug: "alpha",
          urlPath: `${prefix}/about/projects/alpha/`,
          slugSegments: ["projects", "alpha"],
          meta: {
            title: "Alpha",
            draft: false,
            weight: 20,
            featured: true,
            link: "https://example.test/external-evidence",
          },
        },
        {
          slug: "beta",
          urlPath: `${prefix}/about/projects/beta/`,
          slugSegments: ["projects", "beta"],
          meta: { title: "Beta", draft: false, weight: 10 },
        },
        {
          slug: "private",
          urlPath: `${prefix}/about/projects/private/`,
          slugSegments: ["projects", "private"],
          meta: { title: "Private", draft: true },
        },
        {
          slug: "experience",
          urlPath: `${prefix}/about/experiences/`,
          slugSegments: ["experiences"],
          meta: { title: "Experience", draft: false },
        },
      ];
      try {
        const element = await renderAboutProjectsIndexPage(language);
        const host = document.createElement("main");
        host.innerHTML = renderToStaticMarkup(
          <LanguageProvider
            defaultLanguage="ko"
            supportedLanguages={["ko", "en"]}
          >
            {element}
          </LanguageProvider>,
        );
        const schema = JSON.parse(
          host.querySelector('script[type="application/ld+json"]')
            ?.textContent ?? "",
        );
        const visible = Array.from(
          host.querySelectorAll("[data-about-project-row] h3 a"),
        ).map((link) => ({
          name: link.textContent?.trim(),
          url: new URL(link.getAttribute("href") ?? "", "https://example.test/")
            .href,
        }));
        expect(visible.map((item) => item.name)).toEqual([
          "Alpha",
          "Beta",
          "Zed",
        ]);
        expect(schema.url).toBe(
          `https://example.test${prefix}/about/projects/`,
        );
        expect(schema.inLanguage).toBe(language);
        expect(schema.mainEntity.itemListElement).toEqual(
          visible.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            url: item.url,
          })),
        );
        expect(JSON.stringify(schema)).not.toContain("external-evidence");
        expect(JSON.stringify(schema)).not.toContain("/private/");
      } finally {
        fixture.projectPosts = [];
        fixture.defaultLanguageCode = "en";
        vi.unstubAllEnvs();
        resetEditorialProfileForTests();
      }
    },
  );

  it("does not invent project members for an empty bibliography", async () => {
    const element = await renderAboutProjectsIndexPage("en");
    const host = document.createElement("main");
    host.innerHTML = renderToStaticMarkup(
      <LanguageProvider defaultLanguage="en" supportedLanguages={["ko", "en"]}>
        {element}
      </LanguageProvider>,
    );
    expect(host.querySelectorAll("[data-about-project-row]")).toHaveLength(0);
    expect(host.querySelector('[data-recovery-state="empty"]')).not.toBeNull();
    const schema = JSON.parse(
      host.querySelector('script[type="application/ld+json"]')?.textContent ??
        "",
    );
    expect(schema.mainEntity.itemListElement).toEqual([]);
  });

  it.each([
    ["ko", "ko"],
    ["en", "en"],
    ["en", "ko"],
  ] as const)(
    "passes the whole Projects body for %s with its actual %s source locale",
    async (language, sourceLocale) => {
      fixture.projectsBody = {
        sourceLocale,
        html: "<p>Authored introduction.</p><p>Professional and personal work are distinct.</p><p>Provenance and employment context.</p>",
      };
      fixture.renderProjectsBody.mockClear();
      try {
        const result = await renderAboutProjectsIndexPage(language);
        expect.soft(fixture.renderProjectsBody).toHaveBeenCalledWith(language);
        expect(result.props.landingBody).toEqual(fixture.projectsBody);
        expect(result.props.projects).toEqual([]);
        expect(result.props.language).toBe(language);
      } finally {
        fixture.projectsBody = null;
      }
    },
  );

  it("omits the profile DTO only when the profile toggle is explicitly false", async () => {
    try {
      for (const enabled of [undefined, true, false]) {
        fixture.profileEnabled = enabled;
        const result = await renderAboutLandingPage("en");
        if (enabled === false) expect(result.props.profile).toBeUndefined();
        else expect(result.props.profile.title).toBe("Test Profile");
        expect(result.props.sectionLinks).toHaveLength(0);
        expect(result.props.sections.length).toBeGreaterThan(0);
      }
    } finally {
      fixture.profileEnabled = undefined;
    }
  });

  it("renders about landing page for English", async () => {
    const result = await renderAboutLandingPage("en");
    expect(result).toBeDefined();
    // We can't easily check React component tree details without rendering,
    // but we check if it executes without crashing and returns a React element.
    expect(result.type.name).toBe("AboutSurface");
  });

  it.each(["ko", "en"] as const)(
    "only exposes section anchors with rendered modules in %s",
    async (language) => {
      fixture.featuredLinks = ["#projects", "#skills", "#experiences"];
      try {
        const empty = await renderAboutLandingPage(language);
        expect(empty.props.sectionLinks).toEqual([]);
        fixture.withExperience = true;
        const partial = await renderAboutLandingPage(language);
        expect(
          partial.props.sectionLinks.map((link: { href: string }) => link.href),
        ).toEqual(["#experiences"]);
        expect(
          partial.props.sections.some(
            (section: { key: string }) => section.key === "about-experiences",
          ),
        ).toBe(true);
      } finally {
        fixture.featuredLinks = ["#projects", "#skills"];
        fixture.withExperience = false;
      }
    },
  );

  it("retains a section link when the visible authored body owns its anchor", async () => {
    vi.mocked(renderCurrentAboutBody).mockResolvedValueOnce({
      html: '<h2 id="projects">Selected work</h2>',
      plainText: "Selected work",
    });
    const page = await renderAboutLandingPage("en");
    expect(
      page.props.sectionLinks.map((link: { href: string }) => link.href),
    ).toEqual(["#projects"]);
  });

  it("does not expose an authored anchor when the body is hidden", async () => {
    fixture.showLandingBody = false;
    vi.mocked(renderCurrentAboutBody).mockResolvedValueOnce({
      html: '<h2 id="projects">Selected work</h2>',
      plainText: "Selected work",
    });
    try {
      const page = await renderAboutLandingPage("en");
      expect(page.props.sectionLinks).toEqual([]);
    } finally {
      fixture.showLandingBody = true;
    }
  });

  it("uses the current About body for visible prose and hero text only when hidden", async () => {
    vi.clearAllMocks();
    fixture.showLandingBody = true;
    try {
      const visible = await renderAboutLandingPage("en");
      expect(renderCurrentAboutBody).toHaveBeenCalledWith("en");
      expect(
        visible.props.sections[0]?.props.children.props.dangerouslySetInnerHTML
          .__html,
      ).toBe('<h2 id="visible-about">Current source body</h2>');
      vi.mocked(renderCurrentAboutBody).mockResolvedValueOnce({
        html: "",
        plainText: "Bio Current A.",
      });
      const fallback = await renderAboutLandingPage("en");
      expect(fallback.props.sections[0]?.key).toBe("about-body-fallback");
      expect(
        fallback.props.sections[0]?.props.children.props.children,
      ).toContain("Current A");

      fixture.showLandingBody = false;
      const hidden = await renderAboutLandingPage("en");
      expect(renderCurrentAboutBody).toHaveBeenCalledWith("en");
      expect(
        hidden.props.sections.some(
          (section: { key: string }) => section.key === "about-body",
        ),
      ).toBe(false);
    } finally {
      fixture.showLandingBody = true;
    }
  });

  it("does not synthesize removed about links", async () => {
    const result = await renderAboutLandingPage("en");
    const links = result.props.sectionLinks as Array<{ href: string }>;
    expect(
      links.every((item) => !item.href.includes("work" + "-with-" + "me")),
    ).toBe(true);
  });

  it.each([
    ["missing", null],
    ["empty", { html: "", plainText: "" }],
  ] as const)(
    "keeps profile copy out of authored prose when the About body is %s",
    async (_state, body) => {
      vi.mocked(renderCurrentAboutBody).mockResolvedValueOnce(body);
      const result = await renderAboutLandingPage("en");

      expect(result.props.profile.subtitle).toBe("Test Subtitle");
      expect(
        result.props.sections.some(
          (section: { key: string }) =>
            section.key === "about-body" ||
            section.key === "about-body-fallback",
        ),
      ).toBe(false);
    },
  );

  it("orders available About sections after the fixed profile annotation", async () => {
    fixture.moduleOrder = ["profile", "experiences", "body"];
    fixture.withExperience = true;
    try {
      const result = await renderAboutLandingPage("en");
      expect(
        result.props.sections.map((section: { key: string }) => section.key),
      ).toEqual(["about-experiences", "about-body"]);
    } finally {
      fixture.moduleOrder = undefined;
      fixture.withExperience = false;
    }
  });

  it("passes the localized portrait title to the About surface", async () => {
    fixture.imageTitle = {
      default: "Portrait",
      en: "Portrait of the author",
      ko: "저자 초상",
    };
    try {
      const english = await renderAboutLandingPage("en");
      const korean = await renderAboutLandingPage("ko");

      expect(english.props.profile.imageTitle).toBe("Portrait of the author");
      expect(korean.props.profile.imageTitle).toBe("저자 초상");
    } finally {
      fixture.imageTitle = undefined;
    }
  });
});

describe("resolveLocalProfileImage", () => {
  it("serves the optimized derivative when the build produced one, else the source", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } =
      await import("node:fs");
    const { join } = await import("node:path");
    const { tmpdir } = await import("node:os");
    const { resolveLocalProfileImage } =
      await import("@/lib/content/about-page");
    const root = mkdtempSync(join(tmpdir(), "profile-image-"));
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(root);
    try {
      mkdirSync(join(root, "public", "avatar"), { recursive: true });
      writeFileSync(join(root, "public", "avatar", "a.png"), "png");
      expect(resolveLocalProfileImage("/avatar/a.png")).toBe("/avatar/a.png");
      writeFileSync(join(root, "public", "avatar", "a.webp"), "webp");
      expect(resolveLocalProfileImage("/avatar/a.png")).toBe("/avatar/a.webp");
      expect(resolveLocalProfileImage("/avatar/missing.png")).toBeUndefined();
      expect(resolveLocalProfileImage("/../outside.png")).toBeUndefined();
    } finally {
      cwd.mockRestore();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("manuscriptProjectOrder", () => {
  it("follows the manuscript's link order and keeps only selected projects once", async () => {
    const { manuscriptProjectOrder } = await import("@/lib/content/about-page");
    const projects = [
      { title: "Alpha", detailHref: "/about/projects/a/" },
      { title: "Beta", detailHref: "/about/projects/b/" },
      { title: "Gamma", detailHref: "/about/projects/c/" },
    ];
    const html =
      '<ul><li><a href="/about/projects/c/">Gamma</a></li>' +
      '<li><a class="x" href="/about/projects/a/">Alpha</a></li>' +
      '<li><a href="/about/projects/draft/">Draft</a></li>' +
      '<li><a href="/about/projects/c/">Gamma again</a></li></ul>';
    expect(manuscriptProjectOrder(html, projects).map((p) => p.title)).toEqual([
      "Gamma",
      "Alpha",
    ]);
  });
});
