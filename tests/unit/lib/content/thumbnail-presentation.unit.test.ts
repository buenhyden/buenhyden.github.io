import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import {
  THUMBNAIL_PRESENTATIONS,
  getThumbnailPresentation,
  type ThumbnailSlot,
} from "@/lib/content/thumbnail-presentation";
import { describe, expect, it } from "vitest";

describe("ThumbnailPresentation", () => {
  it("declares a descending size ladder for every slot", () => {
    for (const presentation of Object.values(THUMBNAIL_PRESENTATIONS)) {
      const viewports = presentation.sizes.map(
        ({ minViewport }) => minViewport,
      );
      expect(viewports, presentation.slot).toEqual(
        [...viewports].sort((a, b) => b - a),
      );
      expect(presentation.decorative, presentation.slot).toBe(true);
    }
  });

  it("gives the representative tier the DESIGN.md ladder", () => {
    expect(getThumbnailPresentation("blog-representative").sizes).toEqual([
      { minViewport: 1024, rendered: 192 },
      { minViewport: 640, rendered: 128 },
      { minViewport: 360, rendered: 96 },
      { minViewport: 320, rendered: 88 },
    ]);
  });

  it("keeps resolution free of presentation and presentation free of resolution", () => {
    const resolved = resolveThumbnail({ sourceIdentity: null, locale: "ko", form: "essay", role: null, primaryArea: null, domain: null, surface: "list", authored: { src: "/images/editorial/lead.png", width: 1200, height: 800, alt: "", semanticRole: "decorative" } });
    expect(resolved).not.toHaveProperty("sizes");
    expect(resolved).not.toHaveProperty("slot");
    expect(resolved).not.toHaveProperty("decorative");

    const presentation = getThumbnailPresentation("blog-representative");
    expect(presentation).not.toHaveProperty("src");
    expect(presentation).not.toHaveProperty("fallbacks");
    expect(presentation).not.toHaveProperty("registryKey");
  });

  it("exposes the declared slots and freezes them", () => {
    const slots = Object.keys(THUMBNAIL_PRESENTATIONS) as ThumbnailSlot[];
    expect(slots.sort()).toEqual(
      [
        "blog-representative",
        "home-lead",
        "reader-lead",
        "search-classification",
        "search-result",
        "series-cover",
        "taxonomy-representative",
        "til-representative",
      ].sort(),
    );
    expect(Object.isFrozen(THUMBNAIL_PRESENTATIONS)).toBe(true);
    for (const slot of slots) {
      expect(Object.isFrozen(getThumbnailPresentation(slot)), slot).toBe(true);
    }
  });

  it("damps every opaque catalogue plate in dark mode", () => {
    for (const presentation of Object.values(THUMBNAIL_PRESENTATIONS)) {
      expect(presentation.dampInDarkTheme, presentation.slot).toBe(true);
    }
  });
});
