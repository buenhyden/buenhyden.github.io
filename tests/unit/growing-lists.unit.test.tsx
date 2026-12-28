// @vitest-environment happy-dom
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArchiveHubView } from "@/components/ArchiveHubView";
import { koDictionary } from "@/i18n/ko";
import type { LoadedEntry } from "@/lib/content-loader";
import { pageOf } from "@/lib/paging";
import { publishedParts, seriesOfEntry } from "@/lib/series";

const entries = Array.from({ length: 30 }, (_, i) => ({
  slug: `post-${i + 1}`,
  title: `글 ${i + 1}`,
  description: "소개",
  date: "2026-12-24",
  topic: i < 14 ? "tech" : "travel",
  tags: ["tag"],
  rendered: { readingMinutes: 5 },
})) as unknown as LoadedEntry[];

describe("pageOf", () => {
  it("gives the nearest page for a number out of range or no number", () => {
    const pages = [0, -3, 1, 2.9, 3, 99, Number.NaN].map(
      (page) => pageOf(entries, page, 12).page,
    );
    expect(pages).toEqual([1, 1, 1, 2, 3, 3, 1]);
    expect(pageOf(entries, 3, 12).items.map((e) => e.slug)).toEqual(
      entries.slice(24).map((e) => e.slug),
    );
    expect(pageOf([], 4, 12)).toEqual({ page: 1, totalPages: 1, items: [] });
  });
});

describe("the archive with 30 posts", () => {
  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn());
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });
  const open = (search: string) => {
    window.history.replaceState(null, "", `/ko/archive/${search}`);
    render(
      <ArchiveHubView
        locale="ko"
        dict={koDictionary}
        manifest={{}}
        entries={entries}
        series={[]}
        topicFilters={{}}
      />,
    );
  };
  const cards = () =>
    screen.getAllByRole("heading", { level: 2 }).map((el) => el.textContent);
  const pages = () =>
    screen.queryByRole("navigation", { name: "글 목록 페이지" });

  it("shows 9 posts, counts all of them and keeps the page in the address", () => {
    open("");
    expect(cards()).toHaveLength(9);
    expect(pages()).toBeTruthy();
    expect(screen.getByText("30 편의 기록")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(window.location.search).toBe("?page=2");
    expect(cards()[0]).toBe("글 10");
  });

  it("opens the nearest page of the address", () => {
    open("?page=99");
    expect(cards()).toHaveLength(3);
    cleanup();
    open("?page=abc");
    expect(cards()[0]).toBe("글 1");
  });

  it("goes back to the first page when a filter changes, not when the view does", () => {
    open("?page=2");
    fireEvent.click(screen.getByRole("radio", { name: "목록" }));
    expect(window.location.search).toContain("page=2");
    fireEvent.click(screen.getByRole("button", { name: /^기술/ }));
    expect(window.location.search).not.toContain("page");
    expect(screen.getByText("14 편의 기록")).toBeTruthy();
    expect(cards()).toHaveLength(9);
  });

  it("has no page navigation when one page is enough", () => {
    open("?q=글 30");
    expect(pages()).toBeNull();
  });

  describe("while a reader types", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.restoreAllMocks();
      vi.useRealTimers();
    });
    const field = () => screen.getByRole<HTMLInputElement>("searchbox");
    const type = (value: string) =>
      fireEvent.change(field(), { target: { value } });
    const wait = () => act(() => vi.advanceTimersByTime(1000));

    it("writes the address once, after a pause", () => {
      open("");
      const write = vi.spyOn(window.history, "replaceState");
      for (let length = 1; length <= 200; length++) type("글".repeat(length));
      expect(write).not.toHaveBeenCalled();
      type("글 30");
      wait();
      expect(write).toHaveBeenCalledTimes(1);
      expect(cards()).toEqual(["글 30"]);
    });

    it("keeps a filter that is pressed before the pause ends", () => {
      open("");
      type("글 1");
      fireEvent.click(screen.getByRole("button", { name: /^여행/ }));
      wait();
      const search = new URLSearchParams(window.location.search);
      expect([search.get("topic"), search.get("q")]).toEqual([
        "travel",
        "글 1",
      ]);
    });

    it("keeps the text `all`, which the address cannot hold, and the page", () => {
      open("?q=글");
      type("all");
      wait();
      expect(field().value).toBe("all");
      fireEvent.click(screen.getByRole("button", { name: "다음" }));
      wait();
      expect(window.location.search).toBe("?page=2");
      expect(field().value).toBe("all");
    });

    it("keeps the page when the text returns to the same query", () => {
      open("?q=글&page=2");
      type("글x");
      type("글");
      wait();
      expect(new URLSearchParams(window.location.search).get("page")).toBe("2");
    });
  });
});

describe("series", () => {
  const series = {
    title: "시리즈",
    entries: ["post-1", "draft", "post-3"],
  };
  it("counts only the published parts", () => {
    expect(publishedParts(series, entries).map((p) => p.slug)).toEqual([
      "post-1",
      "post-3",
    ]);
    expect(seriesOfEntry("post-3", [series], entries)?.parts).toHaveLength(2);
  });
  it("is left out when no other part is published", () => {
    const alone = { title: "시리즈", entries: ["post-1", "draft"] };
    expect(seriesOfEntry("post-1", [alone], entries)).toBeNull();
    expect(seriesOfEntry("post-2", [series], entries)).toBeNull();
  });
});
