"use client";

import React from "react";
import { ArrowRight, ArrowUpRight, Layers } from "lucide-react";
import {
  ActionButton,
  AppLink as Link,
  OverlappingDeck,
  PortalWindowCarousel,
  WindowParallaxHero,
  type PortalWindowCardItem,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  LoadedEntry,
  LoadedProject,
  LoadedSeries,
  LocaleCode,
  TopicId,
} from "@/lib/content-loader";
import { toVariant } from "@/lib/image-variant";
import { homeEntries } from "@/lib/home";
import { partLabel, publishedParts } from "@/lib/series";
import { EntryCard, FeaturedEntryCard } from "./EntryCard";

// Keeps the timber window jamb in frame on portrait phones.
const HERO_FOCAL = "object-[70%_56%] md:object-[60%_center] lg:object-center";

/** Fewer topics than this are no choice, so the section stays away. */
const MIN_TOPICS = 3;

export interface HomeLandingViewProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  entries: LoadedEntry[];
  series: LoadedSeries[];
  featuredProjects: LoadedProject[];
  topicCounts: Record<TopicId, number>;
}

const TOPIC_IDS: readonly TopicId[] = [
  "daily",
  "travel",
  "learning",
  "tech",
  "making",
  "culture",
];

const TOPIC_BANNER_IDS: Record<TopicId, { day: string; night: string }> = {
  daily: { day: "07", night: "08" },
  travel: { day: "09", night: "10" },
  learning: { day: "11", night: "12" },
  tech: { day: "13", night: "14" },
  making: { day: "35", night: "36" },
  culture: { day: "37", night: "38" },
};

export function HomeLandingView({
  locale,
  dict,
  manifest,
  entries,
  series,
  featuredProjects,
  topicCounts,
}: HomeLandingViewProps) {
  const seriesWithParts = series
    .map((item) => ({ ...item, parts: publishedParts(item, entries) }))
    .filter((item) => item.parts.length > 1);
  const { featured, picked } = homeEntries(entries);
  const cardOf = (entry: LoadedEntry) => ({
    locale,
    dict,
    entry,
    from: "all",
    part: partLabel(entry.slug, series, entries),
  });
  const portalItems: PortalWindowCardItem[] = TOPIC_IDS.filter(
    (topicId) => topicCounts[topicId] > 0,
  ).map((topicId) => {
    const pair = TOPIC_BANNER_IDS[topicId];
    return {
      id: topicId,
      categoryTone: topicId,
      title: dict.topics[topicId].label,
      subtitle: dict.topics[topicId].subtitle,
      href: `/${locale}/archive/?topic=${topicId}`,
      countLabel: `${topicCounts[topicId]}`,
      dayAsset: toVariant(manifest[pair.day]),
      nightAsset: toVariant(manifest[pair.night]),
      focalClassName: topicId === "daily" ? "object-[78%_55%]" : undefined,
    };
  });

  return (
    <div className="w-full">
      <WindowParallaxHero
        lcpPriority
        title={dict.home.heroTitle}
        description={dict.home.heroDescription}
        planes={{
          horizon: {
            focalClassName: HERO_FOCAL,
            dayVariant: toVariant(manifest["01"]),
            nightVariant: toVariant(manifest["02"]),
            dayAlt: dict.home.heroDayAlt,
            nightAlt: dict.home.heroNightAlt,
          },
          midplane: {
            focalClassName: HERO_FOCAL,
            dayVariant: toVariant(manifest["03"]),
            nightVariant: toVariant(manifest["04"]),
            dayAlt: "",
            nightAlt: "",
          },
          foreground: {
            focalClassName: HERO_FOCAL,
            dayVariant: toVariant(manifest["05"]),
            nightVariant: toVariant(manifest["06"]),
            dayAlt: "",
            nightAlt: "",
          },
        }}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <ActionButton
              href={`/${locale}/archive/`}
              variant="primary"
              size="md"
              className="whitespace-nowrap"
            >
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <span>{dict.home.heroPrimaryCta}</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </span>
            </ActionButton>
            <ActionButton
              href={`/${locale}/pages/about/`}
              variant="secondary"
              size="md"
              className="whitespace-nowrap"
            >
              <span className="whitespace-nowrap">
                {dict.home.heroSecondaryCta}
              </span>
            </ActionButton>
          </div>
        }
      />

      <OverlappingDeck>
        <Link
          href={`/${locale}/story/`}
          className="mb-8 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <span>{dict.home.storyLink}</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>

        {/* 1. Topics, from the third one with entries on */}
        {portalItems.length >= MIN_TOPICS && (
          <div className="mb-14">
            <h2 className="mb-5 font-serif text-2xl font-semibold text-ink">
              {dict.home.portalsHeading}
            </h2>
            <PortalWindowCarousel
              ariaLabel={dict.home.portalsHeading}
              carouselLabel={dict.home.carouselLabel}
              items={portalItems}
              prevAriaLabel={
                locale === "ko" ? "이전 주제로 이동" : "Scroll topics left"
              }
              nextAriaLabel={
                locale === "ko" ? "다음 주제로 이동" : "Scroll topics right"
              }
            />
          </div>
        )}

        {/* 2. Featured entry */}
        {featured && (
          <section aria-labelledby="home-featured-heading" className="mb-14">
            <h2
              id="home-featured-heading"
              className="mb-6 font-serif text-2xl font-semibold text-ink"
            >
              {dict.home.featuredHeading}
            </h2>
            <FeaturedEntryCard {...cardOf(featured)} />
          </section>
        )}

        {/* 3. Series */}
        {seriesWithParts.length > 0 && (
          <section aria-labelledby="home-series-heading" className="mb-14">
            <h2
              id="home-series-heading"
              className="mb-5 font-serif text-2xl font-semibold text-ink"
            >
              {dict.home.seriesHeading}
            </h2>
            <div className="grid grid-cols-1 gap-5">
              {seriesWithParts.map(({ parts, ...s }) => (
                <div
                  key={s.slug}
                  data-category={s.topic}
                  className="rounded-2xl border border-rim bg-canvas-subtle/50 p-6 sm:p-7"
                >
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-secondary">
                    <Layers className="h-3.5 w-3.5 text-category" />
                    <span>{dict.topics[s.topic].label}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {parts.length}
                      {dict.home.seriesPartsSuffix}
                    </span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-ink">
                    {s.title}
                  </h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-secondary">
                    {s.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {parts.map((part, idx) => (
                      <Link
                        key={part.slug}
                        href={`/${locale}/entries/${part.slug}/?from=${s.topic}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink transition-colors hover:border-category"
                      >
                        <span className="font-mono text-ink-secondary tabular-nums">
                          {idx + 1}/{parts.length}
                        </span>
                        <span className="line-clamp-1">{part.title}</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 4. Picked entries */}
        {picked.length > 0 && (
          <section aria-labelledby="home-picked-heading" className="mb-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <h2
                id="home-picked-heading"
                className="font-serif text-2xl font-semibold text-ink"
              >
                {dict.home.pickedHeading}
              </h2>
              <Link
                href={`/${locale}/archive/`}
                className="inline-flex min-h-10 items-center gap-1.5 font-mono text-xs font-medium text-ink-secondary hover:text-ink"
              >
                <span>{dict.home.viewAllArchive}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {picked.map((entry) => (
                <EntryCard key={entry.slug} {...cardOf(entry)} />
              ))}
            </div>
          </section>
        )}

        {/* 5. Profile */}
        <section aria-labelledby="home-projects-heading">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <h2
              id="home-projects-heading"
              className="font-serif text-2xl font-semibold text-ink"
            >
              {dict.home.featuredProjectsHeading}
            </h2>
            <Link
              href={`/${locale}/pages/projects/`}
              className="inline-flex min-h-10 items-center gap-1.5 font-mono text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <span>{dict.home.viewAllProjects}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {featuredProjects.map((proj) => (
              <Link
                key={proj.slug}
                href={`/${locale}/pages/projects/${proj.slug}/`}
                className="group flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/50 p-6 transition-colors hover:border-accent"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-muted">
                    <span className="text-ink">{proj.domain}</span>
                    <span className="tabular-nums">{proj.period}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-ink underline-offset-4 group-hover:underline">
                    {proj.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {proj.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-rim pt-3">
                  <p className="truncate font-mono text-xs text-ink-muted">
                    {proj.stack.slice(0, 4).join(" · ")}
                  </p>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-accent transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Link>
            ))}
          </div>

          <p className="mt-6 flex flex-wrap items-center gap-x-4 text-sm text-ink-secondary">
            <span>{dict.home.profileGuide}</span>
            {(
              [
                ["about", dict.nav.aboutHomeLabel],
                ["skills", dict.nav.aboutSkillsLabel],
              ] as const
            ).map(([page, label]) => (
              <Link
                key={page}
                href={`/${locale}/pages/${page}/`}
                className="inline-flex min-h-11 items-center font-medium text-ink underline underline-offset-4"
              >
                {label}
              </Link>
            ))}
          </p>
        </section>
      </OverlappingDeck>
    </div>
  );
}
