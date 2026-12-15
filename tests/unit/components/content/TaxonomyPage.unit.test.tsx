import { TaxonomyPage } from "@/components/content/TaxonomyPage";
import { render, screen } from "@testing-library/react";
import { parseFragment } from "parse5";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as registry from "@/lib/content/thumbnail-registry";

const mocks = vi.hoisted(() => ({
  allPosts: [] as Array<Record<string, unknown>>,
  visiblePosts: [] as Array<Record<string, unknown>>,
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("@/lib/config/site-config-loader", () => ({
  loadSiteConfig: () => ({
    baseURL: "https://example.com",
    buildDrafts: false,
    paginate: 10,
    params: { defaultLanguageCode: "ko" },
  }),
}));

vi.mock("@/lib/posts", () => ({
  getPostsByTaxonomy: vi.fn(async () => mocks.allPosts),
  filterPostsBySection: vi.fn(() => mocks.visiblePosts),
  normalizeSectionSlug: (value: string) => value,
  paginatePosts: (posts: Array<Record<string, unknown>>, page: number) => ({
    items: posts,
    page,
    totalItems: posts.length,
    totalPages: posts.length > 0 ? 1 : 0,
  }),
}));

vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));

vi.mock("@/components/layout/Breadcrumb", () => ({
  Breadcrumb: ({
    items,
  }: {
    items: Array<{ label: string; href: string; active?: boolean }>;
  }) => (
    <nav aria-label="Breadcrumb">
      {items.map((item) => (
        <a href={item.href} key={`${item.href}-${item.label}`}>
          {item.label}
        </a>
      ))}
    </nav>
  ),
}));

vi.mock("@/components/system/compositions/PaginationRail", () => ({
  PaginationRail: () => null,
}));

vi.mock("@/components/system/primitives/LocalizedDate", () => ({
  LocalizedDate: () => null,
}));

describe("TaxonomyPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mocks.notFound.mockClear();
    mocks.allPosts = [
      {
        section: "blog",
        urlPath: "/blog/example/",
        slugSegments: ["example"],
        meta: { title: "Example", description: "Example description" },
      },
    ];
    mocks.visiblePosts = [];
  });

  it("keeps a valid Korean term shell and reset action when a selected scope is empty", async () => {
    const view = await TaxonomyPage({
      taxonomy: "categories",
      slug: "systems",
      lang: "ko",
      section: "posts",
    });
    const { container } = render(view);

    expect(mocks.notFound).not.toHaveBeenCalled();
    expect(screen.getAllByText("주제")).not.toHaveLength(0);
    expect(
      screen.getByRole("heading", { name: "systems · 기술 노트" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "전체 주제로 돌아가기" }),
    ).toHaveAttribute("href", "/categories/systems/");

    const reset = screen.getByRole("link", {
      name: "전체 주제로 돌아가기",
    });
    expect(reset.className).toContain("min-h-11");

    const jsonLd = JSON.parse(
      container.querySelector('script[type="application/ld+json"]')
        ?.textContent ?? "{}",
    ) as { name?: string; description?: string };
    expect(jsonLd.name).toBe("systems · 기술 노트");
    expect(jsonLd.description).toBe("systems 주제로 분류된 글입니다.");
  });

  it("keeps term and nested post title inside one parsed server JSON-LD script", async () => {
    const sentinel =
      '</script><span data-jsonld-breakout="yes"></span><script>';
    const term = `한국어 ${sentinel} English`;
    const postTitle = `Nested ${sentinel}`;
    mocks.allPosts = [
      {
        section: "blog",
        urlPath: "/blog/example/",
        slugSegments: ["example"],
        meta: { title: postTitle, description: "Example description" },
      },
    ];
    mocks.visiblePosts = mocks.allPosts;

    const html = renderToStaticMarkup(
      await TaxonomyPage({ taxonomy: "tags", slug: term, lang: "en" }),
    );
    type Node = {
      nodeName: string;
      childNodes?: Node[];
      value?: string;
      attrs?: { name: string; value: string }[];
    };
    const nodes: Node[] = [];
    const visit = (node: Node) => {
      nodes.push(node);
      node.childNodes?.forEach(visit);
    };
    visit(parseFragment(html) as Node);

    expect(
      nodes.filter(
        (node) =>
          node.nodeName === "span" &&
          node.attrs?.some((attr) => attr.name === "data-jsonld-breakout"),
      ),
    ).toHaveLength(0);
    const scripts = nodes.filter(
      (node) =>
        node.nodeName === "script" &&
        node.attrs?.some(
          (attr) =>
            attr.name === "type" && attr.value === "application/ld+json",
        ),
    );
    expect(scripts).toHaveLength(1);
    const text =
      scripts[0].childNodes?.map((node) => node.value ?? "").join("") ?? "";
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toMatchObject({
      "@type": "CollectionPage",
      name: term,
      description: `Posts tagged with ${term}.`,
      mainEntity: { itemListElement: [{ name: postTitle }] },
    });
  });

  it("uses not-found only when the taxonomy term itself has no posts", async () => {
    mocks.allPosts = [];

    await expect(
      TaxonomyPage({
        taxonomy: "tags",
        slug: "missing",
        lang: "en",
      }),
    ).rejects.toThrow("NOT_FOUND");
    expect(mocks.notFound).toHaveBeenCalledTimes(1);
  });

  it("carries one explicitly registered image in the header and text-only result rows", async () => {
    const lookup = registry.getCurrentThumbnailRegistryRecord;
    vi.spyOn(registry, "getCurrentThumbnailRegistryRecord").mockImplementation((input) => lookup(input, {
      fixture: {
        src: "/images/editorial/registered-fixture.webp",
        width: 1200,
        height: 800,
        alt: "Registered notebook sketch",
        semanticRole: "informative",
        registration: {
          status: "approved",
          identity: {
            sourceIdentity: null,
            locale: "ko",
            form: null,
            role: null,
            primaryArea: null,
            domain: null,
            surface: "taxonomy",
          },
          sourceSha256: "a".repeat(64),
          rightsRef: "fixture:rights-only",
          semanticRef: "fixture:semantic-only",
        },
      },
    }));
    mocks.allPosts = [
      {
        section: "posts",
        urlPath: "/posts/machine-learning-ai/a/",
        slugSegments: ["machine-learning-ai", "a"],
        isBranch: false,
        meta: { title: "A" },
      },
      {
        section: "posts",
        urlPath: "/posts/machine-learning-ai/b/",
        slugSegments: ["machine-learning-ai", "b"],
        isBranch: false,
        meta: { title: "B" },
      },
    ];
    mocks.visiblePosts = mocks.allPosts;

    const { container } = render(
      await TaxonomyPage({ taxonomy: "categories", slug: "systems" }),
    );

    const plates = container.querySelectorAll("[data-taxonomy-representative]");
    expect(plates).toHaveLength(1);
    expect(plates[0]).toHaveAttribute(
      "data-thumbnail-slot",
      "taxonomy-representative",
    );
    expect(container.querySelector("header")!.contains(plates[0])).toBe(true);

    // Asserted before the media check so that check cannot pass merely
    // because no result row rendered.
    const rows = container.querySelectorAll("[data-taxonomy-result-row]");
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(row.querySelectorAll("img")).toHaveLength(0);
    }
  });

  it("keeps an unregistered tag representative text-only while retaining its result row", async () => {
    // One component serves both families. This locks that, so a later
    // family branch cannot quietly drop the plate from tags alone.
    mocks.allPosts = [
      {
        section: "posts",
        urlPath: "/posts/operating-systems-system-mechanics/a/",
        slugSegments: ["operating-systems-system-mechanics", "a"],
        isBranch: false,
        meta: { title: "A", categories: ["operating-systems"] },
      },
    ];
    mocks.visiblePosts = mocks.allPosts;

    const { container } = render(
      await TaxonomyPage({ taxonomy: "tags", slug: "scheduler" }),
    );

    const header = container.querySelector("header")!;
    expect(header.querySelectorAll("img")).toHaveLength(0);
    expect(header.querySelector("[data-taxonomy-representative]")).toBeNull();

    const rows = container.querySelectorAll("[data-taxonomy-result-row]");
    expect(rows).toHaveLength(1);
    expect(rows[0].querySelectorAll("img")).toHaveLength(0);
  });

  it("does not map a term whose slug is a retired Pillar to its old area", async () => {
    // A retired Pillar slug is an ordinary term: it earns a plate only from
    // its members, never from a historical Pillar-to-area crosswalk.
    mocks.allPosts = [
      {
        section: "posts",
        urlPath: "/posts/network-communication/a/",
        slugSegments: ["network-communication", "a"],
        isBranch: false,
        meta: { title: "A" },
      },
    ];
    mocks.visiblePosts = mocks.allPosts;

    const { container } = render(
      await TaxonomyPage({
        taxonomy: "categories",
        slug: "machine-learning-ai",
      }),
    );

    expect(container.querySelector("[data-taxonomy-representative]")).toBeNull();
    expect(container.querySelectorAll("img")).toHaveLength(0);
    expect(container.querySelectorAll("[data-taxonomy-result-row]")).toHaveLength(1);
  });

  it("keeps taxonomy detail in one ruled editorial flow", async () => {
    mocks.visiblePosts = mocks.allPosts;

    const view = await TaxonomyPage({
      taxonomy: "tags",
      slug: "systems",
      lang: "ko",
    });
    const { container } = render(view);
    const surface = container.querySelector('[data-surface="taxonomy-detail"]');

    expect(surface?.tagName).toBe("SECTION");
    expect(surface).toHaveAttribute("aria-labelledby", "taxonomy-detail-title");
    expect(container.querySelector("aside")).toBeNull();
    expect(container.querySelector(".shell-rail")).toBeNull();
    expect(
      screen.getByRole("heading", { level: 1, name: "System" }),
    ).toHaveAttribute("id", "taxonomy-detail-title");
  });
});
