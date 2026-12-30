"use client";

import React, { useMemo } from "react";
import { ArrowLeft, NotebookPen } from "lucide-react";
import {
  ActionButton,
  AppLink as Link,
  EmptyStatePanel,
  FilterChipBar,
  OverlappingDeck,
  PaginationNav,
  SearchFilterInput,
  SegmentedControl,
  SubpageParallaxStage,
  TagIndex,
  useUrlSyncedFacetState,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  LoadedEntry,
  LoadedSeries,
  LocaleCode,
  TopicId,
} from "@/lib/content-loader";
import {
  tagCounts,
  topicFacetOf,
  topicFilterOptions,
  type TopicFilterValue,
} from "@/lib/archive";
import { countText } from "@/lib/count-text";
import { toVariant } from "@/lib/image-variant";
import { pageOf } from "@/lib/paging";
import { partLabel, readableSeries } from "@/lib/series";
import { TOPIC_BANNER_IDS, TOPIC_IDS } from "@/lib/topics";
import { BlogEditorialAdSlot } from "./EditorialAdSlot";
import { EntryCard } from "./EntryCard";
import { SeriesIntro } from "./SeriesIntro";
import { LinkChip } from "./SurfacePrimitives";

const PAGE_SIZE = 9;
const RESULTS_ID = "archive-results";

export interface ArchiveHubViewProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  entries: LoadedEntry[];
  series: LoadedSeries[];
  /** The names of the values that filter a topic. */
  topicFilters: Partial<Record<TopicId, TopicFilterValue[]>>;
}

export function ArchiveHubView({
  locale,
  dict,
  manifest,
  entries,
  series,
  topicFilters,
}: ArchiveHubViewProps) {
  const { state, updateFacets, resetAllFacets } = useUrlSyncedFacetState({
    tab: "entries",
    topic: "all",
    facet: "all",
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

  const tab =
    state.tab === "series" || state.tab === "tags" ? state.tab : "entries";
  const sort = state.sort === "oldest" ? "oldest" : "latest";
  const view = state.view === "list" ? "list" : "grid";

  const topicEntries = useMemo(
    () =>
      activeTopic === "all"
        ? entries
        : entries.filter((entry) => entry.topic === activeTopic),
    [entries, activeTopic],
  );
  const facetOptions =
    activeTopic === "all"
      ? []
      : topicFilterOptions(
          activeTopic,
          topicEntries,
          topicFilters[activeTopic],
        );
  const allReadableSeries = useMemo(
    () => readableSeries(series, entries),
    [series, entries],
  );
  const activeTopics = useMemo(
    () =>
      TOPIC_IDS.flatMap((id) => {
        const count = entries.filter((e) => e.topic === id).length;
        return count > 0 ? [{ id, label: dict.topics[id].label, count }] : [];
      }),
    [entries, dict.topics],
  );
  const facet = facetOptions.some(({ id }) => id === state.facet)
    ? state.facet
    : "all";
  const shownSeries = allReadableSeries.filter(
    (item) => activeTopic === "all" || item.topic === activeTopic,
  );
  const tags = tagCounts(topicEntries);

  const filteredEntries = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    const matched = topicEntries.filter((entry) => {
      if (facet !== "all" && topicFacetOf(entry) !== facet) return false;
      if (state.tag !== "all" && !entry.tags.includes(state.tag)) return false;
      if (q) {
        const hay =
          `${entry.title} ${entry.description} ${entry.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sort === "oldest") {
      return [...matched].reverse();
    }
    return matched;
  }, [topicEntries, facet, state.tag, state.q, sort]);

  const { page, totalPages, items } = pageOf(
    filteredEntries,
    state.page,
    PAGE_SIZE,
  );

  const stagePair =
    activeTopic === "all"
      ? { day: "01", night: "02" }
      : TOPIC_BANNER_IDS[activeTopic];

  const total = {
    entries: countText(filteredEntries.length, dict.archive.countLabel),
    series: countText(shownSeries.length, dict.archive.seriesCountLabel),
    tags: countText(tags.length, dict.archive.tagsCountLabel),
  }[tab];

  // The control that was pressed leaves with its row, so the focus moves to the count.
  const focusResults = () => document.getElementById(RESULTS_ID)?.focus();
  /** The same for a link that takes itself away. A link opened in a new tab stays. */
  const followLink = ({
    target,
    ctrlKey,
    metaKey,
    shiftKey,
  }: React.MouseEvent<HTMLElement>) => {
    if ((target as Element).closest("a") && !ctrlKey && !metaKey && !shiftKey)
      focusResults();
  };

  /** No filter emptied this list: the topic has no entry yet. */
  const isEmptyTopic =
    activeTopic !== "all" && !entries.some((e) => e.topic === activeTopic);

  const streamParam = activeTopic === "all" ? "all" : activeTopic;

  return (
    <div
      className="w-full"
      data-category={activeTopic === "all" ? undefined : activeTopic}
    >
      <SubpageParallaxStage
        eyebrow={
          activeTopic === "all" ? undefined : (
            <Link
              href={`/${locale}/archive/${tab === "entries" ? "" : `?tab=${tab}`}`}
              // It leads to this page, and Next leaves the request for its own page open.
              prefetch={false}
              onClick={followLink}
              className="inline-flex min-h-9 items-center gap-1.5 text-xs text-ink-secondary hover:text-ink pointer-coarse:min-h-11"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{dict.reader.backToAll}</span>
            </Link>
          )
        }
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
        {/* An empty topic has nothing to choose, search or sort. */}
        {!isEmptyTopic && (
          <div className="mb-6 space-y-4">
            <SegmentedControl
              ariaLabel={dict.archive.tabsLabel}
              value={tab}
              onChange={(val) => updateFacets({ tab: val })}
              options={[
                { value: "entries", label: dict.archive.entriesTab },
                { value: "series", label: dict.archive.seriesTab },
                { value: "tags", label: dict.archive.tagsLabel },
              ]}
            />

            {activeTopic === "all" ? (
              <FilterChipBar
                label={dict.archive.title}
                allLabel={dict.archive.allTopics}
                selectedIds={[]}
                onClearAll={() => updateFacets({ topic: "all" })}
                onToggle={(topic) => {
                  updateFacets({ topic, facet: "all", tag: "all" });
                  focusResults();
                }}
                options={activeTopics.map(({ id, label, count }) => ({
                  id,
                  label,
                  count,
                  categoryTone: id,
                }))}
              />
            ) : (
              tab === "entries" &&
              facetOptions.length > 0 && (
                <FilterChipBar
                  label={dict.archive.facetLabels[activeTopic]}
                  allLabel={dict.archive.allTopics}
                  selectedIds={facet === "all" ? [] : [facet]}
                  onClearAll={() => updateFacets({ facet: "all" })}
                  onToggle={(next) =>
                    updateFacets({ facet: facet === next ? "all" : next })
                  }
                  options={facetOptions}
                />
              )
            )}

            {tab === "entries" && (
              <>
                {/* Search + Sort + Grid/List Controls */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="w-full sm:max-w-sm">
                    <SearchFilterInput
                      value={state.q}
                      onChange={(q) => updateFacets({ q })}
                      placeholder={dict.archive.searchPlaceholder}
                      ariaLabel={dict.archive.searchPlaceholder}
                      clearLabel={dict.archive.clearSearchLabel}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <SegmentedControl
                      ariaLabel={dict.archive.sortLabel}
                      value={sort}
                      onChange={(val) => updateFacets({ sort: val })}
                      options={[
                        { value: "latest", label: dict.archive.sortLatest },
                        { value: "oldest", label: dict.archive.sortOldest },
                      ]}
                    />
                    <SegmentedControl
                      ariaLabel={dict.archive.viewLabel}
                      value={view}
                      onChange={(val) => updateFacets({ view: val }, false)}
                      options={[
                        { value: "grid", label: dict.archive.gridView },
                        { value: "list", label: dict.archive.listView },
                      ]}
                    />
                  </div>
                </div>

                {state.tag !== "all" && (
                  <FilterChipBar
                    label={dict.archive.tagsLabel}
                    allLabel={dict.archive.allTopics}
                    selectedIds={[state.tag]}
                    onClearAll={() => {
                      updateFacets({ tag: "all" });
                      focusResults();
                    }}
                    onToggle={() => {
                      updateFacets({ tag: "all" });
                      focusResults();
                    }}
                    options={[{ id: state.tag, label: `#${state.tag}` }]}
                  />
                )}
              </>
            )}
          </div>
        )}

        <p
          id={RESULTS_ID}
          role="status"
          tabIndex={-1}
          // It stays in the page, because the link of an empty topic moves the focus here.
          className={
            isEmptyTopic
              ? "sr-only"
              : "mb-5 text-xs text-ink-muted tabular-nums"
          }
        >
          {total}
        </p>

        {tab === "series" && (
          <div className="grid grid-cols-1 gap-6">
            {shownSeries.map((item) => (
              <SeriesIntro
                key={item.slug}
                locale={locale}
                dict={dict}
                series={item}
                entries={entries}
                shown={item.parts.length}
                as="h2"
              />
            ))}
          </div>
        )}

        {tab === "tags" && (
          // The pressed tag leaves with the view. The part takes no handler for its links.
          <div onClick={followLink}>
            <TagIndex
              title={dict.archive.tagsLabel}
              locale={locale}
              popularLabel={dict.archive.popularTags}
              otherLabel={dict.archive.otherTags}
              tags={tags.map(([tag, count]) => ({
                id: tag,
                label: tag,
                count,
                href: `/${locale}/archive/?${activeTopic === "all" ? "" : `topic=${activeTopic}&`}tag=${encodeURIComponent(tag)}`,
              }))}
            />
          </div>
        )}

        {/* Entries List / Grid */}
        {(tab === "entries"
          ? filteredEntries
          : tab === "series"
            ? shownSeries
            : tags
        ).length === 0 &&
          (isEmptyTopic ? (
            <EmptyStatePanel
              title={dict.archive.emptyTopicTitleTemplate.replace(
                "{topic}",
                dict.topics[activeTopic].label,
              )}
              titleAs="h2"
              description={dict.archive.emptyTopicDescTemplate.replace(
                "{subtitle}",
                dict.topics[activeTopic].subtitle,
              )}
              icon={<NotebookPen aria-hidden="true" className="h-5 w-5" />}
              secondaryAction={
                <ActionButton asChild variant="secondary" size="md">
                  <Link
                    href={`/${locale}/archive/`}
                    prefetch={false}
                    onClick={followLink}
                  >
                    {dict.home.viewAllArchive}
                  </Link>
                </ActionButton>
              }
              suggestionsSlot={
                (activeTopics.length > 0 || allReadableSeries.length > 0) && (
                  <div className="space-y-2.5 text-center" onClick={followLink}>
                    <p className="text-xs font-medium text-ink-muted">
                      {dict.archive.emptyTopicSuggestionsLabel}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {activeTopics.map(({ id, label, count }) => (
                        <LinkChip
                          key={id}
                          href={`/${locale}/archive/?topic=${id}`}
                          prefetch={false}
                          categoryTone={id}
                          pill
                        >
                          <span>{label}</span>
                          <span className="font-mono text-ink-muted tabular-nums">
                            {count}
                          </span>
                        </LinkChip>
                      ))}
                      {allReadableSeries.length > 0 && (
                        <LinkChip
                          href={`/${locale}/archive/?tab=series`}
                          prefetch={false}
                          pill
                        >
                          {dict.archive.browseSeriesCta}
                        </LinkChip>
                      )}
                    </div>
                  </div>
                )
              }
            />
          ) : (
            <EmptyStatePanel
              title={dict.archive.emptyTitle}
              titleAs="h2"
              description={dict.archive.emptyDesc}
              resetLabel={dict.archive.resetFilters}
              onReset={() => {
                // An empty view keeps its place: only the topic can have emptied it.
                if (tab === "entries") resetAllFacets();
                else updateFacets({ topic: "all" });
                focusResults();
              }}
            />
          ))}

        {tab === "entries" && (
          <>
            <div
              className={
                view === "list"
                  ? "flex flex-col gap-4"
                  : "grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
              }
            >
              {items.map((entry) => (
                <EntryCard
                  key={entry.slug}
                  locale={locale}
                  dict={dict}
                  manifest={manifest}
                  entry={entry}
                  from={streamParam}
                  part={partLabel(entry.slug, series, entries)}
                  titleAs="h2"
                  layout={view === "list" ? "list" : "grid"}
                />
              ))}
            </div>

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
          </>
        )}

        {/* CLS-Safe Archive Feed Ad / Editorial Series Slot. It leads to the series, so it leaves that view. */}
        {tab !== "series" && (
          <div className="mt-12" onClick={followLink}>
            <BlogEditorialAdSlot
              variant="archive-feed"
              label={dict.reader.adLabel}
              reservedLabel={dict.reader.adReservedLabel}
              fallbackKicker={dict.reader.adFallbackKicker}
              fallbackTitle={dict.reader.adFallbackTitle}
              fallbackDescription={dict.reader.adFallbackDesc}
              fallbackCtaLabel={dict.reader.adFallbackCta}
              fallbackCtaHref={`/${locale}/archive/?tab=series`}
            />
          </div>
        )}
      </OverlappingDeck>
    </div>
  );
}
