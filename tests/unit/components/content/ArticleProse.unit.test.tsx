import { ArticleProse } from "@/components/content/ArticleProse";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("ArticleProse media recovery", () => {
  beforeEach(() => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(false);
  });
  afterEach(() => vi.restoreAllMocks());

  it("collapses a failed decorative image without adding screen-reader noise", () => {
    const { container } = render(
      <ArticleProse
        className="notebook-prose"
        html='<p>Before</p><picture><img src="/broken.png" alt=""></picture><p>After</p>'
        language="en"
      />,
    );

    fireEvent.error(container.querySelector("img")!);

    expect(container.querySelector("img")).toBeNull();
    expect(
      container.querySelector('[data-recovery-state="missing-media"]'),
    ).toBeNull();
    expect(screen.getByText("Before")).toBeInTheDocument();
    expect(screen.getByText("After")).toBeInTheDocument();
  });

  it("keeps an informative failed image as a localized accessible fallback", () => {
    const { container } = render(
      <ArticleProse
        className="notebook-prose"
        html='<img src="/broken.png" alt="Architecture diagram">'
        language="en"
      />,
    );

    fireEvent.error(container.querySelector("img")!);

    expect(
      screen.getByRole("img", {
        name: "Image unavailable: Architecture diagram",
      }),
    ).toHaveAttribute("data-recovery-state", "missing-media");
  });

  it("recovers an image already failed before the mount effect", () => {
    vi.spyOn(HTMLImageElement.prototype, "complete", "get").mockReturnValue(true);
    vi.spyOn(HTMLImageElement.prototype, "naturalWidth", "get").mockReturnValue(0);
    render(<ArticleProse className="notebook-prose" html='<img src="/broken.png" alt="Cached diagram">' language="en" />);
    expect(screen.getByRole("img", {name: "Image unavailable: Cached diagram"}))
      .toHaveAttribute("data-recovery-state", "missing-media");
  });
});
