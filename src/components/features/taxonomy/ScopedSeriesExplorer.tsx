"use client";

import { SeriesBrowser } from "@/components/SeriesBrowser";
import { useLanguage } from "@/components/layout/LanguageContext";
import {
  TaxonomyScopeControls,
  useScopedTaxonomyParams,
} from "@/components/system/compositions/TaxonomyScopeControls";
import type { UITextConfig } from "@/lib/config/site-config";
import {
  filterStatsByScope,
  sortTermStats,
} from "@/lib/content/scoped-taxonomy-presentation";
import type { ScopedTermStat } from "@/lib/content/scoped-taxonomy-presentation";
import type { SeriesSummary } from "@/lib/content/series-presentation";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

interface ScopedSeriesExplorerProps {
  series: readonly SeriesSummary[];
  stats: ScopedTermStat[];
  sectionIds: readonly string[];
  text: UITextConfig["seriesPage"];
}

/**
 * Scope-aware wrapper for the series hub: mirrors the tags/categories
 * explorer so all three hubs share identical scope/sort grammar.
 */
export function ScopedSeriesExplorer({
  series,
  stats,
  sectionIds,
  text,
}: ScopedSeriesExplorerProps) {
  const { scope, sort } = useScopedTaxonomyParams(sectionIds);
  const { language } = useLanguage();
  const pathname = usePathname();

  const orderedSeries = React.useMemo(() => {
    const entryBySlug = new Map(series.map((entry) => [entry.slug, entry]));
    return sortTermStats(filterStatsByScope(stats, scope), sort).flatMap(
      (stat) => {
        const entry = entryBySlug.get(stat.slug);
        return entry ? [{ ...entry, postCount: stat.total }] : [];
      },
    );
  }, [series, stats, scope, sort]);

  const isKo = language === "ko";

  return (
    <div className="space-y-5">
      <TaxonomyScopeControls sectionIds={sectionIds} />
      {orderedSeries.length === 0 && scope !== "all" ? (
        <div
          className="border-y border-border/70 py-10"
          data-recovery-state="empty"
        >
          <p className="max-w-[65ch] text-sm leading-7 text-foreground/68 [overflow-wrap:anywhere]">
            {isKo
              ? "이 섹션에는 시리즈가 없습니다."
              : "No series in this section."}
          </p>
          <Link
            href={pathname}
            prefetch={false}
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-primary focus-ring"
          >
            {isKo ? "모든 시리즈 보기" : "View all series"}
          </Link>
        </div>
      ) : (
        <SeriesBrowser series={orderedSeries} text={text} externalSort />
      )}
    </div>
  );
}
