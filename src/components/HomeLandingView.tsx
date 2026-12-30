"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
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
import { partLabel, readableSeries } from "@/lib/series";
import { TOPIC_BANNER_IDS, TOPIC_IDS } from "@/lib/topics";
import { EntryCard, FeaturedEntryCard } from "./EntryCard";
import { ProjectCard } from "./ProjectCard";
import { SeriesIntro } from "./SeriesIntro";

// Keeps the timber window jamb in frame on portrait phones.
const HERO_FOCAL = "object-[70%_56%] md:object-[60%_center] lg:object-center";

/** Fewer topics than this are no choice, so the section stays away. */
const MIN_TOPICS = 3;

/** The parts of a series that its card shows. */
const HOME_PARTS = 3;

/** A heading with the link to the whole list beside it. */
const HEADING_ROW =
  "mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2";
const SECTION_HEADING = "font-heading text-2xl font-semibold text-ink";
const SECTION_SUBTITLE = "mt-1 text-sm text-ink-secondary";
const ALL_LINK =
  "inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink";

export interface HomeLandingViewProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  entries: LoadedEntry[];
  series: LoadedSeries[];
  featuredProjects: LoadedProject[];
  topicCounts: Record<TopicId, number>;
}

export function HomeLandingView({
  locale,
  dict,
  manifest,
  entries,
  series,
  featuredProjects,
  topicCounts,
}: HomeLandingViewProps) {
  const seriesWithParts = readableSeries(series, entries);
  const { featured, picked } = homeEntries(entries);
  const cardOf = (entry: LoadedEntry) => ({
    locale,
    dict,
    manifest,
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
          className="mb-10 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <span>{dict.home.storyLink}</span>
          <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
        </Link>

        {/* 1. Topics, from the third one with entries on */}
        {portalItems.length >= MIN_TOPICS && (
          <div className="mb-16">
            <h2 className={`mb-6 ${SECTION_HEADING}`}>
              {dict.home.portalsHeading}
            </h2>
            <PortalWindowCarousel
              ariaLabel={dict.home.portalsHeading}
              carouselLabel={dict.home.carouselLabel}
              items={portalItems}
              prevAriaLabel={dict.home.carouselPrevLabel}
              nextAriaLabel={dict.home.carouselNextLabel}
            />
          </div>
        )}

        {/* 2. Featured entry */}
        {featured && (
          <section aria-labelledby="home-featured-heading" className="mb-16">
            <header className="mb-6">
              <h2 id="home-featured-heading" className={SECTION_HEADING}>
                {dict.home.featuredHeading}
              </h2>
              <p className={SECTION_SUBTITLE}>{dict.home.featuredSubtitle}</p>
            </header>
            <FeaturedEntryCard {...cardOf(featured)} />
          </section>
        )}

        {/* 3. Series */}
        {seriesWithParts.length > 0 && (
          <section aria-labelledby="home-series-heading" className="mb-16">
            <header className="mb-6">
              <h2 id="home-series-heading" className={SECTION_HEADING}>
                {dict.home.seriesHeading}
              </h2>
              <p className={SECTION_SUBTITLE}>{dict.home.seriesSubtitle}</p>
            </header>
            <div
              className={`grid grid-cols-1 gap-6 ${seriesWithParts.length > 1 ? "lg:grid-cols-2" : ""}`}
            >
              {seriesWithParts.map((item) => (
                <SeriesIntro
                  key={item.slug}
                  locale={locale}
                  dict={dict}
                  series={item}
                  entries={entries}
                  shown={HOME_PARTS}
                  contentsHref={`/${locale}/archive/?tab=series`}
                />
              ))}
            </div>
          </section>
        )}

        {/* 4. Picked entries: three on a phone, all six from `md` */}
        {picked.length > 0 && (
          <section aria-labelledby="home-picked-heading" className="mb-16">
            <header className={HEADING_ROW}>
              <div>
                <h2 id="home-picked-heading" className={SECTION_HEADING}>
                  {dict.home.pickedHeading}
                </h2>
                <p className={SECTION_SUBTITLE}>{dict.home.pickedSubtitle}</p>
              </div>
              <Link href={`/${locale}/archive/`} className={ALL_LINK}>
                <span>{dict.home.viewAllArchive}</span>
                <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            </header>
            <div className="grid grid-cols-1 gap-6 max-md:*:nth-[n+4]:hidden md:grid-cols-2 lg:grid-cols-3">
              {picked.map((entry) => (
                <EntryCard
                  key={entry.slug}
                  {...cardOf(entry)}
                  showFallbackMedia={false}
                />
              ))}
            </div>
          </section>
        )}

        {/* 5. Profile. Hairline rule separates the reading archive from author projects. */}
        <section
          aria-labelledby="home-projects-heading"
          className="mt-16 border-t border-rim pt-16"
        >
          <header className={HEADING_ROW}>
            <div>
              <h2 id="home-projects-heading" className={SECTION_HEADING}>
                {dict.home.featuredProjectsHeading}
              </h2>
              <p className={SECTION_SUBTITLE}>
                {dict.home.featuredProjectsSubtitle}
              </p>
            </div>
            <Link href={`/${locale}/pages/projects/`} className={ALL_LINK}>
              <span>{dict.home.viewAllProjects}</span>
              <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          </header>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {featuredProjects.map((proj) => (
              <ProjectCard
                key={proj.slug}
                locale={locale}
                project={proj}
                stackCount={4}
              />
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
