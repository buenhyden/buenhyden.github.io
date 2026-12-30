// @vitest-environment happy-dom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EntryCard, FeaturedEntryCard } from "@/components/EntryCard";
import { HomeLandingView } from "@/components/HomeLandingView";
import { storyScenes } from "@/components/StoryView";
import manifest from "@/generated/image-manifest.json";
import { koDictionary } from "@/i18n/ko";
import type { ImageManifest, LoadedEntry, TopicId } from "@/lib/content-loader";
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
  const project = { slug: "p", title: "프로젝트", stack: [] };
  const open = (entries: LoadedEntry[], series: unknown[] = []) =>
    render(
      <HomeLandingView
        locale="ko"
        dict={koDictionary}
        manifest={manifest as unknown as ImageManifest}
        entries={entries}
        series={series as never}
        featuredProjects={[project] as never}
        topicCounts={computeTopicCounts(entries)}
      />,
    );
  const { home } = koDictionary;
  const headings = () =>
    screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);

  it("shows the topics from the third topic on, without the empty ones", () => {
    open([entry("a", "tech"), entry("b", "daily")]);
    expect(headings()).not.toContain(home.portalsHeading);
    cleanup();
    open([entry("a", "tech"), entry("b", "daily"), entry("c", "travel")]);
    expect(headings()).toEqual([
      home.portalsHeading,
      home.featuredHeading,
      home.pickedHeading,
      home.featuredProjectsHeading,
    ]);
    const links = [
      ...document.querySelectorAll('a[href^="/ko/archive/?topic="]'),
    ].map((a) => a.getAttribute("href")?.split("=")[1]);
    expect(links).toEqual(["daily", "travel", "tech"]);
  });

  it("has no empty section with no entries or one entry", () => {
    open([]);
    expect(headings()).toEqual([home.featuredProjectsHeading]);
    cleanup();
    open(tech(1));
    expect(headings()).toEqual([
      home.featuredHeading,
      home.featuredProjectsHeading,
    ]);
  });

  it("shows the place in a series on the featured and the picked card", () => {
    open(tech(3), [
      { slug: "s", topic: "tech", title: "연재", entries: ["t1", "t2"] },
    ]);
    const card = (name: string, title: string) =>
      within(screen.getByRole("region", { name }))
        .getByRole("heading", { name: title })
        .closest("article")!.textContent;
    expect(card(home.featuredHeading, "글 t1")).toContain("1/2");
    expect(card(home.pickedHeading, "글 t2")).toContain("2/2");
    expect(card(home.pickedHeading, "글 t3")).not.toContain("/2");
  });

  it("introduces each series with its first three parts and the way in", () => {
    const stop = (order: number, name: string) => ({
      order,
      name,
      lat: 35 + order / 10,
      lng: 129,
    });
    open(
      [
        ...tech(4),
        entry("v1", "travel", {
          waypoints: [stop(2, "해운대"), stop(1, "부산역")],
        }),
        entry("v2", "travel"),
      ],
      [
        {
          slug: "s",
          topic: "tech",
          title: "긴 연재",
          entries: ["t1", "t2", "t3", "t4"],
        },
        {
          slug: "v",
          topic: "travel",
          title: "여행 연재",
          entries: ["v1", "v2"],
        },
        {
          slug: "x",
          topic: "tech",
          title: "한 편뿐",
          entries: ["t1", "draft"],
        },
      ],
    );
    const cards = within(
      screen.getByRole("region", { name: home.seriesHeading }),
    );
    expect(
      cards.getAllByRole("heading", { level: 3 }).map((h) => h.textContent),
    ).toEqual(["긴 연재", "여행 연재"]);
    const long = within(cards.getByRole("region", { name: "긴 연재" }));
    expect(long.getByText("4편")).toBeTruthy();
    expect(long.getByRole("list").textContent).toBe("1/4글 t12/4글 t23/4글 t3");
    expect(
      long.getByRole("link", { name: /^1편부터 읽기/ }).getAttribute("href"),
    ).toBe("/ko/entries/t1/?from=tech");
    expect(long.queryByRole("heading", { level: 4 })).toBeNull();
    const journey = within(cards.getByRole("region", { name: "여행 연재" }));
    // The name of the series tells two maps on the page apart.
    expect(journey.getByRole("heading", { level: 4 }).textContent).toBe(
      `${home.seriesRoute}: 여행 연재`,
    );
    const text = journey.getByRole("region").textContent!;
    expect(text.indexOf("부산역")).toBeGreaterThan(-1);
    expect(text.indexOf("부산역")).toBeLessThan(text.indexOf("해운대"));
  });

  it("puts two series side by side and gives a single one the whole width", () => {
    const list = (slug: string, parts: string[]) => ({
      slug,
      topic: "tech",
      title: slug,
      entries: parts,
    });
    const hasColumns = (series: unknown[]) => {
      open(tech(4), series);
      const { className } = screen
        .getByRole("region", { name: home.seriesHeading })
        .querySelector(":scope > div")!;
      cleanup();
      return className.includes("lg:grid-cols-2");
    };
    const one = list("a", ["t1", "t2"]);
    expect(hasColumns([one])).toBe(false);
    expect(hasColumns([one, list("b", ["t3", "t4"])])).toBe(true);
  });

  it("shows the topic photo when an entry has no cover, and the explicit cover when set", () => {
    open([
      entry("a", "tech"),
      entry("b", "tech"),
      entry("c", "tech", { cover: "/images/content/c.webp" }),
    ]);
    const featured = screen.getByRole("region", {
      name: koDictionary.home.featuredHeading,
    });
    expect(within(featured).getByRole("article").innerHTML).toContain(
      "/images/thumbnails/tech-dial-",
    );
    const picked = screen.getByRole("region", {
      name: koDictionary.home.pickedHeading,
    });
    const [fallbackPhoto, explicitCover] =
      within(picked).getAllByRole("article");
    expect(fallbackPhoto.innerHTML).toContain("/images/thumbnails/tech-dial-");
    expect(explicitCover.innerHTML).not.toContain("/images/thumbnails/");
    expect(explicitCover.innerHTML).toContain("/images/content/c.webp");
  });

  it("offers the smaller sizes of a cover that the manifest knows", () => {
    const base = "/images/content/c/cover";
    const props = {
      locale: "ko" as const,
      dict: koDictionary,
      entry: entry("c", "tech", { cover: `${base}.webp` }),
      from: "all",
      manifest: {
        ...manifest,
        "content/c/cover": {
          src: `${base}-1440w.webp`,
          webpSrcSet: `${base}-480w.webp 480w`,
          avifSrcSet: `${base}-480w.avif 480w`,
        },
      } as unknown as ImageManifest,
    };
    for (const Card of [EntryCard, FeaturedEntryCard]) {
      const { container } = render(<Card {...props} />);
      expect(container.innerHTML).toContain(`${base}-480w.avif 480w`);
      cleanup();
    }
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
