import { normalizePublicSlug } from "../../../../scripts/lib/content/public-slug.mjs";
import fs from "node:fs";
import path from "node:path";

import { describe, it, expect } from "vitest";
import { slugify, joinPathSegments } from "../../../../src/lib/content/slugify";

describe("slugify", () => {
  it("converts basic strings to lowercase hyphens", () => {
    expect(slugify("Hello World")).toBe("hello-world");
    expect(slugify("Test_Post")).toBe("test-post");
  });

  it("removes prefix numbers", () => {
    expect(slugify("01. Introduction")).toBe("introduction");
    expect(slugify("10-Advanced-Topic")).toBe("advanced-topic");
  });

  it("handles special characters like &", () => {
    expect(slugify("AI & ML")).toBe("ai-and-ml");
  });

  it("removes other special characters", () => {
    expect(slugify("What's up?!")).toBe("whats-up");
    expect(slugify("Post (2024)")).toBe("post-2024");
  });

  it("collapses multiple hyphens and trims", () => {
    expect(slugify("  Hello   ---  World  ")).toBe("hello-world");
  });

  it("throws error for non-English results", () => {
    expect(() => slugify("안녕")).toThrow(/non-ASCII letters/);
    expect(() => slugify("!!!")).toThrow(/Invalid slug generated/);
  });

  it("refuses to drop non-ASCII letters from mixed input", () => {
    expect(() => slugify("C++ 입문")).toThrow(/non-ASCII letters/);
    expect(() => slugify("Café notes")).toThrow(/non-ASCII letters/);
    expect(slugify("Node.js notes")).toBe("nodejs-notes");
  });

  it("returns empty string for empty input", () => {
    // @ts-expect-error testing invalid input
    expect(slugify(null)).toBe("");
    expect(slugify("")).toBe("");
  });
});

describe("joinPathSegments", () => {
  it("joins segments correctly", () => {
    expect(joinPathSegments("blog", "post-1")).toBe("blog/post-1");
  });

  it("handles leading/trailing slashes", () => {
    expect(joinPathSegments("/blog/", "/post-1/")).toBe("blog/post-1");
  });

  it("removes empty segments", () => {
    expect(joinPathSegments("series", "", "slug")).toBe("series/slug");
  });
});

import {
  normalizeSectionSlug,
  normalizeTaxonomySlug,
} from "../../../../src/lib/content/slugify";

describe("normalizeSectionSlug", () => {
  it("lowercases and slugifies section names", () => {
    expect(normalizeSectionSlug("Blog")).toBe("blog");
    expect(normalizeSectionSlug("Coding Test")).toBe("coding-test");
  });
});

describe("normalizeTaxonomySlug", () => {
  it("keeps blank strings separate from malformed input", () => {
    expect(() => normalizeTaxonomySlug(123 as unknown as string, { namespace: "tags" })).toThrow(TypeError);
    expect(normalizeTaxonomySlug("   ", { namespace: "tags" })).toBe("");
  });

  it("slugifies plain ascii terms", () => {
    expect(normalizeTaxonomySlug("Design Tokens", { namespace: "tags" })).toBe("design-tokens");
  });

  it("rejects non-ascii terms instead of inventing a hash suffix", () => {
    expect(() => normalizeTaxonomySlug("한글 태그", { namespace: "tags" })).toThrow(/alias-required/);
  });

  it("rejects terms that reduce to nothing instead of inventing a hash slug", () => {
    expect(() => normalizeTaxonomySlug("!!!", { namespace: "tags" })).toThrow(/empty/);
    expect(normalizeTaxonomySlug("&&&", { namespace: "tags" })).toBe("and-and-and");
  });
});

describe("pure taxonomy runtime adapter", () => {
  it("uses the current public slug grammar", () => {
    for (const [name, expected] of [
      ["12-factor-app", "12-factor-app"],
      ["OS Storage & I/O", "os-storage-and-i-o"],
      ["CI/CD & Delivery Platform", "ci-cd-and-delivery-platform"],
    ])
      expect(normalizeTaxonomySlug(name, { namespace: "tags" })).toBe(expected);
    expect(normalizeTaxonomySlug("api", { namespace: "tags" })).toBe("api");
    expect(normalizeTaxonomySlug("search", { namespace: "tags" })).toBe("search");
    expect(() => normalizeTaxonomySlug("a".repeat(81), { namespace: "tags" })).toThrow(/too-long/);
  });
  it("keeps explicit unsupported diagnostics", () => {
    expect(normalizeTaxonomySlug("A\tB", { namespace: "tags" })).toBe("a-b");
    expect(() => normalizeTaxonomySlug("C++", { namespace: "tags" })).toThrow(/unresolved-symbol/);
    expect(() => normalizeTaxonomySlug("한글", { namespace: "tags" })).toThrow(/alias-required/);
    expect(() => normalizeTaxonomySlug("·", { namespace: "tags" })).toThrow(
      /needs a reviewed ASCII alias: empty/,
    );
    expect(() => normalizeTaxonomySlug("!!!", { namespace: "tags" })).toThrow(/empty/);
  });
});

describe("normalizeTaxonomySlug options", () => {
  const aliases: [string, string][] = [
    ["c++", "cpp"],
    ["c#", "csharp"],
  ];

  it("applies only current caller aliases", () => {
    expect(normalizeTaxonomySlug("C++", { namespace: "tags", aliases })).toBe("cpp");
    expect(normalizeTaxonomySlug("C#", { namespace: "tags", aliases })).toBe("csharp");
    expect(
      normalizeTaxonomySlug("C++", { namespace: "tags",
        aliases,
        legacy: { c: ["C++"] },
      } as never),
    ).toBe("cpp");
  });

  it("fails closed on a diagnostic for an unlisted value", () => {
    expect(() => normalizeTaxonomySlug("한글", { namespace: "tags", aliases })).toThrow(
      /alias-required/,
    );
  });
});

describe("slugify.ts stays fs-free", () => {
  it("does not import node:fs, the dictionary loader or the dictionary JSON", () => {
    const source = fs.readFileSync(
      path.resolve(import.meta.dirname, "../../../../src/lib/content/slugify.ts"),
      "utf8",
    );
    expect(source).not.toMatch(/node:fs/);
    expect(source).not.toMatch(/classification-dictionary/);
  });
});

describe("required taxonomy namespace", () => {
  it("validates namespace before blank and malformed inputs", () => {
    for (const value of ["", "api", 123]) {
      // @ts-expect-error deliberately missing required options
      expect(() => normalizeTaxonomySlug(value)).toThrow(/namespace/);
      expect(() => normalizeTaxonomySlug(value as string, { namespace: "root" } as never)).toThrow(/namespace/);
      expect(() => normalizeTaxonomySlug(value as string, { namespace: "unknown" } as never)).toThrow(/namespace/);
    }
  });

  it("allows structural names in every taxonomy while root remains reserved", () => {
    for (const namespace of ["categories", "tags", "series"] as const) {
      for (const value of ["api", "search", "general", "entries", "index", "en"]) {
        expect(normalizeTaxonomySlug(value, { namespace })).toBe(value);
      }
      expect(normalizeTaxonomySlug("New Symbol#", { namespace, aliases: [["new symbol#", "new-symbol"]] })).toBe("new-symbol");
    }
    expect(normalizePublicSlug("api", { namespace: "root" })).toEqual({ error: "reserved" });
    expect(normalizePublicSlug("search", { namespace: "root" })).toEqual({ error: "reserved" });
  });
});
