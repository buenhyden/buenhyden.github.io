import type { TopicId } from "@/lib/content-loader";

/** Canonical display order of the six blog topic shelves. */
export const TOPIC_IDS: readonly TopicId[] = [
  "daily",
  "travel",
  "learning",
  "tech",
  "making",
  "culture",
];

/** Day/night stage banner manifest IDs per topic (`PortalWindowCarousel` & `SubpageParallaxStage`). */
export const TOPIC_BANNER_IDS: Record<TopicId, { day: string; night: string }> =
  {
    daily: { day: "07", night: "08" },
    travel: { day: "09", night: "10" },
    learning: { day: "11", night: "12" },
    tech: { day: "13", night: "14" },
    making: { day: "35", night: "36" },
    culture: { day: "37", night: "38" },
  };

/** Day/night fallback thumbnail manifest IDs per topic (`EntryCard` & `FeaturedEntryCard`). */
export const TOPIC_PHOTO_IDS: Record<TopicId, { day: string; night: string }> =
  {
    daily: { day: "23", night: "24" },
    travel: { day: "25", night: "26" },
    learning: { day: "27", night: "28" },
    tech: { day: "29", night: "30" },
    making: { day: "31", night: "32" },
    culture: { day: "33", night: "34" },
  };
