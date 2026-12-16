import { PostsIndexSurface } from "@/components/surfaces/collections/PostsIndexSurface";
import type {
  CollectionEntry,
  CollectionSurfaceModel,
} from "@/components/surfaces/collections/CollectionSurface.types";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/layout/SidebarNav", () => ({
  SidebarNav: () => <nav data-testid="technical-hierarchy" />,
}));
vi.mock("@/components/layout/SidebarToc", () => ({
  SidebarToc: () => <aside data-testid="article-toc" />,
}));
vi.mock("@/components/layout/Breadcrumb", () => ({
  Breadcrumb: () => <nav aria-label="Breadcrumb" />,
}));

const model: CollectionSurfaceModel = {
  kind: "posts",
  language: "ko",
  title: "Posts",
  description: "구조를 따라 읽는 기술 노트",
  entries: [],
  representative: null,
  taxonomyLinks: [{ label: "태그", href: "/tags/?scope=posts" }],
  breadcrumbItems: [{ label: "Posts", href: "/posts/", active: true }],
  pagination: { page: 1, totalPages: 1, totalItems: 0 },
};

const entry: CollectionEntry = {
  key: "ko::/posts/kernel-scheduling/",
  title: "커널 스케줄링",
  href: "/posts/kernel-scheduling/",
  description: "실행 큐와 우선순위를 살펴봅니다.",
  date: "2026-07-26",
  content: "",
  categories: ["운영체제"],
  tags: ["scheduler"],
  series: "시스템 설계 노트",
  section: "posts",
  contentKind: "note",
  contentSubkind: "architecture-analysis",
  area: "operating-systems",
};

function hierarchyTree() {
  return [
    {
      name: "kernel-scheduling",
      title: "kernel-scheduling",
      slug: "kernel-scheduling",
      type: "file" as const,
      urlPath: "/posts/entries/kernel-scheduling/",
    },
  ];
}

describe("PostsIndexSurface", () => {
  it("does not repeat the root index title in breadcrumb chrome", () => {
    render(
      <PostsIndexSurface model={model} tree={{ posts: hierarchyTree() }} />,
    );

    expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();
  });

  it("renders hierarchy plus catalogue without an article TOC", () => {
    const { container } = render(
      <PostsIndexSurface model={model} tree={{ posts: hierarchyTree() }} />,
    );

    expect(
      container.querySelector('[data-surface="posts-index"]'),
    ).toBeTruthy();
    expect(
      container.querySelector('[data-posts-index-hierarchy="desktop"]'),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("technical-hierarchy")).toBeNull();
    expect(screen.queryByTestId("article-toc")).toBeNull();
    expect(screen.getByText("기술 분류")).toBeInTheDocument();
    expect(screen.getByText(/아직 기술 노트가 없습니다/i)).toBeInTheDocument();
  });

  it("keeps content-entry rows free of any media", () => {
    const { container } = render(
      <PostsIndexSurface
        model={{
          ...model,
          entries: [entry],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
        tree={{ posts: hierarchyTree() }}
      />,
    );

    // Scoped to the whole surface, so a plate reintroduced anywhere is caught.
    expect(
      container.querySelectorAll('[data-surface="posts-index"] img'),
    ).toHaveLength(0);
  });

  it("keeps the technical taxonomy orientation copy in the surface locale", () => {
    const { container, rerender } = render(
      <PostsIndexSurface model={model} tree={{ posts: hierarchyTree() }} />,
    );

    expect(screen.getByText("기술 분류")).toBeInTheDocument();

    rerender(
      <PostsIndexSurface
        model={{ ...model, language: "en" }}
        tree={{ posts: [] }}
      />,
    );

    expect(screen.getByText("Technical taxonomy")).toBeInTheDocument();
    expect(screen.getAllByText("No hierarchy yet.")).toHaveLength(2);
    expect(
      screen.queryByText(
        "Translations are unavailable; these links open the Korean originals.",
      ),
    ).toBeNull();
    // The retired Pillar catalogue does not return.
    expect(container.querySelector("[data-posts-pillar-catalogue]")).toBeNull();
    expect(container.querySelector('[href^="/en/posts/"]')).toBeNull();
  });

  it("explains actual Korean fallback while keeping an English article in a mixed cohort", () => {
    render(
      <PostsIndexSurface
        model={{
          ...model,
          language: "en",
          entries: [
            {
              ...entry,
              sourceLocale: "en",
              href: "/en/posts/entries/english/",
              key: "en::english",
            },
            {
              ...entry,
              sourceLocale: "ko",
              href: "/posts/entries/korean/",
              key: "ko::korean",
            },
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 2 },
        }}
        tree={{ posts: [] }}
      />,
    );
    expect(
      screen.getByText("Some entries are available in Korean only."),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link", { name: /커널 스케줄링/ })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/en/posts/entries/english/", "/posts/entries/korean/"]);
    expect(
      screen
        .getAllByText("커널 스케줄링")
        .map((title) => title.getAttribute("lang")),
    ).toEqual(["en", "ko"]);
  });

  it("shows registered public form and View labels while marking an incomplete assignment", () => {
    render(
      <PostsIndexSurface
        model={{
          ...model,
          language: "en",
          entries: [
            {
              ...entry,
              sourceLocale: "ko",
              classification: {
                primaryArea: "security",
                relatedAreas: [],
                views: [],
                form: "note",
                role: "content/topic",
                completeness: "assignment-missing",
              },
              classificationLabels: {
                relatedAreas: [],
                views: [],
                form: "Note",
              },
            },
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
        tree={{ posts: [] }}
      />,
    );
    const publicLine = screen.getByText(/Form: Note/);
    expect(publicLine).toHaveTextContent("Role: content/topic");
    expect(publicLine).toHaveTextContent("Classification assignment pending");
    expect(publicLine).not.toHaveTextContent("Views:");
    expect(publicLine).not.toHaveAttribute("lang", "ko");
  });

  it("shows checked related Area and View labels in the UI language", () => {
    render(
      <PostsIndexSurface
        model={{
          ...model,
          language: "en",
          entries: [
            {
              ...entry,
              sourceLocale: "ko",
              classification: {
                primaryArea: "security",
                relatedAreas: ["networking-communication"],
                views: ["networking"],
                form: "note",
                role: "content/topic",
                completeness: "complete",
              },
              classificationLabels: {
                relatedAreas: ["Networking"],
                views: ["Networking view"],
                form: "Note",
              },
            },
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
        tree={{ posts: [] }}
      />,
    );
    const publicLine = screen.getByText(/Form: Note/);
    expect(publicLine).toHaveTextContent("Views: Networking view");
    expect(publicLine).toHaveTextContent("Related Areas: Networking");
    expect(publicLine).not.toHaveTextContent("assignment pending");
  });

  it("keeps an empty registered Area explorable and separates related membership", () => {
    const area = {
      slug: "security",
      href: "/en/posts/areas/security/",
      label: "Security",
      locale: "en" as const,
      primaryEntries: [],
      relatedEntries: [
        {
          href: "/posts/entries/related/",
          title: "Related article",
          sourceLocale: "ko" as const,
          classification: {
            primaryArea: "networking-communication",
            relatedAreas: ["security"],
            views: ["networking"],
            form: "note",
            role: "content/topic",
            completeness: "complete" as const,
          },
        },
      ],
    };
    const { container } = render(
      <PostsIndexSurface
        model={{
          ...model,
          language: "en",
          entries: [],
          areas: [area],
          activeArea: area,
        }}
        // The index builds its hierarchy from the same registered Areas.
        tree={{
          posts: [
            {
              name: "Security",
              slug: "security",
              type: "folder",
              urlPath: area.href,
              lang: "en",
            },
          ],
        }}
      />,
    );
    expect(container.querySelector("[data-index-empty]")).toBeInTheDocument();
    expect(
      within(
        container.querySelector("[data-posts-inline-hierarchy]") as HTMLElement,
      ).getByRole("link", { name: /Security/ }),
    ).toHaveAttribute("aria-current", "page");
    // One Area navigation: no second chip wall (no pill cloud).
    expect(container.querySelector("[data-posts-area-catalogue]")).toBeNull();
    expect(
      within(
        container.querySelector("[data-posts-area-related]") as HTMLElement,
      ).getByRole("link", { name: "Related article" }),
    ).toHaveAttribute("href", "/posts/entries/related/");
    expect(
      screen.getByRole("link", { name: "Related article" }),
    ).toHaveAttribute("lang", "ko");
  });

  it("marks the active Area in both hierarchy navigations with a non-color cue", () => {
    const area = {
      slug: "security",
      href: "/en/posts/areas/security/",
      label: "Security",
      locale: "en" as const,
      primaryEntries: [],
      relatedEntries: [],
    };
    const { container } = render(
      <PostsIndexSurface
        model={{ ...model, language: "en", areas: [area], activeArea: area }}
        tree={{
          posts: [
            {
              name: "Security",
              slug: "security",
              type: "folder",
              urlPath: area.href,
              lang: "en",
            },
          ],
        }}
      />,
    );
    for (const selector of [
      '[data-posts-index-hierarchy="desktop"]',
      "[data-posts-inline-hierarchy]",
    ]) {
      const element = container.querySelector<HTMLElement>(selector);
      if (!element) throw new Error(`Missing ${selector} navigation`);
      const nav = within(element);
      const link = nav.getByRole("link", { name: /Security/ });
      expect(link).toHaveAttribute("aria-current", "page");
      expect(link.className).toContain("underline");
    }
  });

  it("marks only authored metadata values with their source language", () => {
    const { container } = render(
      <PostsIndexSurface
        model={{
          ...model,
          language: "en",
          entries: [{ ...entry, sourceLocale: "ko" }],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
        tree={{ posts: [] }}
      />,
    );
    const metadata = container.querySelector<HTMLElement>(
      "[data-posts-index-metadata]",
    );
    if (!metadata) throw new Error("Missing post metadata");
    expect(within(metadata).getByText("운영체제")).toHaveAttribute(
      "lang",
      "ko",
    );
    expect(within(metadata).getByText("시스템 설계 노트")).toHaveAttribute(
      "lang",
      "ko",
    );
    expect(metadata).toHaveTextContent("Subject:");
    expect(metadata).toHaveTextContent("Series:");
    expect(metadata).not.toHaveAttribute("lang", "ko");
  });

  it("offers localized tag and search recovery routes when the catalogue is empty", () => {
    const { container, unmount } = render(
      <PostsIndexSurface model={model} tree={{ posts: hierarchyTree() }} />,
    );
    const koreanEmptyState = within(
      container.querySelector("[data-index-empty]")!,
    );

    expect(
      koreanEmptyState.getByRole("link", { name: "태그" }),
    ).toHaveAttribute("href", "/tags/?scope=posts");
    expect(
      koreanEmptyState.getByRole("link", { name: "검색" }),
    ).toHaveAttribute("href", "/search/");

    unmount();

    const { container: englishContainer } = render(
      <PostsIndexSurface
        model={{
          ...model,
          language: "en",
          taxonomyLinks: [{ label: "Tags", href: "/en/tags/?scope=posts" }],
        }}
        tree={{ posts: [] }}
      />,
    );
    const englishEmptyState = within(
      englishContainer.querySelector("[data-index-empty]")!,
    );

    expect(
      englishEmptyState.getByRole("link", { name: "tags" }),
    ).toHaveAttribute("href", "/en/tags/?scope=posts");
    expect(
      englishEmptyState.getByRole("link", { name: "search" }),
    ).toHaveAttribute("href", "/en/search/");
  });

  it("places a localized inline hierarchy before metadata-rich catalogue rows", () => {
    const { container } = render(
      <PostsIndexSurface
        model={{
          ...model,
          entries: [entry],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
        tree={{ posts: hierarchyTree() }}
      />,
    );

    const disclosure = container.querySelector("[data-posts-inline-hierarchy]");
    const catalogue = container.querySelector("[data-posts-index-catalogue]");

    expect(disclosure?.tagName).toBe("DETAILS");
    expect(screen.getByText("기술 계층 열기")).toBeInTheDocument();
    expect(disclosure?.compareDocumentPosition(catalogue!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    const inlineHierarchy = within(disclosure as HTMLElement);
    expect(
      inlineHierarchy.getByRole("link", { name: "kernel-scheduling" })
        .className,
    ).toContain("hit-area-standard");
    expect(
      inlineHierarchy.getByRole("link", { name: "kernel-scheduling" })
        .className,
    ).toContain("justify-start");
    const metadata = container.querySelector<HTMLElement>(
      "[data-posts-index-metadata]",
    );
    if (!metadata) throw new Error("Missing post metadata");
    expect(metadata).toHaveTextContent("주제: 운영체제");
    expect(metadata).toHaveTextContent("시리즈: 시스템 설계 노트");
    expect(within(metadata).getByText("운영체제")).toBeInTheDocument();
    expect(within(metadata).getByText("시스템 설계 노트")).toBeInTheDocument();
    // A single-kind page withholds the mark column: a mark that reads the same
    // on every row costs a column and distinguishes nothing.
    expect(container.querySelector("[data-content-type-mark]")).toBeNull();
    expect(
      container.querySelector("[data-posts-index-catalogue] img"),
    ).toBeNull();
  });

  it("shows the type-mark column once the catalogue mixes content kinds", () => {
    const { container } = render(
      <PostsIndexSurface
        model={{
          ...model,
          entries: [
            entry,
            {
              ...entry,
              key: "ko::/posts/b/",
              title: "얕은 복사",
              href: "/posts/b/",
              contentKind: "reference",
            },
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 2 },
        }}
        tree={{ posts: hierarchyTree() }}
      />,
    );

    expect(
      container.querySelector('[data-content-type-mark="note"]'),
    ).toBeInTheDocument();
    expect(
      container.querySelector('[data-content-type-mark="reference"]'),
    ).toBeInTheDocument();
    // The mark is a navigation aid, never an image slot.
    expect(
      container.querySelector("[data-posts-index-catalogue] img"),
    ).toBeNull();
  });

  it("uses English hierarchy and metadata fallbacks without inventing empty fields", () => {
    const tagsOnlyEntry: CollectionEntry = {
      ...entry,
      key: "ko::/posts/fallback-metadata/",
      title: "Fallback metadata",
      href: "/posts/fallback-metadata/",
      description: undefined,
      date: undefined,
      categories: [],
      tags: ["fallback"],
      series: undefined,
    };
    const bareEntry: CollectionEntry = {
      ...entry,
      key: "ko::/posts/bare-entry/",
      title: "Bare entry",
      href: "/posts/bare-entry/",
      description: undefined,
      date: undefined,
      categories: [],
      tags: [],
      series: undefined,
    };

    const { container } = render(
      <PostsIndexSurface
        model={{
          ...model,
          language: "en",
          entries: [tagsOnlyEntry, bareEntry],
          taxonomyLinks: undefined,
          pagination: { page: 1, totalPages: 1, totalItems: 2 },
        }}
        tree={{ posts: [] }}
      />,
    );

    expect(screen.getByText("2 technical notes")).toBeInTheDocument();
    expect(screen.getByText("Open technical hierarchy")).toBeInTheDocument();
    expect(screen.getAllByText("No hierarchy yet.")).toHaveLength(2);
    expect(
      container.querySelector("[data-posts-index-metadata]"),
    ).toHaveTextContent("Subject: fallback");
    expect(screen.queryByText(/^Series:/)).toBeNull();
    expect(screen.queryByText("실행 큐와 우선순위를 살펴봅니다.")).toBeNull();
  });
});
