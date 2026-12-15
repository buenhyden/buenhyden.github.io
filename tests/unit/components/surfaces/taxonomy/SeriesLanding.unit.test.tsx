import { SeriesLanding } from "@/components/surfaces/taxonomy/SeriesLanding";
import { getAllContentPosts, getAllSeries } from "@/lib/posts";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/config/site-config-loader", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/config/site-config-loader")>();
  const fixture = actual.loadSiteConfig({ env: "test" });
  fixture.params.uiText.seriesPage.seriesCount = {
    default: "configured sequences",
    ko: "이어쓰기 묶음",
    en: "curated sequences",
  };
  return { loadSiteConfig: () => fixture };
});

vi.mock("@/lib/posts", () => ({
  getAllSeries: vi.fn(async () => [
    {
      slug: "systems",
      title: "Systems",
      postCount: 2,
      sections: ["posts"],
      posts: [],
      coverImagePath: null,
    },
    {
      slug: "essays",
      title: "Essays",
      postCount: 3,
      sections: ["blog"],
      posts: [],
      coverImagePath: null,
    },
  ]),
  getAllContentPosts: vi.fn(async () => []),
}));

vi.mock("@/components/features/taxonomy/ScopedSeriesExplorer", () => ({
  ScopedSeriesExplorer: () => null,
}));

beforeEach(() => vi.clearAllMocks());

describe("SeriesLanding count copy", () => {
  it.each([
    ["ko", "2개 이어쓰기 묶음", "한 흐름으로 이어지는 글을 읽습니다"],
    ["en", "2 curated sequences", "Read related posts in sequence"],
  ])(
    "uses the configured %s series-count label and its existing count separator",
    async (lang, count, title) => {
      const { container } = render(await SeriesLanding({ lang }));
      expect(
        container.querySelector("[data-classification-count]"),
      ).toHaveTextContent(count);
      expect(
        screen.getByRole("heading", { level: 1, name: title }),
      ).toBeVisible();
      expect(getAllSeries).toHaveBeenCalledWith({ lang });
      expect(getAllContentPosts).toHaveBeenCalledWith({ lang });
    },
  );
});
