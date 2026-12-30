// @vitest-environment happy-dom
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import React from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ArchiveHubView } from "@/components/ArchiveHubView";
import { enDictionary } from "@/i18n/en";
import { koDictionary } from "@/i18n/ko";
import type { LoadedEntry, LoadedSeries } from "@/lib/content-loader";
import { countText } from "@/lib/count-text";
import { getTopicFilters } from "@/lib/site-data";
import {
  facetProblem,
  validateConfigContracts,
} from "../../scripts/validate/validate-config-contracts.mjs";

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
    expect(count()).toBe("1개의 연재");
    for (const slug of ["mcp-1", "mcp-2"])
      expect(screen.getByRole("link", { name: new RegExp(slug) })).toBeTruthy();
  });

  it("links each tag to its entries and lets the reader take the tag away", () => {
    open("?tab=tags");
    expect(count()).toBe("3개의 태그");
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
    expect(count()).toBe("0편의 기록");
    fireEvent.click(screen.getByRole("button", { name: "필터 초기화" }));
    expect(count()).toBe("5편의 기록");
    expect(document.activeElement).toBe(screen.getByRole("status"));
  });

  it("says so when a topic has no series", () => {
    open("?tab=series&topic=travel");
    expect(titles()).toEqual([koDictionary.archive.emptyTitle]);
  });

  it("says that a topic has no entry yet, without a filter to reset", () => {
    const expectedTitle = koDictionary.archive.emptyTopicTitleTemplate.replace(
      "{topic}",
      koDictionary.topics.daily.label,
    );
    for (const search of ["?topic=daily", "?tab=series&topic=daily"]) {
      open(search);
      expect(titles()).toEqual([expectedTitle]);
      expect(screen.queryByRole("button", { name: "필터 초기화" })).toBeNull();
      // Nothing to choose, search or sort, but the count stays for the focus.
      expect(screen.queryByRole("searchbox")).toBeNull();
      expect(screen.queryAllByRole("radio")).toEqual([]);
      expect(screen.getByRole("status").className).toBe("sr-only");
      expect(
        screen
          .getByRole("link", { name: koDictionary.home.viewAllArchive })
          .getAttribute("href"),
      ).toMatch(/^\/ko\/archive\/?$/);
      expect(
        screen
          .getByRole("link", {
            name: new RegExp(`^${koDictionary.topics.tech.label}`),
          })
          .getAttribute("href"),
      ).toBe("/ko/archive/?topic=tech");
      expect(
        screen
          .getByRole("link", { name: koDictionary.archive.browseSeriesCta })
          .getAttribute("href"),
      ).toBe("/ko/archive/?tab=series");
      cleanup();
    }
  });

  it("leads to the series from every view but that one", async () => {
    // The box draws its content once it is near the screen.
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private seen: (entries: object[]) => void) {}
        observe() {
          this.seen([{ isIntersecting: true }]);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    const name = koDictionary.reader.adFallbackCta;
    open("?topic=tech");
    const link = await screen.findByRole("link", { name });
    expect(link.getAttribute("href")).toMatch(/^\/ko\/archive\/?\?tab=series$/);
    cleanup();
    open("?tab=series");
    await new Promise((done) => setTimeout(done, 50));
    expect(screen.queryByRole("link", { name })).toBeNull();
  });

  it("writes a count as one phrase", () => {
    expect(countText(10, koDictionary.archive.countLabel)).toBe("10편의 기록");
    expect(countText(1, enDictionary.archive.countLabel)).toBe("1 entry");
    expect(countText(0, enDictionary.archive.countLabel)).toBe("0 entries");
  });

  it("offers only the topics that have entries", () => {
    open("");
    expect(
      within(screen.getByRole("group", { name: koDictionary.archive.title }))
        .getAllByRole("button")
        .map((el) => el.textContent),
    ).toEqual([
      "전체",
      expect.stringMatching(/^여행/),
      expect.stringMatching(/^기술/),
    ]);
  });

  it("moves the focus to the count from a link that takes itself away", () => {
    for (const [search, name] of [
      ["?topic=tech", "전체 기록으로"],
      ["?tab=tags", /설계/],
    ] as const) {
      open(search);
      const link = screen.getByRole("link", { name });
      link.addEventListener("click", (event) => event.preventDefault());
      fireEvent.click(link, { ctrlKey: true });
      expect(document.activeElement).toBe(document.body);
      fireEvent.click(link);
      expect(document.activeElement).toBe(screen.getByRole("status"));
      cleanup();
    }
  });

  it("keeps the view when a reset takes the topic away", () => {
    open("?tab=series&topic=travel");
    fireEvent.click(screen.getByRole("button", { name: "필터 초기화" }));
    expect(window.location.search).toBe("?tab=series");
    expect(titles()).toEqual(["MCP 연재"]);
  });

  it("marks the default for an unknown order or layout", () => {
    open("?sort=foo&view=foo");
    for (const name of ["최신순", "그리드"])
      expect(
        screen.getByRole("radio", { name }).getAttribute("aria-checked"),
      ).toBe("true");
  });
});

describe("the facet of an entry", () => {
  const taxonomy = JSON.parse(
    fs.readFileSync("config/taxonomy/topics-and-facets.json", "utf8"),
  );
  const problem = (topic: string, facet?: string) =>
    facetProblem({ topic, facet }, taxonomy);

  it("has to be a value of its topic", () => {
    expect(problem("daily")).toBeNull();
    expect(problem("travel", "제주")).toBeNull();
    expect(problem("daily", "book")).toContain("dailySeasons");
    expect(problem("tech", "web")).toContain("techDomain");
  });

  it.each([
    ["daily", "spring", "봄", "Spring"],
    ["learning", "til", "TIL", "TIL"],
    ["making", "design-system", "디자인 시스템", "Design System"],
    ["culture", "book", "책", "Book"],
  ] as const)("filters %s by its own list", (topic, id, ko, en) => {
    expect(problem(topic, id)).toBeNull();
    for (const [locale, label] of [
      ["ko", ko],
      ["en", en],
    ] as const) {
      const value = getTopicFilters(locale)[topic]!.find((v) => v.id === id);
      expect(value?.label).toBe(label);
    }
  });

  it("stops the publication when it is wrong", async () => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), "facet-"));
    try {
      for (const dir of ["config", "content"])
        fs.cpSync(dir, path.join(repoRoot, dir), { recursive: true });
      const file = path.join(
        repoRoot,
        "content/entries/agent-memory-boundaries/index.md",
      );
      const text = fs.readFileSync(file, "utf8");
      fs.writeFileSync(file, text.replace(/^---\r?\n/, "---\nfacet: book\n"));
      const { errors } = await validateConfigContracts({ repoRoot });
      expect(errors).toEqual([expect.stringContaining("uses techDomain")]);
    } finally {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
  });
});
