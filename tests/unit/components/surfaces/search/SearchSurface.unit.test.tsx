import { SearchSurface } from "@/components/surfaces/search/SearchSurface";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot } from "react-dom/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  SearchCatalogue,
  SearchRuntimeConfig,
} from "@/lib/search/search-engine";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";

const mocks = vi.hoisted(() => ({
  initialQuery: "",
  loadSearchEngine: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("@/lib/search/search-engine", () => ({
  SEARCH_QUERY_MAX_LENGTH: 200,
  loadSearchEngine: mocks.loadSearchEngine,
  normalizeSearchQuery: (value: unknown) =>
    typeof value === "string"
      ? Array.from(value.trim().replace(/\s+/g, " ")).slice(0, 200).join("")
      : "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace }),
  useSearchParams: () => new URLSearchParams(mocks.initialQuery),
}));

const pageText = {
  title: { default: "Search", ko: "검색", en: "Search" },
  description: { default: "", ko: "", en: "" },
  kicker: { default: "Search", ko: "검색", en: "Search" },
  heading: { default: "Search", ko: "검색", en: "Search" },
  intro: { default: "", ko: "", en: "" },
  indexedEntries: { default: "entries", ko: "개 글", en: "entries" },
  sections: { default: "sections", ko: "섹션", en: "sections" },
  loading: { default: "Loading", ko: "불러오는 중", en: "Loading" },
  retryLoad: {
    default: "Retry loading search",
    ko: "검색 다시 불러오기",
    en: "Retry loading search",
  },
  resultCount: {
    default: "{count} results",
    ko: "{count}개 결과",
    en: "{count} results",
  },
  resultCountOne: {
    default: "{count} result",
    ko: "{count}개 결과",
    en: "{count} result",
  },
  recoveryLabel: {
    default: "Browse a reading path",
    ko: "읽기 경로 둘러보기",
    en: "Browse a reading path",
  },
  recoveryCategories: {
    default: "Categories",
    ko: "카테고리",
    en: "Categories",
  },
  recoveryTags: { default: "Tags", ko: "태그", en: "Tags" },
  recoverySeries: { default: "Series", ko: "시리즈", en: "Series" },
  // Migrated off the removed modal block: the page is the only search surface
  // now, so it owns its own input and status copy.
  inputLabel: {
    default: "Search the notebook",
    ko: "노트 검색",
    en: "Search the notebook",
  },
  placeholder: { default: "Search", ko: "검색", en: "Search" },
  noResults: {
    default: "No results for “{query}”.",
    ko: "“{query}”에 대한 결과가 없습니다.",
    en: "No results for “{query}”.",
  },
  error: {
    default: "Search unavailable",
    ko: "검색을 사용할 수 없습니다",
    en: "Search unavailable",
  },
  empty: { default: "Enter a query", ko: "검색어 입력", en: "Enter a query" },
};

const search = vi.fn();

function renderSurface(
  language: "ko" | "en" = "en",
  defaultLanguage: "ko" | "en" = "ko",
  catalogue?: SearchCatalogue,
  runtimeConfig?: SearchRuntimeConfig,
) {
  return render(
    <main>
      <SearchSurface
        language={language}
        defaultLanguage={defaultLanguage}
        pageText={pageText}
        sectionText={{
          posts: { default: "Posts", ko: "글", en: "Posts" },
          blog: { default: "Blog", ko: "블로그", en: "Blog" },
          til: { default: "TIL", ko: "오늘 배운 것", en: "TIL" },
        }}
        catalogue={catalogue}
        runtimeConfig={runtimeConfig}
      />
    </main>,
  );
}

beforeEach(() => {
  mocks.initialQuery = "";
  mocks.loadSearchEngine.mockReset();
  mocks.replace.mockReset();
  search.mockReset();
});

describe("SearchSurface", () => {
  it("hydrates a static search page entered with invalid URL facets without a mismatch", async () => {
    mocks.initialQuery = "";
    mocks.loadSearchEngine.mockReturnValue(new Promise(() => {}));
    const element = (
      <SearchSurface
        language="en"
        defaultLanguage="ko"
        pageText={pageText}
        sectionText={{}}
      />
    );
    const markup = renderToString(element);
    mocks.initialQuery =
      "q=probe&area=invalid-area&view=invalid-view&x=one&x=two";
    const container = document.createElement("div");
    container.innerHTML = markup;
    document.body.append(container);
    const errors: unknown[] = [];
    let hydrated: ReturnType<typeof hydrateRoot>;
    await act(async () => {
      hydrated = hydrateRoot(container, element, {
        onRecoverableError: (error) => errors.push(error),
      });
    });
    expect(errors).toEqual([]);
    expect(container.textContent).toContain(
      "The selected area filter is unavailable and was not applied.",
    );
    await act(async () => hydrated!.unmount());
    container.remove();
  });
  it("shows all matches in batches and focuses the first newly shown result", async () => {
    mocks.initialQuery = "q=alpha";
    search.mockReturnValue(
      Array.from({ length: 25 }, (_, i) => ({
        key: `en::${i}`,
        title: `Result ${i + 1}`,
        urlPath: `/en/blog/${i}/`,
        section: "blog",
        lang: "en",
      })),
    );
    mocks.loadSearchEngine.mockResolvedValue({ search });
    const { container } = renderSurface("en", "ko", undefined, { limit: 10 });
    await waitFor(() =>
      expect(
        container.querySelectorAll("[data-search-page-result]"),
      ).toHaveLength(10),
    );
    expect(screen.getByText(/10 of 25/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show more results" }));
    expect(
      container.querySelectorAll("[data-search-page-result]"),
    ).toHaveLength(20);
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Result 11" })).toHaveFocus(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Show more results" }));
    expect(
      container.querySelectorAll("[data-search-page-result]"),
    ).toHaveLength(25);
    expect(mocks.replace).not.toHaveBeenCalled();
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "beta" },
    });
    expect(
      container.querySelectorAll("[data-search-page-result]"),
    ).toHaveLength(10);
  });

  it("explains and clears an invalid form and keeps a retired kind parameter as opaque", async () => {
    mocks.initialQuery = "q=alpha&form=bogus&kind=note&x=1&x=2";
    window.history.replaceState(
      null,
      "",
      `/en/search/?${mocks.initialQuery}#results`,
    );
    const replaceState = vi.spyOn(window.history, "replaceState");
    search.mockReturnValue([]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface("en");
    expect(
      await screen.findByText(
        "The selected form filter is unavailable and was not applied.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Clear invalid form filter" }),
    );
    expect(screen.getByRole("combobox", { name: "Form" })).toHaveFocus();
    expect(replaceState).toHaveBeenCalledWith(
      null,
      "",
      "/en/search/?q=alpha&kind=note&x=1&x=2#results",
    );
    expect(window.location.search).toBe("?q=alpha&kind=note&x=1&x=2");
    expect(window.location.hash).toBe("#results");
    expect(mocks.replace).not.toHaveBeenCalled();
    replaceState.mockRestore();
    window.history.replaceState(null, "", "/");
  });
  it.each(["area", "view"] as const)(
    "explains an invalid %s and clears only that family",
    async (family) => {
      mocks.initialQuery = `q=alpha&${family}=unknown&kind=reference&x=1&x=2`;
      window.history.replaceState(
        null,
        "",
        `/en/search/?${mocks.initialQuery}#results`,
      );
      const replaceState = vi.spyOn(window.history, "replaceState");
      search.mockReturnValue([]);
      mocks.loadSearchEngine.mockResolvedValue({ search });
      renderSurface("en");
      expect(
        await screen.findByText(
          `The selected ${family} filter is unavailable and was not applied.`,
        ),
      ).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole("button", { name: `Clear invalid ${family} filter` }),
      );
      expect(
        screen.getByRole("combobox", {
          name: family === "area" ? "Area" : "View",
        }),
      ).toHaveFocus();
      expect(replaceState).toHaveBeenCalledWith(
        null,
        "",
        "/en/search/?q=alpha&kind=reference&x=1&x=2#results",
      );
      expect(window.location.search).toBe("?q=alpha&kind=reference&x=1&x=2");
      expect(mocks.replace).not.toHaveBeenCalled();
      replaceState.mockRestore();
      window.history.replaceState(null, "", "/");
    },
  );
  it("resets the revealed result count when an effective facet changes", async () => {
    mocks.initialQuery = "q=alpha";
    search.mockReturnValue(
      Array.from({ length: 25 }, (_, i) => ({
        key: `en::${i}`,
        title: `Result ${i + 1}`,
        urlPath: `/en/blog/${i}/`,
        section: "blog",
        lang: "en",
      })),
    );
    mocks.loadSearchEngine.mockResolvedValue({ search });
    const view = renderSurface("en");
    await screen.findByRole("button", { name: "Show more results" });
    fireEvent.click(screen.getByRole("button", { name: "Show more results" }));
    expect(
      view.container.querySelectorAll("[data-search-page-result]"),
    ).toHaveLength(20);
    mocks.initialQuery = "q=alpha&form=reference";
    view.rerender(
      <main>
        <SearchSurface
          language="en"
          defaultLanguage="ko"
          pageText={pageText}
          sectionText={{}}
        />
      </main>,
    );
    expect(
      view.container.querySelectorAll("[data-search-page-result]"),
    ).toHaveLength(10);
    mocks.initialQuery = "q=alpha";
    view.rerender(
      <main>
        <SearchSurface
          language="en"
          defaultLanguage="ko"
          pageText={pageText}
          sectionText={{}}
        />
      </main>,
    );
    expect(
      view.container.querySelectorAll("[data-search-page-result]"),
    ).toHaveLength(10);
  });
  it("resets the visible batch when the engine configuration changes", async () => {
    mocks.initialQuery = "q=alpha";
    search.mockReturnValue(
      Array.from({ length: 25 }, (_, i) => ({
        key: `en::${i}`,
        title: `Result ${i + 1}`,
        urlPath: `/en/blog/${i}/`,
        section: "blog",
        lang: "en",
      })),
    );
    mocks.loadSearchEngine.mockResolvedValue({ search });
    const view = renderSurface("en", "ko", undefined, {
      limit: 10,
      threshold: 0.3,
    });
    await screen.findByRole("button", { name: "Show more results" });
    fireEvent.click(screen.getByRole("button", { name: "Show more results" }));
    expect(
      view.container.querySelectorAll("[data-search-page-result]"),
    ).toHaveLength(20);
    view.rerender(
      <main>
        <SearchSurface
          language="en"
          defaultLanguage="ko"
          pageText={pageText}
          sectionText={{}}
          runtimeConfig={{ limit: 10, threshold: 0.4 }}
        />
      </main>,
    );
    await waitFor(() =>
      expect(
        view.container.querySelectorAll("[data-search-page-result]"),
      ).toHaveLength(10),
    );
  });
  it.each(["ko", "en"] as const)(
    "renders inspected result media for the canonical identity in %s",
    async (language) => {
      mocks.initialQuery = "q=alpha";
      const urlPath = `${language === "en" ? "/en" : ""}/blog/alpha/`;
      const thumbnail: ResolvedThumbnail = {
        src: "/images/editorial/alpha.webp",
        width: 1200,
        height: 800,
        alt: "A notebook beside a book",
        semanticRole: "informative",
        origin: "registered",
      };
      search.mockReturnValue([
        {
          key: `${language}::${urlPath}`,
          title: "Alpha",
          urlPath,
          section: "blog",
          lang: language,
          thumbnail,
        },
      ]);
      mocks.loadSearchEngine.mockResolvedValue({ search });
      const { container } = renderSurface(language);

      await waitFor(() =>
        expect(
          container.querySelectorAll("[data-search-page-result]"),
        ).toHaveLength(1),
      );
      const image = screen.getByRole("img", { name: thumbnail.alt });
      expect(image).toHaveAttribute("src", thumbnail.src);
      expect(image).toHaveAttribute("width", "1200");
      expect(image).toHaveAttribute("height", "800");
      expect(image.closest("[data-thumbnail-slot]")).toHaveAttribute(
        "data-thumbnail-slot",
        "search-result",
      );
      expect(screen.getByRole("link", { name: "Alpha" })).toHaveAttribute(
        "href",
        urlPath,
      );
    },
  );

  it("keeps per-result media attached to its own canonical link", async () => {
    mocks.initialQuery = "q=alpha";
    search.mockReturnValue([
      {
        key: "en::/en/blog/alpha/",
        title: "Alpha",
        urlPath: "/en/blog/alpha/",
        section: "blog",
        lang: "en",
      },
    ]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    const thumbnail: ResolvedThumbnail = {
      src: "/images/editorial/other.webp",
      width: 800,
      height: 600,
      alt: "Other writing",
      semanticRole: "informative",
      origin: "registered",
    };
    search.mockReturnValue([
      ...search.getMockImplementation()!(),
      {
        key: "en::/en/blog/other/",
        title: "Other writing",
        urlPath: "/en/blog/other/",
        section: "blog",
        lang: "en",
        thumbnail,
      },
    ]);
    const { container } = renderSurface("en");
    await waitFor(() =>
      expect(
        container.querySelectorAll("[data-search-page-result]"),
      ).toHaveLength(2),
    );
    expect(
      screen.getByRole("link", { name: "Alpha" }).querySelector("img"),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: "Other writing" }).querySelector("img"),
    ).toHaveAttribute("src", thumbnail.src);
    expect(screen.getByRole("link", { name: "Alpha" })).toHaveAttribute(
      "href",
      "/en/blog/alpha/",
    );
  });

  it.each(["ko", "en"] as const)(
    "keeps registered form and Area labels visible beside decorative art in %s",
    async (language) => {
      mocks.initialQuery = "q=alpha";
      search.mockReturnValue([
        {
          key: `${language}::/alpha/`,
          title: "Alpha",
          urlPath: "/alpha/",
          section: "posts",
          lang: language,
          contentKind: "reference",
          knowledgeAreas: ["security"],
          thumbnail: {
            src: "/images/common/area-security.webp",
            width: 512,
            height: 512,
            alt: "",
            semanticRole: "decorative",
            origin: "registered",
          },
        },
      ]);
      mocks.loadSearchEngine.mockResolvedValue({ search });
      const { container } = renderSurface(language, "ko", {
        forms: [
          {
            key: "reference",
            code: "R",
            label: { ko: "참조", en: "Reference" },
          },
        ],
        areas: [
          {
            id: "sec",
            slug: "security",
            label: { ko: "보안", en: "Security" },
          },
        ],
        views: [],
      });
      await screen.findByRole("link", { name: "Alpha" });
      expect(
        container.querySelector("[data-search-result-classification]"),
      ).toHaveTextContent(
        language === "ko" ? "참조 · 보안" : "Reference · Security",
      );
      expect(container.querySelector("img")).toHaveAttribute("alt", "");
      expect(
        container.querySelectorAll("[data-search-page-result] img"),
      ).toHaveLength(1);
    },
  );

  it("keeps the result link and excerpt readable when its image fails", async () => {
    mocks.initialQuery = "q=alpha";
    search.mockReturnValue([
      {
        key: "en::/en/blog/alpha/",
        title: "Alpha",
        description: "The authored excerpt",
        urlPath: "/en/blog/alpha/",
        section: "blog",
        lang: "en",
        thumbnail: {
          src: "/images/editorial/alpha.webp",
          width: 800,
          height: 600,
          alt: "A notebook",
          semanticRole: "informative",
          origin: "registered",
        },
      },
    ]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    const { container } = renderSurface("en");
    fireEvent.error(await screen.findByRole("img", { name: "A notebook" }));
    expect(container.querySelector("img,[data-thumbnail-slot]")).toBeNull();
    expect(screen.getByText("The authored excerpt")).toBeVisible();
    expect(screen.getByRole("link", { name: "Alpha" })).toHaveAttribute(
      "href",
      "/en/blog/alpha/",
    );
  });

  it("passes the server's runtime DTO to the actual engine loader", async () => {
    mocks.loadSearchEngine.mockResolvedValue({ search });
    const runtimeConfig = {
      threshold: 0.1,
      limit: 2,
      keys: ["title"],
    } as const;
    renderSurface("en", "ko", undefined, runtimeConfig);
    await waitFor(() =>
      expect(mocks.loadSearchEngine).toHaveBeenCalledWith(
        undefined,
        runtimeConfig,
      ),
    );
  });
  it.each(["ko", "en"] as const)(
    "uses registered Area, form and View controls in %s without losing the query",
    async (language) => {
      const catalogue = {
        areas: [
          {
            id: "sec",
            slug: "security",
            label: { ko: "보안", en: "Security" },
          },
        ],
        forms: [
          {
            key: "reference",
            code: "R",
            label: { ko: "참조", en: "Reference" },
          },
        ],
        views: [
          {
            key: "backend",
            label: { ko: "백엔드", en: "Backend" },
            members: ["security"],
          },
        ],
      };
      mocks.initialQuery =
        "q=alpha&area=security&form=reference&view=backend&opaque=keep";
      search.mockReturnValue([]);
      mocks.loadSearchEngine.mockResolvedValue({ search });
      renderSurface(language, "ko", catalogue);
      await waitFor(() =>
        expect(search).toHaveBeenCalledWith("alpha", {
          language,
          limit: "all",
          catalogue,
          scope: [
            { family: "form", key: "reference" },
            { family: "area", key: "security" },
            { family: "view", key: "backend" },
          ],
        }),
      );
      expect(
        screen.getByRole("option", {
          name: language === "ko" ? "보안" : "Security",
        }),
      ).toBeInTheDocument();
      fireEvent.change(
        screen.getByRole("combobox", {
          name: language === "ko" ? "지식 영역" : "Area",
        }),
        { target: { value: "" } },
      );
      const href = new URL(
        mocks.replace.mock.lastCall![0],
        "https://example.test",
      );
      expect(href.pathname).toBe(
        language === "ko" ? "/search/" : "/en/search/",
      );
      expect(href.searchParams.has("area")).toBe(false);
      expect(href.searchParams.get("q")).toBe("alpha");
      expect(href.searchParams.get("form")).toBe("reference");
      expect(href.searchParams.get("view")).toBe("backend");
      expect(href.searchParams.get("opaque")).toBe("keep");
    },
  );
  it("announces a scope-only result count and exposes registered facets", async () => {
    mocks.initialQuery = "form=reference";
    search.mockReturnValue([
      {
        key: "a",
        title: "Scoped note",
        urlPath: "/posts/a/",
        section: "posts",
        lang: "en",
      },
    ]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface();
    await waitFor(() =>
      expect(document.querySelector("[data-surface='search']")).toHaveAttribute(
        "data-search-state",
        "results",
      ),
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 result");
    expect(screen.getByRole("combobox", { name: "Form" })).toBeInTheDocument();
  });

  it("announces zero results for a scope-only empty selection", async () => {
    mocks.initialQuery = "form=reference";
    search.mockReturnValue([]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface();
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("0 results"),
    );
    expect(document.querySelector("[data-surface='search']")).toHaveAttribute(
      "data-search-state",
      "empty",
    );
  });
  it("preserves form and duplicate opaque values when editing the Korean query", async () => {
    mocks.initialQuery = "form=reference&q=network&view=a&view=b";
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface("ko");

    await waitFor(() =>
      expect(search).toHaveBeenCalledWith("network", {
        language: "ko",
        limit: "all",
        scope: { family: "form", key: "reference" },
      }),
    );
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "algorithm" },
    });

    const [href, options] = mocks.replace.mock.lastCall!;
    const next = new URL(href, "https://example.test");
    expect(next.pathname).toBe("/search/");
    expect(next.searchParams.get("q")).toBe("algorithm");
    expect(next.searchParams.get("form")).toBe("reference");
    expect(next.searchParams.getAll("view")).toEqual(["a", "b"]);
    expect(options).toEqual({ scroll: false });
  });

  it.each([
    [
      "a retired pillar parameter as opaque state",
      "pillar=machine-learning-ai&q=network&view=a",
      undefined,
      "/search/",
    ],
    [
      "form beside a retired pillar parameter",
      "form=tutorial&pillar=machine-learning-ai&q=network",
      { family: "form", key: "tutorial" },
      "/search/",
    ],
    [
      "an unknown pillar parameter before a valid form",
      "pillar=unknown&form=reference&q=network",
      { family: "form", key: "reference" },
      "/search/",
    ],
    [
      "duplicate form and view",
      "form=reference&form=tutorial&view=a&view=b&q=network",
      { family: "form", key: "reference" },
      "/search/",
    ],
    [
      "English route",
      "form=reference&q=network&view=a&view=b",
      { family: "form", key: "reference" },
      "/en/search/",
    ],
  ] as const)(
    "retains %s and its effective scope",
    async (_name, initial, scope, pathname) => {
      mocks.initialQuery = initial;
      mocks.loadSearchEngine.mockResolvedValue({ search });
      const { container } = renderSurface(
        pathname === "/en/search/" ? "en" : "ko",
      );

      await waitFor(() =>
        expect(search).toHaveBeenCalledWith("network", {
          language: pathname === "/en/search/" ? "en" : "ko",
          limit: "all",
          scope,
        }),
      );
      if (scope === undefined) {
        expect(
          container.querySelector("[data-search-classification]"),
        ).toBeNull();
      }
      fireEvent.change(screen.getByRole("searchbox"), {
        target: { value: "algorithm" },
      });
      const [href, options] = mocks.replace.mock.lastCall!;
      const next = new URL(href, "https://example.test");
      expect(next.pathname).toBe(pathname);
      expect(next.searchParams.get("q")).toBe("algorithm");
      const before = new URLSearchParams(initial);
      before.delete("q");
      next.searchParams.delete("q");
      expect([...next.searchParams]).toEqual([...before]);
      expect(options).toEqual({ scroll: false });
    },
  );

  it.each([
    ["ko", "form=reference&q=network&q=old&view=a&view=b", "/search/"],
    [
      "en",
      "pillar=machine-learning-ai&q=network&q=old&view=a&view=b",
      "/en/search/",
    ],
    ["ko", "q=network&q=old", "/search/"],
    ["en", "q=network&q=old", "/en/search/"],
  ] as const)(
    "clears all q values on %s while retaining non-q state",
    async (language, initial, pathname) => {
      mocks.initialQuery = initial;
      mocks.loadSearchEngine.mockResolvedValue({ search });
      renderSurface(language);
      await waitFor(() =>
        expect(mocks.loadSearchEngine).toHaveBeenCalledTimes(1),
      );

      fireEvent.change(screen.getByRole("searchbox"), {
        target: { value: "" },
      });
      const [href, options] = mocks.replace.mock.lastCall!;
      const next = new URL(href, "https://example.test");
      const before = new URLSearchParams(initial);
      before.delete("q");
      expect(next.pathname).toBe(pathname);
      expect(next.searchParams.getAll("q")).toEqual([]);
      expect([...next.searchParams]).toEqual([...before]);
      if ([...before].length === 0) expect(href).toBe(pathname);
      expect(options).toEqual({ scroll: false });
    },
  );

  it("encodes query-looking Korean text only as q", async () => {
    mocks.initialQuery = "form=reference&q=network";
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface("ko");
    await waitFor(() =>
      expect(search).toHaveBeenCalledWith("network", {
        language: "ko",
        limit: "all",
        scope: { family: "form", key: "reference" },
      }),
    );
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "  한글   & form=tutorial  " },
    });
    const [href] = mocks.replace.mock.lastCall!;
    const params = new URL(href, "https://example.test").searchParams;
    expect(params.get("q")).toBe("한글 & form=tutorial");
    expect(params.getAll("form")).toEqual(["reference"]);
    expect(params.has("tutorial")).toBe(false);
  });

  it("keeps the idle state actionable after the shared index loads", async () => {
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface();

    await expect(screen.findByRole("status")).resolves.toHaveTextContent(
      "Enter a query",
    );
    expect(screen.getAllByRole("main")).toHaveLength(1);
    const surface = document.querySelector("[data-surface='search']");
    expect(surface).toHaveAttribute("data-surface", "search");
    expect(surface).toHaveAttribute("data-search-presentation", "formal");
    expect(surface).toHaveAttribute("data-search-state", "idle");
    expect(screen.getByRole("search", { name: "Search" })).toBeInTheDocument();
    expect(
      screen.getByText("Search the notebook", { selector: "label" }),
    ).not.toHaveClass("sr-only");
    expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute(
      "href",
      "/en/posts/",
    );
  });

  it("keeps a full, announced result set and persists the encoded query", async () => {
    search.mockReturnValue([
      {
        key: "en::/posts/alpha/",
        title: "Alpha",
        urlPath: "/posts/alpha/",
        section: "posts",
        lang: "en",
      },
    ]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface();

    const input = screen.getByRole("searchbox", {
      name: "Search the notebook",
    });
    fireEvent.change(input, { target: { value: "alpha & beta" } });

    await waitFor(() =>
      expect(search).toHaveBeenCalledWith("alpha & beta", {
        language: "en",
        scope: undefined,
        limit: "all",
      }),
    );
    expect(screen.getByRole("link", { name: "Alpha" })).toHaveAttribute(
      "href",
      "/posts/alpha/",
    );
    expect(screen.getByRole("status")).toHaveTextContent(/^1 result$/);
    expect(document.querySelector("[data-surface='search']")).toHaveAttribute(
      "data-search-state",
      "results",
    );
    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/en/search/?q=alpha+%26+beta",
      { scroll: false },
    );
  });

  it("distinguishes mixed result modes and clears the public query cleanly", async () => {
    search.mockImplementation((query: string) =>
      query
        ? [
            {
              key: "en::/posts/alpha/",
              title: "Alpha technical note",
              urlPath: "/posts/alpha/",
              description: "A bounded technical description",
              section: "posts",
              lang: "en",
            },
            {
              key: "en::/blog/alpha/",
              title: "Alpha essay",
              urlPath: "/blog/alpha/",
              section: "blog",
              lang: "en",
            },
          ]
        : [],
    );
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface();

    const input = screen.getByRole("searchbox", {
      name: "Search the notebook",
    });
    fireEvent.change(input, { target: { value: "alpha" } });

    await expect(
      screen.findByRole("link", { name: "Alpha technical note" }),
    ).resolves.toBeInTheDocument();
    expect(document.querySelectorAll("[data-content-type-mark]")).toHaveLength(
      2,
    );
    expect(screen.getByText("A bounded technical description")).toBeVisible();

    fireEvent.change(input, { target: { value: "" } });
    expect(mocks.replace).toHaveBeenLastCalledWith("/en/search/", {
      scroll: false,
    });
  });

  it("uses the configured default language instead of assuming Korean paths", async () => {
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface("en", "en");

    await expect(
      screen.findByRole("link", { name: "Posts" }),
    ).resolves.toHaveAttribute("href", "/posts/");

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search the notebook" }),
      { target: { value: "default language" } },
    );

    expect(mocks.replace).toHaveBeenLastCalledWith(
      "/search/?q=default+language",
      { scroll: false },
    );
  });

  it("announces a genuine empty result without treating an idle query as empty", async () => {
    search.mockReturnValue([]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface();

    fireEvent.change(
      screen.getByRole("searchbox", { name: "Search the notebook" }),
      { target: { value: "no-match" } },
    );

    await expect(screen.findByRole("status")).resolves.toHaveTextContent(
      "No results for “no-match”.",
    );
    expect(document.querySelector("[data-surface='search']")).toHaveAttribute(
      "data-search-state",
      "empty",
    );
    expect(screen.getByTestId("search-recovery-links")).toBeInTheDocument();
  });

  it("preserves the query and retries only after the reader requests it", async () => {
    mocks.initialQuery = "q=alpha";
    mocks.loadSearchEngine.mockRejectedValueOnce(new Error("offline"));
    renderSurface();

    await expect(screen.findByRole("status")).resolves.toHaveTextContent(
      "Search unavailable",
    );
    expect(document.querySelector("[data-surface='search']")).toHaveAttribute(
      "data-search-state",
      "error",
    );
    await waitFor(() =>
      expect(mocks.loadSearchEngine).toHaveBeenCalledTimes(1),
    );
    expect(screen.getByRole("searchbox")).toHaveValue("alpha");
    expect(screen.getByTestId("search-recovery-links")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Posts" })).toHaveAttribute(
      "href",
      "/en/posts/",
    );

    mocks.loadSearchEngine.mockResolvedValueOnce({ search });
    fireEvent.click(
      screen.getByRole("button", { name: "Retry loading search" }),
    );

    await waitFor(() =>
      expect(mocks.loadSearchEngine).toHaveBeenCalledTimes(2),
    );
    expect(screen.getByRole("searchbox")).toHaveValue("alpha");
  });

  it("bounds a direct URL query before rendering it in the formal surface", async () => {
    mocks.initialQuery = `q=${encodeURIComponent("x".repeat(260))}`;
    mocks.loadSearchEngine.mockResolvedValue({ search });
    renderSurface();

    await waitFor(() =>
      expect(document.querySelector("[data-surface='search']")).toHaveAttribute(
        "data-search-state",
        "empty",
      ),
    );
    const input = screen.getByRole("searchbox", {
      name: "Search the notebook",
    });
    expect(input).toHaveAttribute("maxlength", "200");
    expect(input).toHaveValue("x".repeat(200));
  });

  it("keeps a result without projected media readable", async () => {
    mocks.initialQuery = "form=reference";
    search.mockReturnValue([
      {
        key: "ko::/posts/machine-learning-ai/a/",
        title: "A",
        urlPath: "/posts/machine-learning-ai/a/",
        section: "posts",
        lang: "en",
      },
    ]);
    mocks.loadSearchEngine.mockResolvedValue({ search });
    const { container } = renderSurface();

    await waitFor(() =>
      expect(
        container.querySelectorAll("[data-search-page-result]"),
      ).toHaveLength(1),
    );
    expect(container.querySelector("[data-surface='search']")).toHaveAttribute(
      "data-search-result-media",
      "projected",
    );

    // Asserted before the media check so it cannot pass on an empty list.
    const rows = container.querySelectorAll("[data-search-page-result]");
    expect(rows).toHaveLength(1);
    expect(rows[0].querySelectorAll("img")).toHaveLength(0);
    expect(container.querySelectorAll("img")).toHaveLength(0);
  });

  it("shows no plate in the unfiltered state or for an unknown scope", async () => {
    mocks.loadSearchEngine.mockResolvedValue({ search });
    search.mockReturnValue([]);
    const { container, unmount } = renderSurface();
    await waitFor(() =>
      expect(document.querySelector("[data-surface='search']")).toBeTruthy(),
    );
    expect(container.querySelector("[data-search-classification]")).toBeNull();
    unmount();

    // An unrecognized key widens to the full corpus, so showing its plate
    // would advertise a filter that is not being applied. A retired pillar
    // parameter activates no scope at all.
    mocks.initialQuery = "pillar=machine-learning-ai&form=not-a-kind";
    const unknown = renderSurface();
    await waitFor(() =>
      expect(document.querySelector("[data-surface='search']")).toBeTruthy(),
    );
    expect(
      unknown.container.querySelector("[data-search-classification]"),
    ).toBeNull();
  });
});
