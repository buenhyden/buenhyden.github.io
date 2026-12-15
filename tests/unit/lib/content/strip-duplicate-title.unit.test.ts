import { stripDuplicateTitleHeading } from "@/lib/content/strip-duplicate-title";
import { projectPresentedAnchors } from "@/lib/markdown/anchors";
import type { Root } from "hast";
import { describe, expect, it } from "vitest";

describe("stripDuplicateTitleHeading", () => {
  const stripArticleLead = stripDuplicateTitleHeading as (
    html: string,
    title: string,
    description?: string,
  ) => string;

  it("removes a leading h1 that repeats the title", () => {
    const html = '<h1 id="t">이진 탐색 변형 문제 모음</h1>\n<p>본문</p>';
    expect(stripDuplicateTitleHeading(html, "이진 탐색 변형 문제 모음")).toBe(
      "<p>본문</p>",
    );
  });

  it("matches despite inline markup and whitespace inside the heading", () => {
    const html = "<h1> The  <em>Notebook</em> </h1><p>body</p>";
    expect(stripDuplicateTitleHeading(html, "the notebook")).toBe(
      "<p>body</p>",
    );
  });

  it("removes an encoded duplicate title and matching lead description", () => {
    const html =
      '<h1 id="llm-tokenization-bpe">LLM Tokenization &#x26; BPE</h1>\n' +
      "<p>텍스트를 정수 시퀀스로 변환하는 공정.</p>\n" +
      '<h2 id="mechanism">핵심 메커니즘</h2>';

    expect(
      stripArticleLead(
        html,
        "LLM Tokenization & BPE",
        "텍스트를 정수 시퀀스로 변환하는 공정.",
      ),
    ).toBe('<h2 id="mechanism">핵심 메커니즘</h2>');
  });

  it("keeps a leading h1 with a different text", () => {
    const html = "<h1>오늘 배운 것</h1><p>body</p>";
    expect(stripDuplicateTitleHeading(html, "다른 제목")).toBe(html);
  });

  it("keeps an h1 that is not at the start", () => {
    const html = "<p>intro</p><h1>Title</h1>";
    expect(stripDuplicateTitleHeading(html, "Title")).toBe(html);
  });

  it("returns input unchanged for empty title or no h1", () => {
    expect(stripDuplicateTitleHeading("<p>x</p>", "Title")).toBe("<p>x</p>");
    expect(stripDuplicateTitleHeading("<h1>Title</h1>", "")).toBe(
      "<h1>Title</h1>",
    );
  });

  it("compares decoded HAST text without treating literal angle brackets as markup", () => {
    const tree: Root = {
      type: "root",
      children: [
        { type: "element", tagName: "h1", properties: {}, children: [{ type: "text", value: "The <role> lead" }] },
        { type: "element", tagName: "p", properties: {}, children: [{ type: "text", value: "A & B" }] },
        { type: "element", tagName: "h2", properties: {}, children: [{ type: "text", value: "Body" }] },
      ],
    };
    const result = projectPresentedAnchors({
      parts: [{ tree, removeLeadingTitle: { title: "The <role> lead", description: "A & B" } }],
      generatedIds: [],
    });
    expect(result.parts[0].children).toHaveLength(1);
    expect(result.ids.has("the-role-lead")).toBe(false);
    expect(result.ids.has("body")).toBe(true);
  });
});
