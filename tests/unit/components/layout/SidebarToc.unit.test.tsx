import { render, screen, fireEvent, act } from "@testing-library/react";
import { SidebarToc } from "@/components/layout/SidebarToc";
import { tocStore } from "@/components/layout/TocStore";
import { describe, it, expect, vi, beforeEach } from "vitest";
import React from "react";

// Mock dependencies
vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({ language: "en" }),
}));

vi.mock("@/contexts/MobileMenuContext", () => ({
  useMobileMenu: () => ({
    isTocOpen: false,
    closeAll: vi.fn(),
  }),
}));

// Partially mock framer-motion
vi.mock("framer-motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("framer-motion")>();
  const React = await import("react");
  const Mock = React.forwardRef<HTMLElement, React.HTMLAttributes<HTMLElement>>(
    (props, ref) =>
      React.createElement(
        "div",
        { ...props, ref: ref as React.ForwardedRef<HTMLDivElement> },
        props.children,
      ),
  );
  Mock.displayName = "MotionMock";

  return {
    ...actual,
    motion: {
      div: Mock,
      nav: Mock,
    },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => (
      <>{children}</>
    ),
    overlayVariants: {},
    slideFromRightVariants: {},
  };
});

describe("SidebarToc", () => {
  const mockItems = [
    { id: "section-1", text: "Section 1", level: 1 },
    { id: "section-2", text: "Section 2", level: 2 },
  ];

  beforeEach(() => {
    tocStore.clear();
    // Use clear/setItems to ensure fresh state
    vi.restoreAllMocks();

    // Mock getElementById for scroll logic
    document.getElementById = vi.fn().mockImplementation((id) => {
      if (id === "section-1" || id === "section-2") {
        return {
          id,
          getBoundingClientRect: () => ({ top: 100 }), // Below threshold 160
        };
      }
      return null;
    });
  });

  it("should render items from tocStore", () => {
    render(<SidebarToc />);

    act(() => {
      tocStore.setItems(mockItems);
    });

    // Use getAllByText because Desktop/Mobile versions are both rendered
    expect(screen.getAllByText("Section 1").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Section 2").length).toBeGreaterThan(0);
    expect(screen.getAllByText("2").length).toBeGreaterThan(0); // items count
  });

  it("renders the desktop contents as a flat ruled rail with a plain count", () => {
    const { container } = render(<SidebarToc />);

    act(() => {
      tocStore.setItems(mockItems);
    });

    const navigation = screen.getByRole("navigation", {
      name: "Table of contents",
    });
    const rail = navigation.querySelector("[data-toc-rail]");

    expect(rail).toHaveClass("border-t");
    expect(rail).not.toHaveClass("rounded-lg");
    expect(container.querySelector(".notebook-chip")).toBeNull();
  });

  it("should highlight active item based on scroll", () => {
    // Mock getElementById for scroll logic
    document.getElementById = vi.fn().mockImplementation((id) => {
      if (id === "section-1") {
        return {
          id,
          getBoundingClientRect: () => ({ top: 100 }), // Below threshold 160 -> Active
        };
      }
      if (id === "section-2") {
        return {
          id,
          getBoundingClientRect: () => ({ top: 500 }), // Above threshold -> Inactive
        };
      }
      return null;
    });

    render(<SidebarToc />);

    act(() => {
      tocStore.setItems(mockItems);
    });

    // Manually trigger the scroll handler logic
    act(() => {
      window.dispatchEvent(new Event("scroll"));
    });

    // Find the link uniquely using role
    const links = screen.getAllByRole("link", { name: /Section 1/i });
    const activeLink = links[0]; // Take desktop or first one

    expect(activeLink).not.toBeNull();
    const className = activeLink?.className || "";
    expect(className).toContain("text-primary");
    expect(className).toContain("font-semibold");
  });

  it("keeps native anchor navigation so reduced-motion CSS owns scrolling", () => {
    window.scrollTo = vi.fn();

    render(<SidebarToc />);

    act(() => {
      tocStore.setItems(mockItems);
    });

    const link = screen.getByRole("link", { name: "Section 1" });
    fireEvent.click(link);

    expect(link).toHaveAttribute("href", "#section-1");
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});
