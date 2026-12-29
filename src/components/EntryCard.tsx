"use client";

import React from "react";
import {
  ArchiveCard,
  ProceduralPlane,
  SharedElement,
  UnifiedArchiveCard,
  type ProceduralPlaneId,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type { LoadedEntry, LocaleCode } from "@/lib/content-loader";

const PATTERNS: readonly ProceduralPlaneId[] = [
  "blueprint-grid",
  "topology-flow",
  "telemetry-wave",
  "editorial-aperture",
  "optical-bokeh",
];

/** An entry without a picture keeps one pattern on every page; its topic gives the color. */
const patternOf = (slug: string) =>
  PATTERNS[
    [...slug].reduce((h, char) => (h * 31 + char.charCodeAt(0)) >>> 0, 0) %
      PATTERNS.length
  ];

/** What a card reads, so that a page can leave out the bodies of other entries. */
export type CardEntry = Pick<
  LoadedEntry,
  "slug" | "title" | "description" | "topic" | "numberCode" | "date" | "cover"
> & { rendered: Pick<LoadedEntry["rendered"], "readingMinutes"> };

export interface EntryCardProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  entry: CardEntry;
  /** The list the reader came from: a topic, or `all`. */
  from: string;
  /** The place in its series, such as `1/4`. */
  part?: string;
}

/** The picture says no more than the title, so it has no text for a screen reader. */
const EntryPicture = ({ entry }: { entry: CardEntry }) =>
  entry.cover ? (
    // The export has no image server, so `next/image` would add nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={entry.cover}
      alt=""
      loading="lazy"
      decoding="async"
      className="h-full w-full object-cover"
    />
  ) : (
    <ProceduralPlane variant={patternOf(entry.slug)} />
  );

const PartBadge = ({ part }: { part: string }) => (
  <span className="rounded-full border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink tabular-nums">
    {part}
  </span>
);

/** The card of an entry in every list. */
export function EntryCard({
  locale,
  dict,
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
      abstractVisual={<EntryPicture entry={entry} />}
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
          <EntryPicture entry={entry} />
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
