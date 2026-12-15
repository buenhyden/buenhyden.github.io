import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as og from "@/lib/og";
import * as candidates from "@/lib/content/thumbnail-candidates";
import * as thumbnails from "@/lib/content/resolve-thumbnail";
import * as posts from "@/lib/posts";
import { resolvePostOgImages } from "@/lib/content/post-og-media";
import { readerFixture } from "../../../fixtures/recognition-media";

const baseURL = "https://example.test/notebook/";
const post = () => ({ ...readerFixture("blog"), urlPath: "/blog/__og-fixture__/" });
beforeEach(() => { vi.spyOn(og, "resolveOgImageUrl").mockReturnValue(null); });
afterEach(() => { vi.restoreAllMocks(); });

describe("post OG media", () => {
  it("preserves an existing generated titlecard without inspecting optional cover art", async () => {
    const titlecard = { url: "https://example.test/notebook/og/blog/card.png", width: 1200, height: 630 };
    vi.mocked(og.resolveOgImageUrl).mockReturnValue(titlecard);
    const fixture = post();
    fixture.meta.thumbnail = "/images/../unsafe.png";
    expect(await resolvePostOgImages(fixture, baseURL)).toEqual([titlecard]);
  });

  it("keeps a missing generated card and unregistered cover art optional", async () => {
    vi.mocked(og.resolveOgImageUrl).mockRestore();
    expect(await resolvePostOgImages(post(), baseURL)).toBeUndefined();
  });

  it.each(["ko", "en"] as const)("projects inspected authored art for %s without private provenance", async (locale) => {
    const fixture = post();
    fixture.lang = locale;
    fixture.sourcePath = "entries/private-source/index.md";
    fixture.meta = { ...fixture.meta, thumbnail_source: "/images/editorial/projects-editorial.png", thumbnail: "/images/editorial/projects-editorial.webp", thumbnail_alt: "Project notebook" };
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    const output = await resolvePostOgImages(fixture, baseURL);
    expect(output).toEqual([{ url: "https://example.test/notebook/images/editorial/projects-editorial.webp", width: expect.any(Number), height: expect.any(Number), alt: "Project notebook" }]);
    expect(resolve).toHaveBeenCalledWith(expect.objectContaining({ sourceIdentity: fixture.sourcePath, locale, surface: "og" }));
    expect(Object.keys(output![0]).sort()).toEqual(["alt", "height", "url", "width"]);
    expect(JSON.stringify(output)).not.toMatch(/private-source|sourceIdentity|registration|origin|rightsRef/);
  });

  it("throws on unsafe authored paths instead of supplying substitute art", async () => {
    const fixture = post();
    fixture.meta.thumbnail = "/images/../private.png";
    await expect(resolvePostOgImages(fixture, baseURL)).rejects.toThrow();
  });

  it("propagates inspection failures without a titlecard retry", async () => {
    vi.spyOn(candidates, "buildPostThumbnailCandidates").mockRejectedValue(new Error("required transform failed"));
    await expect(resolvePostOgImages(post(), baseURL)).rejects.toThrow("required transform failed");
    expect(og.resolveOgImageUrl).toHaveBeenCalledTimes(1);
  });
});

const routes = [
  ["about", () => import("@/app/about/[...slug]/page")],
  ["posts", () => import("@/app/posts/[...slug]/page")],
  ["blog", () => import("@/app/blog/[[...slug]]/page")],
  ["til", () => import("@/app/til/[[...slug]]/page")],
  ["localized", () => import("@/app/[lang]/[...slug]/page")],
] as const;

describe("post metadata consumers", () => {
  it.each(routes)("uses the inspected OG projection on %s metadata", async (_name, load) => {
    const fixture = post();
    fixture.meta = { ...fixture.meta, draft: false, thumbnail_source: "/images/editorial/projects-editorial.png", thumbnail: "/images/editorial/projects-editorial.webp", thumbnail_alt: "Project notebook" };
    vi.spyOn(posts, "getSectionPostBySlug").mockResolvedValue(fixture);
    const route = await load();
    const metadata = await route.generateMetadata({ params: Promise.resolve({ slug: _name === "localized" ? ["blog", "fixture"] : ["fixture"], lang: "en" }) });
    expect(metadata.openGraph?.images).toEqual([expect.objectContaining({ url: expect.stringContaining("/images/editorial/projects-editorial.webp"), alt: "Project notebook" })]);
  });
});
