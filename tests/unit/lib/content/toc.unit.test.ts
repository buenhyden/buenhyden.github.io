import { extractHeadings } from "@/lib/content/toc";
import { describe, expect, it } from "vitest";

describe("extractHeadings", () => {
  it("pulls h2/h3 with their existing ids and text, indent-leveled from h2", () => {
    const html =
      '<h2 id="1-problem">1. Problem</h2><p>x</p>' +
      '<h3 id="detail">Detail</h3>' +
      '<h2 id="2-model-method">2. Model/Method</h2>';
    expect(extractHeadings(html)).toEqual([
      { id: "1-problem", text: "1. Problem", level: 0 },
      { id: "detail", text: "Detail", level: 1 },
      { id: "2-model-method", text: "2. Model/Method", level: 0 },
    ]);
  });

  it("strips inline markup inside a heading and skips h1/h4+", () => {
    const html =
      '<h1 id="title">Title</h1>' +
      '<h2 id="s"><code>useEffect</code> hook</h2>' +
      '<h4 id="deep">Too deep</h4>';
    expect(extractHeadings(html)).toEqual([
      { id: "s", text: "useEffect hook", level: 0 },
    ]);
  });

  it("returns an empty list when there are no headings", () => {
    expect(extractHeadings("<p>just prose</p>")).toEqual([]);
  });
});
