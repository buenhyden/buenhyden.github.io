import { describe, expect, it } from "vitest";
import { splitTravelMarkdownAtMapMarker } from "../../../../src/lib/content/travel-map";

describe("splitTravelMarkdownAtMapMarker", () => {
  it("splits the markdown around the authored info marker", () => {
    const markdown = [
      "## Before",
      "",
      "> [!info] 웹 빌드 시 지도 렌더링 영역",
      "",
      "## After",
    ].join("\n");

    expect(splitTravelMarkdownAtMapMarker(markdown)).toEqual({
      before: "## Before",
      after: "## After",
      hasMarker: true,
    });
  });

  it("treats trailing whitespace on the marker line as valid", () => {
    const markdown = [
      "Before text",
      "",
      "> [!info] 웹 빌드 시 지도 렌더링 영역   ",
      "",
      "After text",
    ].join("\n");

    expect(splitTravelMarkdownAtMapMarker(markdown)).toEqual({
      before: "Before text",
      after: "After text",
      hasMarker: true,
    });
  });

  it("falls back to the original body when the marker is absent", () => {
    const markdown = "## Travel log\n\nNo marker here.";

    expect(splitTravelMarkdownAtMapMarker(markdown)).toEqual({
      before: markdown,
      after: "",
      hasMarker: false,
    });
  });
});
