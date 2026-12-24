"use client";

import React, { useMemo } from "react";
import {
  EmptyStatePanel,
  FilterChipBar,
  OverlappingDeck,
  PaginationNav,
  SearchFilterInput,
  SegmentedControl,
  SubpageParallaxStage,
  UnifiedArchiveCard,
  useUrlSyncedFacetState,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  LoadedEntry,
  LocaleCode,
  TopicId,
} from "@/lib/content-loader";
import { toVariant } from "@/lib/image-variant";
import { pageOf } from "@/lib/paging";
import { BlogEditorialAdSlot } from "./EditorialAdSlot";

const TOPIC_IDS: readonly TopicId[] = [
  "daily",
  "travel",
  "learning",
  "tech",
  "making",
  "culture",
];

const TOPIC_STAGE_ASSETS: Record<TopicId, { day: string; night: string }> = {
  daily: { day: "07", night: "08" },
  travel: { day: "09", night: "10" },
  learning: { day: "11", night: "12" },
  tech: { day: "13", night: "14" },
  making: { day: "35", night: "36" },
  culture: { day: "37", night: "38" },
};

const PAGE_SIZE = 12;
const RESULTS_ID = "archive-results";

export interface ArchiveHubViewProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  entries: LoadedEntry[];
}

export function ArchiveHubView({
  locale,
  dict,
  manifest,
  entries,
}: ArchiveHubViewProps) {
  const { state, updateFacets, resetAllFacets } = useUrlSyncedFacetState({
    topic: "all",
    tag: "all",
    sort: "latest",
    view: "grid",
    q: "",
    page: 1,
  });

  const activeTopic: "all" | TopicId = TOPIC_IDS.includes(
    state.topic as TopicId,
  )
    ? (state.topic as TopicId)
    : "all";

  const availableTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of entries) {
      if (activeTopic !== "all" && e.topic !== activeTopic) continue;
      for (const tag of e.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
  }, [entries, activeTopic]);

  const filteredEntries = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    const matched = entries.filter((entry) => {
      if (activeTopic !== "all" && entry.topic !== activeTopic) return false;
      if (state.tag !== "all" && !entry.tags.includes(state.tag)) return false;
      if (q) {
        const hay =
          `${entry.title} ${entry.description} ${entry.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (state.sort === "oldest") {
      return [...matched].reverse();
    }
    return matched;
  }, [entries, activeTopic, state.tag, state.q, state.sort]);

  const { page, totalPages, items } = pageOf(
    filteredEntries,
    state.page,
    PAGE_SIZE,
  );

  const stagePair =
    activeTopic === "all"
      ? { day: "01", night: "02" }
      : TOPIC_STAGE_ASSETS[activeTopic];

  const streamParam = activeTopic === "all" ? "all" : activeTopic;

  return (
    <div
      className="w-full"
      data-category={activeTopic === "all" ? undefined : activeTopic}
    >
      <SubpageParallaxStage
        kicker={dict.archive.kicker}
        title={
          activeTopic === "all"
            ? dict.archive.title
            : dict.topics[activeTopic].label
        }
        description={
          activeTopic === "all"
            ? dict.archive.description
            : dict.topics[activeTopic].subtitle
        }
        dayVariant={toVariant(manifest[stagePair.day])}
        nightVariant={toVariant(manifest[stagePair.night])}
        categoryTone={activeTopic === "all" ? "neutral" : activeTopic}
        lcpPriority
      />

      <OverlappingDeck>
        {/* Topic Filter Chips */}
        <div className="mb-6 space-y-4">
          <FilterChipBar
            label={dict.archive.title}
            allLabel={dict.archive.allTopics}
            selectedIds={activeTopic === "all" ? [] : [activeTopic]}
            onClearAll={() => updateFacets({ topic: "all", tag: "all" })}
            onToggle={(nextTopic) =>
              updateFacets({
                topic: activeTopic === nextTopic ? "all" : nextTopic,
                tag: "all",
              })
            }
            options={TOPIC_IDS.map((id) => ({
              id,
              label: dict.topics[id].label,
              count: entries.filter((e) => e.topic === id).length,
              categoryTone: id,
            }))}
          />

          {/* Search + Sort + Grid/List Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-sm">
              <SearchFilterInput
                value={state.q}
                onChange={(val) => updateFacets({ q: val })}
                placeholder={dict.archive.searchPlaceholder}
                ariaLabel={dict.archive.searchPlaceholder}
                clearLabel={dict.archive.clearSearchLabel}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl
                ariaLabel={dict.archive.sortLabel}
                value={state.sort}
                onChange={(val) => updateFacets({ sort: val })}
                options={[
                  { value: "latest", label: dict.archive.sortLatest },
                  { value: "oldest", label: dict.archive.sortOldest },
                ]}
              />
              <SegmentedControl
                ariaLabel={dict.archive.viewLabel}
                value={state.view}
                onChange={(val) => updateFacets({ view: val }, false)}
                options={[
                  { value: "grid", label: dict.archive.gridView },
                  { value: "list", label: dict.archive.listView },
                ]}
              />
            </div>
          </div>

          {/* Tag Filter Chips */}
          {availableTags.length > 0 && (
            <FilterChipBar
              label={dict.archive.tagsLabel}
              expandLabel={(total) => `${dict.archive.expandTags} (${total})`}
              collapseLabel={dict.archive.collapseTags}
              allLabel={`#${dict.archive.allTopics}`}
              selectedIds={state.tag === "all" ? [] : [state.tag]}
              onClearAll={() => updateFacets({ tag: "all" })}
              onToggle={(nextTag) =>
                updateFacets({ tag: state.tag === nextTag ? "all" : nextTag })
              }
              options={availableTags.map(([tag, count]) => ({
                id: tag,
                label: `#${tag}`,
                count,
              }))}
            />
          )}
        </div>

        {/* Result Count */}
        <p
          id={RESULTS_ID}
          className="mb-5 font-mono text-xs text-ink-muted tabular-nums"
        >
          {filteredEntries.length} {dict.archive.countLabel}
        </p>

        {/* Entries List / Grid */}
        {filteredEntries.length === 0 ? (
          <EmptyStatePanel
            title={dict.archive.emptyTitle}
            description={dict.archive.emptyDesc}
            resetLabel={dict.archive.resetFilters}
            onReset={resetAllFacets}
          />
        ) : (
          <div
            className={
              state.view === "list"
                ? "flex flex-col gap-4"
                : "grid grid-cols-1 gap-6 md:grid-cols-2"
            }
          >
            {items.map((entry) => (
              <UnifiedArchiveCard
                key={entry.slug}
                transitionId={entry.slug}
                href={`/${locale}/entries/${entry.slug}/?from=${streamParam}`}
                title={entry.title}
                titleAs="h2"
                excerpt={entry.description}
                layout={state.view === "list" ? "list" : "grid"}
                categoryTone={entry.topic}
                kickerLabel={dict.topics[entry.topic].label}
                codeLabel={entry.numberCode}
                dateLabel={entry.date.slice(0, 10)}
                durationLabel={`${entry.rendered.readingMinutes}${dict.reader.readingTimeSuffix}`}
                dayThumbVariant={toVariant(
                  manifest[entry.cardMedia.dayAssetId],
                )}
                nightThumbVariant={toVariant(
                  manifest[entry.cardMedia.nightAssetId],
                )}
                dayThumbAlt={entry.title}
                nightThumbAlt={entry.title}
                readLabel={dict.home.readArticle}
              />
            ))}
          </div>
        )}

        <PaginationNav
          currentPage={page}
          totalPages={totalPages}
          totalItems={filteredEntries.length}
          pageSize={PAGE_SIZE}
          onPageChange={(next) => updateFacets({ page: next })}
          scrollTargetId={RESULTS_ID}
          prevLabel={dict.archive.prevPage}
          nextLabel={dict.archive.nextPage}
          ariaLabel={dict.archive.pagesLabel}
          className="mt-10"
        />

        {/* CLS-Safe Archive Feed Ad / Editorial Series Slot */}
        <div className="mt-12">
          <BlogEditorialAdSlot
            variant="archive-feed"
            label={dict.reader.adLabel}
            reservedLabel={dict.reader.adReservedLabel}
            fallbackKicker={dict.reader.adFallbackKicker}
            fallbackTitle={dict.reader.adFallbackTitle}
            fallbackDescription={dict.reader.adFallbackDesc}
            fallbackCtaLabel={dict.reader.adFallbackCta}
            fallbackCtaHref={`/${locale}/archive/?topic=tech`}
          />
        </div>
      </OverlappingDeck>
    </div>
  );
}
