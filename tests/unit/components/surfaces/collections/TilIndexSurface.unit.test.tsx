import {
  groupTilEntries,
  sortTilEntries,
  TilIndexSurface,
} from "@/components/surfaces/collections/TilIndexSurface";
import type {
  CollectionEntry,
  CollectionSurfaceModel,
} from "@/components/surfaces/collections/CollectionSurface.types";
import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("@/components/layout/Breadcrumb", () => ({
  Breadcrumb: () => <nav aria-label="Breadcrumb" />,
}));

const entry = ({
  title,
  date,
  tags = ["search"],
  categories = ["learning"],
  content = "",
}: {
  title: string;
  date?: unknown;
  tags?: string[];
  categories?: string[];
  content?: string;
}) =>
  (() => {
    const href = `/til/${title.toLowerCase().replace(/\s+/g, "-")}/`;
    const raw =
      date instanceof Date
        ? Number.isNaN(date.getTime())
          ? undefined
          : date.toISOString()
        : date;
    const match =
      typeof raw === "string" && raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
    const normalizedDate = match
      ? `${match[1]}-${match[2]}-${match[3]}`
      : undefined;
    const timestamp = normalizedDate
      ? Date.parse(`${normalizedDate}T00:00:00Z`)
      : Number.NaN;
    const isValidDate =
      Boolean(normalizedDate) &&
      !Number.isNaN(timestamp) &&
      new Date(timestamp).toISOString().slice(0, 10) === normalizedDate;

    return {
      key: `en::${href}`,
      title,
      href,
      date: isValidDate ? normalizedDate : undefined,
      tags,
      categories,
      content,
      section: "til" as const,
    } satisfies CollectionEntry;
  })();

const model: CollectionSurfaceModel = {
  kind: "til",
  language: "en",
  title: "TIL",
  description: "Learning notes",
  entries: [],
  representative: null,
  taxonomyLinks: [
    { label: "Categories", href: "/categories/?scope=til" },
    { label: "Tags", href: "/tags/?scope=til" },
    { label: "Series", href: "/series/?scope=til" },
  ],
  breadcrumbItems: [{ label: "TIL", href: "/til/", active: true }],
  pagination: { page: 1, totalPages: 1, totalItems: 0 },
};

describe("TilIndexSurface", () => {
  it.each([
    ["ko", "ko"],
    ["en", "en"],
    ["en", "ko"],
  ] as const)(
    "renders all authored TIL prose on the %s index with %s source language",
    (language, sourceLocale) => {
      const landingBody = {
        sourceLocale,
        html: '<p>Authored TIL introduction.</p><h2 id="til-index-title-1">Learning method</h2><p>Every learning paragraph remains visible.</p><p>Evidence and provenance are retained.</p>',
      };
      const props = {
        model: {
          ...model,
          language,
          entries: [
            entry({ title: "Existing ledger note", date: "2026-07-26" }),
          ],
        },
        landingBody,
      };
      const host = document.createElement("main");
      host.innerHTML = renderToStaticMarkup(<TilIndexSurface {...props} />);
      for (const paragraph of [
        "Authored TIL introduction.",
        "Every learning paragraph remains visible.",
        "Evidence and provenance are retained.",
      ])
        expect.soft(host.textContent).toContain(paragraph);
      expect
        .soft(
          host.querySelector("[data-til-landing-body]")?.getAttribute("lang"),
        )
        .toBe(sourceLocale);
      expect(host.querySelectorAll("h1")).toHaveLength(1);
      expect(host.querySelectorAll("#til-index-title")).toHaveLength(1);
      expect(host.querySelectorAll("[data-til-index-row]")).toHaveLength(1);
      expect(host.querySelector("[data-til-index-row]")?.textContent).toContain(
        "Existing ledger note",
      );
      expect(host.querySelector("[data-post-card]")).toBeNull();

      const paged = {
        ...props,
        model: {
          ...props.model,
          pagination: { page: 2, totalPages: 2, totalItems: 2 },
        },
      };
      expect(
        renderToStaticMarkup(<TilIndexSurface {...paged} />),
      ).not.toContain("Authored TIL introduction.");
    },
  );

  it("selects the representative in rendered ledger order", () => {
    const older = entry({ title: "Older note", date: "2025-12-31" });
    const newer = entry({ title: "Newer note", date: "2026-07-26" });
    const { container } = render(
      <TilIndexSurface
        model={{
          ...model,
          // Insertion order is oldest-first; the ledger renders newest-first,
          // so the representative must follow the rendered order, not this one.
          entries: [older, newer],
          representative: {
            entryKey: newer.key,
            thumbnail: resolveThumbnail({
              sourceIdentity: null,
              locale: "ko",
              form: "note",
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
          pagination: { page: 1, totalPages: 1, totalItems: 2 },
        }}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(1);
    expect(
      container.querySelector("[data-til-representative]"),
    ).toHaveAttribute("data-til-representative", newer.key);
    // Asserted before the media check, so that check cannot pass merely
    // because no ledger row was rendered.
    expect(container.querySelectorAll("[data-til-index-row]")).toHaveLength(2);
    expect(container.querySelectorAll("[data-til-index-row] img")).toHaveLength(
      0,
    );
  });

  it("stays a text-only ledger when no entry resolves", () => {
    const { container } = render(
      <TilIndexSurface
        model={{
          ...model,
          entries: [entry({ title: "Only note", date: "2026-07-26" })],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );

    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(container.querySelector("[data-thumbnail-slot]")).toBeNull();
  });

  it("does not repeat the root index title in breadcrumb chrome", () => {
    render(<TilIndexSurface model={model} />);

    expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();
  });

  it("sorts dated entries newest-first and keeps undated entries in deterministic order", () => {
    const undatedZulu = entry({ title: "Zulu undated" });
    const older = entry({ title: "Older", date: "2025-12-31" });
    const newest = entry({
      title: "Newest",
      date: new Date("2026-07-26T10:00:00Z"),
    });
    const undatedAlpha = entry({ title: "Alpha undated", date: "not-a-date" });

    expect(
      sortTilEntries([undatedZulu, older, newest, undatedAlpha]).map(
        (post) => post.title,
      ),
    ).toEqual(["Newest", "Older", "Alpha undated", "Zulu undated"]);

    const groups = groupTilEntries([undatedZulu, older, newest, undatedAlpha]);
    expect(groups.dated.map(([label]) => label)).toEqual([
      "2026 · 07",
      "2025 · 12",
    ]);
    expect(groups.undated.map((post) => post.title)).toEqual([
      "Alpha undated",
      "Zulu undated",
    ]);
  });

  it("handles invalid dates and uses URL order when titles are equal", () => {
    const invalidDateObject = entry({
      title: "Invalid date object",
      date: new Date(Number.NaN),
    });
    const invalidCalendarDate = entry({
      title: "Invalid calendar date",
      date: "2026-99-99",
    });
    const sameTitleLater = {
      ...entry({ title: "Same title" }),
      href: "/til/z-same-title/",
    };
    const sameTitleEarlier = {
      ...entry({ title: "Same title" }),
      href: "/til/a-same-title/",
    };

    const sorted = sortTilEntries([
      sameTitleLater,
      invalidDateObject,
      sameTitleEarlier,
      invalidCalendarDate,
    ]);

    expect(sorted.map((post) => post.href)).toEqual([
      "/til/invalid-calendar-date/",
      "/til/invalid-date-object/",
      "/til/a-same-title/",
      "/til/z-same-title/",
    ]);
    expect(groupTilEntries(sorted).dated).toHaveLength(0);
  });

  it("treats calendar dates that roll into another month as undated", () => {
    const invalidLeapDay = entry({
      title: "Invalid leap day",
      date: "2026-02-29",
    });
    const invalidMonthEnd = entry({
      title: "Invalid month end",
      date: "2026-04-31",
    });
    const validLeapDay = entry({
      title: "Valid leap day",
      date: "2024-02-29",
    });

    const groups = groupTilEntries([
      invalidLeapDay,
      invalidMonthEnd,
      validLeapDay,
    ]);

    expect(
      groups.dated.map(([label, posts]) => [
        label,
        posts.map((post) => post.title),
      ]),
    ).toEqual([["2024 · 02", ["Valid leap day"]]]);
    expect(groups.undated.map((post) => post.title)).toEqual([
      "Invalid leap day",
      "Invalid month end",
    ]);
  });

  it("keeps chronology, an explicit undated group, and non-date re-entry together", () => {
    const { container } = render(
      <TilIndexSurface
        model={{
          ...model,
          entries: [
            entry({
              title: "Dated",
              date: "2026-07-26",
              content: "```ts\nconst learned = true;\n```",
            }),
            entry({
              title: "Undated",
              tags: [],
              categories: [],
            }),
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 2 },
        }}
      />,
    );

    expect(container.querySelector('[data-surface="til-index"]')).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "2026 · 07" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Undated" }),
    ).toBeInTheDocument();
    expect(screen.getByText("const learned = true;")).toBeInTheDocument();

    const reentry = screen.getByRole("navigation", { name: "Browse TIL" });
    for (const [name, href] of [
      ["Categories", "/categories/?scope=til"],
      ["Tags", "/tags/?scope=til"],
      ["Series", "/series/?scope=til"],
      ["Search", "/en/search/"],
    ]) {
      expect(within(reentry).getByRole("link", { name })).toHaveAttribute(
        "href",
        href,
      );
      expect(within(reentry).getByRole("link", { name })).toHaveClass(
        "hit-area-standard",
      );
    }

    expect(screen.getByRole("link", { name: "learning" })).toHaveAttribute(
      "href",
      "/en/categories/learning/?scope=til",
    );
    expect(screen.getByRole("link", { name: "search" })).toHaveAttribute(
      "href",
      "/en/tags/search/?scope=til",
    );
  });

  it("keeps row taxonomy to one subject and three cross-cutting tags", () => {
    render(
      <TilIndexSurface
        model={{
          ...model,
          entries: [
            entry({
              title: "Dense taxonomy",
              categories: ["primary-subject", "secondary-subject"],
              tags: ["first", "second", "third", "fourth", "fifth"],
            }),
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );

    const taxonomy = screen.getByRole("navigation", {
      name: "Topics for Dense taxonomy",
    });
    expect(
      within(taxonomy)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["primary-subject", "first", "second", "third"]);
    expect(
      within(taxonomy).queryByRole("link", { name: "secondary-subject" }),
    ).toBeNull();
    expect(within(taxonomy).queryByRole("link", { name: "fourth" })).toBeNull();
  });

  it("renders taxonomy terms as text when no published destination exists", () => {
    const { container } = render(
      <TilIndexSurface
        model={{
          ...model,
          entries: [
            entry({
              title: "Unlinked singleton",
              categories: [],
              tags: ["one-off-term"],
            }),
          ],
          taxonomyDestinations: {
            categories: [],
            tags: [],
          },
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );

    expect(screen.getByText("one-off-term").closest("a")).toBeNull();
    expect(
      container.querySelector("[data-til-index-row] .flex.flex-wrap"),
    ).toHaveClass("items-center");
  });

  it("skips fenced-document separators when choosing a useful code preview", () => {
    const { container } = render(
      <TilIndexSurface
        model={{
          ...model,
          entries: [
            entry({
              title: "YAML note",
              date: "2026-07-26",
              content: "```yaml\n---\ntype: permanent\nstatus: active\n```",
            }),
          ],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );

    expect(
      container.querySelector("[data-til-code-preview]"),
    ).toHaveTextContent("type: permanent");
    expect(
      container.querySelector("[data-til-code-preview]"),
    ).not.toHaveTextContent(/^---$/);
  });

  it("localizes re-entry and undated copy while keeping long row content wrap-safe", () => {
    const { container } = render(
      <TilIndexSurface
        model={{
          ...model,
          language: "ko",
          taxonomyLinks: [{ label: "태그", href: "/tags/?scope=til" }],
          entries: [
            entry({
              title:
                "한국어장문학습제목이작은화면에서도한글자열로무너지지않고읽기좋게줄바꿈되어야합니다",
            }),
          ],
          pagination: {
            page: 2,
            totalPages: 3,
            totalItems: 21,
            previousHref: "/til/",
            nextHref: "/til/page/3/",
          },
        }}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "날짜 없음" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "검색" })).toHaveAttribute(
      "href",
      "/search/",
    );
    expect(container.querySelector("[data-til-index-title]")).toHaveClass(
      "[overflow-wrap:anywhere]",
    );
    expect(container.querySelector("[data-til-index-row]")).toHaveClass(
      "min-w-0",
    );
    expect(
      screen.getByRole("navigation", { name: "페이지 이동" }),
    ).toBeInTheDocument();
  });

  it("renders a ledger empty state without cards, metrics, or article TOC", () => {
    const { container } = render(<TilIndexSurface model={model} />);

    expect(container.querySelector("[data-index-empty]")).toBeTruthy();
    expect(container.querySelector("[data-post-card]")).toBeNull();
    expect(container.querySelector("[data-metric]")).toBeNull();
    expect(
      screen.queryByRole("navigation", { name: "Table of Contents" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 2, name: "Undated" }),
    ).toBeNull();
  });

  it("puts localized taxonomy and search recovery routes inside the empty state", () => {
    const { container, rerender } = render(
      <TilIndexSurface
        model={{
          ...model,
          language: "ko",
          taxonomyLinks: [
            { label: "카테고리", href: "/categories/?scope=til" },
          ],
        }}
      />,
    );
    const koreanEmptyState = within(
      container.querySelector("[data-index-empty]")!,
    );

    expect(
      koreanEmptyState.getByRole("link", { name: "카테고리" }),
    ).toHaveAttribute("href", "/categories/?scope=til");
    expect(
      koreanEmptyState.getByRole("link", { name: "검색" }),
    ).toHaveAttribute("href", "/search/");

    rerender(
      <TilIndexSurface
        model={{
          ...model,
          taxonomyLinks: [
            { label: "Categories", href: "/en/categories/?scope=til" },
          ],
        }}
      />,
    );
    const englishEmptyState = within(
      container.querySelector("[data-index-empty]")!,
    );

    expect(
      englishEmptyState.getByRole("link", { name: "categories" }),
    ).toHaveAttribute("href", "/en/categories/?scope=til");
    expect(
      englishEmptyState.getByRole("link", { name: "Search" }),
    ).toHaveAttribute("href", "/en/search/");
  });

  it("renders dated-only rows without empty taxonomy or code previews", () => {
    const datedOnly = entry({
      title: "Dated only",
      date: "2026-07-28",
      tags: [],
      categories: [],
      content: "```ts\n```\nThis is prose, not a code preview.",
    });
    const { container, rerender } = render(
      <TilIndexSurface
        model={{
          ...model,
          taxonomyLinks: undefined,
          entries: [datedOnly],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );

    expect(container.querySelector("[data-til-undated-group]")).toBeNull();
    expect(screen.queryByText("No undated entries.")).toBeNull();
    expect(screen.queryByRole("navigation", { name: /Topics for/ })).toBeNull();
    expect(screen.queryByText("This is prose, not a code preview.")).toBeNull();
    expect(container.querySelector("[data-til-code-preview]")).toBeNull();

    rerender(
      <TilIndexSurface
        model={{
          ...model,
          language: "ko",
          taxonomyLinks: undefined,
          entries: [datedOnly],
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );
    expect(container.querySelector("[data-til-undated-group]")).toBeNull();
    expect(screen.queryByText("날짜 없는 항목이 없습니다.")).toBeNull();
  });
});

describe("TilIndexSurface namespaced taxonomy links", () => {
  it("uses category and tag destinations for structural api and search terms", () => {
    render(
      <TilIndexSurface
        model={{
          ...model,
          entries: [
            entry({
              title: "Namespaced",
              categories: ["api"],
              tags: ["search"],
            }),
          ],
          taxonomyDestinations: { categories: ["api"], tags: ["search"] },
          pagination: { page: 1, totalPages: 1, totalItems: 1 },
        }}
      />,
    );
    expect(screen.getByRole("link", { name: "api" })).toHaveAttribute(
      "href",
      "/en/categories/api/?scope=til",
    );
    expect(screen.getByRole("link", { name: "search" })).toHaveAttribute(
      "href",
      "/en/tags/search/?scope=til",
    );
  });
});
