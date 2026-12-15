import { ResilientImage } from "@/components/system/primitives/ResilientImage";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("ResilientImage", () => {
  it("retries rendering when the source changes after a failed image", () => {
    const { rerender } = render(
      <ResilientImage
        src="/broken-a.png"
        alt="Notebook cover"
        width={320}
        height={180}
        fallbackLabel="Image unavailable"
      />,
    );

    fireEvent.error(screen.getByRole("img", { name: "Notebook cover" }));
    expect(
      screen.getByRole("img", {
        name: "Image unavailable: Notebook cover",
      }),
    ).toHaveAttribute("data-recovery-state", "missing-media");

    rerender(
      <ResilientImage
        src="/recovered-b.png"
        alt="Notebook cover"
        width={320}
        height={180}
        fallbackLabel="Image unavailable"
      />,
    );

    expect(screen.getByRole("img", { name: "Notebook cover" })).toHaveAttribute(
      "src",
      "/recovered-b.png",
    );
    expect(
      document.querySelector('[data-recovery-state="missing-media"]'),
    ).toBeNull();
  });

  it("collapses a decorative navigation image after an error", () => {
    const { container } = render(
      <ResilientImage
        src="/broken-cover.png"
        alt=""
        width={600}
        height={400}
        fallbackLabel="Image unavailable"
        collapseOnError
      />,
    );

    fireEvent.error(container.querySelector("img")!);
    expect(container.querySelector("img")).toBeNull();
    expect(
      container.querySelector('[data-recovery-state="missing-media"]'),
    ).toBeNull();
  });

  it("collapses an empty-alt image by default instead of inventing semantics", () => {
    const { container } = render(
      <ResilientImage
        src="/broken-decoration.png"
        alt=""
        width={320}
        height={180}
        fallbackLabel="Image unavailable"
      />,
    );

    fireEvent.error(container.querySelector("img")!);

    expect(container.querySelector("img")).toBeNull();
    expect(
      container.querySelector('[data-recovery-state="missing-media"]'),
    ).toBeNull();
  });
});
