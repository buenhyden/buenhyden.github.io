import { HeaderLogo } from "@/components/layout/HeaderLogo";
import { TechHeaderBar } from "@/components/system/compositions/TechHeaderBar";
import type { SiteConfig } from "@/lib/config/site-config";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({ language: "en", defaultLanguage: "ko" }),
}));
vi.mock("@/components/layout/HeaderTools", () => ({ HeaderTools: () => null }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/en/",
}));

describe("HeaderLogo configuration", () => {
  it("keeps the configured default wordmark and localized home destination", () => {
    const { container } = render(
      <HeaderLogo
        label={{ text: "HY_NOTEBOOK", icon: "", iconHeight: 35 }}
        toLocalizedPath={() => "/en/"}
      />,
    );
    expect(screen.getByRole("link", { name: "HY_NOTEBOOK" })).toHaveAttribute(
      "href",
      "/en/",
    );
    expect(screen.getByText("HY")).toHaveClass("text-primary-strong");
    expect(container.querySelector("img")).toBeNull();
  });

  it("shows custom text exactly and sizes an optional icon without stretching it", () => {
    const { container, rerender } = render(
      <HeaderLogo
        label={{
          text: "Personal field notes",
          icon: "/avatar/editorial-avatar.png",
          iconHeight: 28,
        }}
        toLocalizedPath={(path) => path}
      />,
    );
    const link = screen.getByRole("link", { name: "Personal field notes" });
    expect(link).toHaveTextContent(/^Personal field notes$/);
    const icon = container.querySelector("img");
    expect(icon).toHaveAttribute("src", "/avatar/editorial-avatar.png");
    expect(icon).toHaveAttribute("alt", "");
    expect(icon).toHaveStyle({ height: "28px", width: "auto" });

    rerender(
      <HeaderLogo
        label={{
          text: "다른 기록",
          icon: "/favicons/favicon-32x32.png",
          iconHeight: 44,
        }}
        toLocalizedPath={(path) => path}
      />,
    );
    expect(screen.getByRole("link", { name: "다른 기록" })).toHaveTextContent(
      /^다른 기록$/,
    );
    expect(icon).toHaveAttribute("src", "/favicons/favicon-32x32.png");
    expect(icon).toHaveStyle({ height: "44px", width: "auto" });
  });

  it("passes the raw site label through the actual header composition", () => {
    const siteConfig = {
      params: {
        label: {
          text: "Configured header",
          icon: "/favicons/apple-touch-icon.png",
          iconHeight: 32,
        },
      },
    } as SiteConfig;
    const { container } = render(
      <TechHeaderBar menuItems={[]} siteConfig={siteConfig} />,
    );
    expect(
      screen.getByRole("link", { name: "Configured header" }),
    ).toHaveAttribute("href", "/en/");
    expect(container.querySelector("img")).toHaveStyle({
      height: "32px",
      width: "auto",
    });
  });

  it("uses the default identity when absent and rejects non-local icons", () => {
    const { container, rerender } = render(
      <HeaderLogo toLocalizedPath={(path) => path} />,
    );
    expect(screen.getByRole("link", { name: "buenhyden" })).toHaveTextContent(
      /^buenhyden$/,
    );
    expect(() =>
      HeaderLogo({
        label: { icon: "//outside.invalid/icon.png" },
        toLocalizedPath: (path) => path,
      }),
    ).toThrow("Invalid params.label.icon");
    expect(container.querySelector("img")).toBeNull();
    rerender(
      <HeaderLogo
        label={{ icon: "/favicons/favicon-32x32.png", iconHeight: Number.NaN }}
        toLocalizedPath={(path) => path}
      />,
    );
    expect(container.querySelector("img")).toHaveStyle({
      height: "35px",
      width: "auto",
    });
  });

  it.each([
    "/\\outside.invalid/icon.png",
    "/\t/outside.invalid/icon.png",
    "/\n/outside.invalid/icon.png",
    "/%2foutside.invalid/icon.png",
    "/%5coutside.invalid/icon.png",
    "/%255coutside.invalid/icon.png",
    "/%0a/outside.invalid/icon.png",
    "/assets/../icon.png",
    "/assets/%2e%2e/icon.png",
    "/assets/icon.png?redirect=elsewhere",
    "/assets/icon.png#fragment",
    "/assets/invalid%escape.png",
    "https://outside.invalid/icon.png",
  ])(
    "rejects unsafe explicit icon %j before creating an image element",
    (icon) => {
      // Invoke without mounting: even the RED case cannot start an image request.
      expect(() =>
        HeaderLogo({ label: { icon }, toLocalizedPath: (path) => path }),
      ).toThrow("Invalid params.label.icon");
    },
  );

  it("passes valid encoded local paths to actual Next image props on the same origin", async () => {
    const { getImageProps } =
      await vi.importActual<typeof import("next/image")>("next/image");
    const icon = "/avatar/field%20notes.png";
    const element = HeaderLogo({
      label: { icon },
      toLocalizedPath: (path) => path,
    });
    const image = element.props.children[0];
    if (!image) throw new Error("Expected the configured local image");
    const { props } = getImageProps(image.props);
    expect(props.src).toBe(icon);
    expect(new URL(props.src, "https://notebook.invalid/").origin).toBe(
      "https://notebook.invalid",
    );
  });
});
