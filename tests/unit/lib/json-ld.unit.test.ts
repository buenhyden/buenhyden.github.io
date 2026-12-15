import { describe, expect, it } from "vitest";
import * as schema from "@/lib/json-ld";

describe("page-faithful structured data", () => {
  it("uses the canonical page and only the displayed list on paginated collections", () => {
    expect(
      schema.buildCollectionPageJsonLd({
        title: "Second page",
        description: "Visible description",
        baseUrl: "https://example.test/",
        path: "/en/tags/systems/blog/page/2/",
        language: "en",
        entries: [{ title: "Visible essay", href: "/en/blog/essay/" }],
        breadcrumbs: [
          { label: "Tags", href: "/en/tags/" },
          { label: "Systems", href: "/en/tags/systems/" },
        ],
      }),
    ).toMatchObject({
      url: "https://example.test/en/tags/systems/blog/page/2/",
      inLanguage: "en",
      breadcrumb: {
        itemListElement: [
          { position: 1, name: "Tags", item: "https://example.test/en/tags/" },
          {
            position: 2,
            name: "Systems",
            item: "https://example.test/en/tags/systems/",
          },
        ],
      },
      mainEntity: {
        itemListElement: [
          { name: "Visible essay", url: "https://example.test/en/blog/essay/" },
        ],
      },
    });
  });

  it("does not describe portfolio pages as blog posts or invent dates and authors", () => {
    const page = schema.buildReaderJsonLd({
      baseUrl: "https://example.test/",
      path: "/about/projects/example/",
      section: "about",
      title: "A project",
      language: "ko",
    });
    expect(page).toMatchObject({
      "@type": "WebPage",
      name: "A project",
      url: "https://example.test/about/projects/example/",
    });
    expect(page).not.toHaveProperty("datePublished");
    expect(page).not.toHaveProperty("author");
    expect(page).not.toHaveProperty("headline");
  });

  it("normalizes visible UTC dates and excludes hidden or invalid dates and decorative images", () => {
    const input = {
      baseUrl: "https://example.test/",
      path: "/blog/essay/",
      section: "blog",
      title: "An essay",
      language: "en",
      date: new Date("2026-10-22T00:00:00Z"),
      showDate: true,
    };
    expect(schema.buildReaderJsonLd(input)).toMatchObject({
      "@type": "BlogPosting",
      datePublished: "2026-10-22T00:00:00.000Z",
      mainEntityOfPage: { "@id": "https://example.test/blog/essay/" },
    });
    expect(
      schema.buildReaderJsonLd({ ...input, showDate: false }),
    ).not.toHaveProperty("datePublished");
    expect(
      schema.buildReaderJsonLd({ ...input, date: "invalid" }),
    ).not.toHaveProperty("datePublished");
    expect(
      schema.buildReaderJsonLd({
        ...input,
        image: { src: "/thumbnails/example.png", semanticRole: "decorative" },
      }),
    ).not.toHaveProperty("image");
    expect(
      schema.buildReaderJsonLd({
        ...input,
        image: { src: "/images/example.png", semanticRole: "informative" },
      }),
    ).toHaveProperty("image", "https://example.test/images/example.png");
  });
});

describe("serializeJsonLd", () => {
  it("preserves nested Korean and English JSON values while removing literal less-than", async () => {
    const { serializeJsonLd } = await import("@/lib/json-ld");
    const sentinel =
      '</script><span data-jsonld-breakout="yes"></span><script>';
    const value = {
      "@type": "Article",
      name: `한국어 ${sentinel} English`,
      nested: {
        description: `위치 ${sentinel} Location`,
        items: ["safe", sentinel],
      },
    };

    const serialized = serializeJsonLd(value);

    expect(serialized).not.toContain("<");
    expect(serialized).toContain("\\u003c/script>");
    expect(JSON.parse(serialized)).toEqual(value);
  });

  it("retains JSON.stringify errors for circular input", async () => {
    const { serializeJsonLd } = await import("@/lib/json-ld");
    const circular: Record<string, unknown> = {};
    circular.self = circular;

    expect(() => serializeJsonLd(circular)).toThrow(TypeError);
  });
});
