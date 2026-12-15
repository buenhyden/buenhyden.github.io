import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import { fireEvent, render, screen } from "@testing-library/react";
import Link from "next/link";
import { describe, expect, it } from "vitest";
import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";

const thumbnail: ResolvedThumbnail = {
  origin: "authored",
  src: "/images/editorial/cover.png",
  width: 1200,
  height: 800,
  alt: "A desk sketch",
  semanticRole: "informative",
};
const presentation = getThumbnailPresentation("home-lead");

describe("ContentThumbnail", () => {
  it("preserves intrinsic dimensions, alternative and semantic role", () => {
    const { container } = render(
      <ContentThumbnail thumbnail={thumbnail} presentation={presentation} />,
    );
    const image = screen.getByRole("img", { name: "A desk sketch" });
    expect(image).toHaveAttribute("width", "1200");
    expect(image).toHaveAttribute("height", "800");
    expect(image).not.toHaveAttribute("aria-hidden");
    expect(container.querySelector("[data-thumbnail-slot]")).toHaveStyle({
      aspectRatio: "1200 / 800",
      height: "auto",
    });
  });

  it("removes the image and its box after one failure, preserving the labelled link", () => {
    const { container } = render(
      <Link href="/blog/note/">
        Read the note
        <ContentThumbnail thumbnail={thumbnail} presentation={presentation} />
      </Link>,
    );
    fireEvent.error(screen.getByRole("img"));
    expect(container.querySelector("img,[data-thumbnail-slot]")).toBeNull();
    expect(screen.getByRole("link", { name: "Read the note" })).toHaveAttribute(
      "href",
      "/blog/note/",
    );
  });

  it("renders declared decorative media without an accessible image name", () => {
    const { container } = render(
      <ContentThumbnail
        thumbnail={{ ...thumbnail, alt: "", semanticRole: "decorative" }}
        presentation={presentation}
      />,
    );
    expect(container.querySelector("img")).toHaveAttribute("alt", "");
    expect(container.querySelector("img")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(container.querySelector("a,button,[tabindex]")).toBeNull();
  });

  it("resets failed media when a different source identity is supplied", () => {
    const { rerender } = render(
      <ContentThumbnail thumbnail={thumbnail} presentation={presentation} />,
    );
    fireEvent.error(screen.getByRole("img"));
    rerender(
      <ContentThumbnail
        thumbnail={{ ...thumbnail, src: "/images/editorial/replacement.png" }}
        presentation={presentation}
      />,
    );
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      "/images/editorial/replacement.png",
    );
  });

  it("resets a failed source after a null interval", () => {
    const { rerender } = render(
      <ContentThumbnail thumbnail={thumbnail} presentation={presentation} />,
    );
    fireEvent.error(screen.getByRole("img"));
    rerender(<ContentThumbnail thumbnail={null} presentation={presentation} />);
    rerender(
      <ContentThumbnail thumbnail={thumbnail} presentation={presentation} />,
    );
    expect(screen.getByRole("img")).toHaveAttribute("src", thumbnail.src);
  });

  it("renders no empty box when media is absent", () => {
    const { container } = render(
      <ContentThumbnail thumbnail={null} presentation={presentation} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
