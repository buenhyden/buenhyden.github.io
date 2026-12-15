import {
  DEFAULT_RELATED_WEIGHTS,
  scoreRelatedCandidate,
  selectRelatedPosts,
  type RelatedCandidate,
} from "@/lib/content/related";
import { describe, expect, it } from "vitest";

function post(
  title: string,
  meta: Partial<RelatedCandidate["meta"]> = {},
): RelatedCandidate {
  return {
    urlPath: `/x/${title}/`,
    meta: { title, date: "2026-01-01", ...meta },
  };
}

describe("scoreRelatedCandidate", () => {
  it("accumulates series, category, and tag weights", () => {
    const self = post("self", {
      series: "Design Tokens",
      categories: ["systems", "web"],
      tags: ["css", "tokens"],
    });
    const candidate = post("other", {
      series: "design tokens",
      categories: ["systems"],
      tags: ["tokens", "react"],
    });
    // series 3 + 1 shared category * 2 + 1 shared tag * 1
    expect(
      scoreRelatedCandidate(self, candidate, DEFAULT_RELATED_WEIGHTS),
    ).toBe(6);
  });
});

describe("selectRelatedPosts", () => {
  const self = post("self", {
    series: "S",
    categories: ["systems"],
    tags: ["zk", "llm"],
  });

  it("keeps only candidates at or above minScore", () => {
    const picks = selectRelatedPosts(
      self,
      [
        self,
        post("one-tag", { tags: ["zk"] }), // score 1 < minScore 2
        post("category", { categories: ["systems"] }), // score 2
        post("series", { series: "S" }), // score 3
      ],
      5,
    );
    expect(picks.map((p) => p.meta.title)).toEqual(["series", "category"]);
  });

  it("breaks score ties by date descending and respects the limit", () => {
    const picks = selectRelatedPosts(
      self,
      [
        post("old", { categories: ["systems"], date: "2026-01-01" }),
        post("new", { categories: ["systems"], date: "2026-06-01" }),
        post("mid", { categories: ["systems"], date: "2026-03-01" }),
      ],
      2,
    );
    expect(picks.map((p) => p.meta.title)).toEqual(["new", "mid"]);
  });

  it("honors custom weights and threshold from config", () => {
    const picks = selectRelatedPosts(
      self,
      [post("tags-only", { tags: ["zk", "llm"] })],
      5,
      {
        seriesWeight: 0,
        categoryWeight: 0,
        tagWeight: 5,
        titleWeight: 0,
        minScore: 10,
      },
    );
    expect(picks.map((p) => p.meta.title)).toEqual(["tags-only"]);
  });

  it("returns empty when nothing clears the threshold", () => {
    expect(
      selectRelatedPosts(self, [post("unrelated", { tags: ["misc"] })], 5),
    ).toEqual([]);
  });

  it("filters out generic non-topic taxonomy terms", () => {
    const genericSelf = post("self", {
      categories: ["study", "guide"],
      tags: ["tutorial", "memo"],
    });
    const candidate = post("candidate", {
      categories: ["study"],
      tags: ["tutorial"],
    });
    expect(selectRelatedPosts(genericSelf, [candidate], 5)).toEqual([]);
  });

  it("scores title token overlap positively for related topics", () => {
    const mainPost = post("이진 탐색 변형 문제", {
      tags: ["algorithm"],
    });
    const matchingCandidate = post("이진 탐색 기본 개념", {
      tags: ["algorithm"],
    });
    const unrelatedCandidate = post("파인만 기법 공부법", {
      tags: ["study"],
    });
    const picks = selectRelatedPosts(
      mainPost,
      [matchingCandidate, unrelatedCandidate],
      5,
    );
    expect(picks.map((p) => p.meta.title)).toEqual(["이진 탐색 기본 개념"]);
  });

  it("enforces language isolation when lang properties exist", () => {
    const koPost: RelatedCandidate = {
      urlPath: "/ko/post/",
      lang: "ko",
      meta: { title: "포스트", tags: ["algorithm"] },
    };
    const enCandidate: RelatedCandidate = {
      urlPath: "/en/post/",
      lang: "en",
      meta: { title: "Post", tags: ["algorithm"] },
    };
    expect(selectRelatedPosts(koPost, [enCandidate], 5)).toEqual([]);
  });
});
