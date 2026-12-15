import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  applyLanguagePolicy,
  buildRoutePath,
  processThumbnail,
  processDate,
} from "../../../../src/lib/indexer";
import * as configLoader from "../../../../src/lib/config/site-config-loader";
import { SiteConfig } from "../../../../src/lib/config/site-config";

// Mock the config loader to avoid file system dependency and test various configurations
vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn(),
}));

describe("indexer.ts logic", () => {
  const mockConfig = {
    params: {
      defaultLanguageCode: "ko",
      supportedLanguages: ["ko", "en", "ja"],
      imageOptimization: {
        enabled: true,
        formats: ["webp", "avif"],
      },
      image: {
        defaultThumbnail: "/images/thumbnails/catalogue/global/default.webp",
      },
      blog: {
        defaultThumbnail: "/thumbnails/blog-default.webp",
      },
      documentation: {
        defaultThumbnail: "/thumbnails/docs-default.webp",
      },
    },
  } as unknown as SiteConfig;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(configLoader.loadSiteConfig).mockReturnValue(mockConfig);
    // Mock Date.now() or new Date() if we want deterministic "today"
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2024-03-23T12:00:00Z"));
  });

  describe("applyLanguagePolicy", () => {
    it("does not prefix default language segments (ko)", () => {
      const segments = ["blog", "post-1"];
      expect(applyLanguagePolicy(segments, "ko")).toEqual(["blog", "post-1"]);
    });

    it("prefixes non-default language segments (en)", () => {
      const segments = ["blog", "post-1"];
      expect(applyLanguagePolicy(segments, "en")).toEqual([
        "en",
        "blog",
        "post-1",
      ]);
    });

    it("handles empty segments for default language", () => {
      expect(applyLanguagePolicy([], "ko")).toEqual([]);
    });

    it("handles empty segments for non-default language", () => {
      expect(applyLanguagePolicy([], "en")).toEqual(["en"]);
    });

    it("removes existing language prefix if it matches default language", () => {
      expect(applyLanguagePolicy(["ko", "blog"], "ko")).toEqual(["blog"]);
    });

    it("replaces existing language prefix if it differs from target non-default language", () => {
      expect(applyLanguagePolicy(["ja", "blog"], "en")).toEqual(["en", "blog"]);
    });
  });

  describe("buildRoutePath", () => {
    it("generates correct path for default language", () => {
      const segments = ["blog", "my-post"];
      expect(buildRoutePath(segments, "ko")).toBe("/blog/my-post/");
    });

    it("prefixes path for non-default language", () => {
      const segments = ["blog", "my-post"];
      expect(buildRoutePath(segments, "en")).toBe("/en/blog/my-post/");
    });
  });

  describe("processThumbnail", () => {
    it("leaves an absent authored thumbnail optional", () => {
      expect(
        processThumbnail(
          { title: "test", date: "2024-01-01" },
          "/other/",
          "base",
        ),
      ).toBeUndefined();
    });

    it("does not infer blog thumbnail art from route prefixes", () => {
      expect(
        processThumbnail(
          { title: "test", date: "2024-01-01" },
          "/blog/post",
          "base",
        ),
      ).toBeUndefined();
    });

    it("returns optimized path if starts with /", () => {
      expect(
        processThumbnail(
          { title: "test", date: "2024-01-01", thumbnail: "/images/test.png" },
          "/path/",
          "/base/",
        ),
      ).toBe("/images/test.avif");
    });

    it("resolves bundle-relative paths", () => {
      expect(
        processThumbnail(
          { title: "test", date: "2024-01-01", thumbnail: "./local.png" },
          "/blog/my-post/",
          "/blog/my-post/",
        ),
      ).toBe("/media/blog/my-post/local.avif");
    });
  });

  describe("processDate", () => {
    it("preserves an absent optional date", () => {
      expect(processDate(undefined)).toBeUndefined();
    });

    it("rejects an invalid present date", () => {
      expect(() => processDate("invalid")).toThrow(/date/i);
    });

    it("returns ISO date part for Date object", () => {
      const date = new Date("2024-01-01T15:00:00Z");
      expect(processDate(date)).toBe("2024-01-01T15:00:00.000Z");
    });

    it("returns ISO date part for valid date string", () => {
      expect(processDate("2024-05-20")).toBe("2024-05-20T00:00:00.000Z");
    });
  });
});
