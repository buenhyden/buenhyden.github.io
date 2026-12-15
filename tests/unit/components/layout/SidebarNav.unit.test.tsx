import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { afterEach, describe, it, expect, vi } from "vitest";
import { usePathname } from "next/navigation";
import { useMobileMenu } from "@/contexts/MobileMenuContext";
import React from "react";

// Mock dependencies
vi.mock("next/navigation", () => ({
  usePathname: vi.fn(() => "/"),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// Partially mock framer-motion to avoid animation issues in tests
vi.mock("framer-motion", () => ({
  motion: {
    div: "div",
    span: "span",
    aside: "aside",
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  overlayVariants: {},
  slideFromLeftVariants: {},
}));

// Mock Contexts
vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({
    lang: "en",
    defaultLanguage: "en",
    supportedLanguages: ["en", "ko"],
    t: (key: string) => key,
  }),
}));

vi.mock("@/contexts/MobileMenuContext", () => ({
  useMobileMenu: vi.fn(() => ({
    isNavOpen: false,
    toggleNav: vi.fn(),
    closeAll: vi.fn(),
  })),
}));

describe("SidebarNav", () => {
  afterEach(() => {
    vi.mocked(useMobileMenu).mockReturnValue({
      isNavOpen: false,
      isTocOpen: false,
      toggleNav: vi.fn(),
      toggleToc: vi.fn(),
      closeAll: vi.fn(),
    });
  });
  const ReaderSidebarNav = SidebarNav as React.ComponentType<
    React.ComponentProps<typeof SidebarNav> & {
      presentation: "technical-reader";
    }
  >;

  const mockTree = {
    posts: [
      {
        slug: "top",
        name: "top",
        title: "Top Level Post",
        urlPath: "/en/posts/top",
        lang: "en",
        type: "file" as const,
      },
      {
        slug: "folder",
        name: "folder",
        title: "Folder",
        urlPath: "/en/posts/folder",
        lang: "en",
        type: "folder" as const,
        children: [
          {
            slug: "nested",
            name: "nested",
            title: "Nested Post",
            urlPath: "/en/posts/folder/nested",
            lang: "en",
            type: "file" as const,
          },
        ],
      },
    ],
  };

  it("should render top-level items", () => {
    vi.mocked(usePathname).mockReturnValue("/en/posts/top");
    render(<SidebarNav tree={mockTree} />);
    // console.log('CONTAINER:', container.innerHTML);

    expect(screen.getByText("Top Level Post")).toBeDefined();
    expect(screen.getByText("folder")).toBeDefined();
  });

  it("should toggle folder expansion", () => {
    vi.mocked(usePathname).mockReturnValue("/en/posts/any");
    render(<SidebarNav tree={mockTree} />);

    const toggleBtn = screen.getByLabelText(/Expand folder folder/i);
    const target = toggleBtn.getAttribute("aria-controls");
    expect(target).toBeTruthy();
    expect(document.getElementById(target!)).toHaveAttribute("hidden");
    fireEvent.click(toggleBtn);
    expect(document.getElementById(target!)).not.toHaveAttribute("hidden");

    expect(screen.getByText("Nested Post")).toBeDefined();
  });

  it("keeps aria-controls resolvable for an empty registered Area", () => {
    vi.mocked(usePathname).mockReturnValue("/en/posts/any");
    render(
      <SidebarNav
        tree={{
          posts: [
            {
              name: "Empty",
              slug: "empty",
              type: "folder",
              urlPath: "/en/posts/areas/empty/",
              lang: "en",
            },
          ],
        }}
      />,
    );
    const toggle = screen.getByRole("button", { name: /Expand Empty folder/i });
    const target = toggle.getAttribute("aria-controls");
    expect(target).toBeTruthy();
    expect(document.getElementById(target!)).toHaveAttribute("hidden");
  });

  it("localizes folder controls for a Korean reading tree", () => {
    const koreanTree = {
      posts: [
        {
          ...mockTree.posts[1],
          name: "자료",
          lang: "ko",
          children: mockTree.posts[1].children?.map((child) => ({
            ...child,
            lang: "ko",
          })),
        },
      ],
    };

    vi.mocked(usePathname).mockReturnValue("/posts/any");
    render(<SidebarNav tree={koreanTree} />);

    expect(screen.getByLabelText("자료 폴더 펼치기")).toBeInTheDocument();
  });

  it("keeps a Korean fallback canonical href inside an English Area and expands its membership", () => {
    vi.mocked(usePathname).mockReturnValue("/posts/entries/korean/");
    render(
      <SidebarNav
        tree={{
          posts: [
            {
              name: "Security",
              slug: "security",
              type: "folder",
              lang: "en",
              urlPath: "/en/posts/areas/security/",
              children: [
                {
                  name: "Korean entry",
                  slug: "korean",
                  type: "file",
                  lang: "ko",
                  urlPath: "/posts/entries/korean/",
                },
              ],
            },
          ],
        }}
      />,
    );
    const entryLink = screen.getByRole("link", { name: "Korean entry" });
    expect(entryLink).toHaveAttribute("href", "/posts/entries/korean/");
    expect(entryLink).toHaveAttribute("aria-current", "page");
    expect(entryLink.querySelector("span")).toHaveAttribute("lang", "ko");
    expect(
      screen.getByRole("button", { name: /Collapse Security folder/i }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("opens a named mobile dialog, traps Tab, and returns focus on Escape", async () => {
    const toggleNav = vi.fn();
    const closeAll = vi.fn();
    vi.mocked(useMobileMenu).mockReturnValue({
      isNavOpen: true,
      isTocOpen: false,
      toggleNav,
      toggleToc: vi.fn(),
      closeAll,
    });
    vi.mocked(usePathname).mockReturnValue("/en/posts/top");
    render(<SidebarNav tree={mockTree} />);
    const trigger = screen.getByRole("button", { name: "Section navigation" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const dialog = document.getElementById(
      trigger.getAttribute("aria-controls")!,
    );
    expect(dialog).toHaveAttribute("role", "dialog");
    await waitFor(() =>
      expect(dialog?.contains(document.activeElement)).toBe(true),
    );
    const controls = Array.from(
      dialog!.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
    ).filter((control) => !control.closest("[hidden]"));
    controls[0].focus();
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(controls.at(-1)).toHaveFocus();
    const folderControls = screen
      .getAllByRole("button", { name: /(Expand|Collapse) folder folder/i })
      .map((button) => button.getAttribute("aria-controls"));
    expect(new Set(folderControls).size).toBe(folderControls.length);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(closeAll).toHaveBeenCalledOnce();
    expect(trigger).toHaveFocus();
  });

  it("closes the persistent mobile menu on link activation without restoring trigger focus", async () => {
    const closeAll = vi.fn();
    vi.mocked(useMobileMenu).mockReturnValue({
      isNavOpen: true,
      isTocOpen: false,
      toggleNav: vi.fn(),
      toggleToc: vi.fn(),
      closeAll,
    });
    vi.mocked(usePathname).mockReturnValue("/en/posts/top");
    render(<SidebarNav tree={mockTree} />);
    const dialog = screen.getByRole("dialog", { name: "Section navigation" });
    await waitFor(() =>
      expect(dialog.contains(document.activeElement)).toBe(true),
    );
    fireEvent.click(
      within(dialog).getByRole("link", { name: "Top Level Post" }),
    );
    expect(closeAll).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("button", { name: "Section navigation" }),
    ).not.toHaveFocus();
  });

  it("closes an open menu when the persistent layout pathname changes", async () => {
    const closeAll = vi.fn();
    vi.mocked(useMobileMenu).mockReturnValue({
      isNavOpen: true,
      isTocOpen: false,
      toggleNav: vi.fn(),
      toggleToc: vi.fn(),
      closeAll,
    });
    vi.mocked(usePathname).mockReturnValue("/en/posts/top");
    const { rerender } = render(<SidebarNav tree={mockTree} />);
    await waitFor(() =>
      expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(
        true,
      ),
    );
    const destination = document.createElement("button");
    document.body.append(destination);
    destination.focus();
    vi.mocked(usePathname).mockReturnValue("/en/posts/folder/nested");
    rerender(<SidebarNav tree={mockTree} />);
    expect(closeAll).toHaveBeenCalledOnce();
    expect(destination).toHaveFocus();
    destination.remove();
  });

  it("leaves disclosure navigation open and stops trapping focus when responsive CSS hides the dialog", async () => {
    const closeAll = vi.fn();
    vi.mocked(useMobileMenu).mockReturnValue({
      isNavOpen: true,
      isTocOpen: false,
      toggleNav: vi.fn(),
      toggleToc: vi.fn(),
      closeAll,
    });
    vi.mocked(usePathname).mockReturnValue("/en/posts/top");
    render(<SidebarNav tree={mockTree} />);
    const dialog = screen.getByRole("dialog", { name: "Section navigation" });
    await waitFor(() =>
      expect(dialog.contains(document.activeElement)).toBe(true),
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: /Expand folder folder/i }),
    );
    expect(closeAll).not.toHaveBeenCalled();
    const originalStyle = window.getComputedStyle;
    const styleSpy = vi
      .spyOn(window, "getComputedStyle")
      .mockImplementation((element) =>
        element === dialog
          ? new Proxy(originalStyle(element), {
              get(style, property) {
                return property === "display"
                  ? "none"
                  : Reflect.get(style, property);
              },
            })
          : originalStyle(element),
      );
    try {
      fireEvent.resize(window);
      expect(closeAll).toHaveBeenCalledOnce();
      const destination = document.createElement("button");
      document.body.append(destination);
      destination.focus();
      fireEvent.keyDown(window, { key: "Tab" });
      expect(destination).toHaveFocus();
      destination.remove();
    } finally {
      styleSpy.mockRestore();
    }
  });

  it("auto-expands route-less date folders to reveal the active page", () => {
    // TIL date trees nest route-less grouping folders
    // (year > month) that have no urlPath of their own. The active page
    // lives at the leaf, so its ancestor folders must open on mount.
    const dateTree = {
      til: [
        {
          slug: "2026",
          name: "2026",
          lang: "en",
          type: "folder" as const,
          children: [
            {
              slug: "05",
              name: "05",
              lang: "en",
              type: "folder" as const,
              children: [
                {
                  slug: "deep",
                  name: "deep",
                  title: "Deep TIL Page",
                  urlPath: "/til/2026/05/deep",
                  lang: "en",
                  type: "file" as const,
                },
              ],
            },
          ],
        },
      ],
    };

    vi.mocked(usePathname).mockReturnValue("/til/2026/05/deep");
    render(<SidebarNav tree={dateTree} />);

    // Without auto-expand the leaf link is not rendered at all.
    const activeLink = screen.getByText("Deep TIL Page").closest("a");
    expect(activeLink?.getAttribute("aria-current")).toBe("page");
  });

  it("highlight the active item based on pathname", () => {
    // Current test uses /en/posts/top
    // SidebarNav.tsx logic:
    // segments = ["en", "posts", "top"]
    // hasLanguagePrefix = supportedLanguages.includes("en") -> true
    // section = segments[1] -> "posts"
    // sectionTree = tree["posts"] -> exists

    vi.mocked(usePathname).mockReturnValue("/en/posts/top");
    render(<SidebarNav tree={mockTree} />);

    const activeLink = screen.getByText("Top Level Post").closest("a");

    // In SidebarNav, TreeItem calculates isDirectActive using normalized paths.
    // NormalizedNodePath will be /en/posts/top
    // NormalizedActiveSegment will be /en/posts/top
    // They should match.

    expect(activeLink?.getAttribute("aria-current")).toBe("page");
    expect(activeLink?.className).toContain("text-primary");
  });

  it("labels the reader hierarchy without archive panel chrome", () => {
    vi.mocked(usePathname).mockReturnValue("/en/posts/top");
    const { container } = render(
      <ReaderSidebarNav tree={mockTree} presentation="technical-reader" />,
    );

    expect(screen.getByText("Technical notes")).toBeInTheDocument();
    expect(screen.queryByText("Browse")).not.toBeInTheDocument();
    expect(container.querySelector(".notebook-chip")).toBeNull();
    expect(
      container.querySelector(
        '[data-navigation-presentation="technical-reader"]',
      ),
    ).toHaveClass("border-t");
  });
});
