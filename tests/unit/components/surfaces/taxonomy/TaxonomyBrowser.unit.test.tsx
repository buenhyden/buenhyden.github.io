import { SeriesBrowser } from "@/components/SeriesBrowser";
import { TaxonomyBrowser } from "@/components/TaxonomyBrowser";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const languageState = { language: "en", defaultLanguage: "en" };

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => languageState,
}));

const localized = (value: string) => ({
  default: value,
  ko: value,
  en: value,
});

const sortText = {
  label: localized("Sort"),
  updatedDesc: localized("Latest"),
  countDesc: localized("Count"),
  nameAsc: localized("Name"),
};

const seriesText = {
  emptyTitle: localized("No series yet"),
  emptyDescription: localized("There are no published series."),
  sortLabel: localized("Sort"),
  sortTitle: localized("Title"),
  sortPosts: localized("Posts"),
  defaultDescription: localized("Series"),
  open: localized("Open"),
};

beforeEach(() => {
  languageState.language = "en";
  languageState.defaultLanguage = "en";
});

describe("taxonomy browser hardening", () => {
  it("limits only rail samples while preserving full results, counts and selection under a Korean filter", () => {
    languageState.language = "ko";
    languageState.defaultLanguage = "en";
    const onSelect = vi.fn();
    const items = [
      {
        name: "시스템",
        slug: "systems",
        count: 3,
        representativePost: null,
        taxonomyCoverPath: null,
      },
      {
        name: "설계",
        slug: "design",
        count: 2,
        representativePost: null,
        taxonomyCoverPath: null,
      },
      {
        name: "기록",
        slug: "writing",
        count: 1,
        representativePost: null,
        taxonomyCoverPath: null,
      },
    ];
    const { container } = render(
      <TaxonomyBrowser
        items={items}
        type="tags"
        sortText={sortText as never}
        sampleSize={1}
        railMode="inline"
        onSelect={onSelect}
      />,
    );
    const rail = screen.getByRole("search", { name: "태그" });
    expect(within(rail).getAllByRole("link")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent(
      "3개의 태그를 표시합니다.",
    );
    expect(screen.getByText("3")).toHaveAttribute("aria-label", "3개 항목");
    const filter = screen.getByRole("searchbox", { name: "태그 필터" });
    fireEvent.change(filter, { target: { value: "설계" } });
    const sample = within(rail).getByRole("link", { name: "설계" });
    expect(sample).toHaveAttribute("href", "/ko/tags/design/");
    sample.focus();
    expect(sample).toHaveFocus();
    fireEvent.click(sample);
    expect(onSelect).toHaveBeenCalledWith(items[1]);
    expect(filter).toHaveValue("설계");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      '"설계"와 일치하는 태그 1개를 표시합니다.',
    );
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });

  it("does not turn whitespace into an empty result and offers a localized reset for a real miss", () => {
    render(
      <TaxonomyBrowser
        items={[
          {
            name: "Systems",
            slug: "systems",
            count: 3,
            representativePost: null,
            taxonomyCoverPath: null,
          },
        ]}
        type="tags"
        sortText={sortText as never}
      />,
    );

    const filter = screen.getByRole("searchbox", { name: "Filter tags" });
    fireEvent.change(filter, { target: { value: "   " } });
    expect(screen.getByRole("heading", { name: "Systems" })).toBeVisible();

    fireEvent.change(filter, { target: { value: "missing" } });
    const reset = screen.getByRole("button", { name: "Clear filter" });
    expect(reset).toHaveClass("min-h-11");
    fireEvent.click(reset);

    expect(filter).toHaveValue("");
    expect(screen.getByRole("heading", { name: "Systems" })).toBeVisible();
  });

  it("allows an unbroken taxonomy term to wrap inside its result row", () => {
    const longName = "SYSTEMS_WITHOUT_BREAKS_".repeat(12);
    render(
      <TaxonomyBrowser
        items={[
          {
            name: longName,
            slug: "long-term",
            count: 1,
            representativePost: null,
            taxonomyCoverPath: null,
          },
        ]}
        type="categories"
        sortText={sortText as never}
      />,
    );

    expect(screen.getByRole("heading", { name: longName })).toHaveClass(
      "[overflow-wrap:anywhere]",
    );
  });

  it("announces filtered result changes and associates the status with the field", () => {
    render(
      <TaxonomyBrowser
        items={[
          {
            name: "Systems",
            slug: "systems",
            count: 3,
            representativePost: null,
            taxonomyCoverPath: null,
          },
          {
            name: "Design",
            slug: "design",
            count: 2,
            representativePost: null,
            taxonomyCoverPath: null,
          },
        ]}
        type="tags"
        sortText={sortText as never}
      />,
    );

    const filter = screen.getByRole("searchbox", { name: "Filter tags" });
    const status = screen.getByRole("status");

    expect(status).toHaveTextContent("2 tags shown.");
    expect(filter).toHaveAttribute("aria-describedby", status.id);

    fireEvent.change(filter, { target: { value: "system" } });
    expect(status).toHaveTextContent('1 tag matches "system".');
  });

  it("formats large counts and contains invalid count values", () => {
    render(
      <TaxonomyBrowser
        items={[
          {
            name: "Large archive",
            slug: "large-archive",
            count: 1_234_567,
            representativePost: null,
            taxonomyCoverPath: null,
          },
          {
            name: "Invalid archive",
            slug: "invalid-archive",
            count: Number.POSITIVE_INFINITY,
            representativePost: null,
            taxonomyCoverPath: null,
          },
        ]}
        type="categories"
        sortText={sortText as never}
      />,
    );

    expect(screen.getByText("1,234,567")).toHaveAttribute(
      "aria-label",
      "1,234,567 entries",
    );
    expect(screen.getByText("0")).toHaveAttribute("aria-label", "0 entries");
    expect(screen.queryByText("Infinity")).toBeNull();
  });

  it("keeps each taxonomy result to identifying bibliography instead of repeated action copy", () => {
    render(
      <TaxonomyBrowser
        items={[
          {
            name: "Systems",
            slug: "systems",
            count: 3,
            updated: "2026-07-31",
            representativePost: null,
            taxonomyCoverPath: null,
          },
        ]}
        type="categories"
        sortText={sortText as never}
      />,
    );

    expect(screen.getByRole("heading", { name: "Systems" })).toBeVisible();
    expect(screen.getByText("3")).toBeVisible();
    expect(screen.getByText("2026-07-31")).toBeVisible();
    expect(screen.queryByText("Browse posts in this category")).toBeNull();
  });

  it("turns a genuinely empty taxonomy into one useful recovery path", () => {
    render(
      <TaxonomyBrowser items={[]} type="tags" sortText={sortText as never} />,
    );

    const recoveryLink = screen.getByRole("link", {
      name: "Search all writing",
    });
    expect(recoveryLink).toHaveAttribute("href", "/search/");
    expect(
      recoveryLink.closest('[data-recovery-state="empty"]'),
    ).toHaveTextContent("No tags are available yet.");
    expect(screen.queryByRole("button", { name: "Clear filter" })).toBeNull();
  });

  it("keeps series rows to title, section, and count without repeating the page action", () => {
    render(
      <SeriesBrowser
        series={[
          {
            slug: "systems-sequence",
            title: "Systems sequence",
            postCount: 4,
            sections: ["posts"],
            firstEntryKey: null,
            cover: null,
          },
        ]}
        text={seriesText as never}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Systems sequence" }),
    ).toBeVisible();
    expect(screen.getByText("posts")).toBeVisible();
    expect(screen.getByText("4")).toBeVisible();
    expect(screen.queryByText("Open")).toBeNull();
  });

  it("gives an empty series archive a localized route back into discovery", () => {
    languageState.language = "ko";
    languageState.defaultLanguage = "ko";

    render(<SeriesBrowser series={[]} text={seriesText as never} />);

    expect(screen.getByRole("link", { name: "전체 글 검색" })).toHaveAttribute(
      "href",
      "/search/",
    );
    expect(
      screen.getByText("There are no published series.").closest("div"),
    ).toHaveAttribute("data-recovery-state", "empty");
  });

  it("formats and labels large series counts without exposing invalid values", () => {
    render(
      <SeriesBrowser
        series={[
          {
            slug: "large-series",
            title: "Large series",
            postCount: 1_234_567,
            sections: ["posts"],
            firstEntryKey: null,
            cover: null,
          },
          {
            slug: "invalid-series",
            title: "Invalid series",
            postCount: Number.NaN,
            sections: ["posts"],
            firstEntryKey: null,
            cover: null,
          },
        ]}
        text={seriesText as never}
      />,
    );

    expect(screen.getByText("1,234,567")).toHaveAttribute(
      "aria-label",
      "1,234,567 posts",
    );
    expect(screen.getByText("0")).toHaveAttribute("aria-label", "0 posts");
    expect(screen.queryByText("NaN")).toBeNull();
  });
});
