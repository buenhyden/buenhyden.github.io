import { HomeSurface } from "@/components/surfaces/home/HomeSurface";
import type { SiteConfig } from "@/lib/config/site-config";
import type { NowEntry } from "@/lib/content/scoped-taxonomy";
import type { Post } from "@/lib/posts";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

const mockSiteConfig = {
  title: { default: "buenhyden", en: "buenhyden" },
  params: {
    defaultLanguageCode: "ko",
    socialIcons: [{ name: "github", url: "https://github.com/buenhyden" }],
  },
} as unknown as SiteConfig;

const featuredPost: Post = {
  section: "blog",
  slug: "lead-essay",
  slugSegments: ["lead-essay"],
  urlPath: "/blog/lead-essay/",
  sourcePath: "/abs/lead-essay.md",
  content: "Lead essay body content.",
  wordCount: 4,
  meta: {
    title: "Renewing the notebook",
    date: "2026-07-01",
    description: "Why the entry grammar changed.",
  },
  isIndex: false,
  isBranch: false,
  lang: "en",
  ogImagePath: null,
  sourceDir: "/abs/",
};

const nowEntries: NowEntry[] = [
  {
    sectionId: "til",
    title: "OKLCH contrast notes",
    href: "/til/oklch/",
    date: "2026-06-30",
    description: "A compact note about contrast tokens.",
  },
];

const editorNote = {
  title: "Notes and reflections",
  description: "What I learn at work and everyday stories worth keeping.",
  lang: "en" as const,
};

function renderHome(
  overrides: Partial<Parameters<typeof HomeSurface>[0]> = {},
) {
  return render(
    <HomeSurface
      siteConfig={mockSiteConfig}
      currentLang="en"
      featuredPost={featuredPost}
      featuredThumbnail={null}
      nowEntries={nowEntries}
      editorNote={editorNote}
      {...overrides}
    />,
  );
}

describe("HomeSurface (Redesign)", () => {
  it("shows the prepared root manuscript with its source language and one page heading", () => {
    const { container } = renderHome({
      landingBody: {
        html: '<h2 id="home-notes">Home notes</h2><p><a href="/en/blog/">Read the blog</a></p>',
        sourceLocale: "en",
      },
    });
    const body = container.querySelector("[data-home-landing-body]");
    expect(body).toHaveAttribute("lang", "en");
    expect(body?.textContent).toContain("Home notes");
    expect(body?.querySelector("a")).toHaveAttribute("href", "/en/blog/");
    expect(container.querySelectorAll("h1")).toHaveLength(1);
  });
  it("keeps the mobile editorial order while exposing three wide columns", () => {
    const { container } = render(
      <HomeSurface
        siteConfig={mockSiteConfig}
        currentLang="ko"
        featuredPost={featuredPost}
        featuredThumbnail={null}
        nowEntries={nowEntries}
        editorNote={editorNote}
      />,
    );

    const cover = container.querySelector('[data-surface="home"]')!;
    const grid = cover.querySelector('section[aria-label="편집형 표지"]')!;
    const orderedRegions = [
      "[data-home-masthead]",
      "[data-home-editor-note]",
      "[data-home-featured-essay]",
      "[data-home-reading-paths]",
      "[data-home-now]",
    ].map((selector) => cover.querySelector(selector));

    expect(orderedRegions.every(Boolean)).toBe(true);
    expect(
      orderedRegions.every(
        (node, index) =>
          index === 0 ||
          Boolean(
            orderedRegions[index - 1]!.compareDocumentPosition(node!) &
            Node.DOCUMENT_POSITION_FOLLOWING,
          ),
      ),
    ).toBe(true);
    expect(grid.className).toContain(
      "xl:grid-cols-[minmax(12rem,0.75fr)_minmax(0,2fr)_minmax(13rem,0.9fr)]",
    );
    expect(container.querySelector("[data-home-featured-essay]")).toBeTruthy();
    expect(cover.textContent).not.toMatch(/14 Pillars|Subscribers|Metrics/i);
  });

  it("uses non-date reading paths as the primary home index", () => {
    renderHome();

    const guide = screen.getByRole("navigation", { name: "Reading paths" });
    expect(guide).toBeInTheDocument();
    expect(screen.getByText("A personal edited record")).toBeVisible();
    expect(
      screen.getByText(
        "Reading intent and durable context come before chronology.",
      ),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Technical notes/ }),
    ).toHaveAttribute("href", "/en/posts/");
    expect(
      screen.getByRole("link", { name: /Essays and journal/ }),
    ).toHaveAttribute("href", "/en/blog/");
    expect(within(guide).getByRole("link", { name: /TIL/ })).toHaveAttribute(
      "href",
      "/en/til/",
    );
  });

  it("keeps the featured lead as the first document heading", () => {
    const { container } = renderHome();
    const headings = container.querySelectorAll("h1, h2, h3, h4, h5, h6");
    const editorNote = container.querySelector("[data-home-editor-note]");

    expect(headings[0]).toHaveTextContent("Renewing the notebook");
    expect(headings[0]?.tagName).toBe("H1");
    expect(editorNote).toHaveTextContent(
      "Reading intent and durable context come before chronology.",
    );
    expect(editorNote?.querySelector("h1, h2, h3, h4, h5, h6")).toBeNull();
  });

  it("renders the featured essay as the page-level cover moment", () => {
    renderHome();
    const essayHeading = screen.getByRole("heading", {
      level: 1,
      name: "Renewing the notebook",
    });
    expect(essayHeading).toBeInTheDocument();
    expect(screen.getByText("Essay & journal")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Renewing the notebook/ }),
    ).toHaveAttribute("href", "/blog/lead-essay/");

    const featured = document.querySelector<HTMLElement>(
      "[data-home-featured-essay]",
    )!;
    expect(within(featured).getAllByRole("link")).toHaveLength(1);
    expect(within(featured).queryByText("HY")).toBeNull();
  });

  it("renders the editorial cover as text only, with no lead plate", () => {
    const { container } = renderHome();
    const featured = container.querySelector<HTMLElement>(
      "[data-home-featured-essay]",
    )!;

    // The lead resolved the common candidate chain, so a post with no authored
    // media inherited whatever catalogue plate its classification pointed at.
    // The Brand register admits authored documentary media only, so the cover
    // carries no system art at all.
    expect(featured.querySelectorAll("img")).toHaveLength(0);
    expect(featured.querySelector("[data-home-featured-image]")).toBeNull();
    expect(featured.querySelector("[data-thumbnail-origin]")).toBeNull();
  });

  it("renders an authored lead image and never a catalogue plate", () => {
    const { container } = renderHome({
      featuredThumbnail: {
        origin: "authored",
        src: "/images/authored/lead.png",
        width: 1200,
        height: 800,
        alt: "",
        semanticRole: "decorative",
      },
    });
    const featured = container.querySelector<HTMLElement>(
      "[data-home-featured-essay]",
    )!;
    const image = featured.querySelector("img")!;

    expect(image).toHaveAttribute("alt", "");
    expect(image).toHaveAttribute("aria-hidden", "true");
    expect(featured.querySelector("[data-thumbnail-slot]")).toHaveAttribute(
      "data-thumbnail-slot",
      "home-lead",
    );
    expect(image.getAttribute("src")).not.toContain("/catalogue/");
  });

  it("keeps the full lead reading path in order without a plate", () => {
    const { container } = renderHome();
    const featured = container.querySelector<HTMLElement>(
      "[data-home-featured-essay]",
    )!;
    const heading = within(featured).getByRole("heading", { level: 1 });

    expect(heading).toHaveTextContent("Renewing the notebook");
    expect(
      within(featured).getByText("Why the entry grammar changed."),
    ).toBeVisible();
    expect(within(featured).getByText("July 1, 2026")).toBeVisible();

    const deck = within(featured).getByText("Why the entry grammar changed.");
    expect(
      heading.compareDocumentPosition(deck) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("emits no images anywhere on the cover", () => {
    const { container } = renderHome();

    expect(container.querySelectorAll("[data-home-now] img")).toHaveLength(0);
    expect(
      container.querySelectorAll('[data-surface="home"] img'),
    ).toHaveLength(0);
  });

  it("typesets only the featured title and leaves the record ledger immediately readable", () => {
    const { container } = renderHome();
    const featured = container.querySelector<HTMLElement>(
      "[data-home-featured-essay]",
    )!;
    const title = featured.querySelector("h1");
    const ledger = screen.getByTestId("home-record-ledger");

    expect(title).toHaveAttribute("data-home-cover-motion", "typeset");
    expect(title).toHaveClass("home-cover-typeset");
    expect(featured).not.toHaveClass("home-reveal");
    expect(ledger.querySelector(".home-reveal")).toBeNull();
  });

  it("lets an em-dash cover title wrap naturally at narrow widths", () => {
    renderHome({
      featuredPost: {
        ...featuredPost,
        meta: {
          ...featuredPost.meta,
          title: 'Feynman technique — "Explain it simply"',
        },
      },
    });

    const heading = screen.getByRole("heading", {
      level: 1,
      name: 'Feynman technique — "Explain it simply"',
    });
    expect(heading).toHaveClass("type-cover-title");
    expect(heading.querySelector("br")).toBeNull();
  });

  it("renders selected records as an unboxed ledger with type before date", () => {
    renderHome();

    expect(
      screen.getByRole("heading", { name: "Notes worth keeping" }),
    ).toBeInTheDocument();
    expect(screen.getByText("OKLCH contrast notes")).toBeInTheDocument();
    expect(screen.getAllByText("TIL").length).toBeGreaterThan(0);
    expect(
      screen.getByText("A compact note about contrast tokens."),
    ).toBeInTheDocument();
    expect(screen.getByText("June 30, 2026")).toBeInTheDocument();

    const ledger = screen.getByTestId("home-record-ledger");
    const label = ledger.querySelector("[data-record-type]");
    const date = ledger.querySelector("time");
    expect(label).not.toBeNull();
    expect(date).not.toBeNull();
    expect(
      label!.compareDocumentPosition(date!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("keeps undated structural notes in the ledger without a fake date", () => {
    renderHome({
      nowEntries: [
        {
          sectionId: "posts",
          title: "Technical knowledge map",
          href: "/posts/",
          description: "An evergreen technical index.",
        },
      ],
    });

    const ledger = screen.getByTestId("home-record-ledger");
    expect(within(ledger).getByText("Technical knowledge map")).toBeVisible();
    expect(ledger.querySelector("time")).toBeNull();
  });

  it("renders without a featured post cover when featuredPost is null", () => {
    renderHome({ featuredPost: null });
    expect(
      screen.queryByRole("heading", {
        level: 1,
        name: "Renewing the notebook",
      }),
    ).toBeNull();
    // The authored editor note takes the cover at page-title size.
    const cover = screen.getByRole("heading", {
      level: 1,
      name: "Notes and reflections",
    });
    expect(cover).toHaveClass("type-page-title");
    expect(cover).not.toHaveClass("type-cover-title");
    expect(screen.queryByText("No featured note yet.")).toBeNull();
    expect(document.querySelector("[data-home-featured-essay]")).toBeTruthy();
    expect(
      document.querySelector("[data-home-editor-note-cover]"),
    ).toBeTruthy();
    expect(screen.getByText("OKLCH contrast notes")).toBeInTheDocument();
  });

  it("builds an excerpt from content when description is absent", () => {
    const longBody = `# Heading\n\n\`\`\`ts\nconst x = 1;\n\`\`\`\n\n![img](/a.png) [link](/b) <b>bold</b> ${"word ".repeat(60)}`;
    renderHome({
      featuredPost: {
        ...featuredPost,
        content: longBody,
        meta: { title: "Renewing the notebook", date: "2026-07-01" },
      },
    });
    const excerpt = screen.getByText(/word word/);
    expect(excerpt.textContent?.length).toBeLessThanOrEqual(221);
    expect(excerpt.textContent).not.toContain("const x");
    expect(excerpt.textContent).toContain("…");
  });

  it("shows wikilinks in the excerpt as their display text", () => {
    renderHome({
      featuredPost: {
        ...featuredPost,
        content:
          "Read [[ZK-unknown-lead-note]] and [[20_ZK/23_Permanent/ZK-q|the note]] first.",
        meta: { title: "Renewing the notebook", date: "2026-07-01" },
      },
    });
    const excerpt = screen.getByText(/first\./);
    expect(excerpt.textContent).toContain("ZK unknown lead note");
    expect(excerpt.textContent).toContain("the note");
    expect(excerpt.textContent).not.toContain("[[");
    expect(excerpt.textContent).not.toContain("20_ZK");
  });

  it("hides the now stream when there are no entries", () => {
    renderHome({ nowEntries: [] });
    expect(screen.queryByText("OKLCH contrast notes")).toBeNull();
    expect(screen.getByText("No selected records yet.")).toBeInTheDocument();
  });

  it("renders first-class Korean reading paths and editorial labels", () => {
    renderHome({ currentLang: "ko" });

    const guide = screen.getByRole("navigation", { name: "읽는 방식" });
    expect(guide).toBeInTheDocument();
    expect(screen.getByText("개인 편집형 기록물")).toBeVisible();
    expect(
      screen.getByText("날짜보다 읽는 목적과 오래 남길 맥락을 먼저 놓습니다."),
    ).toBeVisible();
    expect(
      within(guide).getByRole("link", { name: /기술 노트/ }),
    ).toHaveAttribute("href", "/posts/");
    expect(
      within(guide).getByRole("link", { name: /에세이와 기록/ }),
    ).toHaveAttribute("href", "/blog/");
    expect(within(guide).getByRole("link", { name: /TIL/ })).toHaveAttribute(
      "href",
      "/til/",
    );
    expect(screen.getAllByText("에세이와 기록").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", { name: "오래 남길 기록" }),
    ).toBeInTheDocument();
  });

  it("removes repeated action and status labels from the editorial cover", () => {
    const { container } = renderHome();
    const ledger = within(screen.getByTestId("home-record-ledger"));

    expect(screen.queryByText("Editor note")).toBeNull();
    expect(screen.queryByText("Selected notes")).toBeNull();
    expect(ledger.queryByText("Read")).toBeNull();
    expect(
      container.querySelector("[data-home-editor-note]"),
    ).toBeInTheDocument();
  });

  it("handles invalid date and empty excerpt gracefully in FeaturedEssay", () => {
    renderHome({
      featuredPost: {
        ...featuredPost,
        content: "",
        meta: {
          title: "No Date Post",
          date: "invalid-date",
          description: "",
        },
      },
    });
    expect(screen.getByText("No Date Post")).toBeInTheDocument();
  });

  it("renders quiet empty states in both languages", () => {
    const { unmount } = renderHome({
      featuredPost: null,
      nowEntries: [],
      currentLang: "ko",
      editorNote: { title: "기록과 생각", lang: "ko" },
    });
    expect(
      screen.getByRole("heading", { level: 1, name: "기록과 생각" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("아직 대표 글이 없습니다.")).toBeNull();
    expect(
      screen.getByText("선별한 기록이 아직 없습니다."),
    ).toBeInTheDocument();
    expect(document.querySelector("[data-home-now]")).toBeTruthy();
    expect(document.querySelector("[data-home-now-empty]")).toBeTruthy();
    unmount();

    renderHome({
      featuredPost: null,
      nowEntries: [],
      currentLang: "en",
    });
    expect(
      screen.getByRole("heading", { level: 1, name: "Notes and reflections" }),
    ).toBeInTheDocument();
    expect(screen.getByText("No selected records yet.")).toBeInTheDocument();
  });

  it("keeps global taxonomy controls off the editorial cover", () => {
    renderHome();

    expect(screen.queryByText("Topic Discovery")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Categories/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Tags/ })).toBeNull();
    expect(screen.queryByRole("link", { name: /Series/ })).toBeNull();
  });
});
