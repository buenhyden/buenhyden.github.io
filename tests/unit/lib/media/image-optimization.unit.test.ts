import { describe, it, expect } from "vitest";
import {
  normalizeImageOptimizationConfig,
  getPreferredImageSrc,
  buildPictureSources,
  DEFAULT_IMAGE_OPTIMIZATION_CONFIG,
} from "../../../../src/lib/media/image-optimization";

describe("normalizeImageOptimizationConfig", () => {
  it("returns default config when no input is provided", () => {
    const config = normalizeImageOptimizationConfig();
    expect(config).toEqual(DEFAULT_IMAGE_OPTIMIZATION_CONFIG);
  });

  it("merges partial config correctly", () => {
    const config = normalizeImageOptimizationConfig({ webpQuality: 90 });
    expect(config.webpQuality).toBe(90);
    expect(config.enabled).toBe(true);
  });

  it("handles invalid inputs by falling back to defaults", () => {
    // @ts-expect-error testing invalid input
    const config = normalizeImageOptimizationConfig({ webpQuality: "high" });
    expect(config.webpQuality).toBe(
      DEFAULT_IMAGE_OPTIMIZATION_CONFIG.webpQuality,
    );
  });
});

describe("getPreferredImageSrc", () => {
  const mockConfig = {
    ...DEFAULT_IMAGE_OPTIMIZATION_CONFIG,
    preferredFormats: ["avif", "webp"],
  };

  it("returns converted path for local images", () => {
    expect(getPreferredImageSrc("/images/test.png", mockConfig)).toBe(
      "/images/test.avif",
    );
  });

  it("returns original path for external images", () => {
    expect(
      getPreferredImageSrc("https://example.com/test.png", mockConfig),
    ).toBe("https://example.com/test.png");
  });

  it("returns upgraded path for a preferred format if a better one exists", () => {
    expect(getPreferredImageSrc("/images/test.webp", mockConfig)).toBe(
      "/images/test.avif",
    );
  });

  it("handles suffixes like query strings", () => {
    expect(getPreferredImageSrc("/images/test.png?v=1", mockConfig)).toBe(
      "/images/test.avif?v=1",
    );
  });

  it.each([
    ["an extensionless path", "/images/cover"],
    ["a dot that belongs to a directory", "/images/v1.2/cover"],
    ["a trailing dot", "/images/cover."],
  ])(
    "leaves %s untouched rather than inventing an extension",
    (_label, src) => {
      // The rewrite is what makes a delivered URL differ from its source. Given
      // no extension to replace, inventing one would address a file the export
      // never wrote — the failure mode recorded as B-21.
      expect(getPreferredImageSrc(src, mockConfig)).toBe(src);
    },
  );

  it("returns the source unchanged when no preferred format is configured", () => {
    expect(
      getPreferredImageSrc("/images/test.png", {
        ...DEFAULT_IMAGE_OPTIMIZATION_CONFIG,
        preferredFormats: [],
      }),
    ).toBe("/images/test.png");
  });
});

describe("buildPictureSources", () => {
  const mockConfig = {
    ...DEFAULT_IMAGE_OPTIMIZATION_CONFIG,
    preferredFormats: ["avif", "webp"],
  };

  it("generates correct source elements", () => {
    const sources = buildPictureSources("/images/test.png", mockConfig);
    expect(sources).toHaveLength(2);
    expect(sources[0]).toEqual({
      srcSet: "/images/test.avif",
      type: "image/avif",
    });
    expect(sources[1]).toEqual({
      srcSet: "/images/test.webp",
      type: "image/webp",
    });
  });

  it("returns empty array for external images", () => {
    expect(
      buildPictureSources("https://example.com/test.png", mockConfig),
    ).toEqual([]);
  });

  it("skips current format if already in preferred list", () => {
    const sources = buildPictureSources("/images/test.webp", mockConfig);
    // Since input is webp, it should only return avif
    expect(sources).toHaveLength(1);
    expect(sources[0].type).toBe("image/avif");
  });

  it.each(["/images/cover", "/images/v1.2/cover"])(
    "offers no source for %s, which has no extension to swap",
    (src) => {
      expect(buildPictureSources(src, mockConfig)).toEqual([]);
    },
  );

  it("names the jpeg MIME type rather than deriving it from the extension", () => {
    // `jpg` is the only preferred format whose extension and MIME subtype
    // disagree; deriving one from the other would emit `image/jpg`, which is
    // not a registered type and which Safari ignores.
    const sources = buildPictureSources("/images/test.png", {
      ...DEFAULT_IMAGE_OPTIMIZATION_CONFIG,
      preferredFormats: ["jpg"],
    });

    expect(sources).toEqual([
      { srcSet: "/images/test.jpg", type: "image/jpeg" },
    ]);
  });
});
