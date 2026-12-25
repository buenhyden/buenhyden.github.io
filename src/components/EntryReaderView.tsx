"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import {
  AppLink as Link,
  ArticleProse,
  EditorialCallout,
  MetadataSlipCard,
  OverlappingDeck,
  PrevNextBridge,
  READER_SIZES,
  ReadingToolbar,
  ScalableToc,
  SeriesDigestBox,
  SubpageParallaxStage,
  TopicBlock,
  type ReaderSize,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  LoadedEntry,
  LocaleCode,
  TopicId,
} from "@/lib/content-loader";
import { toVariant } from "@/lib/image-variant";
import type { SeriesPart } from "@/lib/series";
import { resolveContextualStream, type StreamEntryStub } from "@/lib/streams";
import { BlogEditorialAdSlot } from "./EditorialAdSlot";
import { EntryCard, type CardEntry } from "./EntryCard";
import { GiscusComments } from "./GiscusComments";

const LazyTravelMaps = dynamic(() => import("./TravelMaps"), { ssr: false });

const FONT_SIZE_KEY = "buenhyden-reader-font-size";

const TOPIC_BANNER_IDS: Record<TopicId, { day: string; night: string }> = {
  daily: { day: "07", night: "08" },
  travel: { day: "09", night: "10" },
  learning: { day: "11", night: "12" },
  tech: { day: "13", night: "14" },
  making: { day: "35", night: "36" },
  culture: { day: "37", night: "38" },
};

export type RelatedEntry = CardEntry & { part?: string };

export interface EntryReaderViewProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  entry: LoadedEntry;
  streamEntries: StreamEntryStub[];
  /** The series of this entry, when it has other published parts. */
  series: { title: string; parts: SeriesPart[] } | null;
  /** Entries of the same topic, with their place in a series. */
  related: RelatedEntry[];
}

/**
 * Reports the list the reader came from (`?from=`). A static export leaves out everything
 * up to the nearest Suspense boundary around useSearchParams, so only this empty part is
 * inside one and the entry itself stays in the HTML.
 */
function ReadFromParam({
  onChange,
}: {
  onChange: (from: string | null) => void;
}) {
  const from = useSearchParams().get("from");
  useEffect(() => onChange(from), [from, onChange]);
  return null;
}

export function EntryReaderView({
  locale,
  dict,
  manifest,
  entry,
  streamEntries,
  series,
  related,
}: EntryReaderViewProps) {
  const [fromParam, setFromParam] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<ReaderSize>("md");
  const [activeHeadingId, setActiveHeadingId] = useState<string>(
    entry.rendered.headings[0]?.id ?? "",
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(FONT_SIZE_KEY);
      const size = READER_SIZES.find((id) => id === saved);
      if (size) setFontSize(size);
    } catch {
      // ignore
    }
  }, []);

  const handleSetFontSize = (next: ReaderSize) => {
    setFontSize(next);
    try {
      window.localStorage.setItem(FONT_SIZE_KEY, next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const ids = entry.rendered.headings.map((h) => h.id);
    if (ids.length === 0 || typeof IntersectionObserver === "undefined") return;
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;

    const observer = new IntersectionObserver(
      (items) => {
        const visible = items
          .filter((i) => i.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target?.id) {
          setActiveHeadingId(visible[0].target.id);
        }
      },
      { rootMargin: "-18% 0px -65% 0px", threshold: [0, 0.25, 1] },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [entry.rendered.headings]);

  const streamContext = useMemo(
    () =>
      resolveContextualStream({
        entries: streamEntries,
        currentSlug: entry.slug,
        currentTopic: entry.topic,
        locale,
        fromParam,
      }),
    [streamEntries, entry.slug, entry.topic, locale, fromParam],
  );

  const bannerIds = TOPIC_BANNER_IDS[entry.topic];
  const topicLabel = dict.topics[entry.topic].label;
  const backLabel =
    streamContext.streamMode === "all"
      ? dict.reader.backToAll
      : `${topicLabel} ${dict.reader.backToTopicPrefix}`;

  const showToc =
    entry.toc &&
    entry.rendered.headings.length > 0 &&
    entry.profile !== "essay" &&
    entry.profile !== "critique";

  const { html, firstSectionEnd } = entry.rendered;
  const start = entry.topicBlock ? html.slice(0, firstSectionEnd) : html;
  const rest = html.slice(start.length);

  const hasBacklinks =
    entry.backlinks.projects.length > 0 ||
    entry.backlinks.skills.length > 0 ||
    entry.backlinks.experiences.length > 0;

  return (
    <article
      className="w-full"
      data-category={entry.topic}
      data-reader-profile={entry.profile}
    >
      <Suspense fallback={null}>
        <ReadFromParam onChange={setFromParam} />
      </Suspense>
      <SubpageParallaxStage
        eyebrow={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <Link
              href={streamContext.archiveHref}
              className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs font-medium text-ink-secondary hover:text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{backLabel}</span>
            </Link>

            <ReadingToolbar
              size={fontSize}
              onSizeChange={handleSetFontSize}
              sizeGroupLabel={dict.reader.fontSizeLabel}
              sizeLabels={dict.reader.fontSizes}
              copyLabel={dict.reader.copyLink}
              copiedLabel={dict.reader.copiedLink}
              copyFailedLabel={dict.reader.copyFailed}
            />
          </div>
        }
        metaLine={
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-secondary">
            <span className="font-semibold text-ink">{topicLabel}</span>
            {entry.numberCode && (
              <>
                <span aria-hidden="true">·</span>
                <span>{entry.numberCode}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <time dateTime={entry.date}>{entry.date.slice(0, 10)}</time>
            <span aria-hidden="true">·</span>
            <span>
              {entry.rendered.readingMinutes}
              {dict.reader.readingTimeSuffix}
            </span>
          </div>
        }
        title={entry.title}
        transitionId={entry.slug}
        description={entry.description}
        dayVariant={toVariant(manifest[bannerIds.day])}
        nightVariant={toVariant(manifest[bannerIds.night])}
        categoryTone={entry.topic}
        lcpPriority
      />

      <OverlappingDeck>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Primary Reading Column */}
          <div className="min-w-0 lg:col-span-8" data-reader-size={fontSize}>
            {/* Lazy SVG TravelMaps ONLY when waypoints exist */}
            {entry.waypoints && entry.waypoints.length > 0 && (
              <LazyTravelMaps
                waypoints={entry.waypoints}
                locale={locale}
                title={entry.title}
              />
            )}

            {entry.keyPoints.length > 0 && (
              <EditorialCallout
                variant="synthesis"
                tone="category"
                kicker={dict.reader.keyPointsLabel}
                points={entry.keyPoints}
                className="mb-8"
              />
            )}

            {/* Sanitized HTML Prose, with the topic block after its first section */}
            <ArticleProse html={start} isTitleHidden {...dict.prose} />
            {entry.topicBlock && <TopicBlock data={entry.topicBlock} />}
            {rest && <ArticleProse html={rest} {...dict.prose} />}

            {/* Tags */}
            {entry.tags.length > 0 && (
              <div className="mt-10 flex flex-wrap gap-2 border-t border-rim pt-6">
                {entry.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/${locale}/archive/?tag=${encodeURIComponent(tag)}`}
                    className="inline-flex min-h-9 items-center rounded-lg border border-rim bg-canvas-subtle/60 px-3 py-1 font-mono text-xs text-ink-secondary transition-colors hover:border-category hover:text-ink"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}

            {series && (
              <SeriesDigestBox
                kicker={dict.reader.seriesHeading}
                seriesTitle={series.title}
                countFormat="plain"
                currentBadgeLabel={dict.reader.seriesCurrent}
                defaultOpen
                className="mt-10"
                entries={series.parts.map((part) => ({
                  id: part.slug,
                  title: part.title,
                  href: `/${locale}/entries/${part.slug}/?from=${streamContext.streamMode}`,
                  current: part.slug === entry.slug,
                }))}
              />
            )}

            {/* Contextual Prev / Next Bridge (`?from=all` vs `?from=<topic>`) */}
            <div className="mt-10">
              <PrevNextBridge
                ariaLabel={dict.reader.prevNextLabel}
                prev={
                  streamContext.prev
                    ? {
                        href: streamContext.prev.href,
                        directionLabel: dict.reader.prevLabel,
                        title: streamContext.prev.title,
                        badgeText: dict.topics[streamContext.prev.topic].label,
                        codeText: streamContext.prev.numberCode,
                        categoryTone: streamContext.prev.topic,
                      }
                    : null
                }
                next={
                  streamContext.next
                    ? {
                        href: streamContext.next.href,
                        directionLabel: dict.reader.nextLabel,
                        title: streamContext.next.title,
                        badgeText: dict.topics[streamContext.next.topic].label,
                        codeText: streamContext.next.numberCode,
                        categoryTone: streamContext.next.topic,
                      }
                    : null
                }
              />
            </div>

            {related.length > 0 && (
              <section aria-labelledby="same-topic-heading" className="mt-10">
                <h2
                  id="same-topic-heading"
                  className="mb-5 font-serif text-xl font-semibold text-ink"
                >
                  {dict.reader.sameTopicHeading}
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {related.map((item) => (
                    <EntryCard
                      key={item.slug}
                      locale={locale}
                      dict={dict}
                      entry={item}
                      from={streamContext.streamMode}
                      part={item.part}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* CLS-Safe Footer Ad / Series Slot */}
            <div className="mt-10">
              <BlogEditorialAdSlot
                variant="article-footer"
                label={dict.reader.adLabel}
                reservedLabel={dict.reader.adReservedLabel}
                fallbackKicker={dict.reader.adFallbackKicker}
                fallbackTitle={dict.reader.adFallbackTitle}
                fallbackDescription={dict.reader.adFallbackDesc}
                fallbackCtaLabel={dict.reader.adFallbackCta}
                fallbackCtaHref={`/${locale}/archive/?topic=${entry.topic}`}
              />
            </div>

            {/* Optional Giscus Comments */}
            {entry.comments && <GiscusComments locale={locale} />}
          </div>

          {/* Right Companion Rail (`>= 12px` WCAG AA slips) */}
          <aside
            data-ds-companion-rail="true"
            className="min-w-0 space-y-6 lg:sticky lg:top-24 lg:col-span-4"
          >
            <MetadataSlipCard
              title={topicLabel}
              codeBadge={entry.numberCode ?? entry.profile}
              tone="category"
              rows={[
                {
                  id: "date",
                  label: locale === "en" ? "Published" : "발행일",
                  value: entry.date.slice(0, 10),
                  mono: true,
                },
                {
                  id: "profile",
                  label: locale === "en" ? "Profile (DRP)" : "프로필 (DRP)",
                  value: entry.profile,
                  mono: true,
                },
                {
                  id: "domain",
                  label: locale === "en" ? "Domain" : "도메인",
                  value: entry.techDomain,
                },
                {
                  id: "series",
                  label: locale === "en" ? "Series" : "시리즈",
                  value: series
                    ? `${series.title} (${series.parts.findIndex((part) => part.slug === entry.slug) + 1}/${series.parts.length})`
                    : undefined,
                },
              ]}
            />

            {showToc && (
              <ScalableToc
                sections={entry.rendered.headings}
                activeSectionId={activeHeadingId}
                title={dict.reader.tocTitle}
                maxCollapsedItems={6}
                expandLabel={(count) =>
                  `${dict.reader.expandTocPrefix} (${count})`
                }
                collapseLabel={dict.reader.collapseToc}
                tone="category"
              />
            )}

            {/* Bidirectional Backlinks (`entries <-> projects <-> skills <-> experiences`) */}
            {hasBacklinks && (
              <div className="rounded-2xl border border-rim bg-canvas-subtle/50 p-5 text-xs space-y-4">
                <p className="font-mono text-xs font-semibold text-ink">
                  {dict.reader.backlinksHeading}
                </p>

                {entry.backlinks.projects.length > 0 && (
                  <div className="space-y-2 border-t border-rim pt-3">
                    <p className="font-mono text-xs text-ink-muted">
                      {dict.reader.relatedProjects}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {entry.backlinks.projects.map((p) => (
                        <Link
                          key={p.slug}
                          href={p.href}
                          className="inline-flex min-h-9 items-center justify-between gap-2 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink hover:border-category"
                        >
                          <span className="truncate">{p.title}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-category" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {entry.backlinks.skills.length > 0 && (
                  <div className="space-y-2 border-t border-rim pt-3">
                    <p className="font-mono text-xs text-ink-muted">
                      {dict.reader.relatedSkills}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.backlinks.skills.map((s) => (
                        <Link
                          key={s.slug}
                          href={s.href}
                          className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink hover:border-category"
                        >
                          <span>{s.title}</span>
                          <ArrowUpRight className="h-3 w-3 text-category" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {entry.backlinks.experiences.length > 0 && (
                  <div className="space-y-2 border-t border-rim pt-3">
                    <p className="font-mono text-xs text-ink-muted">
                      {dict.reader.relatedExperiences}
                    </p>
                    <div className="flex flex-col gap-1.5">
                      {entry.backlinks.experiences.map((x) => (
                        <Link
                          key={x.slug}
                          href={x.href}
                          className="inline-flex min-h-9 items-center justify-between gap-2 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink hover:border-category"
                        >
                          <span className="truncate">{x.title}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-category" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </OverlappingDeck>
    </article>
  );
}
