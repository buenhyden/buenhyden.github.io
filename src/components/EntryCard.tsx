"use client";

import React from "react";
import {
  ArchiveCard,
  SharedElement,
  UnifiedArchiveCard,
  useDesignSystemTheme,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  LoadedEntry,
  LocaleCode,
  TopicId,
} from "@/lib/content-loader";
import { toVariant } from "@/lib/image-variant";

/** The day and night photo of each topic, as in the reading list of the design system. */
const TOPIC_PHOTO_IDS: Record<TopicId, { day: string; night: string }> = {
  daily: { day: "23", night: "24" },
  travel: { day: "25", night: "26" },
  learning: { day: "27", night: "28" },
  tech: { day: "29", night: "30" },
  making: { day: "31", night: "32" },
  culture: { day: "33", night: "34" },
};

/** What a card reads, so that a page can leave out the bodies of other entries. */
export type CardEntry = Pick<
  LoadedEntry,
  "slug" | "title" | "description" | "topic" | "numberCode" | "date" | "cover"
> & { rendered: Pick<LoadedEntry["rendered"], "readingMinutes"> };

export interface EntryCardProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  entry: CardEntry;
  /** The list the reader came from: a topic, or `all`. */
  from: string;
  /** The place in its series, such as `1/4`. */
  part?: string;
}

/** The picture says no more than the title, so it has no text for a screen reader. */
function EntryPicture({
  entry,
  manifest,
  sizes = "(max-width: 768px) 92vw, (max-width: 1024px) 46vw, 360px",
}: Pick<EntryCardProps, "entry" | "manifest"> & { sizes?: string }) {
  const { theme } = useDesignSystemTheme();
  const { day, night } = TOPIC_PHOTO_IDS[entry.topic];
  const photo = entry.cover
    ? undefined
    : toVariant(manifest[theme === "dark" ? night : day]);
  return (
    <picture>
      {photo && (
        <>
          <source type="image/avif" srcSet={photo.avifSrcSet} sizes={sizes} />
          <source type="image/webp" srcSet={photo.webpSrcSet} sizes={sizes} />
        </>
      )}
      {/* The export has no image server, so `next/image` would add nothing. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={entry.cover || photo?.src}
        alt=""
        loading="lazy"
        decoding="async"
        className="h-full w-full object-cover"
      />
    </picture>
  );
}

const PartBadge = ({ part }: { part: string }) => (
  <span className="rounded-full border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink tabular-nums">
    {part}
  </span>
);

/** The card of an entry in every list. */
export function EntryCard({
  locale,
  dict,
  manifest,
  entry,
  from,
  part,
  layout = "grid",
  titleAs,
}: EntryCardProps & { layout?: "grid" | "list"; titleAs?: "h2" | "h3" }) {
  return (
    <UnifiedArchiveCard
      transitionId={entry.slug}
      href={`/${locale}/entries/${entry.slug}/?from=${from}`}
      title={entry.title}
      titleAs={titleAs}
      excerpt={entry.description}
      layout={layout}
      categoryTone={entry.topic}
      kickerLabel={dict.topics[entry.topic].label}
      codeLabel={entry.numberCode}
      dateLabel={entry.date.slice(0, 10)}
      durationLabel={`${entry.rendered.readingMinutes}${dict.reader.readingTimeSuffix}`}
      abstractVisual={<EntryPicture entry={entry} manifest={manifest} />}
      thumbnailOverlay={part && <PartBadge part={part} />}
      // The title is the link. Without a label the card shows only its arrow.
      readLabel=""
    />
  );
}

/** The one wide card of the home page: five columns of picture, seven of text. */
export function FeaturedEntryCard({
  locale,
  dict,
  manifest,
  entry,
  from,
  part,
}: EntryCardProps & { entry: Pick<LoadedEntry, "tags"> }) {
  return (
    <ArchiveCard.Root
      categoryTone={entry.topic}
      className="md:grid md:grid-cols-12"
    >
      <SharedElement id={entry.slug} part="image">
        <ArchiveCard.ParallaxMedia
          overlay={part && <PartBadge part={part} />}
          className="md:col-span-5 md:aspect-auto md:h-full md:border-r md:border-b-0"
        >
          <EntryPicture
            entry={entry}
            manifest={manifest}
            sizes="(max-width: 768px) 92vw, 520px"
          />
        </ArchiveCard.ParallaxMedia>
      </SharedElement>
      <ArchiveCard.Body className="md:col-span-7 md:p-8">
        <ArchiveCard.Header>
          <span className="font-semibold text-ink-secondary">
            {dict.topics[entry.topic].label}
          </span>
          <span className="tabular-nums">{entry.date.slice(0, 10)}</span>
          <span>
            {entry.rendered.readingMinutes}
            {dict.reader.readingTimeSuffix}
          </span>
        </ArchiveCard.Header>
        <SharedElement id={entry.slug} part="title">
          <ArchiveCard.Title
            href={`/${locale}/entries/${entry.slug}/?from=${from}`}
            className="md:text-2xl"
          >
            {entry.title}
          </ArchiveCard.Title>
        </SharedElement>
        <ArchiveCard.Excerpt className="md:line-clamp-4 md:text-base">
          {entry.description}
        </ArchiveCard.Excerpt>
        <ArchiveCard.Tags
          className="mt-5"
          items={entry.tags.map((tag) => ({
            label: `#${tag}`,
            href: `/${locale}/archive/?tag=${encodeURIComponent(tag)}`,
          }))}
        />
      </ArchiveCard.Body>
    </ArchiveCard.Root>
  );
}
