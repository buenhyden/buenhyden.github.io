"use client";

import React from "react";
import {
  ActionButton,
  ParallaxStory,
  type StoryPlaneImage,
  type StorySceneData,
} from "@buenhyden/design-system";
import media from "@/generated/story-manifest.json";
import type { BlogDictionary } from "@/i18n/types";
import type { LocaleCode, TopicId } from "@/lib/content-loader";

/** The pictures of one plane; `focal` keeps the part that a portrait screen must show. */
const picture = (
  name: keyof typeof media,
  focal?: number,
): StoryPlaneImage => ({
  ...media[name],
  focal,
});
const PILLAR = { kind: "pillar", image: picture("pillar") } as const;
const DOORS = { kind: "doors", image: picture("doors") } as const;

type SceneId = keyof BlogDictionary["story"]["scenes"];
type Scene = Omit<
  StorySceneData<React.ReactNode>,
  "id" | "title" | "body" | "actions"
> & { id: SceneId; href: string };

const SCENES: readonly Scene[] = [
  {
    id: "house",
    href: "archive/",
    isCoverTitle: true,
    copy: "top-left",
    far: picture("s1-scene", 78),
    mid: picture("s1-mid", 40),
    near: picture("s1-near", 66),
    // Through the lit window of the house.
    next: {
      kind: "zoom",
      target: { x: 65.4, y: 57.5, width: 9.4, height: 13 },
    },
  },
  {
    id: "desk",
    href: "archive/?topic=learning",
    copy: "top-left",
    far: picture("s2-scene", 50),
    mid: picture("s2-mid", 80),
    near: picture("s2-near", 78),
    next: PILLAR,
  },
  {
    id: "workshop",
    href: "pages/projects/",
    copy: "right",
    far: picture("s3-scene", 78),
    mid: picture("s3-mid", 20),
    near: { ...picture("s3-near", 22), edge: "left" },
    next: DOORS,
  },
  {
    id: "sea",
    href: "archive/?topic=travel",
    copy: "left",
    far: picture("s4-scene", 50),
    mid: picture("s4-mid", 60),
    near: picture("s4-near", 78),
    next: PILLAR,
  },
  {
    id: "room",
    href: "archive/?topic=culture",
    copy: "right",
    far: picture("s5-scene", 24),
    mid: picture("s5-mid", 22),
    near: { ...picture("s5-near", 20), edge: "left" },
    // Through the window of the room.
    next: {
      kind: "zoom",
      target: { x: 16.6, y: 18, width: 27, height: 36.5 },
    },
  },
  {
    id: "terrace",
    href: "archive/",
    copy: "top-center",
    far: picture("s6-scene", 50),
    mid: picture("s6-mid", 70),
    near: { ...picture("s6-near", 20), edge: "left" },
  },
];

/** The scenes with their copy. A button to a topic without entries is left out. */
export function storyScenes(
  locale: LocaleCode,
  dict: BlogDictionary,
  topicCounts: Record<TopicId, number>,
): StorySceneData<React.ReactNode>[] {
  return SCENES.map(({ href, ...scene }) => {
    const { title, body, action } = dict.story.scenes[scene.id];
    const topic = href.split("?topic=")[1] as TopicId | undefined;
    return {
      ...scene,
      title,
      body,
      actions: (!topic || topicCounts[topic] > 0) && (
        <ActionButton href={`/${locale}/${href}`}>{action}</ActionButton>
      ),
    };
  });
}

/** The story: the blog owns the pictures and the copy, `ParallaxStory` every movement. */
export function StoryView({
  locale,
  dict,
  topicCounts,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  topicCounts: Record<TopicId, number>;
}) {
  return (
    <ParallaxStory
      aria-label={dict.story.label}
      scenes={storyScenes(locale, dict, topicCounts)}
    />
  );
}
