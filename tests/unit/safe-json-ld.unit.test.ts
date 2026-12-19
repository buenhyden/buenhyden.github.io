import { describe, expect, it } from "vitest";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildPersonJsonLd,
  serializeSafeJsonLd,
  SITE_ORIGIN,
} from "@/lib/safe-json-ld";

describe("Safe JSON-LD Serialization & Schema.org Builders", () => {
  it("escapes <, >, &, U+2028, and U+2029 in serializeSafeJsonLd", () => {
    const raw = '</script><script>alert("xss")</script> & line\u2028sep\u2029';
    const serialized = serializeSafeJsonLd({ headline: raw });
    expect(serialized).not.toContain("<");
    expect(serialized).not.toContain(">");
    expect(serialized).not.toContain("&");
    expect(serialized).toContain("\\u003c/script\\u003e");
    expect(serialized).toContain("\\u2028");
    expect(serialized).toContain("\\u2029");
    expect(JSON.parse(serialized)).toEqual({ headline: raw });
  });

  it("builds BlogPosting, BreadcrumbList, and Person payloads with canonical origin and AEO fields", () => {
    const post = buildBlogPostingJsonLd({
      locale: "ko",
      url: "/ko/entries/sample/",
      title: "샘플 글",
      description: "간결한 AEO 요약",
      datePublished: "2026-12-18",
      tags: ["mcp", "agent"],
      topic: "tech",
      imageUrl: "/images/og/sample.webp",
    });
    expect(post["@type"]).toBe("BlogPosting");
    expect(post.abstract).toBe("간결한 AEO 요약");
    expect(post.keywords).toBe("mcp, agent");
    expect(post.image).toBe(`${SITE_ORIGIN}/images/og/sample.webp`);

    const crumbs = buildBreadcrumbJsonLd([
      { name: "홈", path: "/ko/" },
      { name: "아카이브", path: "/ko/archive/" },
    ]);
    expect(crumbs["@type"]).toBe("BreadcrumbList");
    expect(crumbs.itemListElement).toHaveLength(2);

    const person = buildPersonJsonLd("en");
    expect(person["@type"]).toBe("Person");
    expect(person.url).toBe(`${SITE_ORIGIN}/en/pages/about/`);
  });
});
