"use client";

import React from "react";
import { SeriesCard } from "@buenhyden/design-system";
import { RouteMap } from "@buenhyden/design-system/domains/place";
import type { BlogDictionary } from "@/i18n/types";
import type {
  LoadedEntry,
  LoadedSeries,
  LocaleCode,
} from "@/lib/content-loader";
import type { SeriesPart } from "@/lib/series";

/** A series with its first parts and, for a journey, the places it passes. */
export function SeriesIntro({
  locale,
  dict,
  series,
  entries,
  shown,
  contentsHref,
  as = "h3",
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  series: LoadedSeries & { parts: SeriesPart[] };
  entries: readonly LoadedEntry[];
  /** How many parts to list. */
  shown: number;
  /** Where all parts are listed, for a card that shows some of them. */
  contentsHref?: string;
  as?: "h2" | "h3";
}) {
  const { parts } = series;
  const hrefOf = (slug: string) =>
    `/${locale}/entries/${slug}/?from=${series.topic}`;
  const stops = parts.flatMap(({ slug }) =>
    [...(entries.find((entry) => entry.slug === slug)?.waypoints ?? [])]
      .sort((a, b) => a.order - b.order)
      .map(({ name, lat, lng, note }, i) => ({
        id: `${slug}-${i}`,
        name,
        lat,
        lng,
        description: note,
      })),
  );
  return (
    <SeriesCard
      title={series.title}
      summary={series.description}
      countLabel={`${parts.length}${dict.home.seriesPartsSuffix}`}
      entries={parts
        .slice(0, shown)
        .map(({ slug, title }) => ({ id: slug, title, href: hrefOf(slug) }))}
      total={parts.length}
      startHref={hrefOf(parts[0].slug)}
      startLabel={dict.home.seriesStart}
      href={contentsHref}
      ctaLabel={dict.home.seriesContents}
      as={as}
      categoryTone={series.topic}
      media={
        stops.length > 0 && (
          <RouteMap
            title={`${dict.home.seriesRoute}: ${series.title}`}
            stops={stops}
            as={as === "h2" ? "h3" : "h4"}
          />
        )
      }
    />
  );
}
