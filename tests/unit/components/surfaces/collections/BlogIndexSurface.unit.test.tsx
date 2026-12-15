import { BlogIndexSurface } from "@/components/surfaces/collections/BlogIndexSurface";
import type {
  CollectionEntry,
  CollectionSurfaceModel,
} from "@/components/surfaces/collections/CollectionSurface.types";
import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/layout/Breadcrumb", () => ({
  Breadcrumb: () => <nav aria-label="Breadcrumb" />,
}));

const emptyBlog: CollectionSurfaceModel = {
  kind: "blog",
  language: "en",
  title: "Essays and journal",
  description: "Longer writing to read slowly.",
  entries: [],
  representative: null,
  breadcrumbItems: [{ label: "Blog", href: "/blog/", active: true }],
  pagination: { page: 1, totalPages: 1, totalItems: 0 },
};

const entry: CollectionEntry = {
  key: "en::/blog/slow-reading/",
  title:
    "A deliberately long editorial title that should keep its reading rhythm",
  href: "/blog/slow-reading/",
  description:
    "A longer excerpt that remains readable as the prose-led editorial index narrows.",
  date: "2026-07-26",
  content: "",
  categories: ["Essay"],
  tags: [],
  section: "blog",
};

const laterEntry: CollectionEntry = {
  ...entry,
  key: "en::/blog/second-essay/",
  href: "/blog/second-essay/",
  title: "A second essay on the same page",
};

describe("BlogIndexSurface", () => {
  it("shows the prepared root manuscript before entries in its source language", () => {
    const { container } = render(
      <BlogIndexSurface
        model={emptyBlog}
        landingBody={{
          html: '<h2 id="essay-notes">Essay notes</h2><p><a href="/blog/slow-reading/">Read slowly</a></p>',
          sourceLocale: "ko",
        }}
      />,
    );
    const body = container.querySelector("[data-blog-landing-body]");
    expect(body).toHaveAttribute("lang", "ko");
    expect(body?.textContent).toContain("Essay notes");
    expect(body?.querySelector("a")).toHaveAttribute(
      "href",
      "/blog/slow-reading/",
    );
    expect(container.querySelectorAll("h1")).toHaveLength(1);
  });
  it("renders one representative from the first resolvable current-page entry", () => {
    const { container } = render(
      <BlogIndexSurface
        model={{
          ...emptyBlog,
          entries: [entry, laterEntry],
          representative: {
            entryKey: entry.key,
            thumbnail: resolveThumbnail({
              sourceIdentity: null,
              locale: "ko",
              form: "essay",
              role: null,
              primaryArea: null,
              domain: null,
              surface: "list",
              authored: {
                src: "/images/test.png",
                width: 512,
                height: 512,
                alt: "",
                semanticRole: "decorative",
              },
            })!,
          },
          pagination: { page: 1, totalPages: 2, totalItems: 2 },
        }}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(container.querySelector("[data-thumbnail-slot]")).toHaveAttribute(
      "data-thumbnail-slot",
      "blog-representative",
    );
    // Asserted before the media check below, so that check cannot pass simply
    // because no row carries the attribute.
    expect(container.querySelectorAll("[data-blog-entry-row]")).toHaveLength(2);
    expect(
      container.querySelectorAll("[data-blog-entry-row] img"),
    ).toHaveLength(0);
  });

  it("stays text-only when no entry on the page resolves", () => {
    const { container } = render(
      <BlogIndexSurface
        model={{
          ...emptyBlog,
          entries: [entry, laterEntry],
          pagination: { page: 1, totalPages: 2, totalItems: 2 },
        }}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(container.querySelector("[data-thumbnail-slot]")).toBeNull();
  });

  it("does not repeat the root index title in breadcrumb chrome", () => {
    render(<BlogIndexSurface model={emptyBlog} />);

    expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();
  });

  it("renders one prose-led flow without technical navigation", () => {
    const { container } = render(<BlogIndexSurface model={emptyBlog} />);

    expect(container.querySelector('[data-surface="blog-index"]')).toBeTruthy();
    expect(screen.getByText(/No essays yet/i)).toBeInTheDocument();
    expect(container.querySelector("[data-post-card]")).toBeNull();
    expect(
      container.querySelector('[aria-label="Table of Contents"]'),
    ).toBeNull();
    expect(container.querySelector("[data-technical-hierarchy]")).toBeNull();
  });

  it("keeps multiline editorial titles and excerpts in a single ruled list", () => {
    const { container } = render(
      <BlogIndexSurface
        model={{
          ...emptyBlog,
          entries: [entry],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );

    expect(container.querySelector("[data-blog-index-flow]")).toBeTruthy();
    expect(container.querySelector("[data-blog-index-list]")?.tagName).toBe(
      "OL",
    );
    expect(container.querySelector("[data-blog-index-title]")).toHaveClass(
      "[overflow-wrap:anywhere]",
    );
    expect(container.querySelector("[data-blog-index-excerpt]")).toHaveClass(
      "[overflow-wrap:anywhere]",
    );
  });

  it("keeps collection rows text-only even when legacy image data reaches the view", () => {
    const { container } = render(
      <BlogIndexSurface
        model={{
          ...emptyBlog,
          entries: [
            {
              ...entry,
              thumbnail: {
                src: "/media/editorial-essay.webp",
                origin: "editorial",
              },
            } as unknown as CollectionEntry,
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );

    expect(container.querySelector("[data-blog-index-list] img")).toBeNull();
    expect(container.querySelector("[data-blog-entry-image]")).toBeNull();
  });

  it("keeps the Blog surface and pagination links for a later page model", () => {
    const { container } = render(
      <BlogIndexSurface
        model={{
          ...emptyBlog,
          entries: [entry],
          pagination: {
            page: 2,
            totalPages: 3,
            totalItems: 15,
            previousHref: "/blog/",
            nextHref: "/blog/page/3/",
          },
        }}
      />,
    );

    expect(container.querySelector('[data-surface="blog-index"]')).toBeTruthy();
    expect(screen.getByRole("link", { name: "Previous page" })).toHaveAttribute(
      "href",
      "/blog/",
    );
    expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute(
      "href",
      "/blog/page/3/",
    );
  });

  it("renders Korean empty-state copy", () => {
    render(
      <BlogIndexSurface
        model={{ ...emptyBlog, language: "ko", title: "에세이와 기록" }}
      />,
    );

    expect(screen.getByText(/아직 에세이가 없습니다/)).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "에세이와 기록" }),
    ).toBeInTheDocument();
  });

  it("offers localized home and search recovery paths when no essays are published", () => {
    const { container, unmount } = render(
      <BlogIndexSurface
        model={{ ...emptyBlog, language: "ko", title: "에세이와 기록" }}
      />,
    );
    const koreanEmptyState = within(
      container.querySelector("[data-index-empty]")!,
    );

    expect(
      koreanEmptyState.getByRole("link", { name: "홈의 읽는 방식" }),
    ).toHaveAttribute("href", "/");
    expect(
      koreanEmptyState.getByRole("link", { name: "검색" }),
    ).toHaveAttribute("href", "/search/");

    unmount();

    const { container: englishContainer } = render(
      <BlogIndexSurface model={emptyBlog} />,
    );
    const englishEmptyState = within(
      englishContainer.querySelector("[data-index-empty]")!,
    );

    expect(
      englishEmptyState.getByRole("link", { name: "Home reading paths" }),
    ).toHaveAttribute("href", "/en/");
    expect(
      englishEmptyState.getByRole("link", { name: "Search" }),
    ).toHaveAttribute("href", "/en/search/");
  });

  it("keeps subject-only, date-only, and context-free entries distinct", () => {
    const tagsOnly: CollectionEntry = {
      ...entry,
      title: "태그만 있는 글",
      href: "/blog/tags-only/",
      description: undefined,
      date: undefined,
      categories: [],
      tags: ["성찰"],
    };
    const dateOnly: CollectionEntry = {
      ...entry,
      title: "날짜만 있는 글",
      href: "/blog/date-only/",
      description: undefined,
      date: "2026-07-28",
      categories: [],
      tags: [],
    };
    const contextFree: CollectionEntry = {
      ...entry,
      title: "문맥 없는 글",
      href: "/blog/context-free/",
      description: undefined,
      date: undefined,
      categories: [],
      tags: [],
    };

    const { container } = render(
      <BlogIndexSurface
        model={{
          ...emptyBlog,
          language: "ko",
          entries: [tagsOnly, dateOnly, contextFree],
          pagination: { page: 1, totalPages: 1, totalItems: 3 },
        }}
      />,
    );

    expect(screen.getByText("주제: 성찰")).toBeInTheDocument();
    expect(screen.getByText("2026년 7월 28일")).toBeInTheDocument();
    expect(
      container.querySelectorAll("[data-blog-index-excerpt]"),
    ).toHaveLength(0);
    expect(
      screen.getByRole("link", { name: "문맥 없는 글" }),
    ).toBeInTheDocument();
  });
});
