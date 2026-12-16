import { buildCollectionPageJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { toSeriesSummary } from "@/lib/content/series-presentation";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import type { LanguageCode } from "@/lib/config/site-config";
import { getLocalizedString } from "@/lib/config/localized";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { parseFrontmatterDateToUtc } from "@/lib/date";
import { getAllSeries } from "@/lib/posts";
import Link from "next/link";
import { registerForFamily } from "@/lib/design/surface-register";

interface SeriesDetailSurfaceProps {
  slug: string;
  lang?: string;
}

function formatSeriesDate(value: unknown, language: LanguageCode) {
  const parsed = parseFrontmatterDateToUtc(value);
  if (!parsed) return null;

  return {
    dateTime: parsed.toISOString(),
    label: new Intl.DateTimeFormat(language === "ko" ? "ko-KR" : "en-US", {
      year: "numeric",
      month: language === "ko" ? "long" : "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(parsed),
  };
}

export async function SeriesDetailSurface({
  slug,
  lang,
}: SeriesDetailSurfaceProps) {
  const siteConfig = loadSiteConfig();
  const language =
    (lang as LanguageCode | undefined) ?? siteConfig.params.defaultLanguageCode;
  const series = await getAllSeries({
    lang: language,
  });
  const entry = series.find((item) => item.slug === slug);
  const isKo = language === "ko";
  const seriesLabel = getLocalizedString(
    siteConfig.params.uiText.seriesPage.title,
    language,
  );
  const seriesIndexHref =
    language === siteConfig.params.defaultLanguageCode
      ? "/series/"
      : `/${language}/series/`;

  if (!entry) {
    return (
      <section
        aria-labelledby="series-detail-title"
        className="layout-index-column"
        data-layout-family="classification-detail"
        data-surface-register={registerForFamily("classification-detail")}
        data-language={language}
        data-surface="series-detail"
        lang={language}
      >
        <header className="max-w-[65ch] border-b border-border/80 pb-8">
          <SectionEyebrow>{seriesLabel}</SectionEyebrow>
          <h1
            className="type-page-title mt-2 min-w-0 text-foreground"
            id="series-detail-title"
          >
            {isKo ? "시리즈를 찾을 수 없습니다" : "Series not found"}
          </h1>
          <p className="type-page-deck mt-4 text-foreground/72">
            {isKo
              ? "이 시리즈는 이동했거나 더 이상 공개되지 않을 수 있습니다."
              : "This series may have moved or no longer be published."}
          </p>
          <Link
            className="mt-5 inline-flex min-h-11 items-center border-b border-primary text-sm font-medium text-primary focus-ring"
            href={seriesIndexHref}
            prefetch={false}
          >
            {isKo ? "모든 시리즈 보기" : "View all series"}
          </Link>
        </header>
      </section>
    );
  }

  const postsLabel = getLocalizedString(
    siteConfig.params.uiText.seriesPage.posts,
    language,
  );
  const countLabel = isKo
    ? `${entry.postCount}${postsLabel}`
    : `${entry.postCount} ${postsLabel}`;
  // The summary owns the ordering and draft rules, so the detail header and
  // any future consumer cannot drift apart on which entry the cover came from.
  const { cover } = toSeriesSummary(entry);
  const structuredData = buildCollectionPageJsonLd({
    title: entry.title,
    baseUrl: siteConfig.baseURL,
    language,
    path: `${seriesIndexHref}${slug}/`,
    entries: entry.posts.map((post) => ({
      title: post.meta.title,
      href: post.urlPath,
    })),
  });

  return (
    <section
      aria-labelledby="series-detail-title"
      className="layout-index-column space-y-10"
      data-layout-family="classification-detail"
      data-surface-register={registerForFamily("classification-detail")}
      data-language={language}
      data-surface="series-detail"
      lang={language}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <header className="max-w-[65ch] border-b border-border/80 pb-8">
        <SectionEyebrow>{seriesLabel}</SectionEyebrow>
        <h1
          className="type-page-title mt-2 text-foreground"
          id="series-detail-title"
        >
          {entry.title}
        </h1>
        <p className="type-meta mt-5 text-foreground/65">{countLabel}</p>
        {/*
         * One cover per series, derived from its first ordered public entry.
         * The Series landing and every entry row below stay text-only. Guarded
         * so a series with no public entry does not serialise this client
         * boundary into its payload.
         */}
        {cover ? (
          <ContentThumbnail
            thumbnail={cover}
            presentation={getThumbnailPresentation("series-cover")}
            className="mt-5"
            data-series-cover={slug}
          />
        ) : null}
      </header>

      <ol className="divide-y divide-border/70 border-y border-border/80">
        {entry.posts.map((post, index) => {
          const position =
            typeof post.meta.order === "number" ? post.meta.order : index + 1;
          const date = formatSeriesDate(post.meta.date, language);

          return (
            <li
              className="grid min-w-0 grid-cols-[3rem_minmax(0,1fr)] gap-4 py-6 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-6 sm:py-8"
              key={post.urlPath}
            >
              <p
                aria-label={
                  isKo
                    ? `시리즈 순서 ${position}`
                    : `Series position ${position}`
                }
                className="type-folio pt-3 text-foreground/68"
                data-series-position
              >
                {String(position).padStart(2, "0")}
              </p>

              <article className="min-w-0">
                <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <h2 className="type-entry-title min-w-0 text-foreground">
                    <Link
                      className="inline-flex min-h-11 items-center underline decoration-border/60 underline-offset-4 transition-colors hover:text-primary hover:decoration-primary/60 focus-ring"
                      href={post.urlPath}
                      prefetch={false}
                    >
                      {post.meta.title}
                    </Link>
                  </h2>
                  <span className="type-meta shrink-0 pt-1 text-foreground/68">
                    {isKo ? "발행" : "Published"}
                  </span>
                </div>

                {typeof post.meta.description === "string" &&
                post.meta.description.trim() ? (
                  <p className="mt-2 max-w-[65ch] leading-7 text-foreground/72 [overflow-wrap:anywhere]">
                    {post.meta.description}
                  </p>
                ) : null}

                {date ? (
                  <time
                    className="type-meta mt-3 block text-foreground/62"
                    dateTime={date.dateTime}
                  >
                    {date.label}
                  </time>
                ) : null}
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
