import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({ language: "en", defaultLanguage: "ko" }),
}));

describe("Breadcrumb", () => {
  it("keeps the Home link accessible and at the 44px target size", () => {
    render(
      <Breadcrumb
        items={[{ label: "Blog", href: "/en/blog/", active: true }]}
      />,
    );

    const home = screen.getByRole("link", { name: "Home" });
    expect(home).toHaveAttribute("href", "/en/");
    expect(home).toHaveClass("h-11", "w-11");
  });

  it("marks the current page as text, not with the action color", () => {
    render(
      <Breadcrumb
        items={[{ label: "Blog", href: "/en/blog/", active: true }]}
      />,
    );

    // DESIGN section 2: primary means interaction. The current page is not a
    // link, so it carries aria-current and the text token instead.
    const current = screen.getByText("Blog");
    expect(current).toHaveAttribute("aria-current", "page");
    expect(current).toHaveClass("text-foreground/80");
    expect(current).not.toHaveClass("text-primary-strong");
  });

  it("collapses intermediate reader context without wrapping the phone breadcrumb", () => {
    const { container } = render(
      <Breadcrumb
        items={[
          { label: "The Daily Logbook", href: "/en/blog/" },
          {
            label: "A deliberately long current essay title",
            href: "/en/blog/essay/",
            active: true,
          },
        ]}
      />,
    );

    expect(
      screen.getByRole("link", { name: "The Daily Logbook" }).closest("li"),
    ).toHaveClass("hidden", "sm:flex");
    expect(container.querySelector("[data-breadcrumb-collapse]")).toHaveClass(
      "sm:hidden",
    );
    expect(container.querySelector("ol")).toHaveClass("flex-nowrap");
  });
});
