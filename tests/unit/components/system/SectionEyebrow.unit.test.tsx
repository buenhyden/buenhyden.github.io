import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";

describe("SectionEyebrow Primitive", () => {
  it("renders children with notebook-brand-kicker class", () => {
    render(
      <SectionEyebrow className="test-class">Eyebrow Label</SectionEyebrow>,
    );
    const element = screen.getByText("Eyebrow Label");
    expect(element).toBeInTheDocument();
    expect(element.className).toContain("notebook-brand-kicker");
    expect(element.className).toContain("test-class");
  });

  it("forwards semantics when a consumer needs a non-paragraph label", () => {
    render(
      <SectionEyebrow as="span" aria-label="Sort order">
        Latest
      </SectionEyebrow>,
    );

    const element = screen.getByText("Latest");
    expect(element.tagName).toBe("SPAN");
    expect(element).toHaveAttribute("aria-label", "Sort order");
    expect(element).toHaveClass("notebook-brand-kicker");
  });
});
