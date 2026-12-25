// @vitest-environment happy-dom
import fs from "node:fs";
import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArchiveHubView } from "@/components/ArchiveHubView";
import { koDictionary } from "@/i18n/ko";
import type { LoadedEntry, LoadedSeries } from "@/lib/content-loader";
import { getTopicFilters } from "@/lib/site-data";
import { facetProblem } from "../../scripts/validate/validate-config-contracts.mjs";

const entry = (slug: string, rest: Partial<LoadedEntry>) => ({
  slug,
  title: slug,
  description: "소개",
  date: "2026-12-24",
  tags: [],
  rendered: { readingMinutes: 5 },
  ...rest,
});
const entries = [
  entry("web", { topic: "tech", techDomain: "web", tags: ["css", "설계"] }),
  entry("mcp-1", { topic: "tech", techDomain: "mcp", tags: ["설계"] }),
  entry("mcp-2", { topic: "tech", techDomain: "mcp" }),
  entry("plain", { topic: "tech" }),
  entry("trip", { topic: "travel", facet: "제주", tags: ["바다"] }),
] as unknown as LoadedEntry[];
const series = [
  { slug: "s", title: "MCP 연재", topic: "tech", entries: ["mcp-1", "mcp-2"] },
  { slug: "t", title: "한 편뿐", topic: "travel", entries: ["trip", "draft"] },
] as unknown as LoadedSeries[];

const open = (search: string) => {
  window.history.replaceState(null, "", `/ko/archive/${search}`);
  render(
    <ArchiveHubView
      locale="ko"
      dict={koDictionary}
      manifest={{}}
      entries={entries}
      series={series}
      topicFilters={getTopicFilters("ko")}
    />,
  );
};
const titles = () =>
  screen.queryAllByRole("heading", { level: 2 }).map((el) => el.textContent);
const count = () => screen.getByRole("status").textContent;

describe("the archive", () => {
  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn());
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    window.history.replaceState(null, "", "/");
  });

  it("opens the entries for no view and for an unknown one", () => {
    for (const search of ["", "?tab=nothing", "?topic=nothing&facet=x"]) {
      open(search);
      expect(titles()).toHaveLength(5);
      cleanup();
    }
  });

  it("keeps the view in the address and lists every part of a series", () => {
    open("");
    fireEvent.click(screen.getByRole("radio", { name: "연재" }));
    expect(window.location.search).toBe("?tab=series");
    expect(titles()).toEqual(["MCP 연재"]);
    expect(count()).toBe("1 개의 연재");
    for (const slug of ["mcp-1", "mcp-2"])
      expect(screen.getByRole("link", { name: new RegExp(slug) })).toBeTruthy();
  });

  it("links each tag to its entries and lets the reader take the tag away", () => {
    open("?tab=tags");
    expect(count()).toBe("3 개의 태그");
    const link = screen.getByRole("link", { name: /설계/ });
    expect(link.getAttribute("href")).toBe(
      `/ko/archive/?tag=${encodeURIComponent("설계")}`,
    );
    cleanup();
    open(`?tag=${encodeURIComponent("설계")}`);
    expect(titles()).toEqual(["web", "mcp-1"]);
    fireEvent.click(screen.getByRole("button", { name: /#설계/ }));
    expect(window.location.search).toBe("");
    expect(titles()).toHaveLength(5);
    expect(document.activeElement).toBe(screen.getByRole("status"));
  });

  it("changes the row of topics for the filter of the chosen topic", () => {
    open("");
    fireEvent.click(screen.getByRole("button", { name: /^기술/ }));
    expect(document.activeElement).toBe(screen.getByRole("status"));
    expect(screen.queryByRole("button", { name: /^여행/ })).toBeNull();
    expect(
      screen.getByRole("link", { name: "전체 기록으로" }).getAttribute("href"),
    ).toMatch(/^\/ko\/archive\/?$/);
    // The order of the taxonomy, without the values that no entry has.
    expect(
      screen
        .getAllByRole("button", { name: /^(MCP|웹|AI|인프라)/ })
        .map((el) => el.textContent),
    ).toEqual([expect.stringMatching(/^MCP/), expect.stringMatching(/^웹/)]);
    fireEvent.click(screen.getByRole("button", { name: /^MCP/ }));
    expect(window.location.search).toBe("?topic=tech&facet=mcp");
    expect(titles()).toEqual(["mcp-1", "mcp-2"]);
  });

  it("shows the whole topic for a value of another topic", () => {
    open("?topic=tech&facet=spring");
    expect(titles()).toHaveLength(4);
  });

  it("filters travel by the regions its entries name", () => {
    open("?topic=travel");
    fireEvent.click(screen.getByRole("button", { name: /^제주/ }));
    expect(new URLSearchParams(window.location.search).get("facet")).toBe(
      "제주",
    );
    expect(titles()).toEqual(["trip"]);
  });

  it("moves the focus to the count after a reset", () => {
    open("?q=zzz&topic=tech");
    expect(count()).toBe("0 편의 기록");
    fireEvent.click(screen.getByRole("button", { name: "필터 초기화" }));
    expect(count()).toBe("5 편의 기록");
    expect(document.activeElement).toBe(screen.getByRole("status"));
  });

  it("says so when a topic has no series", () => {
    open("?tab=series&topic=travel");
    expect(titles()).toEqual([koDictionary.archive.emptyTitle]);
  });
});

describe("the facet of an entry", () => {
  const taxonomy = JSON.parse(
    fs.readFileSync("config/taxonomy/topics-and-facets.json", "utf8"),
  );
  it("has to be a value of its topic", () => {
    const problem = (topic: string, facet?: string) =>
      facetProblem({ topic, facet }, taxonomy);
    expect(problem("daily", "spring")).toBeNull();
    expect(problem("daily")).toBeNull();
    expect(problem("travel", "제주")).toBeNull();
    expect(problem("daily", "book")).toContain("dailySeasons");
    expect(problem("tech", "web")).toContain("techDomain");
  });
});
