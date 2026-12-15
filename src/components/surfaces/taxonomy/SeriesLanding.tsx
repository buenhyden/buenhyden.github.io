import { buildWebPageJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { ScopedSeriesExplorer } from "@/components/features/taxonomy/ScopedSeriesExplorer";
import { SeriesBrowser } from "@/components/SeriesBrowser";
import { ClassificationIndexHeader } from "@/components/system/compositions/ClassificationIndexHeader";
import type { LanguageCode } from "@/lib/config/site-config";
import { getLocalizedString } from "@/lib/config/localized";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import {
  buildScopedTaxonomyIndex,
  resolveSectionRegistry,
} from "@/lib/content/scoped-taxonomy";
import { resolveSeries } from "@/lib/content/series-catalog";
import { taxonomySlugFor } from "@/lib/content/taxonomy-slug";
import { toSeriesSummary } from "@/lib/content/series-presentation";
import { getAllContentPosts, getAllSeries } from "@/lib/posts";
import { Suspense } from "react";
import { registerForFamily } from "@/lib/design/surface-register";

export async function SeriesLanding({ lang }: { lang?: string }) {
  const siteConfig = loadSiteConfig();
  const language =
    (lang as LanguageCode) || siteConfig.params.defaultLanguageCode;
  const isKo = language === "ko";

  const series = (
    await getAllSeries({
      lang: language,
    })
  ).map(toSeriesSummary);
  const posts = await getAllContentPosts({
    lang: language,
  });
  const sectionIds = siteConfig.params.sections ?? [];
  const scopedIndex = buildScopedTaxonomyIndex(
    posts,
    resolveSectionRegistry(sectionIds),
    {
      seriesSlug: (title) => resolveSeries(title)?.slug ?? undefined,
      taxonomySlug: taxonomySlugFor,
    },
  );
  const text = siteConfig.params.uiText.seriesPage;

  const title = isKo
    ? "한 흐름으로 이어지는 글을 읽습니다"
    : "Read related posts in sequence";

  const description = isKo
    ? "관련 글을 읽는 순서에 맞춰 한 흐름으로 묶었습니다."
    : "Each series groups related posts so you can read them in order.";

  return (
    <section
      aria-labelledby="series-index-title"
      className="layout-index-column space-y-10"
      data-layout-family="classification"
      data-surface-register={registerForFamily("classification")}
      data-surface="taxonomy"
      data-taxonomy-index="series"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd(
              {
                title,
                description,
                baseUrl: siteConfig.baseURL,
                language,
                path: `${language === siteConfig.params.defaultLanguageCode ? "" : `/${language}`}/series/`,
              },
              "CollectionPage",
            ),
          ),
        }}
      />
      <ClassificationIndexHeader
        titleId="series-index-title"
        kicker={isKo ? "이어 읽기" : "Series"}
        title={title}
        description={description}
        count={
          isKo
            ? `${series.length}개 ${getLocalizedString(text.seriesCount, language)}`
            : `${series.length} ${getLocalizedString(text.seriesCount, language)}`
        }
      />

      <Suspense fallback={<SeriesBrowser series={series} text={text} />}>
        <ScopedSeriesExplorer
          series={series}
          stats={scopedIndex.series}
          sectionIds={sectionIds}
          text={text}
        />
      </Suspense>
    </section>
  );
}
