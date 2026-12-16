import { BlogLayout } from "@/components/layout/BlogLayout";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("BlogLayout", () => {
  it("keeps the essay plane inset from its phone-width boundary", () => {
    const { container } = render(
      <BlogLayout presentation="essay-reader">
        <article>Essay</article>
      </BlogLayout>,
    );

    const plane = container.querySelector('[data-reader-plane="warm"]');
    expect(plane).toHaveClass("px-4", "sm:px-10");
    expect(plane).not.toHaveClass("px-0");
  });

  it("draws the essay plane as a tonal field without side hairlines", () => {
    const { container } = render(
      <BlogLayout presentation="essay-reader">
        <article>Essay</article>
      </BlogLayout>,
    );

    const plane = container.querySelector('[data-reader-plane="warm"]');
    expect(plane).toHaveClass("border-x-0");
    expect(plane).not.toHaveClass("sm:border-x");
  });
});
