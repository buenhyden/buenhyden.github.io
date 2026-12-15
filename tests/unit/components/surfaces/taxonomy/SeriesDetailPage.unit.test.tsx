import { SeriesDetailSurface } from "@/components/surfaces/taxonomy/SeriesDetailSurface";
import { getAllSeries } from "@/lib/posts";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    baseURL: "https://example.test/",
    buildDrafts: false,
    params: {
      defaultLanguageCode: "ko",
      uiText: {
        seriesPage: {
          title: { default: "Series", ko: "시리즈", en: "Series" },
          posts: { default: "posts", ko: "개 글", en: "posts" },
        },
      },
    },
  }),
}));

vi.mock("@/lib/posts", () => ({
  getAllSeries: vi.fn().mockResolvedValue([
    {
      slug: "quiet-sequence",
      title: "Quiet sequence",
      postCount: 2,
      sections: ["blog"],
      coverImagePath: null,
      posts: [
        {
          urlPath: "/blog/first/",
          meta: {
            draft: false,
            title: "First note",
            description: "The opening note.",
            order: 1,
            date: "2026-07-01",
          },
        },
        {
          urlPath: "/blog/second/",
          meta: {
            draft: false,
            title: "Second note",
            description: "The next note.",
            order: 2,
            date: "2026-07-02",
          },
        },
      ],
    },
  ]),
}));

vi.mock("@/components/system/primitives/LocalizedDate", () => ({
  LocalizedDate: ({ value }: { value: unknown }) => (
    <time dateTime={String(value)}>{String(value)}</time>
  ),
}));

describe("SeriesDetailPage", () => {
  beforeEach(() => {
    vi.mocked(getAllSeries).mockClear();
  });

  it("renders the default Korean route as one ordered editorial sequence", async () => {
    const view = await SeriesDetailSurface({ slug: "quiet-sequence" });
    const { container } = render(view);
    const surface = container.querySelector('[data-surface="series-detail"]');

    expect(surface?.tagName).toBe("SECTION");
    expect(surface).toHaveAttribute("data-language", "ko");
    expect(surface).toHaveAttribute("aria-labelledby", "series-detail-title");
    expect(
      screen.getByRole("heading", { level: 1, name: "Quiet sequence" }),
    ).toHaveAttribute("id", "series-detail-title");
    expect(screen.getByText("시리즈")).toBeInTheDocument();
    expect(screen.getByText("2개 글")).toBeInTheDocument();
    expect(screen.getAllByText("발행")).toHaveLength(2);
    expect(container.querySelectorAll("[data-series-position]")).toHaveLength(
      2,
    );
    expect(container.querySelector("[data-series-position]")).toHaveTextContent(
      "01",
    );
    expect(container.querySelector("aside")).toBeNull();
    expect(container.querySelector(".notebook-chip")).toBeNull();
    expect(container.querySelector("[data-search-result]")).toBeNull();
    expect(getAllSeries).toHaveBeenCalledWith({
      lang: "ko",
    });
  });

  it("passes English locale through to the sequence inventory", async () => {
    const view = await SeriesDetailSurface({
      lang: "en",
      slug: "quiet-sequence",
    });
    const { container } = render(view);

    expect(
      container.querySelector('[data-surface="series-detail"]'),
    ).toHaveAttribute("data-language", "en");
    expect(screen.getByText("Series")).toBeInTheDocument();
    expect(screen.getByText("2 posts")).toBeInTheDocument();
    expect(screen.getAllByText("Published")).toHaveLength(2);
    expect(getAllSeries).toHaveBeenCalledWith({
      lang: "en",
    });
  });

  it("explains a missing English series and offers the series index", async () => {
    vi.mocked(getAllSeries).mockResolvedValueOnce([]);

    const view = await SeriesDetailSurface({
      lang: "en",
      slug: "missing-series",
    });
    render(view);

    expect(
      screen.getByRole("heading", { name: "Series not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("This series may have moved or no longer be published."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "View all series" }),
    ).toHaveAttribute("href", "/en/series/");
  });
});
