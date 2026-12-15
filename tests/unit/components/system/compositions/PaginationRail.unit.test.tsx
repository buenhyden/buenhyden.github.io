import { PaginationRail } from "@/components/system/compositions/PaginationRail";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("PaginationRail", () => {
  const defaultProps = {
    currentPage: 2,
    totalPages: 5,
    previousHref: "/page/1",
    nextHref: "/page/3",
    language: "en",
  };

  it("renders nothing when totalPages <= 1", () => {
    const { container } = render(
      <PaginationRail {...defaultProps} totalPages={1} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders current page information", () => {
    const { container } = render(<PaginationRail {...defaultProps} />);
    expect(screen.getByText("Page 2 / 5")).toHaveClass("type-meta");
    expect(container.querySelector("nav")).toHaveClass("border-y");
  });

  it("renders both previous and next links when available", () => {
    render(<PaginationRail {...defaultProps} />);

    const previousLink = screen.getByText("Previous page");
    const nextLink = screen.getByText("Next page");

    expect(previousLink.getAttribute("href")).toBe("/page/1");
    expect(nextLink.getAttribute("href")).toBe("/page/3");
    expect(previousLink).not.toHaveClass("notebook-chip");
    expect(nextLink).not.toHaveClass("notebook-chip");
  });

  it("renders only next link on the first page", () => {
    render(
      <PaginationRail
        {...defaultProps}
        currentPage={1}
        previousHref={undefined}
      />,
    );

    expect(screen.queryByText("Previous page")).toBeNull();
    expect(screen.getByText("Next page")).toBeDefined();
  });

  it("renders only previous link on the last page", () => {
    render(
      <PaginationRail {...defaultProps} currentPage={5} nextHref={undefined} />,
    );

    expect(screen.getByText("Previous page")).toBeDefined();
    expect(screen.queryByText("Next page")).toBeNull();
  });

  it("supports Korean language labels", () => {
    render(<PaginationRail {...defaultProps} language="ko" />);

    expect(screen.getByText("이전 페이지")).toBeDefined();
    expect(screen.getByText("다음 페이지")).toBeDefined();
  });
});
