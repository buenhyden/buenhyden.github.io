import { describe, expect, it } from "vitest";
import {
  searchWeightedIndex,
  stripKoreanParticles,
  type StaticLocaleSearchIndex,
  SEARCH_FIELD_WEIGHTS,
} from "@/lib/content-loader";
import {
  queryClientStaticIndex,
  stripKoreanParticlesClient,
} from "@/lib/client-search";
import { resolveContextualStream, type StreamEntryStub } from "@/lib/streams";

describe("Weighted Bilingual Search & Korean Particle Stripping", () => {
  it("strips Korean particles while preserving 2+ syllable roots", () => {
    expect(stripKoreanParticles("아키텍처에서는")).toBe("아키텍처");
    expect(stripKoreanParticles("에이전트를")).toBe("에이전트");
    expect(stripKoreanParticles("시간")).toBe("시간");
    expect(stripKoreanParticlesClient("검색으로")).toBe("검색");
    expect(stripKoreanParticlesClient("토큰을")).toBe("토큰");
    expect(stripKoreanParticlesClient("아키텍처에서는")).toBe("아키텍처");
  });

  it("ranks matches by Title×5 > Tags×4 > Headings×2.5 > Summary×1.5 with multi-token AND", () => {
    const syntheticIndex: StaticLocaleSearchIndex = {
      version: "3.0.0",
      locale: "ko",
      generatedAt: "2026-12-18T00:00:00Z",
      weights: SEARCH_FIELD_WEIGHTS,
      documentCount: 4,
      documents: [
        {
          id: "entry:summary-match",
          kind: "entry",
          locale: "ko",
          slug: "summary-match",
          url: "/ko/entries/summary-match/",
          title: "기타 노트",
          summary: "에이전트 아키텍처 요약",
          topic: "tech",
          date: "2026-10-01",
          tags: ["memo"],
          headings: ["개요"],
          tokens: {
            title: ["기타", "노트"],
            tags: ["memo"],
            headings: ["개요"],
            summary: ["에이전트", "아키텍처", "요약"],
            body: [],
          },
        },
        {
          id: "entry:heading-match",
          kind: "entry",
          locale: "ko",
          slug: "heading-match",
          url: "/ko/entries/heading-match/",
          title: "기타 노트 2",
          summary: "일반 설명",
          topic: "tech",
          date: "2026-10-02",
          tags: ["memo"],
          headings: ["에이전트 아키텍처 설계"],
          tokens: {
            title: ["기타", "노트"],
            tags: ["memo"],
            headings: ["에이전트", "아키텍처", "설계"],
            summary: ["일반", "설명"],
            body: [],
          },
        },
        {
          id: "entry:tags-match",
          kind: "entry",
          locale: "ko",
          slug: "tags-match",
          url: "/ko/entries/tags-match/",
          title: "기타 노트 3",
          summary: "일반 설명",
          topic: "tech",
          date: "2026-10-03",
          tags: ["에이전트", "아키텍처"],
          headings: ["개요"],
          tokens: {
            title: ["기타", "노트"],
            tags: ["에이전트", "아키텍처"],
            headings: ["개요"],
            summary: ["일반", "설명"],
            body: [],
          },
        },
        {
          id: "entry:title-match",
          kind: "entry",
          locale: "ko",
          slug: "title-match",
          url: "/ko/entries/title-match/",
          title: "에이전트 아키텍처",
          summary: "일반 설명",
          topic: "tech",
          date: "2026-10-04",
          tags: ["memo"],
          headings: ["개요"],
          tokens: {
            title: ["에이전트", "아키텍처"],
            tags: ["memo"],
            headings: ["개요"],
            summary: ["일반", "설명"],
            body: [],
          },
        },
      ],
    };

    const hits = searchWeightedIndex(syntheticIndex, "에이전트를 아키텍처에서");
    expect(hits.map((h) => h.document.slug)).toEqual([
      "title-match",
      "tags-match",
      "heading-match",
      "summary-match",
    ]);

    const clientHits = queryClientStaticIndex(
      syntheticIndex,
      "에이전트 존재하지않는토큰",
    );
    expect(clientHits).toEqual([]);
  });

  it("strictly ignores cross-locale documents during search execution", () => {
    const index: StaticLocaleSearchIndex = {
      version: "3.0.0",
      locale: "en",
      generatedAt: "2026-12-18T00:00:00Z",
      weights: SEARCH_FIELD_WEIGHTS,
      documentCount: 2,
      documents: [
        {
          id: "entry:ko-leaked",
          kind: "entry",
          locale: "ko",
          slug: "ko-leaked",
          url: "/ko/entries/ko-leaked/",
          title: "MCP Architecture",
          summary: "Korean doc",
          tags: ["mcp"],
          headings: [],
          tokens: {
            title: ["mcp", "architecture"],
            tags: ["mcp"],
            headings: [],
            summary: [],
            body: [],
          },
        },
        {
          id: "entry:en-valid",
          kind: "entry",
          locale: "en",
          slug: "en-valid",
          url: "/en/entries/en-valid/",
          title: "MCP Architecture",
          summary: "English doc",
          tags: ["mcp"],
          headings: [],
          tokens: {
            title: ["mcp", "architecture"],
            tags: ["mcp"],
            headings: [],
            summary: [],
            body: [],
          },
        },
      ],
    };

    const hits = searchWeightedIndex(index, "mcp");
    expect(hits).toHaveLength(1);
    expect(hits[0].document.id).toBe("entry:en-valid");
  });
});

describe("Contextual Prev/Next Stream Resolution (?from=all vs ?from=<topic>)", () => {
  const entries: StreamEntryStub[] = [
    { slug: "e1", title: "Tech 1", topic: "tech", date: "2026-10-04" },
    { slug: "e2", title: "Daily 1", topic: "daily", date: "2026-10-03" },
    { slug: "e3", title: "Tech 2", topic: "tech", date: "2026-10-02" },
    { slug: "e4", title: "Tech 3", topic: "tech", date: "2026-10-01" },
  ];

  it("preserves full chronological stream when from=all", () => {
    const stream = resolveContextualStream({
      entries,
      currentSlug: "e1",
      currentTopic: "tech",
      locale: "ko",
      fromParam: "all",
    });
    expect(stream.streamMode).toBe("all");
    expect(stream.prev?.slug).toBe("e2");
    expect(stream.prev?.href).toBe("/ko/entries/e2/?from=all");
    expect(stream.next).toBeNull();
  });

  it("scopes Prev/Next strictly to the same topic when from=<topic> or omitted", () => {
    const stream = resolveContextualStream({
      entries,
      currentSlug: "e1",
      currentTopic: "tech",
      locale: "ko",
      fromParam: "tech",
    });
    expect(stream.streamMode).toBe("tech");
    expect(stream.prev?.slug).toBe("e3");
    expect(stream.prev?.href).toBe("/ko/entries/e3/?from=tech");
    expect(stream.archiveHref).toBe("/ko/archive/?topic=tech");
  });
});
