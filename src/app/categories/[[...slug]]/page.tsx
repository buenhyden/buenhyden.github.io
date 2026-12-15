import type { Metadata } from "next";
import { buildSectionLandingMetadata } from "@/lib/metadata/localized-page-metadata";
import { getTaxonomyAlternates } from "@/lib/metadata/derived-alternates";
import { CategoriesLanding } from "@/components/surfaces/taxonomy/CategoriesLanding";
import { TaxonomyPage } from "@/components/content/TaxonomyPage";
import { categoryDisplayName } from "@/lib/content/category-label";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { buildTaxonomyStaticParams } from "@/lib/content/taxonomy-static-params";
import {
  buildTaxonomySectionCounts,
  getAllContentPosts,
  getAllTaxonomies,
  getTaxonomyIndex,
  parseTaxonomyRouteSlug,
} from "@/lib/posts";
import { notFound } from "next/navigation";

const landingMetadata = {
  title: "Categories",
  description: "Structured category discovery across the archive.",
} satisfies Metadata;

interface CategoryPageProps {
  params: Promise<{ slug?: string[] }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const siteConfig = loadSiteConfig();
  const tax = await getTaxonomyIndex({});
  const pageSize = siteConfig.paginate || 10;

  const posts = await getAllContentPosts({
    lang: siteConfig.params.defaultLanguageCode,
  });
  const sectionCounts = buildTaxonomySectionCounts(posts, "categories");
  const current = buildTaxonomyStaticParams(
    tax.categories,
    sectionCounts,
    pageSize,
  );
  return [{ slug: [] }, ...current];
}

export async function generateMetadata({ params }: CategoryPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) {
    const siteConfig = loadSiteConfig();
    return buildSectionLandingMetadata(
      siteConfig,
      "categories",
      landingMetadata,
    );
  }
  const selection = parseTaxonomyRouteSlug(slug);
  if (!selection) {
    return { title: "Page Not Found" };
  }
  const current = await getAllTaxonomies("categories", {
    lang: loadSiteConfig().params.defaultLanguageCode,
  });
  if (!current.some((item) => item.slug === selection.term))
    return { title: "Page Not Found" };
  const decoded = categoryDisplayName(
    decodeURIComponent(selection.term),
    loadSiteConfig().params.defaultLanguageCode,
  );

  const title = selection.section
    ? `Category: ${decoded} · ${selection.section}`
    : `Category: ${decoded}`;
  const description = selection.section
    ? `Posts in ${decoded} from the ${selection.section} section`
    : `Posts in ${decoded}`;
  const canonicalUrl = `/categories/${selection.term}${selection.section ? `/${selection.section}` : ""}${selection.page > 1 ? `/page/${selection.page}` : ""}/`;

  return {
    title,
    description,
    alternates: await getTaxonomyAlternates(
      canonicalUrl,
      loadSiteConfig().params.defaultLanguageCode,
      "categories",
      selection,
    ),
    openGraph: {
      type: "website",
      title,
      description,
      url: canonicalUrl,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) return <CategoriesLanding />;
  const siteConfig = loadSiteConfig();
  const defaultLanguageCode = siteConfig.params.defaultLanguageCode;
  const selection = parseTaxonomyRouteSlug(slug);
  if (!selection) notFound();
  const decodedCategory = decodeURIComponent(selection.term);

  return (
    <TaxonomyPage
      taxonomy="categories"
      slug={decodedCategory}
      lang={defaultLanguageCode}
      pageNumber={selection.page}
      section={selection.section}
    />
  );
}
