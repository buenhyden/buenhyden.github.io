"use client";

import { TaxonomyBrowser } from "@/components/TaxonomyBrowser";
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
import type { TaxonomyItem } from "@/lib/posts";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

interface ScopedTaxonomyExplorerProps {
  items: TaxonomyItem[];
  stats: ScopedTermStat[];
  type: "categories" | "tags";
  sectionIds: readonly string[];
  sampleSize?: number;
  showCounts?: boolean;
  railMode?: "sticky" | "inline";
  sortText: UITextConfig["taxonomySort"];
}

/**
 * Scope-aware wrapper for the tags/categories hubs: filters and orders the
 * rich taxonomy items by the URL scope/sort state, then renders the shared
 * controls above the existing browser (browser sorting is externalized).
 */
export function ScopedTaxonomyExplorer({
  items,
  stats,
  type,
  sectionIds,
  sampleSize,
  showCounts,
  railMode,
  sortText,
}: ScopedTaxonomyExplorerProps) {
  const { scope, sort } = useScopedTaxonomyParams(sectionIds);
  const { language } = useLanguage();
  const pathname = usePathname();

  const orderedItems = React.useMemo(() => {
    const itemBySlug = new Map(items.map((item) => [item.slug, item]));
    return sortTermStats(filterStatsByScope(stats, scope), sort).flatMap(
      (stat) => {
        const rich = itemBySlug.get(stat.slug);
        return rich ? [{ ...rich, count: stat.total }] : [];
      },
    );
  }, [items, stats, scope, sort]);

  const isKo = language === "ko";
  const emptyMessage =
    type === "categories"
      ? isKo
        ? "이 섹션에는 카테고리가 없습니다."
        : "No categories in this section."
      : isKo
        ? "이 섹션에는 태그가 없습니다."
        : "No tags in this section.";
  const resetLabel =
    type === "categories"
      ? isKo
        ? "모든 카테고리 보기"
        : "View all categories"
      : isKo
        ? "모든 태그 보기"
        : "View all tags";

  return (
    <div className="space-y-5">
      <TaxonomyScopeControls sectionIds={sectionIds} />
      {orderedItems.length === 0 && scope !== "all" ? (
        <div
          className="border-y border-border/70 py-10"
          data-recovery-state="empty"
        >
          <p className="max-w-[65ch] text-sm leading-7 text-foreground/68 [overflow-wrap:anywhere]">
            {emptyMessage}
          </p>
          <Link
            href={pathname}
            prefetch={false}
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-primary focus-ring"
          >
            {resetLabel}
          </Link>
        </div>
      ) : (
        <TaxonomyBrowser
          items={orderedItems}
          type={type}
          sampleSize={sampleSize}
          showCounts={showCounts}
          railMode={railMode}
          sortText={sortText}
          externalSort
        />
      )}
    </div>
  );
}
