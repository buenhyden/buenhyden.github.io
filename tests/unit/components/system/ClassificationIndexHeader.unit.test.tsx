import { ClassificationIndexHeader } from "@/components/system/compositions/ClassificationIndexHeader";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("ClassificationIndexHeader", () => {
  it("owns the repeated hierarchy shared by classification landings", () => {
    const { container } = render(
      <ClassificationIndexHeader
        titleId="tags-index-title"
        kicker="Terms"
        title="Find recurring themes by tag"
        description="Browse recurring subjects across sections."
        count={
          <>
            12 <span>tags</span>
          </>
        }
      />,
    );

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "Find recurring themes by tag",
      }),
    ).toHaveAttribute("id", "tags-index-title");
    expect(screen.getByText("Terms")).toHaveClass("notebook-brand-kicker");
    expect(
      screen.getByText("Browse recurring subjects across sections."),
    ).toBeInTheDocument();
    expect(
      container.querySelector("[data-classification-count]"),
    ).toHaveTextContent("12 tags");
    expect(
      container.querySelector(
        '[data-system-composition="classification-index-header"]',
      ),
    ).not.toBeNull();
  });
});
