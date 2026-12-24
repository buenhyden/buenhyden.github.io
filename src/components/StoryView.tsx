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
import type { LocaleCode } from "@/lib/content-loader";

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
    far: picture("s3-scene", 72),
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
    far: picture("s5-scene", 21),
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

/** The trial story: the blog owns the pictures and the copy, `ParallaxStory` every movement. */
export function StoryView({
  locale,
  dict,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
}) {
  return (
    <ParallaxStory
      aria-label={dict.story.label}
      scenes={SCENES.map(({ href, ...scene }) => {
        const { title, body, action } = dict.story.scenes[scene.id];
        return {
          ...scene,
          title,
          body,
          actions: (
            <ActionButton href={`/${locale}/${href}`}>{action}</ActionButton>
          ),
        };
      })}
    />
  );
}
