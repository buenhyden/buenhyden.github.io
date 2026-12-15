"use client";

import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { getLocalizedString } from "@/lib/config/localized";
import type { UITextConfig } from "@/lib/config/site-config";
import type { SeriesSummary } from "@/lib/content/series-presentation";
import Link from "next/link";
import * as React from "react";
import { useLanguage } from "./layout/LanguageContext";

type SeriesSortMode = "title-asc" | "posts-desc";

function normalizePostCount(count: number): number {
  if (!Number.isFinite(count) || count <= 0) return 0;
  return Math.floor(count);
}

interface SeriesBrowserProps {
  series: readonly SeriesSummary[];
  text: UITextConfig["seriesPage"];
  /** When true, respect the given series order and hide the internal sort UI. */
  externalSort?: boolean;
}

export function SeriesBrowser({
  series,
  text,
  externalSort = false,
}: SeriesBrowserProps) {
  const { language, defaultLanguage } = useLanguage();
  const [sortMode, setSortMode] = React.useState<SeriesSortMode>("title-asc");
  const pathPrefix = language === defaultLanguage ? "" : `/${language}`;
  const countFormatter = React.useMemo(
    () => new Intl.NumberFormat(language === "ko" ? "ko-KR" : "en-US"),
    [language],
  );
  const sortedSeries = React.useMemo(() => {
    if (externalSort) return series;
    return [...series].sort((a, b) => {
      if (sortMode === "posts-desc") {
        return (
          normalizePostCount(b.postCount) - normalizePostCount(a.postCount) ||
          a.title.localeCompare(b.title)
        );
      }
      return a.title.localeCompare(b.title);
    });
  }, [series, sortMode, externalSort]);
  const sortOptions: Array<{ mode: SeriesSortMode; label: string }> = [
    {
      mode: "title-asc",
      label: getLocalizedString(text.sortTitle, language),
    },
    {
      mode: "posts-desc",
      label: getLocalizedString(text.sortPosts, language),
    },
  ];

  if (series.length === 0) {
    return (
      <div
        className="border-y border-border/70 py-10"
        data-recovery-state="empty"
      >
        <h2 className="font-display text-xl font-semibold text-foreground">
          {getLocalizedString(text.emptyTitle, language)}
        </h2>
        <p className="mt-2 max-w-[65ch] text-sm leading-7 text-foreground/68 [overflow-wrap:anywhere]">
          {getLocalizedString(text.emptyDescription, language)}
        </p>
        <Link
          href={`${pathPrefix}/search/`}
          prefetch={false}
          className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-primary focus-ring"
        >
          {language === "ko" ? "전체 글 검색" : "Search all writing"}
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {externalSort ? null : (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/40 pb-3">
          <SectionEyebrow as="span">
            {getLocalizedString(text.sortLabel, language)}
          </SectionEyebrow>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {sortOptions.map((option) => (
              <button
                key={option.mode}
                type="button"
                onClick={() => setSortMode(option.mode)}
                className="hit-area-standard inline-flex min-h-11 items-center border-b border-transparent px-0 py-1 text-xs font-semibold underline decoration-border/60 underline-offset-4 transition-colors focus-ring"
                aria-pressed={sortMode === option.mode}
                data-active={sortMode === option.mode}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <ol
        className="divide-y divide-border/50"
        data-series-results
        data-sort-mode={sortMode}
      >
        {sortedSeries.map((s) => {
          const postCount = normalizePostCount(s.postCount);
          const formattedPostCount = countFormatter.format(postCount);

          return (
            <li key={s.slug} className="py-4 first:pt-0 last:pb-0">
              <Link
                href={`${pathPrefix}/series/${s.slug}/`}
                prefetch={false}
                className="group flex min-h-11 w-full items-start gap-4 rounded-sm px-0 text-left focus-ring"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-3">
                    <h2 className="min-w-0 text-sm font-semibold text-foreground [overflow-wrap:anywhere] group-hover:text-primary">
                      {s.title}
                    </h2>
                    <span
                      aria-label={
                        language === "ko"
                          ? `${formattedPostCount}개 글`
                          : `${formattedPostCount} ${postCount === 1 ? "post" : "posts"}`
                      }
                      className="ml-auto shrink-0 font-mono text-xs tabular-nums text-muted-foreground"
                    >
                      {formattedPostCount}
                    </span>
                  </div>
                  <p className="text-sm leading-6 text-muted-foreground [overflow-wrap:anywhere]">
                    {s.sections.length > 0
                      ? s.sections.join(" · ")
                      : getLocalizedString(text.defaultDescription, language)}
                  </p>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
