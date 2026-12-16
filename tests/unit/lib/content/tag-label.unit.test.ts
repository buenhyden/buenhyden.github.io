import { describe, expect, it } from "vitest";
import {
  TAG_INDEX_MIN_POSTS,
  tagDisplayName,
  tagPageRobots,
} from "@/lib/content/tag-label";

describe("tag display name", () => {
  it("uses the registry label in the page language", () => {
    expect(tagDisplayName("architecture", "ko")).toBe("아키텍처");
    expect(tagDisplayName("architecture", "en")).toBe("Architecture");
    expect(tagDisplayName("ci", "ko")).toBe("지속적 통합");
    expect(tagDisplayName("ci", "en")).toBe("CI");
  });

  it("resolves an alias to its canonical entry's label", () => {
    expect(tagDisplayName("ai-agents", "en")).toBe("AI Agent");
  });

  it("falls back to the slug when the label is missing or empty", () => {
    expect(tagDisplayName("not-a-registered-tag", "ko")).toBe(
      "not-a-registered-tag",
    );
    // data-db is registered with empty labels.
    expect(tagDisplayName("data-db", "en")).toBe("data-db");
    // A deprecated entry carries no labels at all.
    expect(tagDisplayName("2026", "ko")).toBe("2026");
  });
});

describe("tag page robots", () => {
  it("noindexes a tag page with fewer than two posts and keeps links followed", () => {
    expect(TAG_INDEX_MIN_POSTS).toBe(2);
    expect(tagPageRobots(0)).toEqual({ index: false, follow: true });
    expect(tagPageRobots(1)).toEqual({ index: false, follow: true });
  });

  it("leaves a tag page with two or more posts indexable", () => {
    expect(tagPageRobots(2)).toBeUndefined();
    expect(tagPageRobots(12)).toBeUndefined();
  });
});
