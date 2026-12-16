import { describe, expect, it } from "vitest";

import {
  buildSeriesIndex,
  compareSeriesMembers,
  resolveSeries,
  seriesSlugForTitle,
} from "@/lib/content/series-catalog";

describe("series catalog", () => {
  it("SERIES-01: resolves the canonical title and its legacy slug alias to one stable URL slug", () => {
    expect(resolveSeries("Greedy Algorithms Heuristics")?.slug).toBe("greedy-algorithms-heuristics");
    expect(resolveSeries("greedy-algorithms-heuristics")?.slug).toBe("greedy-algorithms-heuristics");
    expect(resolveSeries("  greedy algorithms heuristics ")?.slug).toBe("greedy-algorithms-heuristics");
  });

  it("keeps the observed hash-suffixed URL for titles with non-ASCII punctuation", () => {
    expect(seriesSlugForTitle("Data & Databases · Analytics & Lakehouse Architecture")).toBe(
      "data-and-databases-analytics-and-lakehouse-architecture-xwrksu",
    );
  });

  it("an uncatalogued non-ASCII title yields no slug instead of throwing on every page", () => {
    expect(seriesSlugForTitle("카탈로그에 없는 시리즈")).toBeNull();
    expect(seriesSlugForTitle("Uncatalogued Plain Title")).toBe("uncatalogued-plain-title");
  });

  it("a title change keeps the URL when the old title remains an alias", () => {
    const index = buildSeriesIndex([
      { id: "s1", slug: "stable-slug", title: "New Title", localized_titles: {}, aliases: ["Old Title"], members: [] },
    ]);
    expect(index.resolve("Old Title")?.slug).toBe("stable-slug");
    expect(index.resolve("New Title")?.slug).toBe("stable-slug");
  });

  it("rejects two records that claim the same title instead of merging them", () => {
    expect(() =>
      buildSeriesIndex([
        { id: "intro-a", slug: "intro-a", title: "Intro", localized_titles: {}, aliases: [], members: [] },
        { id: "intro-b", slug: "intro-b", title: "Intro", localized_titles: {}, aliases: [], members: [] },
      ]),
    ).toThrow(/duplicate-lookup-key/);
  });

  it("orders members by authored order, then date, then title", () => {
    const record = {
      id: "s",
      slug: "s",
      title: "S",
      localized_titles: {},
      aliases: [],
      members: [
        { source_path: "content/b.md", locale: "ko", translation_key: "b", authored_order: 1 },
        { source_path: "content/a.md", locale: "ko", translation_key: "a", authored_order: 2 },
      ],
    };
    const post = (source: string, date: string, title: string) => ({ source, date, title });
    const sorted = [
      post("content/a.md", "2020-01-01", "A"),
      post("content/z.md", "2019-01-01", "Z"),
      post("content/b.md", "2021-01-01", "B"),
    ].sort((x, y) => compareSeriesMembers(record, x, y));
    expect(sorted.map(({ title }) => title)).toEqual(["B", "A", "Z"]);
  });

  it("rejects repeated catalog IDs even when their titles and slugs differ", () => {
    expect(() => buildSeriesIndex([
      { id: "same", slug: "first", title: "First", localized_titles: {}, aliases: [], members: [] },
      { id: "same", slug: "second", title: "Second", localized_titles: {}, aliases: [], members: [] },
    ])).toThrow(/duplicate-id/);
  });

  it("rejects distinct records claiming one stable slug or normalized lookup key", () => {
    const first = { id: "first", slug: "stable", title: "First", localized_titles: {}, aliases: ["Shared Name"], members: [] };
    expect(() => buildSeriesIndex([first,
      { ...first, id: "second", title: "Second", aliases: [] },
    ])).toThrow(/slug/);
    expect(() => buildSeriesIndex([first,
      { id: "second", slug: "second", title: "Second", localized_titles: { ko: "shared_name" }, aliases: [], members: [] },
    ])).toThrow(/lookup/);
  });
});

it("resolves uncatalogued structural names within the series namespace", () => {
  expect(seriesSlugForTitle("api")).toBe("api");
  expect(seriesSlugForTitle("search")).toBe("search");
});
