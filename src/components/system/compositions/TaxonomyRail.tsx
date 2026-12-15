"use client";

import {
  notifyRepresentativeSelect,
  type TaxonomySelectableItem,
} from "@/lib/content/taxonomy-selection";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { Search } from "lucide-react";
import * as React from "react";

type TaxonomyItem = TaxonomySelectableItem;
const TAXONOMY_QUERY_MAX_LENGTH = 128;

export type { TaxonomyItem };

export function TaxonomyRail({
  type,
  items,
  language,
  pathPrefix,
  sampleSize = 6,
  railMode = "sticky",
  query,
  setQuery,
  statusId,
  statusText,
  resultsId,
  onRepresentativeSelect,
}: {
  items: TaxonomyItem[];
  type: "categories" | "tags" | "series";
  language: string;
  pathPrefix: string;
  sampleSize: number;
  railMode: "sticky" | "inline";
  query: string;
  setQuery: (value: string) => void;
  statusId?: string;
  statusText?: string;
  resultsId?: string;
  onRepresentativeSelect?: (item: TaxonomyItem) => void;
}) {
  const visibleLabel =
    type === "categories"
      ? language === "ko"
        ? "카테고리"
        : "Categories"
      : type === "series"
        ? language === "ko"
          ? "시리즈"
          : "Series"
        : language === "ko"
          ? "태그"
          : "Tags";
  const searchLabel =
    language === "ko" ? `${visibleLabel} 필터` : `Filter ${type}`;
  const sampleCount = Number.isFinite(sampleSize)
    ? Math.max(0, Math.floor(sampleSize))
    : 0;
  const normalizedQuery = query.trim().toLocaleLowerCase(language);
  const samples = items
    .filter((item) =>
      item.name.toLocaleLowerCase(language).includes(normalizedQuery),
    )
    .slice(0, sampleCount);

  return (
    <div
      aria-label={visibleLabel}
      className={cn(
        "border-b border-border/70 bg-background pb-6",
        railMode !== "inline" && "sticky top-[var(--header-safe-height)] z-10",
      )}
      data-surface-role="taxonomy-rail"
      role="search"
    >
      <div className="relative group">
        <label htmlFor={`${type}-taxonomy-filter`} className="sr-only">
          {searchLabel}
        </label>
        <Search
          aria-hidden="true"
          className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary"
        />
        <input
          id={`${type}-taxonomy-filter`}
          name={`${type}-filter`}
          type="search"
          value={query}
          maxLength={TAXONOMY_QUERY_MAX_LENGTH}
          onChange={(event) =>
            setQuery(event.target.value.slice(0, TAXONOMY_QUERY_MAX_LENGTH))
          }
          aria-describedby={statusId}
          aria-controls={resultsId}
          placeholder={
            language === "ko"
              ? `${type === "categories" ? "카테고리" : type === "series" ? "시리즈" : "태그"} 필터링…`
              : `Filter ${type}…`
          }
          autoComplete="off"
          spellCheck={false}
          className="taxonomy-filter-field w-full min-w-0 rounded-sm border border-border/70 py-3.5 pl-12 pr-4 outline-none transition-[border-color,box-shadow,background-color] focus:border-primary/50 focus:ring-4 focus:ring-primary/5"
        />
      </div>
      {samples.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {samples.map((item) => (
            <Link
              key={item.slug}
              href={`${pathPrefix}/${type}/${item.slug}/`}
              prefetch={false}
              onClick={() =>
                notifyRepresentativeSelect(item, onRepresentativeSelect)
              }
              className="notebook-chip inline-flex min-h-11 min-w-11 items-center px-3 text-sm focus-ring"
            >
              {item.name}
            </Link>
          ))}
        </div>
      ) : null}
      {statusId ? (
        <p
          id={statusId}
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          {statusText}
        </p>
      ) : null}
    </div>
  );
}
