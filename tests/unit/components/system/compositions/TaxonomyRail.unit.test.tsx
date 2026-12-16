import { TaxonomyRail } from "@/components/system/compositions/TaxonomyRail";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const items = [
  { slug: "systems", name: "Systems", count: 3 },
  { slug: "design", name: "Design", count: 2 },
  { slug: "writing", name: "Writing", count: 1 },
];
const props = {
  items,
  type: "tags" as const,
  language: "en",
  pathPrefix: "/en",
  sampleSize: 2,
  railMode: "sticky" as const,
  query: "design",
  setQuery: vi.fn(),
  statusId: "tag-status",
  statusText: '1 tag matches "design".',
  resultsId: "tag-results",
};

describe("TaxonomyRail configuration", () => {
  it("limits sample links, preserves the active query and notifies selection", () => {
    const onRepresentativeSelect = vi.fn();
    render(
      <TaxonomyRail
        {...props}
        onRepresentativeSelect={onRepresentativeSelect}
      />,
    );
    const rail = screen.getByRole("search", { name: "Tags" });
    expect(within(rail).getAllByRole("link")).toHaveLength(1);
    const link = within(rail).getByRole("link", { name: "Design" });
    expect(link).toHaveAttribute("href", "/en/tags/design/");
    expect(link).toHaveClass("min-h-11", "focus-ring");
    link.focus();
    expect(link).toHaveFocus();
    fireEvent.click(link);
    expect(onRepresentativeSelect).toHaveBeenCalledWith(items[1]);
    expect(screen.getByRole("searchbox")).toHaveValue("design");
    expect(screen.getByRole("status")).toHaveTextContent(
      '1 tag matches "design".',
    );
    expect(screen.getByRole("searchbox")).toHaveAttribute(
      "aria-controls",
      "tag-results",
    );
  });

  it("caps samples without truncating the input collection", () => {
    render(<TaxonomyRail {...props} query="" sampleSize={2} />);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(
      ["Systems", "Design"],
    );
    expect(items).toHaveLength(3);
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, -2])(
    "contains an invalid sample size %s",
    (sampleSize) => {
      render(<TaxonomyRail {...props} sampleSize={sampleSize} />);
      expect(screen.queryAllByRole("link")).toHaveLength(0);
      expect(screen.getByRole("searchbox")).toHaveValue("design");
    },
  );

  it("uses a whole sample count and responds to a changed query without widening results", () => {
    const { rerender } = render(
      <TaxonomyRail {...props} query="" sampleSize={1.9} />,
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
    rerender(<TaxonomyRail {...props} query="  DESIGN  " sampleSize={2} />);
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.getByRole("link", { name: "Design" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "Systems" })).toBeNull();
    rerender(<TaxonomyRail {...props} query="missing" sampleSize={2} />);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
  });

  it("turns sample links off at zero and applies sticky or inline layout", () => {
    const { rerender } = render(<TaxonomyRail {...props} />);
    expect(screen.getByRole("search")).toHaveClass(
      "sticky",
      "top-[var(--header-safe-height)]",
    );
    rerender(
      <TaxonomyRail
        {...props}
        sampleSize={0}
        railMode="inline"
        language="ko"
      />,
    );
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByRole("search", { name: "태그" })).not.toHaveClass(
      "sticky",
    );
    expect(screen.getByRole("searchbox", { name: "태그 필터" })).toHaveValue(
      "design",
    );
  });
});
