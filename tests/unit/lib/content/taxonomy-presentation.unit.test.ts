import {
  resolveTaxonomyRepresentative,
  type TaxonomyMember,
} from "@/lib/content/taxonomy-presentation";
import * as thumbnails from "@/lib/content/resolve-thumbnail";
import * as posts from "@/lib/posts";
import { TaxonomyPage } from "@/components/content/TaxonomyPage";
import { readerFixture } from "../../../fixtures/recognition-media";
import { afterEach, describe, expect, it, vi } from "vitest";

function member(overrides: Partial<TaxonomyMember> = {}): TaxonomyMember {
  return { section: "posts", ...overrides };
}

const emptyIdentity = {
  sourceIdentity: null,
  form: null,
  role: null,
  primaryArea: null,
  domain: null,
  surface: "taxonomy",
  authored: null,
};

afterEach(() => { vi.restoreAllMocks(); });

describe("resolveTaxonomyRepresentative current identity", () => {
  it.each(["ko", "en"] as const)("forwards the actual %s locale to the real resolver", (locale) => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    resolveTaxonomyRepresentative([], "security", locale);
    expect(resolve).toHaveBeenCalledExactlyOnceWith({
      ...emptyIdentity,
      locale,
      primaryArea: "security",
    });
  });

  it("passes a canonical form identity without inferring an area", () => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    resolveTaxonomyRepresentative([], "essay", "en");
    expect(resolve).toHaveBeenCalledExactlyOnceWith({
      ...emptyIdentity,
      locale: "en",
      form: "essay",
    });
  });

  it("does not reinterpret a retired Pillar slug as an area", () => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    resolveTaxonomyRepresentative([], "machine-learning-ai", "en");
    expect(resolve).toHaveBeenCalledExactlyOnceWith({ ...emptyIdentity, locale: "en" });
  });

  it("forwards unanimous current form and area without a section fallback", () => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    resolveTaxonomyRepresentative([
      member({ area: "networking-communication", contentKind: "note" }),
      member({ area: "networking-communication", contentKind: "note", section: "blog" }),
    ], "networking", "en");
    expect(resolve).toHaveBeenCalledExactlyOnceWith({
      ...emptyIdentity,
      locale: "en",
      primaryArea: "networking-communication",
      form: "note",
    });
  });

  it("excludes branch stubs from membership consensus", () => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    resolveTaxonomyRepresentative([
      member({ area: "networking-communication", contentKind: "note" }),
      member({ isBranch: true, area: "security", contentKind: "reference" }),
    ], "networking", "ko");
    expect(resolve).toHaveBeenCalledExactlyOnceWith({
      ...emptyIdentity,
      locale: "ko",
      primaryArea: "networking-communication",
      form: "note",
    });
  });

  it("does not fill mixed or missing member identities from their common section", () => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    resolveTaxonomyRepresentative([
      member({ area: "security", contentKind: "note" }),
      member({ area: "networking-communication", contentKind: "essay" }),
      member(),
    ], "networking", "ko");
    expect(resolve).toHaveBeenCalledExactlyOnceWith({ ...emptyIdentity, locale: "ko" });
  });

  it("keeps member-authored media outside the taxonomy representative input", () => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    resolveTaxonomyRepresentative([
      member({
        area: "security",
        // @ts-expect-error member-authored media is not a taxonomy input
        thumbnail: "/images/editorial/member-cover.png",
      }),
    ], "networking", "en");
    expect(resolve).toHaveBeenCalledExactlyOnceWith({
      ...emptyIdentity,
      locale: "en",
      primaryArea: "security",
    });
  });

  it("returns text-only when the real registry has no reviewed current registration", () => {
    expect(resolveTaxonomyRepresentative([], "security", "en")).toBeNull();
  });
});

describe("TaxonomyPage locale consumer", () => {
  it.each(["ko", "en"] as const)("passes the actual %s page language into the producer", async (locale) => {
    const post = readerFixture("blog");
    post.lang = locale;
    post.meta = { ...post.meta, content_kind: "essay", categories: ["security"] };
    vi.spyOn(posts, "getPostsByTaxonomy").mockResolvedValueOnce([post]);
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    await TaxonomyPage({ taxonomy: "categories", slug: "security", lang: locale });
    expect(resolve).toHaveBeenCalledExactlyOnceWith({
      ...emptyIdentity,
      locale,
      primaryArea: "security",
      form: "essay",
    });
  });
});
