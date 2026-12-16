import type { LanguageCode, SiteConfig } from "@/lib/config/site-config";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import React, { type ReactElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  config: null as SiteConfig | null,
  pathname: "/",
}));
vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => state.config,
}));
vi.mock("next/font/local", () => ({
  default: () => ({ variable: "fixture-font" }),
}));
vi.mock("@/lib/runtime/build-identity", () => ({
  resolveBuildIdentity: () => ({
    sourceSha: "fixture",
    htmlSignature: "fixture",
  }),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

function findHeader(
  node: ReactNode,
  component: typeof import("@/components/layout/Header").Header,
): ReactElement | undefined {
  if (!React.isValidElement<{ children?: ReactNode }>(node)) return undefined;
  if (node.type === component) return node;
  for (const child of React.Children.toArray(node.props.children)) {
    const found = findHeader(child, component);
    if (found) return found;
  }
}

beforeEach(async () => {
  vi.resetModules();
  const { loadSiteConfig } = await vi.importActual<
    typeof import("@/lib/config/site-config-loader")
  >("@/lib/config/site-config-loader");
  state.config = loadSiteConfig({ env: "test" });
  state.config.menus = {
    main: [
      {
        identifier: "posts",
        name: "Configured notes",
        localizedName: {
          default: "Configured notes",
          ko: "설정한 노트",
          en: "Configured notes",
        },
        url: "/posts/",
        weight: 20,
      },
      {
        identifier: "about",
        name: "Writer",
        localizedName: { default: "Writer", ko: "글쓴이", en: "Writer" },
        url: "/about/",
        weight: 30,
      },
      {
        identifier: "search",
        name: "Find configured writing",
        localizedName: {
          default: "Find configured writing",
          ko: "설정한 글 검색",
          en: "Find configured writing",
        },
        url: "/search/?scope=posts",
        weight: 5,
        title: "Configured search title",
      },
    ],
  };
});

describe("root navigation configuration delivery", () => {
  it("places configured layout variables at the root where derived CSS aliases resolve", async () => {
    if (!state.config) throw new Error("Expected the configured root fixture");
    state.config.layout.gutterX = "80px";
    const { default: RootLayout } = await import("@/app/layout");
    const root = RootLayout({ children: <p>Reader content</p> });
    expect(root.type).toBe("html");
    expect(root.props.style).toMatchObject({
      "--layout-gutter-x": "80px",
      "--layout-max-width": state.config.layout.maxWidth,
      "--sidebar-width": state.config.layout.sidebarWidth,
      "--content-shell-max": state.config.layout.contentMaxWidth,
    });
    expect(root.props.lang).toBe("ko");
    expect(root.props.children.type).toBe("body");
    expect(root.props.children.props.className).toContain("notebook-body");
  });

  it.each(["ko", "en"] as const)(
    "keeps configured search through RootLayout and the actual %s header/menu",
    async (language: LanguageCode) => {
      state.pathname = language === "ko" ? "/posts/" : "/en/posts/";
      const { default: RootLayout } = await import("@/app/layout");
      const { Header } = await import("@/components/layout/Header");
      const { LanguageProvider } =
        await import("@/components/layout/LanguageContext");
      const { MobileMenuProvider } =
        await import("@/contexts/MobileMenuContext");
      const producedHeader = findHeader(
        RootLayout({ children: <p>Reader content</p> }),
        Header,
      );
      expect(producedHeader).toBeDefined();
      render(
        <LanguageProvider
          defaultLanguage="ko"
          supportedLanguages={["ko", "en"]}
        >
          <MobileMenuProvider>{producedHeader}</MobileMenuProvider>
        </LanguageProvider>,
      );
      await act(async () => {});
      const primary = screen.getByRole("navigation", {
        name: language === "ko" ? "주요 탐색" : "Primary navigation",
      });
      const searchName =
        language === "ko" ? "설정한 글 검색" : "Find configured writing";
      const expectedNames =
        language === "ko"
          ? [searchName, "설정한 노트", "글쓴이"]
          : [searchName, "Configured notes", "Writer"];
      const expectedPath = `${language === "ko" ? "" : "/en"}/search/?scope=posts`;
      const primaryLinks = within(primary).getAllByRole("link");
      expect(primaryLinks.map((link) => link.textContent)).toEqual(
        expectedNames,
      );
      expect(
        within(primary).getAllByRole("link", { name: searchName }),
      ).toHaveLength(1);
      expect(primaryLinks[0]).toHaveAttribute("href", expectedPath);
      expect(primaryLinks[0]).toHaveAttribute(
        "title",
        "Configured search title",
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: language === "ko" ? "사이트 메뉴 열기" : "Open site menu",
        }),
      );
      const dialog = screen.getByRole("dialog");
      const menuLinks = within(dialog).getAllByRole("link");
      expect(menuLinks.map((link) => link.textContent)).toEqual(expectedNames);
      expect(
        within(dialog).getAllByRole("link", { name: searchName }),
      ).toHaveLength(1);
      expect(menuLinks[0]).toHaveAttribute("href", expectedPath);
      expect(menuLinks[0]).toHaveAttribute("title", "Configured search title");
      menuLinks[0].focus();
      expect(menuLinks[0]).toHaveFocus();
      fireEvent.keyDown(window, { key: "Escape" });
      expect(screen.queryByRole("dialog")).toBeNull();
    },
  );
});
