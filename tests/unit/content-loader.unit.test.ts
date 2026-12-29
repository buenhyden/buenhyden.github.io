import { describe, expect, it } from "vitest";
import {
  openSearchIndex,
  SEARCH_INDEX_VERSION,
  SEARCH_SYNONYMS,
  searchSite,
  type StaticSearchDocument,
} from "@/lib/client-search";
import { orderSearchGroups } from "@buenhyden/design-system/core/search";
import { renderSanitizedMarkdown, toSearchText } from "@/lib/content-loader";
import { resolveContextualStream, type StreamEntryStub } from "@/lib/streams";

const doc = (
  slug: string,
  fields: Partial<StaticSearchDocument>,
): StaticSearchDocument => ({
  id: `entry:${slug}`,
  kind: "entry",
  locale: "ko",
  slug,
  url: `/ko/entries/${slug}/`,
  title: "기타 노트",
  summary: "일반 설명",
  topic: "tech",
  date: "2026-10-01",
  tags: ["memo"],
  headings: ["개요"],
  body: "",
  ...fields,
});
const indexOf = (documents: StaticSearchDocument[]) => ({
  version: SEARCH_INDEX_VERSION,
  locale: "ko" as const,
  documentCount: documents.length,
  documents,
});
const search = openSearchIndex(
  indexOf([
    doc("body", { body: "본문의 에이전트 아키텍처" }),
    doc("headings", { headings: ["에이전트 아키텍처 설계"] }),
    doc("summary", { summary: "에이전트 아키텍처 요약" }),
    doc("tags", { tags: ["에이전트", "아키텍처"] }),
    doc("title", { title: "에이전트 아키텍처" }),
    doc("newer", { title: "Docker 메모", date: "2026-10-03" }),
    doc("older", { title: "Docker 메모", date: "2026-10-02" }),
  ]),
  "ko",
)!;
const find = (query: string) => {
  const { matches, similar } = searchSite(search, query);
  return { slugs: matches.map(({ item }) => item.slug), similar };
};

describe("the search of the site", () => {
  it("wants every word and ranks by the field", () => {
    expect(find("에이전트 아키텍처")).toEqual({
      slugs: ["title", "tags", "summary", "headings", "body"],
      similar: [],
    });
  });

  it("puts the group of the best result first, and keeps the order without a query", () => {
    const mixed = openSearchIndex(
      indexOf([
        doc("body", { body: "Docker 설명" }),
        doc("title", { title: "Docker 도입", kind: "project" }),
        doc("other", { title: "문서" }),
      ]),
      "ko",
    )!;
    const groups = [{ id: "entry" }, { id: "project" }];
    const order = (query: string) =>
      orderSearchGroups(groups, searchSite(mixed, query).matches, query).map(
        ({ id }) => id,
      );
    expect(order("docker")).toEqual(["project", "entry"]);
    expect(searchSite(mixed, "docekr").similar).not.toEqual([]);
    expect(order("docekr")[0]).toBe("project");
    expect(order(" ")).toEqual(["entry", "project"]);
  });

  it("puts the newer of two equal documents first", () => {
    expect(find("docker").slugs).toEqual(["newer", "older"]);
  });

  it("names the words that it found instead, only when nothing has every word", () => {
    expect(find("도커")).toEqual({
      slugs: ["newer", "older"],
      similar: ["docker"],
    });
    expect(find("에이전트아키텍처").similar).toEqual(["에이전트 아키텍처"]);
    expect(find("없는낱말")).toEqual({ slugs: [], similar: [] });
  });

  it("names the words of every similar document, not only of the first", () => {
    const site = openSearchIndex(
      indexOf([
        doc("index", { title: "인덱스 순서" }),
        doc("edition", { body: "새 에디션 안내" }),
      ]),
      "ko",
    )!;
    expect(searchSite(site, "ㅇㄷㅅ").similar).toEqual(["인덱스", "에디션"]);
  });

  it.each(SEARCH_SYNONYMS.map((words) => [words]))(
    "finds a document with one of %j by each of the others",
    (words) => {
      for (const written of words) {
        const site = openSearchIndex(
          indexOf([doc("found", { title: written }), doc("other", {})]),
          "ko",
        )!;
        for (const word of words) {
          expect(
            searchSite(site, word).matches.map(({ item }) => item.slug),
            `${word} for ${written}`,
          ).toEqual(["found"]);
        }
      }
    },
  );

  it("lists every document for an empty query", () => {
    expect(find("").slugs).toHaveLength(7);
  });

  it("does not cut the results", () => {
    const many = openSearchIndex(
      indexOf(Array.from({ length: 30 }, (_, i) => doc(`d${i}`, {}))),
      "ko",
    )!;
    expect(searchSite(many, "노트").matches).toHaveLength(30);
  });

  it("refuses an index of another version or language", () => {
    const index = indexOf([doc("a", {})]);
    expect(openSearchIndex(index, "ko")).not.toBeNull();
    expect(openSearchIndex(index, "en")).toBeNull();
    expect(openSearchIndex({ ...index, version: "3.0.0" }, "ko")).toBeNull();
    expect(
      openSearchIndex({ ...index, documents: undefined }, "ko"),
    ).toBeNull();
    expect(openSearchIndex(null, "ko")).toBeNull();
  });
});

describe("the text of a post in the index", () => {
  it("keeps the code as written and leaves comments out", () => {
    expect(
      toSearchText(
        "## 확인\n\n실제 행은 `EXPLAIN ANALYZE`로 봅니다. [문서](https://example.com)\n\n<!-- 메모 `비밀` -->\n\n```ts\nconst max_tokens = 1;\n```\n",
      ),
    ).toBe(
      "확인 실제 행은 EXPLAIN ANALYZE로 봅니다. 문서 const max_tokens = 1;",
    );
  });

  it("leaves out a comment beside an unpaired backtick and one without an end", () => {
    expect(toSearchText("it`s here\n\n<!-- 메모 `비밀` -->\n\n끝")).toBe(
      "it`s here 끝",
    );
    expect(toSearchText("본문입니다.\n\n<!-- 비밀 메모\n\n이어지는 비밀")).toBe(
      "본문입니다.",
    );
  });

  it("separates blocks and table cells, and joins the parts of a word", () => {
    expect(
      toSearchText(
        "| 역할 | 일 |\n| --- | --- |\n| **호스트**는 | 연결 |\n\n- 하나\n- 둘",
      ),
    ).toBe("역할 일 호스트는 연결 하나 둘");
    expect(toSearchText("낱말[^1]은\n\n[^1]: 각주")).toBe("낱말은 각주");
  });

  it("strikes text out between double tildes, not between two periods of time", async () => {
    const periods = "2021년 9월~2022년 2월, 2022년 9월~2023년 6월";
    expect(toSearchText(periods)).toBe(periods);
    expect((await renderSanitizedMarkdown(periods)).html).toContain(periods);
    expect((await renderSanitizedMarkdown("~~옛 말~~")).html).toContain(
      "<del>옛 말</del>",
    );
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
