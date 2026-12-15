"use client";

import { TaxonomySurface } from "@/components/surfaces/taxonomy/TaxonomySurface";
import { TaxonomyRail } from "@/components/system/compositions/TaxonomyRail";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { getLocalizedString } from "@/lib/config/localized";
import type { UITextConfig } from "@/lib/config/site-config";
import {
  notifyRepresentativeSelect,
  type TaxonomySelectableItem,
} from "@/lib/content/taxonomy-selection";
import type { TaxonomyItem } from "@/lib/posts";
import { cn } from "@/lib/utils";
import * as React from "react";
import Link from "next/link";
import { useLanguage } from "./layout/LanguageContext";

type TaxonomySortMode = "updated-desc" | "count-desc" | "name-asc";

function normalizeBibliographyCount(count: number): number {
  if (!Number.isFinite(count) || count <= 0) return 0;
  return Math.floor(count);
}

interface TaxonomyBrowserProps {
  items: TaxonomyItem[];
  type: "categories" | "tags" | "series";
  onSelect?: (item: TaxonomySelectableItem) => void;
  sampleSize?: number;
  showCounts?: boolean;
  railMode?: "sticky" | "inline";
  sortText: UITextConfig["taxonomySort"];
  /** When true, respect the given item order and hide the internal sort UI. */
  externalSort?: boolean;
}

export function TaxonomyBrowser({
  items,
  type,
  onSelect,
  sampleSize = 6,
  showCounts = true,
  railMode = "sticky",
  sortText,
  externalSort = false,
}: TaxonomyBrowserProps) {
  const { language, defaultLanguage } = useLanguage();
  const statusId = React.useId();
  const resultsId = React.useId();
  const [query, setQuery] = React.useState("");
  // ADR WEB-0007 unified sort order: latest update, count, name.
  const [sortMode, setSortMode] =
    React.useState<TaxonomySortMode>("updated-desc");
  const deferredQuery = React.useDeferredValue(query);
  const normalizedQuery = deferredQuery.trim().toLocaleLowerCase(language);
  const pathPrefix = language === defaultLanguage ? "" : `/${language}`;
  const countFormatter = React.useMemo(
    () => new Intl.NumberFormat(language === "ko" ? "ko-KR" : "en-US"),
    [language],
  );
  const filteredItems = React.useMemo(() => {
    const matched = items.filter((item) =>
      item.name.toLocaleLowerCase(language).includes(normalizedQuery),
    );
    if (externalSort) return matched;
    return matched.sort((a, b) => {
      if (sortMode === "name-asc") return a.name.localeCompare(b.name);
      if (sortMode === "updated-desc") {
        return (
          (b.updated ?? "").localeCompare(a.updated ?? "") ||
          normalizeBibliographyCount(b.count) -
            normalizeBibliographyCount(a.count) ||
          a.name.localeCompare(b.name)
        );
      }
      return (
        normalizeBibliographyCount(b.count) -
          normalizeBibliographyCount(a.count) || a.name.localeCompare(b.name)
      );
    });
  }, [items, language, normalizedQuery, sortMode, externalSort]);
  const sortOptions: Array<{
    mode: TaxonomySortMode;
    label: string;
  }> = [
    {
      mode: "updated-desc",
      label: getLocalizedString(sortText.updatedDesc, language),
    },
    {
      mode: "count-desc",
      label: getLocalizedString(sortText.countDesc, language),
    },
    {
      mode: "name-asc",
      label: getLocalizedString(sortText.nameAsc, language),
    },
  ];
  const hasActiveFilter = normalizedQuery.length > 0;
  const taxonomyName =
    type === "categories"
      ? language === "ko"
        ? "카테고리"
        : "categories"
      : type === "series"
        ? language === "ko"
          ? "시리즈"
          : "series"
        : language === "ko"
          ? "태그"
          : "tags";
  const taxonomySingular =
    type === "categories" ? "category" : type === "tags" ? "tag" : "series";
  const emptyMessage = hasActiveFilter
    ? language === "ko"
      ? `"${deferredQuery.trim()}"와 일치하는 ${taxonomyName}가 없습니다.`
      : `No ${taxonomyName} found matching "${deferredQuery.trim()}"`
    : language === "ko"
      ? `아직 등록된 ${taxonomyName}가 없습니다.`
      : `No ${taxonomyName} are available yet.`;
  const formattedResultCount = countFormatter.format(filteredItems.length);
  const liveStatusText =
    filteredItems.length === 0
      ? emptyMessage
      : hasActiveFilter
        ? language === "ko"
          ? `"${deferredQuery.trim()}"와 일치하는 ${taxonomyName} ${formattedResultCount}개를 표시합니다.`
          : `${formattedResultCount} ${filteredItems.length === 1 ? taxonomySingular : taxonomyName} ${filteredItems.length === 1 ? "matches" : "match"} "${deferredQuery.trim()}".`
        : language === "ko"
          ? `${formattedResultCount}개의 ${taxonomyName}를 표시합니다.`
          : `${formattedResultCount} ${filteredItems.length === 1 ? taxonomySingular : taxonomyName} shown.`;
  const recoveryActionClassName =
    "mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-primary focus-ring";

  return (
    <TaxonomySurface
      rail={
        <TaxonomyRail
          items={items}
          type={type}
          language={language}
          pathPrefix={pathPrefix}
          sampleSize={sampleSize}
          railMode={railMode}
          query={query}
          setQuery={setQuery}
          statusId={statusId}
          statusText={liveStatusText}
          resultsId={resultsId}
          onRepresentativeSelect={onSelect}
        />
      }
      content={
        filteredItems.length === 0 ? (
          <div
            id={resultsId}
            className="border-y border-border/70 py-10"
            data-recovery-state="empty"
          >
            <p className="max-w-[65ch] text-sm leading-7 text-foreground/68 [overflow-wrap:anywhere]">
              {emptyMessage}
            </p>
            {hasActiveFilter ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className={recoveryActionClassName}
              >
                {language === "ko" ? "필터 지우기" : "Clear filter"}
              </button>
            ) : (
              <Link
                href={`${pathPrefix}/search/`}
                prefetch={false}
                className={recoveryActionClassName}
              >
                {language === "ko" ? "전체 글 검색" : "Search all writing"}
              </Link>
            )}
          </div>
        ) : (
          <div id={resultsId} className="space-y-4">
            {externalSort ? null : (
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 pb-3">
                <SectionEyebrow as="span">
                  {getLocalizedString(sortText.label, language)}
                </SectionEyebrow>
                <div
                  className="flex flex-wrap gap-x-4 gap-y-2"
                  aria-label={getLocalizedString(sortText.label, language)}
                >
                  {sortOptions.map((option) => {
                    const isActive = sortMode === option.mode;
                    return (
                      <button
                        key={option.mode}
                        type="button"
                        onClick={() => setSortMode(option.mode)}
                        className={cn(
                          "hit-area-standard inline-flex min-h-11 items-center border-b border-transparent px-0 py-1 text-xs font-semibold underline decoration-border/60 underline-offset-4 transition-colors focus-ring",
                          isActive
                            ? "border-primary/70 text-foreground decoration-primary"
                            : "text-foreground/70 hover:text-foreground hover:decoration-primary/50",
                        )}
                        aria-pressed={isActive}
                        data-active={isActive}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <ol
              className="divide-y divide-border/50"
              data-taxonomy-results={type}
              data-sort-mode={sortMode}
            >
              {filteredItems.map((item) => {
                const count = normalizeBibliographyCount(item.count);
                const formattedCount = countFormatter.format(count);

                return (
                  <li key={item.slug} className="py-4 first:pt-0 last:pb-0">
                    <Link
                      href={`${pathPrefix}/${type}/${item.slug}/`}
                      prefetch={false}
                      onClick={
                        onSelect
                          ? () => notifyRepresentativeSelect(item, onSelect)
                          : undefined
                      }
                      className="group flex min-h-11 w-full items-start gap-4 rounded-sm px-0 text-left focus-ring"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-3">
                          <h2 className="min-w-0 text-sm font-semibold text-foreground [overflow-wrap:anywhere] group-hover:text-primary">
                            {item.name}
                          </h2>
                          {showCounts ? (
                            <span
                              aria-label={
                                language === "ko"
                                  ? `${formattedCount}개 항목`
                                  : `${formattedCount} ${count === 1 ? "entry" : "entries"}`
                              }
                              className="ml-auto shrink-0 font-mono text-xs tabular-nums text-muted-foreground"
                            >
                              {formattedCount}
                            </span>
                          ) : null}
                        </div>
                        {item.updated ? (
                          <p className="font-mono text-xs text-muted-foreground">
                            {item.updated}
                          </p>
                        ) : null}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </div>
        )
      }
    />
  );
}
