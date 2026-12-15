import { LocalizedDate } from "@/components/system/primitives/LocalizedDate";
import { capCategories } from "@/components/system/compositions/cap-categories";
import Link from "next/link";
import type { ReactNode } from "react";

export interface MetaTaxonomyLink {
  label: string;
  slug?: string;
}

/** A series is only a link when a series page exists; otherwise plain text. */
export interface MetaSeries {
  label: string;
  slug?: string;
}

/**
 * Article meta row: one quiet line for date, reading time, and classification.
 * Links keep a full hit area without turning metadata into a badge collection.
 */
export function ArticleMetaRow({
  date,
  readingMinutes,
  categories,
  series,
  pathPrefix = "",
  badge,
  language = "ko",
}: {
  date?: string | Date;
  readingMinutes?: number;
  categories?: MetaTaxonomyLink[];
  series?: MetaSeries;
  pathPrefix?: string;
  badge?: ReactNode;
  language?: "ko" | "en";
}) {
  const hasMetaInfo = Boolean(date || readingMinutes || badge);
  const hasTaxonomy = Boolean(series || (categories && categories.length > 0));
  const seriesLabel = language === "ko" ? "시리즈" : "Series";
  const categoryLabel = language === "ko" ? "분류" : "Filed under";

  if (!hasMetaInfo && !hasTaxonomy) return null;

  return (
    <div className="type-meta flex flex-wrap items-center gap-x-3.5 gap-y-2.5 text-foreground/75">
      {hasMetaInfo && (
        <div className="flex items-center gap-x-2.5 text-foreground/65">
          {date && <LocalizedDate value={date} language={language} />}
          {date && readingMinutes ? <span aria-hidden="true">·</span> : null}
          {readingMinutes && (
            <span key="reading">
              {language === "ko"
                ? `${readingMinutes}분 읽기`
                : `${readingMinutes} min read`}
            </span>
          )}
          {badge}
        </div>
      )}

      {hasMetaInfo && hasTaxonomy && (
        <span aria-hidden="true" className="hidden text-border/70 sm:inline">
          ·
        </span>
      )}

      {series && (
        <div key="series" className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-muted-foreground">{seriesLabel}</span>
          {series.slug ? (
            <Link
              href={`${pathPrefix}/series/${series.slug}/`.replace(/\/+/g, "/")}
              className="hit-area-standard inline-flex min-w-0 items-center border-b border-border/80 font-semibold text-primary-strong transition-colors [overflow-wrap:anywhere] hover:border-primary focus-ring"
            >
              {series.label}
            </Link>
          ) : (
            <span className="inline-flex min-h-11 min-w-0 items-center font-semibold text-foreground/75 [overflow-wrap:anywhere]">
              {series.label}
            </span>
          )}
        </div>
      )}

      {categories &&
        categories.length > 0 &&
        (() => {
          const { shown, hiddenCount } = capCategories(categories, 2);
          return (
            <div
              key="categories"
              className="flex min-w-0 flex-wrap items-center gap-x-2"
            >
              <span className="shrink-0 text-muted-foreground">
                {categoryLabel}
              </span>
              {shown.map((category) =>
                category.slug ? (
                  <Link
                    key={`${category.label}-${category.slug}`}
                    href={`${pathPrefix}/categories/${category.slug}/`.replace(
                      /\/+/g,
                      "/",
                    )}
                    className="hit-area-standard inline-flex min-w-0 items-center border-b border-border/80 font-semibold text-foreground/80 transition-colors [overflow-wrap:anywhere] hover:border-primary hover:text-primary-strong focus-ring"
                  >
                    {category.label}
                  </Link>
                ) : (
                  <span
                    key={`${category.label}-text`}
                    className="inline-flex min-h-11 min-w-0 items-center font-semibold text-foreground/80 [overflow-wrap:anywhere]"
                  >
                    {category.label}
                  </span>
                ),
              )}
              {hiddenCount > 0 ? (
                <span
                  className="text-muted-foreground"
                  aria-label={
                    language === "ko"
                      ? `외 ${hiddenCount}개 분류`
                      : `${hiddenCount} more classifications`
                  }
                >
                  +{hiddenCount}
                </span>
              ) : null}
            </div>
          );
        })()}
    </div>
  );
}
