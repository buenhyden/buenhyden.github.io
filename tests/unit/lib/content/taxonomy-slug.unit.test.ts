import { describe, expect, it } from "vitest";

import { buildTaxonomyPayload } from "../../../../scripts/build/generate-taxonomy-index.mjs";
import type { RouteNode } from "../../../../src/lib/indexer.ts";
import {
  buildScopedTaxonomyIndex,
  resolveSectionRegistry,
} from "../../../../src/lib/content/scoped-taxonomy";
import { taxonomySlugFor } from "../../../../src/lib/content/taxonomy-slug";

function node(tags: string[]): RouteNode {
  return {
    kind: "page",
    routePath: "/probe",
    segments: ["probe"],
    bundleDir: "content/entries/probe",
    lang: "en",
    meta: { title: "Probe", date: "2026-09-05", tags },
    isIndex: false,
    isBranch: false,
    sourcePath: "entries/probe/index.md",
    mediaBasePath: "/probe/",
  };
}

describe("taxonomySlugFor", () => {
  it("returns the slug the generated taxonomy index uses", () => {
    const values = ["C++", "C#", "Node.js", "Foo Bar"];
    const payload = buildTaxonomyPayload([node(values)]);
    const bySlug = new Map(
      payload.tags.map((tag: { name: string; slug: string }) => [tag.name, tag.slug]),
    );
    for (const value of values) {
      expect(taxonomySlugFor(value, "tags"), value).toBe(bySlug.get(value));
    }
    expect(taxonomySlugFor("C++", "tags")).toBe("cpp");
    expect(taxonomySlugFor("C#", "tags")).toBe("csharp");
    expect(taxonomySlugFor("Node.js", "tags")).toBe("nodejs");
    expect(taxonomySlugFor("Foo Bar", "tags")).toBe("foo-bar");
  });

  it("returns an empty string for blank input", () => {
    expect(taxonomySlugFor("   ", "tags")).toBe("");
  });

});

describe("buildScopedTaxonomyIndex with taxonomySlug", () => {
  it("uses the server slug for a tag", () => {
    const posts = [
      { section: "blog", meta: { title: "P", date: "2026-09-05", draft: false, tags: ["C++"] } },
    ] as never;
    const index = buildScopedTaxonomyIndex(
      posts,
      resolveSectionRegistry(["blog"]),
      { taxonomySlug: taxonomySlugFor },
    );
    expect(index.tags.map((tag) => tag.slug)).toEqual(["cpp"]);
  });
});

describe("server namespace contract", () => {
  it("validates namespace first and does not cache a namespace with aliases", () => {
    for (const namespace of ["tags", "categories", "series"] as const) {
      expect(taxonomySlugFor("api", namespace)).toBe("api");
      expect(taxonomySlugFor("C++", namespace)).toBe("cpp");
      expect(taxonomySlugFor("   ", namespace)).toBe("");
      expect(() => taxonomySlugFor(123 as never, namespace)).toThrow(TypeError);
    }
    // @ts-expect-error deliberately missing required namespace
    expect(() => taxonomySlugFor("")).toThrow(/namespace/);
    expect(() => taxonomySlugFor(123 as never, "bad" as never)).toThrow(/namespace/);
  });
});
