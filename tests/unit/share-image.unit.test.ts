import { describe, expect, it } from "vitest";
import taxonomy from "../../config/taxonomy/topics-and-facets.json";
import manifest from "../../src/generated/image-manifest.json";
import { ogImageSize, resolveOgImageUrl } from "../../src/lib/seo";
import {
  TOPIC_BANNER_IDS,
  TOPIC_IDS,
  TOPIC_PHOTO_IDS,
} from "../../src/lib/topics";

describe("share image", () => {
  it("states the real size of a site picture and none for a cover", () => {
    expect(ogImageSize(resolveOgImageUrl({ topic: "tech" }))).toEqual({
      width: 1440,
      height: 810,
    });
    expect(
      ogImageSize(resolveOgImageUrl({ cover: "/images/content/a-1600w.webp" })),
    ).toEqual({});
  });

  it("relies on site banners that are all 16:9", () => {
    for (const item of Object.values(manifest)) {
      if (item.bucket === "parallax") expect(item.aspect).toBe("16:9");
    }
  });
});

describe("topic pictures", () => {
  it("are the ones the taxonomy names", () => {
    expect(taxonomy.topics.map((topic) => topic.id).sort()).toEqual(
      [...TOPIC_IDS].sort(),
    );
    for (const topic of taxonomy.topics) {
      const id = topic.id as (typeof TOPIC_IDS)[number];
      expect(TOPIC_BANNER_IDS[id]).toEqual({
        day: topic.dayAssetId,
        night: topic.nightAssetId,
      });
      expect(TOPIC_PHOTO_IDS[id]).toEqual({
        day: topic.thumbnailDayAssetId,
        night: topic.thumbnailNightAssetId,
      });
    }
  });
});
