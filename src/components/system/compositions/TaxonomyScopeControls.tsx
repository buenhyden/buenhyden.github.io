"use client";

import { useLanguage } from "@/components/layout/LanguageContext";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import {
  resolveSectionLabel,
  normalizeTaxonomyParams,
  resolveSectionRegistry,
} from "@/lib/content/scoped-taxonomy-presentation";
import type {
  TaxonomyScope,
  TaxonomySort,
} from "@/lib/content/scoped-taxonomy-presentation";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import * as React from "react";

/**
 * Shared scope/sort state for taxonomy hubs, normalized from the URL.
 * The URL is the single source of truth (`?scope=til&sort=count`);
 * unknown values silently collapse to defaults.
 */
export function useScopedTaxonomyParams(sectionIds: readonly string[]): {
  scope: TaxonomyScope;
  sort: TaxonomySort;
} {
  const searchParams = useSearchParams();
  return React.useMemo(() => {
    const registry = resolveSectionRegistry(sectionIds);
    return normalizeTaxonomyParams(
      {
        scope: searchParams.get("scope") ?? undefined,
        sort: searchParams.get("sort") ?? undefined,
      },
      registry,
    );
  }, [searchParams, sectionIds]);
}

interface TaxonomyScopeControlsProps {
  sectionIds: readonly string[];
}

const SORT_MODES: readonly TaxonomySort[] = ["updated", "count", "name"];
function buildHref(
  pathname: string,
  scope: TaxonomyScope,
  sort: TaxonomySort,
): string {
  const params = new URLSearchParams();
  if (scope !== "all") params.set("scope", scope);
  if (sort !== "updated") params.set("sort", sort);
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

/**
 * The single shared ScopeTabs + SortControl pair used by all three taxonomy
 * hubs. Hubs must not fork their own variants (Spec 028, decision 7).
 * Links keep the state shareable, bookmarkable, and keyboard operable.
 */
export function TaxonomyScopeControls({
  sectionIds,
}: TaxonomyScopeControlsProps) {
  const pathname = usePathname();
  const { language } = useLanguage();
  const { scope, sort } = useScopedTaxonomyParams(sectionIds);
  const registry = React.useMemo(
    () => resolveSectionRegistry(sectionIds),
    [sectionIds],
  );
  const isKo = language === "ko";

  const scopeTabs: Array<{ id: TaxonomyScope; label: string }> = [
    { id: "all", label: isKo ? "전체" : "All" },
    ...registry.map((section) => ({
      id: section.id as TaxonomyScope,
      label: resolveSectionLabel(section.id, isKo ? "ko" : "en"),
    })),
  ];

  const sortLabels: Record<TaxonomySort, string> = {
    updated: isKo ? "최신 업데이트순" : "Latest update",
    count: isKo ? "개수순" : "Count",
    name: isKo ? "이름순" : "Name",
  };

  return (
    <div
      className="grid gap-2 border-y border-border/50 py-5"
      data-taxonomy-controls
    >
      <div className="grid gap-2 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center">
        <SectionEyebrow as="span" data-tone="quiet">
          {isKo ? "섹션 범위" : "Section Scope"}
        </SectionEyebrow>
        <nav aria-label={isKo ? "분류 범위 선택" : "Taxonomy section scope"}>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {scopeTabs.map((tab) => {
              const isActive = scope === tab.id;
              return (
                <li key={tab.id}>
                  <Link
                    href={buildHref(pathname, tab.id, sort)}
                    prefetch={false}
                    scroll={false}
                    aria-current={isActive ? "page" : undefined}
                    data-active={isActive}
                    className={cn(
                      "hit-area-standard inline-flex min-h-11 items-center border-b border-transparent px-0 py-1 text-xs font-semibold text-foreground/70 underline decoration-border/60 underline-offset-4 transition-colors focus-ring",
                      isActive
                        ? "border-primary/70 text-foreground decoration-primary"
                        : "hover:text-foreground hover:decoration-primary/50",
                    )}
                  >
                    {tab.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>

      <div className="grid gap-2 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:items-center">
        <SectionEyebrow as="span" data-tone="quiet">
          {isKo ? "정렬 기준" : "Sort Order"}
        </SectionEyebrow>
        <nav aria-label={isKo ? "정렬 방식 선택" : "Taxonomy sort order"}>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {SORT_MODES.map((mode) => {
              const isActive = sort === mode;
              return (
                <li key={mode}>
                  <Link
                    href={buildHref(pathname, scope, mode)}
                    prefetch={false}
                    scroll={false}
                    aria-current={isActive ? "page" : undefined}
                    data-active={isActive}
                    className={cn(
                      "hit-area-standard inline-flex min-h-11 items-center border-b border-transparent px-0 py-1 text-xs font-semibold text-foreground/70 underline decoration-border/60 underline-offset-4 transition-colors focus-ring",
                      isActive
                        ? "border-primary/70 text-foreground decoration-primary"
                        : "hover:text-foreground hover:decoration-primary/50",
                    )}
                  >
                    {sortLabels[mode]}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
