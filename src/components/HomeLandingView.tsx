"use client";

import React from "react";
import { ArrowRight, ArrowUpRight, Layers } from "lucide-react";
import {
  ActionButton,
  AppLink as Link,
  OverlappingDeck,
  PortalWindowCarousel,
  UnifiedArchiveCard,
  WindowParallaxHero,
  useDesignSystemTheme,
  type PortalWindowCardItem,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  ImageManifestEntry,
  LoadedEntry,
  LoadedProject,
  LoadedSeries,
  LocaleCode,
  TopicId,
} from "@/lib/content-loader";

function toVariant(entry?: ImageManifestEntry) {
  if (!entry) return undefined;
  return {
    src: entry.src,
    webpSrcSet: entry.webpSrcSet || undefined,
    avifSrcSet: entry.avifSrcSet || undefined,
    blurDataURL: entry.blurDataURL,
  };
}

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
  const { theme } = useDesignSystemTheme();

  const portalItems: PortalWindowCardItem[] = TOPIC_IDS.map((topicId) => {
    const pair = TOPIC_BANNER_IDS[topicId];
    return {
      id: topicId,
      categoryTone: topicId,
      title: dict.topics[topicId].label,
      subtitle: dict.topics[topicId].subtitle,
      href: `/${locale}/archive/?topic=${topicId}`,
      countLabel: `${topicCounts[topicId] ?? 0}`,
      dayAsset: toVariant(manifest[pair.day]),
      nightAsset: toVariant(manifest[pair.night]),
    };
  });

  return (
    <div className="w-full">
      <WindowParallaxHero
        lcpPriority
        kicker={dict.home.heroKicker}
        title={dict.home.heroTitle}
        description={dict.home.heroDescription}
        metaItems={[
          locale === "ko"
            ? `${entries.length}${dict.archive.countLabel}`
            : `${entries.length} ${dict.archive.countLabel}`,
          `${featuredProjects.length} ${dict.about.featuredBadge}`,
          locale.toUpperCase(),
        ]}
        planes={{
          horizon: {
            dayVariant: toVariant(manifest["01"]),
            nightVariant: toVariant(manifest["02"]),
            dayAlt: "Daylight horizon",
            nightAlt: "Midnight horizon",
          },
          midplane: {
            dayVariant: toVariant(manifest["03"]),
            nightVariant: toVariant(manifest["04"]),
            dayAlt: "",
            nightAlt: "",
          },
          foreground: {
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
              <span className="whitespace-nowrap">{dict.home.heroSecondaryCta}</span>
            </ActionButton>
          </div>
        }
        scrollCueText=""
        scrollCueSubtext={undefined}
      />

      <OverlappingDeck>
        {/* 1. Latest Chronicles */}
        <section aria-labelledby="home-latest-heading" className="mb-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-accent">{dict.home.latestKicker}</p>
              <h2
                id="home-latest-heading"
                className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl"
              >
                {dict.home.latestHeading}
              </h2>
            </div>
            <Link
              href={`/${locale}/archive/`}
              className="inline-flex min-h-10 items-center gap-1.5 font-mono text-xs font-medium text-accent hover:text-ink"
            >
              <span>{dict.home.viewAllArchive}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {entries.slice(0, 4).map((entry) => (
              <UnifiedArchiveCard
                key={entry.slug}
                href={`/${locale}/entries/${entry.slug}/?from=all`}
                title={entry.title}
                excerpt={entry.description}
                layout="grid"
                categoryTone={entry.topic}
                kickerLabel={dict.topics[entry.topic].label}
                codeLabel={entry.numberCode}
                dateLabel={entry.date.slice(0, 10)}
                durationLabel={`${entry.rendered.readingMinutes}${dict.reader.readingTimeSuffix}`}
                dayThumbVariant={toVariant(manifest[entry.cardMedia.dayAssetId])}
                nightThumbVariant={toVariant(manifest[entry.cardMedia.nightAssetId])}
                dayThumbAlt={entry.title}
                nightThumbAlt={entry.title}
                readLabel={dict.home.readArticle}
              />
            ))}
          </div>
        </section>

        {/* 2. Curated Series */}
        {series.length > 0 && (
          <section aria-labelledby="home-series-heading" className="mb-14">
            <p className="font-mono text-xs text-accent">{dict.home.seriesKicker}</p>
            <h2
              id="home-series-heading"
              className="mt-1 mb-5 font-serif text-2xl font-semibold text-ink"
            >
              {dict.home.seriesHeading}
            </h2>
            <div className="grid grid-cols-1 gap-5">
              {series.map((s) => (
                <div
                  key={s.slug}
                  data-category={s.topic}
                  className="rounded-2xl border border-rim bg-canvas-subtle/50 p-6 sm:p-7"
                >
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-category">
                    <Layers className="h-3.5 w-3.5" />
                    <span>{dict.topics[s.topic].label}</span>
                    <span aria-hidden="true">·</span>
                    <span>{s.totalParts} parts</span>
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-ink">
                    {s.title}
                  </h3>
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-ink-secondary">
                    {s.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {s.entries.map((entrySlug, idx) => {
                      const matched = entries.find((e) => e.slug === entrySlug);
                      if (!matched) return null;
                      return (
                        <Link
                          key={entrySlug}
                          href={`/${locale}/entries/${entrySlug}/?from=${s.topic}`}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink transition-colors hover:border-category"
                        >
                          <span className="font-mono text-category">
                            {String(idx + 1).padStart(2, "0")}.
                          </span>
                          <span className="line-clamp-1">{matched.title}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 3. Featured Cross-Domain Projects */}
        <section aria-labelledby="home-projects-heading" className="mb-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-accent">
                {dict.home.featuredProjectsKicker}
              </p>
              <h2
                id="home-projects-heading"
                className="mt-1 font-serif text-2xl font-semibold text-ink sm:text-3xl"
              >
                {dict.home.featuredProjectsHeading}
              </h2>
            </div>
            <Link
              href={`/${locale}/pages/projects/`}
              className="inline-flex min-h-10 items-center gap-1.5 font-mono text-xs font-medium text-accent hover:text-ink"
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
                    <span className="text-accent">{proj.domain}</span>
                    <span>{proj.period}</span>
                  </div>
                  <h3 className="mt-2 font-serif text-lg font-semibold text-ink group-hover:text-accent">
                    {proj.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {proj.description}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-rim pt-3">
                  <div className="flex flex-wrap gap-1.5">
                    {proj.stack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-md border border-rim bg-surface px-2 py-0.5 font-mono text-xs text-ink-secondary"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-accent" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 4. Six Topic Portals */}
        <section aria-labelledby="home-portals-heading">
          <p className="font-mono text-xs text-accent">{dict.home.portalsKicker}</p>
          <h2
            id="home-portals-heading"
            className="mt-1 mb-5 font-serif text-2xl font-semibold text-ink"
          >
            {dict.home.portalsHeading}
          </h2>
          <PortalWindowCarousel items={portalItems} activeTheme={theme} />
        </section>
      </OverlappingDeck>
    </div>
  );
}
