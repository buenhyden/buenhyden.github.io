import { buildWebPageJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { ScopedTaxonomyExplorer } from "@/components/features/taxonomy/ScopedTaxonomyExplorer";
import { ClassificationIndexHeader } from "@/components/system/compositions/ClassificationIndexHeader";
import { TaxonomyBrowser } from "@/components/TaxonomyBrowser";
import type { LanguageCode } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import {
  buildScopedTaxonomyIndex,
  resolveSectionRegistry,
} from "@/lib/content/scoped-taxonomy";
import { resolveSeries } from "@/lib/content/series-catalog";
import { taxonomySlugFor } from "@/lib/content/taxonomy-slug";
import { getAllContentPosts, getTaxonomyIndex } from "@/lib/posts";
import { Suspense } from "react";
import { registerForFamily } from "@/lib/design/surface-register";

export async function TagsLanding({ lang }: { lang?: string }) {
  const siteConfig = loadSiteConfig();
  const language =
    (lang as LanguageCode) || siteConfig.params.defaultLanguageCode;
  const isKo = language === "ko";

  const tax = await getTaxonomyIndex({
    lang: language,
  });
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
  const taxonomyConfig = siteConfig.params.taxonomy ?? {};

  const title = isKo
    ? "태그로 세부 주제를 찾아봅니다"
    : "Find recurring themes by tag";

  const description = isKo
    ? "섹션을 넘나드는 반복 주제나 구현 메모를 빠르게 찾을 때 태그가 유용합니다."
    : "Tags help you find recurring themes and implementation details across sections.";

  return (
    <section
      aria-labelledby="tags-index-title"
      className="layout-index-column space-y-10"
      data-layout-family="classification"
      data-surface-register={registerForFamily("classification")}
      data-surface="taxonomy"
      data-taxonomy-index="tags"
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
                path: `${language === siteConfig.params.defaultLanguageCode ? "" : `/${language}`}/tags/`,
              },
              "CollectionPage",
            ),
          ),
        }}
      />
      <ClassificationIndexHeader
        titleId="tags-index-title"
        kicker={isKo ? "용어" : "Terms"}
        title={title}
        description={description}
        count={isKo ? `${tax.tags.length}개 태그` : `${tax.tags.length} tags`}
      />

      <Suspense
        fallback={
          <TaxonomyBrowser
            items={tax.tags}
            type="tags"
            sampleSize={taxonomyConfig.sampleSize}
            showCounts={taxonomyConfig.showCounts}
            railMode={taxonomyConfig.railMode}
            sortText={siteConfig.params.uiText.taxonomySort}
          />
        }
      >
        <ScopedTaxonomyExplorer
          items={tax.tags}
          stats={scopedIndex.tags}
          type="tags"
          sectionIds={sectionIds}
          sampleSize={taxonomyConfig.sampleSize}
          showCounts={taxonomyConfig.showCounts}
          railMode={taxonomyConfig.railMode}
          sortText={siteConfig.params.uiText.taxonomySort}
        />
      </Suspense>
    </section>
  );
}
