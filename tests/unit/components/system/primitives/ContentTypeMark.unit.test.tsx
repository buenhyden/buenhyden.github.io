import {
  ContentTypeMark,
  markKindForSection,
} from "@/components/system/primitives/ContentTypeMark";
import { CONTENT_KIND_CATALOGUE } from "@/lib/content/classification-catalogue";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("ContentTypeMark", () => {
  it("keeps one visible code across locales so the mark column holds its width", () => {
    const { container: ko } = render(
      <ContentTypeMark kind="reference" language="ko" />,
    );
    const { container: en } = render(
      <ContentTypeMark kind="reference" language="en" />,
    );

    const visibleCode = (root: HTMLElement) =>
      root.querySelector('[aria-hidden="true"]')?.textContent;

    expect(visibleCode(ko)).toBe("REF");
    expect(visibleCode(en)).toBe("REF");
  });

  it("carries the localized kind in the accessible name", () => {
    const { rerender } = render(
      <ContentTypeMark kind="tutorial" language="ko" />,
    );
    expect(screen.getByText("튜토리얼")).toBeInTheDocument();

    rerender(<ContentTypeMark kind="tutorial" language="en" />);
    expect(screen.getByText("Tutorial")).toBeInTheDocument();
  });

  it("never announces a Type prefix, which the metadata row already owns", () => {
    render(<ContentTypeMark kind="note" language="en" />);
    expect(screen.queryByText(/^Type:/)).toBeNull();

    render(<ContentTypeMark kind="note" language="ko" />);
    expect(screen.queryByText(/^유형:/)).toBeNull();
  });

  it("falls back to the reference mark for an unknown kind", () => {
    const { container } = render(<ContentTypeMark kind="not-a-real-kind" />);
    expect(container.querySelector("[data-content-type-mark]")).toHaveAttribute(
      "data-content-type-mark",
      "reference",
    );
  });

  it("maps route sections onto reading-mode marks for mixed result lists", () => {
    expect(markKindForSection("posts")).toBe("reference");
    expect(markKindForSection("blog")).toBe("essay");
    expect(markKindForSection("til")).toBe("til");
    expect(markKindForSection("about")).toBe("about");
    expect(markKindForSection("archive")).toBe("reference");
  });

  it("uses the shared catalogue presentation map for every content-kind mark", () => {
    for (const kind of CONTENT_KIND_CATALOGUE) {
      const { container } = render(<ContentTypeMark kind={kind.key} />);
      expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(
        kind.code,
      );
    }
  });
});
