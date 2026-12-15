import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Footer } from "@/components/layout/Footer";

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: vi.fn(() => ({
    language: "ko",
    defaultLanguage: "ko",
  })),
}));

// Footer uses loadSiteConfig internally
vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn().mockReturnValue({
    params: {
      author: "Test Author",
      socialIcons: [
        { name: "github", url: "https://github.com/test" },
        { name: "linkedin", url: "https://linkedin.com/test" },
        { name: "email", url: "mailto:test@test.com" },
      ],
    },
  }),
}));

describe("Footer", () => {
  it("renders a quiet editorial rail with copyright, about, and social links", () => {
    const { container } = render(<Footer />);
    const colophon = container.querySelector(
      'footer[data-site-colophon="editorial"]',
    );

    expect(colophon).toBeInTheDocument();
    expect(colophon).toHaveClass("notebook-footer-rail");
    expect(colophon).not.toHaveTextContent(/newsletter|subscribers|metrics/i);
    expect(screen.getByRole("link", { name: "소개" })).toHaveAttribute(
      "href",
      "/about/",
    );

    expect(screen.getByText(/Test Author/i)).toBeDefined();
    expect(screen.queryByText("Notes, logs & essays")).toBeNull();

    // Check social links by aria-label
    expect(screen.getByLabelText("GitHub")).toHaveProperty(
      "href",
      "https://github.com/test",
    );
    expect(screen.getByLabelText("LinkedIn")).toHaveProperty(
      "href",
      "https://linkedin.com/test",
    );
    expect(screen.getByLabelText("Email")).toHaveProperty(
      "href",
      "mailto:test@test.com",
    );

    const socialLinks = container.querySelector("[data-footer-socials]");
    expect(socialLinks).toHaveClass("flex-nowrap");
    expect(socialLinks).toContainElement(screen.getByLabelText("GitHub"));
    expect(socialLinks).toContainElement(screen.getByLabelText("LinkedIn"));
    expect(socialLinks).toContainElement(screen.getByLabelText("Email"));
  });

  it("preserves the active English route family for About", async () => {
    const { useLanguage } = vi.mocked(
      await import("@/components/layout/LanguageContext"),
    );
    useLanguage.mockReturnValueOnce({
      language: "en",
      defaultLanguage: "ko",
    } as ReturnType<typeof useLanguage>);

    render(<Footer />);

    expect(screen.getByRole("link", { name: "About" })).toHaveAttribute(
      "href",
      "/en/about/",
    );
  });

  it("handles plain email string without mailto: prefix and fallback empty socialIcons", async () => {
    const { loadSiteConfig } = vi.mocked(
      await import("@/lib/config/site-config-loader"),
    );
    loadSiteConfig.mockReturnValueOnce({
      params: {
        author: undefined,
        socialIcons: [{ name: "email", url: "plain@test.com" }],
      },
    } as unknown as ReturnType<typeof loadSiteConfig>);

    render(<Footer />);

    expect(screen.getByLabelText("Email")).toHaveProperty(
      "href",
      "mailto:plain@test.com",
    );
  });
});
