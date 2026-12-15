import { MobileMenu } from "@/components/layout/MobileMenu";
import { LanguageProvider } from "@/components/layout/LanguageContext";
import { MobileMenuProvider } from "@/contexts/MobileMenuContext";
import type { MenuItem } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

const navigationMock = vi.hoisted(() => ({
  pathname: "/posts/",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => navigationMock.pathname,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

const mockSiteConfig = loadSiteConfig({ env: "test" });
const localized = (value: string) => ({ default: value, ko: value, en: value });
mockSiteConfig.params.defaultLanguageCode = "en";
mockSiteConfig.params.supportedLanguages = ["en", "ko"];
mockSiteConfig.params.uiText.mobileMenu = {
  ...mockSiteConfig.params.uiText.mobileMenu,
  openGlobalMenu: localized("Open menu"),
  closeGlobalMenu: localized("Close menu"),
  navigationLabel: localized("Navigation"),
  menuLabel: localized("Menu"),
  sectionsAndTools: localized("Sections and Tools"),
};

const menuItems: MenuItem[] = [
  {
    name: "Technical notes",
    localizedName: {
      default: "Technical notes",
      ko: "기술 노트",
      en: "Technical notes",
    },
    url: "/posts/",
    family: "writing",
  },
  {
    name: "Essays & journal",
    localizedName: {
      default: "Essays & journal",
      ko: "에세이와 기록",
      en: "Essays & journal",
    },
    url: "/blog/",
    family: "writing",
  },
  {
    name: "Series",
    url: "/series/",
    family: "writing",
  },
];

function renderMobileMenu(ui: React.ReactNode) {
  return render(
    <LanguageProvider defaultLanguage="en" supportedLanguages={["en", "ko"]}>
      <MobileMenuProvider>{ui}</MobileMenuProvider>
    </LanguageProvider>,
  );
}

describe("MobileMenu component", () => {
  it("uses configured primary labels, titles and weights without adding secondary sections", async () => {
    renderMobileMenu(
      <MobileMenu
        items={[
          {
            identifier: "posts",
            name: "Custom notes",
            url: "/posts/",
            weight: 30,
            title: "Custom title",
          },
          {
            identifier: "search",
            name: "Find notes",
            url: "/search/?scope=posts",
            weight: 10,
          },
          { identifier: "about", name: "Writer", url: "/about/", weight: 20 },
          { identifier: "tags", name: "Tags", url: "/tags/", weight: 0 },
        ]}
        siteConfig={mockSiteConfig}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Open menu" }));
    const links = Array.from(
      screen.getByRole("navigation").querySelectorAll("a"),
    );
    expect(links.slice(0, 3).map((link) => link.textContent)).toEqual([
      "Find notes",
      "Writer",
      "Custom notes",
    ]);
    expect(screen.getByRole("link", { name: "Find notes" })).toHaveAttribute(
      "href",
      "/search/?scope=posts",
    );
    expect(screen.getByRole("link", { name: "Custom notes" })).toHaveAttribute(
      "title",
      "Custom title",
    );
    expect(screen.queryByRole("link", { name: "Tags" })).toBeNull();
  });

  it("renders trigger button and toggles open state", async () => {
    renderMobileMenu(
      <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
    );

    const trigger = await screen.findByRole("button", { name: "Open menu" });
    expect(trigger).toBeInTheDocument();

    fireEvent.click(trigger);
    expect(screen.getByRole("navigation")).toBeInTheDocument();
    expect(screen.getByText("Menu")).toBeVisible();
    expect(
      screen.getByRole("link", { name: "Technical notes" }),
    ).toHaveAttribute("aria-current", "page");
    expect(
      screen.getByRole("link", { name: "Essays & journal" }),
    ).toBeVisible();
    expect(screen.queryByRole("link", { name: "Series" })).toBeNull();

    // Following it closes the panel, so it must still be an href — the click
    // handler only tidies up the menu it is leaving.
    const searchLink = screen.getByRole("link", { name: "Search" });
    expect(searchLink).toHaveAttribute("href", "/search/");
    fireEvent.click(searchLink);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("handles overlay click to close menu", async () => {
    renderMobileMenu(
      <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
    );

    const trigger = await screen.findByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);

    // The layers are portaled to <body> so the header cannot clip them.
    const backdrop = document.body.querySelector("[data-mobile-menu-backdrop]");
    expect(backdrop?.parentElement).toBe(document.body);
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop as Element);

    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("closes on Escape and returns focus to the trigger", async () => {
    renderMobileMenu(
      <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
    );

    const trigger = await screen.findByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);
    expect(screen.getByRole("navigation")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("offers a visible close control inside the dialog that returns focus to the trigger", async () => {
    renderMobileMenu(
      <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
    );

    const trigger = await screen.findByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Navigation" });
    const close = within(dialog).getByRole("button", { name: "Close menu" });
    expect(close).toHaveAttribute("data-mobile-menu-close");

    fireEvent.click(close);

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("contains keyboard focus inside the open modal menu", async () => {
    renderMobileMenu(
      <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
    );

    const trigger = await screen.findByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", {
      name: "Navigation",
    });
    const focusableElements = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.tabIndex >= 0);
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements.at(-1);

    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(firstFocusable).toBeDefined();
    expect(lastFocusable).toBeDefined();
    // Opening starts on the first destination, not the close control.
    await waitFor(() =>
      expect(dialog.querySelector("nav a[href]")).toHaveFocus(),
    );

    lastFocusable?.focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(firstFocusable).toHaveFocus();

    firstFocusable?.focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(lastFocusable).toHaveFocus();
  });

  it("localizes root and nested paths while keeping the current Korean section active", async () => {
    navigationMock.pathname = "/ko/posts/quiet-systems/";
    renderMobileMenu(
      <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Open menu" }));

    expect(screen.getByRole("link", { name: "기술 노트" })).toHaveAttribute(
      "href",
      "/ko/posts/",
    );
    expect(screen.getByRole("link", { name: "기술 노트" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByRole("link", { name: "에세이와 기록" })).toHaveAttribute(
      "href",
      "/ko/blog/",
    );
  });

  it("resolves menu identity through identifier and URL fallbacks", async () => {
    navigationMock.pathname = "/";
    renderMobileMenu(
      <MobileMenu
        items={[
          { identifier: "posts", name: "P", url: "/posts/" },
          { name: "B", url: "/blog/" },
          { name: "T", url: "/til/" },
          { identifier: "about", name: "A", url: "/about/" },
        ]}
        siteConfig={mockSiteConfig}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: "Open menu" }));

    expect(screen.getByRole("link", { name: "P" })).toHaveAttribute(
      "href",
      "/posts/",
    );
    expect(screen.getByRole("link", { name: "B" })).toHaveAttribute(
      "href",
      "/blog/",
    );
    expect(screen.getByRole("link", { name: "T" })).toHaveAttribute(
      "href",
      "/til/",
    );
    expect(screen.getByRole("link", { name: "A" })).toHaveAttribute(
      "href",
      "/about/",
    );
  });

  it("unlocks the page when the mobile wrapper becomes hidden on resize", async () => {
    navigationMock.pathname = "/posts/";
    const main = document.createElement("main");
    main.id = "main-content";
    document.body.append(main);
    const previousOverflow = document.body.style.overflow;
    try {
      const { container } = renderMobileMenu(
        <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
      );
      fireEvent.click(await screen.findByRole("button", { name: "Open menu" }));
      expect(main).toHaveAttribute("inert");
      expect(document.body.style.overflow).toBe("hidden");
      // The responsive class hides the ancestor, not the dialog itself.
      const wrapper = container.firstElementChild as HTMLElement;
      wrapper.style.display = "none";
      fireEvent(window, new Event("resize"));
      await waitFor(() => expect(main).not.toHaveAttribute("inert"));
      expect(main).not.toHaveAttribute("aria-hidden");
      expect(document.body.style.overflow).toBe(previousOverflow);
      wrapper.style.display = "";
      fireEvent(window, new Event("resize"));
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      main.remove();
      document.body.style.overflow = previousOverflow;
    }
  });

  it("unlocks the page after external route or locale navigation without reopening on return", async () => {
    navigationMock.pathname = "/posts/";
    const main = document.createElement("main");
    main.id = "main-content";
    document.body.append(main);
    const previousOverflow = document.body.style.overflow;
    const menu = () => (
      <LanguageProvider defaultLanguage="en" supportedLanguages={["en", "ko"]}>
        <MobileMenuProvider>
          <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />
        </MobileMenuProvider>
      </LanguageProvider>
    );
    try {
      const view = render(menu());
      fireEvent.click(await screen.findByRole("button", { name: "Open menu" }));
      expect(main).toHaveAttribute("inert");
      navigationMock.pathname = "/ko/search/";
      view.rerender(menu());
      await waitFor(() => expect(main).not.toHaveAttribute("inert"));
      expect(main).not.toHaveAttribute("aria-hidden");
      expect(document.body.style.overflow).toBe(previousOverflow);
      expect(screen.queryByRole("dialog")).toBeNull();
      navigationMock.pathname = "/posts/";
      view.rerender(menu());
      expect(screen.queryByRole("dialog")).toBeNull();
    } finally {
      main.remove();
      document.body.style.overflow = previousOverflow;
    }
  });

  it("restores pre-existing background accessibility state on close", async () => {
    navigationMock.pathname = "/posts/";
    const main = document.createElement("main");
    main.id = "main-content";
    main.setAttribute("aria-hidden", "false");
    main.setAttribute("inert", "");
    const footer = document.createElement("footer");
    footer.dataset.siteColophon = "editorial";
    document.body.append(main, footer);

    renderMobileMenu(
      <MobileMenu items={menuItems} siteConfig={mockSiteConfig} />,
    );
    const trigger = await screen.findByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);

    expect(main).toHaveAttribute("aria-hidden", "true");
    expect(main).toHaveAttribute("inert");
    expect(footer).toHaveAttribute("aria-hidden", "true");
    expect(footer).toHaveAttribute("inert");

    fireEvent.click(trigger);
    await waitFor(() => expect(main).toHaveAttribute("aria-hidden", "false"));
    expect(main).toHaveAttribute("inert");
    expect(footer).not.toHaveAttribute("aria-hidden");
    expect(footer).not.toHaveAttribute("inert");
  });
});
