import { BackToTop } from "@/components/layout/BackToTop";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({
    language: "ko",
    defaultLanguage: "ko",
  }),
}));

describe("BackToTop", () => {
  beforeEach(() => {
    Object.defineProperty(window, "pageYOffset", {
      configurable: true,
      value: 400,
    });
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === "(prefers-reduced-motion: reduce)",
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    });
    window.scrollTo = vi.fn();
  });

  it("uses a localized name and disables smooth scrolling for reduced motion", () => {
    render(<BackToTop />);

    const button = screen.getByRole("button", { name: "맨 위로" });
    expect(button).toHaveAttribute("type", "button");
    fireEvent.click(button);

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: "auto",
    });
  });
});
