import { HeaderNav } from "@/components/layout/HeaderNav";
import type { MenuItem } from "@/lib/config/site-config";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/posts/",
}));

vi.mock("framer-motion", () => ({
  LayoutGroup: ({ children }: { children: React.ReactNode }) => children,
  motion: {
    div: (props: React.HTMLAttributes<HTMLDivElement>) => <div {...props} />,
  },
}));

const menuItems = [
  {
    identifier: "about",
    name: "About",
    localizedName: { default: "About", ko: "소개", en: "About" },
    url: "/about/",
    weight: 50,
  },
  {
    identifier: "posts",
    name: "Technical notes",
    localizedName: {
      default: "Technical notes",
      ko: "기술 노트",
      en: "Technical notes",
    },
    url: "/posts/",
    weight: 10,
  },
  {
    identifier: "blog",
    name: "Essays & journal",
    localizedName: {
      default: "Essays & journal",
      ko: "에세이와 기록",
      en: "Essays & journal",
    },
    url: "/blog/",
    weight: 20,
  },
  { identifier: "til", name: "TIL", url: "/til/", weight: 30 },
  {
    identifier: "search",
    name: "Search",
    localizedName: { default: "Search", ko: "검색", en: "Search" },
    url: "/search/",
    weight: 40,
  },
  { identifier: "series", name: "Series", url: "/series/" },
] as MenuItem[];

describe("HeaderNav", () => {
  it("presents the approved Korean editorial order and links search out", () => {
    render(
      <HeaderNav
        menuItems={menuItems}
        language="ko"
        toLocalizedPath={(path) => path}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "주요 탐색" });
    const items = Array.from(nav.querySelectorAll("a, button"));
    expect(items.map((item) => item.textContent)).toEqual([
      "기술 노트",
      "에세이와 기록",
      "TIL",
      "검색",
      "소개",
    ]);
    expect(items[0]).toHaveAttribute("aria-current", "page");
    for (const item of items) {
      expect(item).toHaveClass("min-w-11");
      expect(item).toHaveClass("justify-center");
    }

    // A real href, not a click handler: the page it reaches is the only search
    // surface now, so it must open in a new tab and survive a dead script.
    const searchTrigger = screen.getByRole("link", { name: "검색" });
    expect(searchTrigger).toHaveAttribute("data-search-trigger", "");
    expect(searchTrigger).toHaveAttribute("href", "/search/");
    expect(nav.querySelectorAll("button")).toHaveLength(0);
  });

  it("keeps English first-class and localizes section paths", () => {
    render(
      <HeaderNav
        menuItems={menuItems}
        language="en"
        toLocalizedPath={(path) => `/en${path}`}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(
      within(nav).getByRole("link", { name: "Technical notes" }),
    ).toHaveAttribute("href", "/en/posts/");
    expect(
      within(nav).getByRole("link", { name: "Essays & journal" }),
    ).toHaveAttribute("href", "/en/blog/");
    expect(within(nav).queryByRole("link", { name: "Series" })).toBeNull();
    expect(within(nav).getByRole("link", { name: "Search" })).toHaveAttribute(
      "href",
      "/en/search/",
    );
  });

  it("keeps search reachable when primary navigation is sparse", () => {
    render(
      <HeaderNav
        menuItems={[{ identifier: "posts", name: "Posts", url: "/posts/" }]}
        language="ko"
        toLocalizedPath={(path) => path}
      />,
    );

    expect(screen.getByRole("link", { name: "검색" })).toHaveAttribute(
      "href",
      "/search/",
    );
  });

  it("respects configured weights, exact legacy names, titles and search destinations", () => {
    render(
      <HeaderNav
        menuItems={[
          {
            identifier: "posts",
            name: "Custom notes",
            url: "/posts/",
            weight: 30,
            title: "Read my notes",
          },
          {
            identifier: "about",
            name: "Custom about",
            url: "/about/",
            weight: 10,
          },
          {
            identifier: "search",
            name: "Find writing",
            url: "/search/?scope=posts",
            weight: 20,
            title: "Find published writing",
          },
          { identifier: "tags", name: "Tags", url: "/tags/", weight: 0 },
        ]}
        language="ko"
        toLocalizedPath={(path) => `/ko${path}`}
      />,
    );
    const links = within(screen.getByRole("navigation")).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Custom about",
      "Find writing",
      "Custom notes",
    ]);
    expect(links[1]).toHaveAttribute("href", "/ko/search/?scope=posts");
    expect(links[1]).toHaveAttribute("title", "Find published writing");
    expect(links[2]).toHaveAttribute("title", "Read my notes");
  });

  it("shows the business menu without search and ends with the blog link", () => {
    render(
      <HeaderNav
        menuItems={[
          {
            identifier: "inquiry",
            name: "Inquiry",
            localizedName: { default: "Inquiry", ko: "문의", en: "Inquiry" },
            url: "/#inquiry",
            weight: 20,
          },
          {
            identifier: "offers",
            name: "What I do",
            localizedName: {
              default: "What I do",
              ko: "하는 일",
              en: "What I do",
            },
            url: "/#offers",
            weight: 10,
          },
        ]}
        language="en"
        defaultLanguage="ko"
        site="business"
        crossLink={{
          identifier: "blog",
          name: "Blog",
          localizedName: { default: "블로그", ko: "블로그", en: "Blog" },
          url: "https://buenhyden.github.io/",
        }}
        toLocalizedPath={(path) => `/en${path}`}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Primary navigation" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "What I do",
      "Inquiry",
      "Blog",
    ]);
    expect(within(nav).queryByText("Search")).not.toBeInTheDocument();
    expect(links.at(-1)).toHaveAttribute(
      "href",
      "https://buenhyden.github.io/en/",
    );
    expect(links.at(-1)).toHaveAttribute("data-cross-site");
  });
});
