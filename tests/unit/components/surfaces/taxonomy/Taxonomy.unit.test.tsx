import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TaxonomySurface } from "@/components/surfaces/taxonomy/TaxonomySurface";
import { TaxonomyRail } from "@/components/system/compositions/TaxonomyRail";
import { TaxonomyScopeControls } from "@/components/system/compositions/TaxonomyScopeControls";
import React from "react";

const { languageState } = vi.hoisted(() => ({
  languageState: { value: "en" },
}));
const mockSearchParams = new URLSearchParams("scope=posts&sort=count");

vi.mock("next/navigation", () => ({
  usePathname: () => "/categories",
  useSearchParams: () => ({
    get: (key: string) => mockSearchParams.get(key),
  }),
}));

vi.mock("@/components/layout/LanguageContext", () => ({
  useLanguage: () => ({
    language: languageState.value,
    defaultLanguage: "en",
  }),
}));

describe("TaxonomySurface", () => {
  it("renders rail and content slots correctly", () => {
    render(
      <TaxonomySurface
        rail={<div data-testid="mock-rail">Rail Content</div>}
        content={<div data-testid="mock-content">Main Content</div>}
      />,
    );

    expect(screen.getByTestId("mock-rail")).toBeDefined();
    expect(screen.getByTestId("mock-content")).toBeDefined();
  });
});

describe("TaxonomyRail", () => {
  const mockItems = [
    { name: "Category 1", slug: "cat-1", count: 5 },
    { name: "Category 2", slug: "cat-2", count: 3 },
  ];
  const defaultProps = {
    items: mockItems,
    type: "categories" as const,
    language: "en",
    pathPrefix: "/posts",
    sampleSize: 10,
    railMode: "inline" as const,
    query: "",
    setQuery: vi.fn(),
  };

  it("renders one concise editorial search affordance instead of stacked instructions", () => {
    render(<TaxonomyRail {...defaultProps} />);

    expect(screen.getByRole("search", { name: "Categories" })).toBeDefined();
    expect(
      screen.getByRole("searchbox", { name: "Filter categories" }),
    ).toHaveAttribute("type", "search");
    expect(screen.queryByText("Categories")).toBeNull();
    expect(screen.queryByText("Type to narrow the list.")).toBeNull();
    expect(screen.getByPlaceholderText(/Filter categories…/i)).toBeDefined();
    expect(screen.queryByTestId("surface-shell")).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Category 1" })).toHaveAttribute(
      "href",
      "/posts/categories/cat-1/",
    );
  });

  it("calls setQuery when typing in filter input", () => {
    render(<TaxonomyRail {...defaultProps} />);

    const input = screen.getByPlaceholderText(/Filter categories…/i);
    fireEvent.change(input, { target: { value: "test-query" } });

    expect(defaultProps.setQuery).toHaveBeenCalledWith("test-query");
  });

  it("caps pasted filter input before it reaches taxonomy state", () => {
    const setQuery = vi.fn();
    render(<TaxonomyRail {...defaultProps} setQuery={setQuery} />);

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Filter categories" }),
      { target: { value: "x".repeat(200) } },
    );

    expect(setQuery).toHaveBeenLastCalledWith("x".repeat(128));
  });

  it("keeps type names in accessible labels without repeating them as headings", () => {
    const { rerender } = render(
      <TaxonomyRail {...defaultProps} type="categories" />,
    );
    expect(screen.getByRole("search", { name: "Categories" })).toBeDefined();
    expect(
      screen.getByRole("searchbox", { name: "Filter categories" }),
    ).toBeDefined();
    expect(screen.queryByText("Categories")).toBeNull();

    rerender(<TaxonomyRail {...defaultProps} type="tags" />);
    expect(screen.getByRole("search", { name: "Tags" })).toBeDefined();
    expect(
      screen.getByRole("searchbox", { name: "Filter tags" }),
    ).toBeDefined();
    expect(screen.queryByText("Tags")).toBeNull();
  });

  it("renders localized placeholders", () => {
    const { rerender } = render(
      <TaxonomyRail {...defaultProps} language="ko" type="tags" />,
    );
    expect(screen.getByPlaceholderText("태그 필터링…")).toBeDefined();

    rerender(
      <TaxonomyRail {...defaultProps} language="ko" type="categories" />,
    );
    expect(screen.getByLabelText("카테고리 필터")).toBeDefined();
    expect(screen.getByPlaceholderText("카테고리 필터링…")).toBeDefined();
  });

  it("renders the localized series rail without duplicating its prompt", () => {
    const onRepresentativeSelect = vi.fn();

    const { rerender } = render(
      <TaxonomyRail
        {...defaultProps}
        language="ko"
        type="series"
        railMode="sticky"
        sampleSize={1}
        onRepresentativeSelect={onRepresentativeSelect}
      />,
    );

    expect(screen.getByRole("search", { name: "시리즈" })).toBeDefined();
    expect(
      screen.getByRole("searchbox", { name: "시리즈 필터" }),
    ).toBeDefined();
    expect(screen.queryByText("시리즈")).toBeNull();
    expect(screen.queryByText("검색어를 입력해 목록을 좁히세요.")).toBeNull();
    expect(screen.getByPlaceholderText("시리즈 필터링…")).toBeDefined();
    expect(screen.getAllByRole("link")).toHaveLength(1);
    const representative = screen.getByRole("link", { name: "Category 1" });
    expect(representative).toHaveAttribute("href", "/posts/series/cat-1/");
    representative.focus();
    expect(representative).toHaveFocus();
    fireEvent.click(representative);
    expect(onRepresentativeSelect).toHaveBeenCalledWith(mockItems[0]);
    onRepresentativeSelect.mockClear();
    fireEvent.change(screen.getByPlaceholderText("시리즈 필터링…"), {
      target: { value: "design" },
    });
    expect(onRepresentativeSelect).not.toHaveBeenCalled();

    rerender(
      <TaxonomyRail
        {...defaultProps}
        language="en"
        type="series"
        railMode="sticky"
      />,
    );
    expect(screen.getByRole("search", { name: "Series" })).toBeDefined();
    expect(
      screen.getByRole("searchbox", { name: "Filter series" }),
    ).toBeDefined();
  });
});

describe("TaxonomyScopeControls", () => {
  beforeEach(() => {
    languageState.value = "en";
  });

  it("uses first-class Korean section labels", () => {
    languageState.value = "ko";
    render(<TaxonomyScopeControls sectionIds={["posts", "blog", "til"]} />);

    expect(screen.getByRole("link", { name: "기술 노트" })).toBeDefined();
    expect(screen.getByRole("link", { name: "에세이와 기록" })).toBeDefined();
    expect(screen.getByRole("link", { name: "TIL" })).toBeDefined();
  });

  it("renders labeled native navigation links with active aria-current state", () => {
    const { container } = render(
      <TaxonomyScopeControls sectionIds={["posts", "blog", "til"]} />,
    );

    expect(screen.queryAllByRole("tablist")).toHaveLength(0);
    expect(
      screen.getByRole("navigation", { name: /taxonomy section scope/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("navigation", { name: /taxonomy sort order/i }),
    ).toBeDefined();

    expect(
      screen.getByRole("link", { name: "Technical notes" }),
    ).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Count" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(container.querySelectorAll("svg")).toHaveLength(0);
  });

  it("round-trips scope and sort through hrefs without dropping query state", () => {
    render(<TaxonomyScopeControls sectionIds={["posts", "blog", "til"]} />);

    expect(screen.getByRole("link", { name: "All" })).toHaveAttribute(
      "href",
      "/categories?sort=count",
    );
    expect(
      screen.getByRole("link", { name: "Technical notes" }),
    ).toHaveAttribute("href", "/categories?scope=posts&sort=count");
    expect(screen.getByRole("link", { name: "Blog" })).toHaveAttribute(
      "href",
      "/categories?scope=blog&sort=count",
    );
    expect(screen.getByRole("link", { name: "TIL" })).toHaveAttribute(
      "href",
      "/categories?scope=til&sort=count",
    );
    expect(screen.getByRole("link", { name: "Latest update" })).toHaveAttribute(
      "href",
      "/categories?scope=posts",
    );
    expect(screen.getByRole("link", { name: "Count" })).toHaveAttribute(
      "href",
      "/categories?scope=posts&sort=count",
    );
    expect(screen.getByRole("link", { name: "Name" })).toHaveAttribute(
      "href",
      "/categories?scope=posts&sort=name",
    );
  });
});
