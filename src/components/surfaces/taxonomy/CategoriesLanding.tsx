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

export async function CategoriesLanding({ lang }: { lang?: string }) {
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
    ? "큰 주제별로 서재를 둘러봅니다"
    : "Browse the archive by broad subject";

  const description = isKo
    ? "낱개의 키워드보다 큰 묶음을 따라 읽고 싶을 때 카테고리가 유용합니다."
    : "Choose a category when you want a broader reading path than a single keyword.";

  return (
    <section
      aria-labelledby="categories-index-title"
      className="layout-index-column space-y-10"
      data-layout-family="classification"
      data-surface-register={registerForFamily("classification")}
      data-surface="taxonomy"
      data-taxonomy-index="categories"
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
                path: `${language === siteConfig.params.defaultLanguageCode ? "" : `/${language}`}/categories/`,
              },
              "CollectionPage",
            ),
          ),
        }}
      />
      <ClassificationIndexHeader
        titleId="categories-index-title"
        kicker={isKo ? "주제" : "Subjects"}
        title={title}
        description={description}
        count={
          isKo
            ? `${tax.categories.length}개 카테고리`
            : `${tax.categories.length} categories`
        }
      />

      <Suspense
        fallback={
          <TaxonomyBrowser
            items={tax.categories}
            type="categories"
            sampleSize={taxonomyConfig.sampleSize}
            showCounts={taxonomyConfig.showCounts}
            railMode={taxonomyConfig.railMode}
            sortText={siteConfig.params.uiText.taxonomySort}
          />
        }
      >
        <ScopedTaxonomyExplorer
          items={tax.categories}
          stats={scopedIndex.categories}
          type="categories"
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
