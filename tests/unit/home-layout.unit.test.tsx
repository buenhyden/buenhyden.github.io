// @vitest-environment happy-dom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { HomeLandingView } from "@/components/HomeLandingView";
import { storyScenes } from "@/components/StoryView";
import { koDictionary } from "@/i18n/ko";
import type { LoadedEntry, TopicId } from "@/lib/content-loader";
import { homeEntries } from "@/lib/home";
import { partLabel } from "@/lib/series";
import { computeTopicCounts } from "@/lib/site-data";

const entry = (slug: string, topic: TopicId, more = {}) =>
  ({
    slug,
    topic,
    title: `글 ${slug}`,
    description: "소개",
    date: "2026-12-24",
    tags: ["태그"],
    rendered: { readingMinutes: 5 },
    ...more,
  }) as unknown as LoadedEntry;

/** The first entry is the latest, as the loader sorts them. */
const tech = (count: number) =>
  Array.from({ length: count }, (_, i) => entry(`t${i + 1}`, "tech"));
const slugs = (items: readonly LoadedEntry[]) => items.map((e) => e.slug);

describe("homeEntries", () => {
  it("features the latest marked entry, or else the latest entry", () => {
    const marked = [
      ...tech(2),
      entry("a", "tech", { featuredOnHome: true }),
      entry("b", "tech", { featuredOnHome: true }),
    ];
    expect(homeEntries(marked).featured?.slug).toBe("a");
    expect(homeEntries(tech(3)).featured?.slug).toBe("t1");
  });

  it("picks one entry of each topic first and fills up with the latest", () => {
    const { picked } = homeEntries([
      ...tech(7),
      entry("d1", "daily"),
      entry("d2", "daily"),
      entry("c1", "culture"),
    ]);
    expect(slugs(picked)).toEqual(["t2", "t3", "t4", "t5", "d1", "c1"]);
  });

  it("never repeats the featured entry and copes with few or no entries", () => {
    expect(slugs(homeEntries(tech(3)).picked)).toEqual(["t2", "t3"]);
    expect(homeEntries(tech(1)).picked).toEqual([]);
    expect(homeEntries([])).toEqual({ featured: undefined, picked: [] });
  });
});

describe("partLabel", () => {
  it("counts the published parts and leaves other entries alone", () => {
    const series = [{ title: "연재", entries: ["t1", "draft", "t3"] }];
    expect(partLabel("t3", series, tech(3))).toBe("2/2");
    expect(partLabel("t2", series, tech(3))).toBeUndefined();
  });
});

describe("the home page", () => {
  afterEach(cleanup);
  const open = (entries: LoadedEntry[]) =>
    render(
      <HomeLandingView
        locale="ko"
        dict={koDictionary}
        manifest={{}}
        entries={entries}
        series={[]}
        featuredProjects={[]}
        topicCounts={computeTopicCounts(entries)}
      />,
    );
  const topics = () =>
    screen.queryByRole("heading", { name: koDictionary.home.portalsHeading });

  it("shows the topics from the third topic on, without the empty ones", () => {
    open([entry("a", "tech"), entry("b", "daily")]);
    expect(topics()).toBeNull();
    cleanup();
    open([entry("a", "tech"), entry("b", "daily"), entry("c", "travel")]);
    expect(topics()).toBeTruthy();
    const links = [
      ...document.querySelectorAll('a[href^="/ko/archive/?topic="]'),
    ].map((a) => a.getAttribute("href")?.split("=")[1]);
    expect(links).toEqual(["daily", "travel", "tech"]);
  });

  it("has no empty section with no entries or one entry", () => {
    const names = () =>
      screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    open([]);
    expect(names()).toEqual([koDictionary.home.featuredProjectsHeading]);
    cleanup();
    open(tech(1));
    expect(names()).toEqual([
      koDictionary.home.featuredHeading,
      koDictionary.home.featuredProjectsHeading,
    ]);
  });

  it("draws a pattern, or the picture of the entry when it has one", () => {
    open([
      entry("a", "tech"),
      entry("b", "tech"),
      entry("c", "tech", { cover: "/images/content/c.webp" }),
    ]);
    const picked = screen.getByRole("region", {
      name: koDictionary.home.pickedHeading,
    });
    const [pattern, picture] = within(picked).getAllByRole("article");
    expect(pattern.querySelector("[data-ds-procedural-plane]")).toBeTruthy();
    expect(picture.querySelector("[data-ds-procedural-plane]")).toBeNull();
    expect(picture.innerHTML).toContain("/images/content/c.webp");
  });
});

describe("storyScenes", () => {
  const hasButton = (counts: Partial<Record<TopicId, number>>) =>
    storyScenes("ko", koDictionary, {
      ...computeTopicCounts([]),
      ...counts,
    }).map((scene) => Boolean(scene.actions));

  it("leaves out the buttons to topics without entries", () => {
    expect(hasButton({ tech: 8 })).toEqual([
      true,
      false,
      true,
      false,
      false,
      true,
    ]);
    expect(hasButton({ learning: 1, travel: 1, culture: 1 })).not.toContain(
      false,
    );
  });
});
