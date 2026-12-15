import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { ArticleMetaRow } from "@/components/system/compositions/ArticleMetaRow";

vi.mock("@/components/system/primitives/LocalizedDate", () => ({
  LocalizedDate: ({ value }: { value: string | number | Date }) => (
    <span data-testid="localized-date">{String(value)}</span>
  ),
}));

describe("ArticleMetaRow", () => {
  const defaultProps = {
    date: "2024-03-23",
    readingMinutes: 5,
    categories: [
      { label: "Tech", slug: "tech" },
      { label: "Testing", slug: "testing" },
    ],
  };

  it("renders localized date and reading minutes", () => {
    render(<ArticleMetaRow {...defaultProps} language="en" />);
    expect(screen.getByTestId("localized-date").textContent).toBe("2024-03-23");
    expect(screen.getByText("5 min read")).toBeDefined();
  });

  it("links each category to its taxonomy page", () => {
    render(<ArticleMetaRow {...defaultProps} pathPrefix="/en" />);
    const categoryLink = screen.getByRole("link", { name: "Tech" });
    expect(categoryLink).toHaveAttribute("href", "/en/categories/tech/");
    expect(categoryLink).toHaveClass("hit-area-standard");
    expect(screen.getByRole("link", { name: "Testing" })).toHaveAttribute(
      "href",
      "/en/categories/testing/",
    );
  });

  it("links the series to its series page", () => {
    render(
      <ArticleMetaRow
        {...defaultProps}
        language="en"
        series={{ label: "Design Tokens", slug: "design-tokens" }}
      />,
    );
    expect(screen.getByText("Series")).toBeDefined();
    const seriesLink = screen.getByRole("link", { name: "Design Tokens" });
    expect(seriesLink).toHaveAttribute("href", "/series/design-tokens/");
    expect(seriesLink).toHaveClass("hit-area-standard");
  });

  it("localizes the compact reading and classification labels", () => {
    render(
      <ArticleMetaRow
        {...defaultProps}
        language="ko"
        series={{ label: "디자인 토큰", slug: "design-tokens" }}
      />,
    );

    expect(screen.getByText("5분 읽기")).toBeDefined();
    expect(screen.getByText("시리즈")).toBeDefined();
    expect(screen.getByText("분류")).toBeDefined();
  });

  it("renders a section-specific badge when provided", () => {
    render(<ArticleMetaRow {...defaultProps} badge={<span>LV 2</span>} />);
    expect(screen.getByText("LV 2")).toBeDefined();
  });

  it("renders nothing when every field is absent", () => {
    const { container } = render(<ArticleMetaRow />);
    expect(container.firstChild).toBeNull();
  });
});
