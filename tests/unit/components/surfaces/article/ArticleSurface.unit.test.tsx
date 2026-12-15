import { afterEach, describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ArticleSurface } from "@/components/surfaces/article/ArticleSurface";
import { resolveArticleContentMode } from "@/components/content/SectionPostPage";
import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import { SiteConfig } from "@/lib/config/site-config";
import { ReactNode } from "react";

afterEach(() => vi.restoreAllMocks());

// Mock Layouts & Components
vi.mock("@/components/layout/BlogLayout", () => ({
  BlogLayout: ({
    children,
    presentation = "index",
    showToc = false,
  }: {
    children: ReactNode;
    presentation?: "index" | "essay-reader" | "til-reader";
    showToc?: boolean;
  }) => (
    <div
      data-testid="blog-layout"
      data-reader-presentation={presentation}
      data-show-toc={String(showToc)}
    >
      {children}
    </div>
  ),
}));
vi.mock("@/components/layout/DocumentationLayout", () => ({
  DocumentationLayout: ({
    children,
    showToc,
    presentation,
  }: {
    children: ReactNode;
    showToc?: boolean;
    presentation?: "index" | "reader";
  }) => (
    <div
      data-testid="docs-layout"
      data-show-toc={String(showToc)}
      data-presentation={presentation}
    >
      {children}
    </div>
  ),
}));
vi.mock("@/components/layout/Breadcrumb", () => ({
  Breadcrumb: () => <nav data-testid="breadcrumb" />,
}));
vi.mock("@/components/layout/Copyright", () => ({
  Copyright: () => <footer data-testid="copyright" />,
}));
vi.mock("@/components/system/compositions/ArticleMetaRow", () => ({
  ArticleMetaRow: ({
    date,
    readingMinutes,
  }: {
    date: string | number | Date;
    readingMinutes: number;
  }) => (
    <div data-testid="article-meta">
      <span>{date?.toString() ?? ""}</span>
      <span>{readingMinutes} min</span>
    </div>
  ),
}));

describe("ArticleSurface", () => {
  const siteConfig = {
    params: {
      author: "Test Author",
      defaultLanguageCode: "en",
      supportedLanguages: ["en", "ko"],
    },
  } as unknown as SiteConfig;

  const defaultProps = {
    siteConfig,
    tree: {},
    breadcrumbItems: [],
    title: "Article Title",
    description: "Article Description",
    bodyBeforeHtml: "<p>Main Content</p>",
    footerHref: "/back",
    footerLabel: "Go Back",
    date: "2024-03-23",
    readingMinutes: 5,
    contentMode: "technical" as const,
    language: "en" as const,
    thumbnail: null,
  };

  it("discloses authored review dates and correction summaries", () => {
    render(
      <ArticleSurface
        {...defaultProps}
        reviewed="2026-10-03"
        corrections={[{ date: "2026-10-02", summary: "Corrected the example" }]}
      />,
    );
    expect(screen.getByText("Reviewed")).toBeInTheDocument();
    expect(screen.getByText("Corrected the example")).toBeInTheDocument();
    expect(screen.getByText("Corrections")).toBeInTheDocument();
  });

  it("renders only supplied knowledge maturity", () => {
    const { rerender } = render(
      <ArticleSurface {...defaultProps} knowledgeMaturity="growing" />,
    );
    expect(screen.getByText("Knowledge maturity: growing")).toBeInTheDocument();
    rerender(<ArticleSurface {...defaultProps} />);
    expect(screen.queryByText(/Knowledge maturity/)).not.toBeInTheDocument();
  });

  it("never inherits a system plate on a reader", () => {
    // The common chain would have turned any one of these into a catalogue
    // plate. A reader resolves explicit-only, so the only admissible answer
    // is no media at all.
    const { container } = render(
      <ArticleSurface
        {...defaultProps}
        thumbnail={resolveThumbnail({
          sourceIdentity: null,
          locale: "ko",
          form: "note",
          role: "content/topic",
          primaryArea: "artificial-intelligence",
          domain: null,
          surface: "detail",
          authored: null,
        })}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(container.querySelector("[data-thumbnail-slot]")).toBeNull();
  });

  it("renders an authored lead under its own slot, never a catalogue plate", () => {
    const { container } = render(
      <ArticleSurface
        {...defaultProps}
        thumbnail={resolveThumbnail({
          authored: {
            src: "/images/authored/lead.png",
            width: 1200,
            height: 800,
            alt: "",
            semanticRole: "decorative",
          },
          sourceIdentity: null,
          locale: "ko",
          form: "note",
          role: "content/topic",
          primaryArea: null,
          domain: null,
          surface: "detail",
        })}
      />,
    );

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute("alt", "");
    expect(images[0]).toHaveAttribute("aria-hidden", "true");
    // The classification candidates were present alongside the authored source.
    // Explicit-only means they never became fallbacks either.
    expect(images[0].getAttribute("src")).not.toContain("/catalogue/");
    expect(container.querySelector("[data-thumbnail-slot]")).toHaveAttribute(
      "data-thumbnail-slot",
      "reader-lead",
    );
  });

  it("keeps the lead below the reader title in every content mode", () => {
    for (const contentMode of ["technical", "essay", "til", "about"] as const) {
      const { container, unmount } = render(
        <ArticleSurface
          {...defaultProps}
          contentMode={contentMode}
          thumbnail={resolveThumbnail({
            authored: {
              src: "/images/authored/lead.png",
              width: 1200,
              height: 800,
              alt: "",
              semanticRole: "decorative",
            },
            sourceIdentity: null,
            locale: "ko",
            form: "note",
            role: "content/topic",
            primaryArea: null,
            domain: null,
            surface: "detail",
          })}
        />,
      );

      const title = container.querySelector("h1")!;
      const lead = container.querySelector("[data-thumbnail-slot]")!;
      expect(lead, contentMode).toBeTruthy();
      expect(
        title.compareDocumentPosition(lead) & Node.DOCUMENT_POSITION_FOLLOWING,
        contentMode,
      ).toBeTruthy();
      unmount();
    }
  });

  it("renders basic article content and meta", () => {
    render(<ArticleSurface {...defaultProps} />);

    expect(screen.getByText("Article Title")).toBeDefined();
    expect(screen.getByText("Article Description")).toBeDefined();
    expect(screen.getByText("Main Content")).toBeDefined();
    expect(screen.getByTestId("article-meta")).toBeDefined();
  });

  it("keeps an extreme reader title inside the reading column", () => {
    const longTitle = "UNBROKEN_READER_TITLE_".repeat(16);
    render(<ArticleSurface {...defaultProps} title={longTitle} />);

    expect(
      screen.getByRole("heading", { level: 1, name: longTitle }),
    ).toHaveClass("min-w-0", "[overflow-wrap:anywhere]");
  });

  it("replaces a failed article image with localized, meaningful recovery content", async () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(
      false,
    );
    const { container } = render(
      <ArticleSurface
        {...defaultProps}
        bodyBeforeHtml='<figure><img src="https://example.invalid/map.png" alt="Architecture map"><figcaption>System overview</figcaption></figure>'
      />,
    );

    const image = screen.getByRole("img", { name: "Architecture map" });
    fireEvent.error(image);

    expect(
      await screen.findByRole("img", {
        name: "Image unavailable: Architecture map",
      }),
    ).toHaveAttribute("data-recovery-state", "missing-media");
    expect(container.querySelector('img[src*="example.invalid"]')).toBeNull();
    expect(screen.getByText("System overview")).toBeVisible();
  });

  it("localizes the static code-copy control before client hydration", () => {
    render(
      <ArticleSurface
        {...defaultProps}
        language="ko"
        bodyBeforeHtml='<div class="code-block-wrapper"><pre><code>answer</code></pre><button data-copy-button="true" aria-label="Copy CODE code">copy</button></div>'
      />,
    );

    expect(
      screen.getByRole("button", { name: "CODE 코드 복사" }),
    ).toBeVisible();
  });

  it("chooses reader layouts from the closed content-mode contract", () => {
    const { rerender } = render(
      <ArticleSurface {...defaultProps} contentMode="essay" />,
    );
    expect(screen.getByTestId("blog-layout")).toBeDefined();

    rerender(<ArticleSurface {...defaultProps} contentMode="technical" />);
    expect(screen.getByTestId("docs-layout")).toHaveAttribute(
      "data-presentation",
      "reader",
    );
  });

  it("gives essay and TIL readers independent presentation and rhythm contracts", () => {
    const { container, rerender } = render(
      <ArticleSurface {...defaultProps} contentMode="essay" />,
    );

    expect(screen.getByTestId("blog-layout")).toHaveAttribute(
      "data-reader-presentation",
      "essay-reader",
    );
    expect(
      container.querySelector('[data-content-mode="essay"]'),
    ).toHaveAttribute("data-reading-rhythm", "reflective");
    expect(
      container.querySelector('[data-content-mode="essay"] header'),
    ).toHaveAttribute("data-reader-header", "essay");
    expect(
      container.querySelector('[data-content-mode="essay"] .notebook-prose'),
    ).toHaveAttribute("data-reader-prose", "essay");

    rerender(<ArticleSurface {...defaultProps} contentMode="til" dateLead />);

    expect(screen.getByTestId("blog-layout")).toHaveAttribute(
      "data-reader-presentation",
      "til-reader",
    );
    expect(
      container.querySelector('[data-content-mode="til"]'),
    ).toHaveAttribute("data-reading-rhythm", "compact");
    expect(
      container.querySelector('[data-content-mode="til"] header'),
    ).toHaveAttribute("data-reader-header", "til");
    expect(
      container.querySelector('[data-content-mode="til"] .notebook-prose'),
    ).toHaveAttribute("data-reader-prose", "til");

    const tilHeader = container.querySelector(
      '[data-content-mode="til"] header',
    );
    const tilDate = tilHeader?.querySelector("time");
    const tilTitle = tilHeader?.querySelector("h1");
    expect(tilDate).toBeTruthy();
    expect(tilTitle).toBeTruthy();
    expect(
      tilDate!.compareDocumentPosition(tilTitle!) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("renders external link when externalHref is provided", () => {
    render(
      <ArticleSurface
        {...defaultProps}
        externalHref="https://ext.com"
        externalLabel="View Source"
      />,
    );
    const link = screen.getByRole("link", { name: /View Source/i });
    expect(link.getAttribute("href")).toBe("https://ext.com");
  });

  it("renders additional content sections (tags, related, mermaid)", () => {
    render(
      <ArticleSurface
        {...defaultProps}
        tags={<div data-testid="tags" />}
        mermaid={<div data-testid="mermaid" />}
        relatedPosts={<div data-testid="related" />}
      />,
    );

    expect(screen.getByTestId("tags")).toBeDefined();
    expect(screen.getByTestId("mermaid")).toBeDefined();
    expect(screen.getByTestId("related")).toBeDefined();
  });

  it("renders mobile TOC when tocItems are provided and currentLang is ko", () => {
    const tocItems = [
      { id: "intro", text: "Introduction", level: 1 },
      { id: "details", text: "Details", level: 2 },
    ];
    render(
      <ArticleSurface
        {...defaultProps}
        showToc={true}
        tocItems={tocItems}
        bodyAfterHtml="<p>After Content</p>"
      />,
    );

    expect(screen.getByText("On this page")).toBeInTheDocument();
    expect(screen.getByText("Introduction")).toBeInTheDocument();
    expect(screen.getByText("After Content")).toBeInTheDocument();
  });

  it("presents the Korean technical TOC as a ruled disclosure with plain metadata", () => {
    render(
      <ArticleSurface
        {...defaultProps}
        language="ko"
        showToc
        tocItems={[
          { id: "intro", text: "소개", level: 2 },
          { id: "details", text: "세부 내용", level: 2 },
        ]}
      />,
    );

    const toc = screen.getByRole("navigation", { name: "글 목차" });
    const disclosure = toc.closest("details");

    expect(disclosure).toHaveClass("border-y");
    expect(disclosure).not.toHaveAttribute("open");
    expect(disclosure).not.toHaveClass("rounded-xl");
    expect(disclosure?.querySelector(".notebook-chip")).toBeNull();
  });

  it("renders dateLead header and map element when provided", () => {
    render(
      <ArticleSurface
        {...defaultProps}
        dateLead={true}
        map={<div data-testid="map-component" />}
      />,
    );

    expect(screen.getByTestId("map-component")).toBeInTheDocument();
  });

  it("only enables an automatic desktop TOC for technical articles", () => {
    const tocItems = [
      { id: "one", text: "One", level: 1 },
      { id: "two", text: "Two", level: 2 },
      { id: "three", text: "Three", level: 2 },
    ];
    const { rerender } = render(
      <ArticleSurface
        {...defaultProps}
        contentMode="technical"
        tocItems={tocItems}
      />,
    );
    expect(screen.getByTestId("docs-layout")).toHaveAttribute(
      "data-show-toc",
      "true",
    );

    rerender(
      <ArticleSurface
        {...defaultProps}
        contentMode="essay"
        tocItems={tocItems}
      />,
    );
    expect(screen.getByTestId("blog-layout")).toHaveAttribute(
      "data-show-toc",
      "false",
    );
    expect(
      screen.queryByRole("navigation", { name: "Mobile Table of Contents" }),
    ).not.toBeInTheDocument();
  });

  it("suppresses automatic TOC when globally disabled and retains the reader body", () => {
    const { container } = render(
      <ArticleSurface
        {...defaultProps}
        tocEnabled={false}
        tocItems={[
          { id: "one", text: "One", level: 2 },
          { id: "two", text: "Two", level: 2 },
          { id: "three", text: "Three", level: 2 },
        ]}
      />,
    );
    expect(screen.getByTestId("docs-layout")).toHaveAttribute(
      "data-show-toc",
      "false",
    );
    expect(container.querySelector("[data-inline-toc]")).toBeNull();
    expect(screen.getByText("Main Content")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: "Article Title" }),
    ).toBeInTheDocument();
  });

  it("keeps authored TOC opt-in above global disable and applies native initial open", () => {
    const { container } = render(
      <ArticleSurface
        {...defaultProps}
        language="ko"
        tocEnabled={false}
        showToc
        tocOpen
        tocItems={[{ id: "one", text: "소개", level: 2 }]}
      />,
    );
    expect(screen.getByTestId("docs-layout")).toHaveAttribute(
      "data-show-toc",
      "true",
    );
    expect(container.querySelector("[data-inline-toc]")).toHaveAttribute(
      "open",
    );
    expect(
      screen.getByRole("navigation", { name: "글 목차" }),
    ).toBeInTheDocument();
  });

  it("lets an authored toc: false hide the technical sidebar and inline TOC", () => {
    const tocItems = [
      { id: "one", text: "One", level: 1 },
      { id: "two", text: "Two", level: 2 },
      { id: "three", text: "Three", level: 2 },
    ];
    render(
      <ArticleSurface
        {...defaultProps}
        contentMode="technical"
        showToc={false}
        tocItems={tocItems}
      />,
    );
    expect(screen.getByTestId("docs-layout")).toHaveAttribute(
      "data-show-toc",
      "false",
    );
    expect(screen.queryByText("On this page")).not.toBeInTheDocument();
  });

  it("lets an authored toc: true show the technical TOC below the auto threshold", () => {
    render(
      <ArticleSurface
        {...defaultProps}
        contentMode="technical"
        showToc
        tocItems={[{ id: "one", text: "One", level: 1 }]}
      />,
    );
    expect(screen.getByTestId("docs-layout")).toHaveAttribute(
      "data-show-toc",
      "true",
    );
    expect(screen.getByText("On this page")).toBeInTheDocument();
  });

  it("shows the inline TOC on essay and TIL only when toc is true", () => {
    const tocItems = [{ id: "intro", text: "Intro", level: 1 }];
    for (const contentMode of ["essay", "til"] as const) {
      const { unmount } = render(
        <ArticleSurface
          {...defaultProps}
          contentMode={contentMode}
          showToc
          tocItems={tocItems}
        />,
      );
      expect(screen.getByText("Intro")).toBeInTheDocument();
      unmount();
      render(
        <ArticleSurface
          {...defaultProps}
          contentMode={contentMode}
          showToc={false}
          tocItems={tocItems}
        />,
      ).unmount();
      expect(screen.queryByText("Intro")).not.toBeInTheDocument();
    }
  });

  it("keeps essay and TIL TOC disclosure explicit and localized", () => {
    const tocItems = [{ id: "intro", text: "소개", level: 1 }];
    const { rerender } = render(
      <ArticleSurface
        {...defaultProps}
        contentMode="essay"
        language="ko"
        showToc
        tocItems={tocItems}
      />,
    );
    expect(screen.getByText("목차 보기")).toBeInTheDocument();
    expect(screen.getByTestId("blog-layout")).toHaveAttribute(
      "data-show-toc",
      "false",
    );
    expect(screen.getByText("목차 보기").closest("details")).not.toHaveClass(
      "min-[90rem]:hidden",
    );

    rerender(
      <ArticleSurface
        {...defaultProps}
        contentMode="til"
        showToc
        tocItems={tocItems}
      />,
    );
    expect(screen.getByTestId("blog-layout")).toHaveAttribute(
      "data-show-toc",
      "false",
    );
  });

  it("keeps about content outside the technical and essay reader layouts", () => {
    const aboutConfig = {
      ...siteConfig,
      params: {
        ...siteConfig.params,
        author: "",
      },
    } as SiteConfig;
    const { container } = render(
      <ArticleSurface
        {...defaultProps}
        siteConfig={aboutConfig}
        contentMode="about"
        description=""
      />,
    );

    expect(screen.queryByTestId("docs-layout")).not.toBeInTheDocument();
    expect(screen.queryByTestId("blog-layout")).not.toBeInTheDocument();
    const aboutFrame = container.querySelector(
      '[data-content-mode="about"]',
    )?.parentElement;
    expect(aboutFrame).toHaveClass("layout-frame");
    expect(aboutFrame).toHaveAttribute("data-layout-frame", "about-reader");
    expect(aboutFrame).not.toHaveClass("px-(--layout-gutter-x)");
  });

  it("normalizes only supported section names for the closed content-mode contract", () => {
    expect(resolveArticleContentMode(" POSTS ")).toBe("technical");
    expect(resolveArticleContentMode("Blog")).toBe("essay");
    expect(resolveArticleContentMode(" TIL")).toBe("til");
    expect(resolveArticleContentMode("about")).toBe("about");
    expect(() => resolveArticleContentMode("travel")).toThrow(
      "Unsupported article section: travel",
    );
  });
});
