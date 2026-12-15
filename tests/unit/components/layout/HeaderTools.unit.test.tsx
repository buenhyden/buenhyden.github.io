import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HeaderTools } from "@/components/layout/HeaderTools";
import { loadSiteConfig } from "@/lib/config/site-config-loader";

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({
    language: "ko",
    defaultLanguage: "ko",
    supportedLanguages: ["ko", "en"],
    mounted: true,
  }),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const mockSiteConfig = loadSiteConfig({ env: "test" });

describe("HeaderTools", () => {
  it("keeps the retained global tools grouped, named, and reachable", () => {
    const { container } = render(
      <HeaderTools menuItems={[]} siteConfig={mockSiteConfig} />,
    );

    const group = container.querySelector("[data-global-tools]");
    expect(group).toBeInTheDocument();

    // The icon is a link now, so the touch target has to survive the swap.
    const search = container.querySelector<HTMLAnchorElement>(
      "[data-search-trigger]",
    );
    expect(search?.tagName).toBe("A");
    expect(search).toHaveAttribute("href", "/search/");
    expect(search?.className).toContain("min-h-11");
    expect(search?.className).toContain("min-w-11");

    expect(
      screen.getByRole("radiogroup", { name: "테마" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
  });

  it("names the search link from the search page copy", () => {
    render(<HeaderTools menuItems={[]} siteConfig={mockSiteConfig} />);

    expect(screen.getByRole("link", { name: "전체 글 검색" })).toHaveAttribute(
      "data-search-trigger",
      "",
    );
    expect(
      screen.getByRole("radiogroup", { name: "테마" }),
    ).toBeInTheDocument();
    // The same light/system/dark control the mobile menu uses.
    for (const name of ["라이트 테마", "시스템 테마", "다크 테마"])
      expect(screen.getByRole("radio", { name })).toBeVisible();
  });
});
