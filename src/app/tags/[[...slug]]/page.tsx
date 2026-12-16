import type { Metadata } from "next";
import { buildSectionLandingMetadata } from "@/lib/metadata/localized-page-metadata";
import { getTaxonomyAlternates } from "@/lib/metadata/derived-alternates";
import { TagsLanding } from "@/components/surfaces/taxonomy/TagsLanding";
import { TaxonomyPage } from "@/components/content/TaxonomyPage";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { buildTaxonomyStaticParams } from "@/lib/content/taxonomy-static-params";
import { tagDisplayName, tagPageRobots } from "@/lib/content/tag-label";
import {
  buildTaxonomySectionCounts,
  countTagPagePosts,
  getAllContentPosts,
  getTaxonomyIndex,
  parseTaxonomyRouteSlug,
} from "@/lib/posts";
import { notFound } from "next/navigation";

const landingMetadata = {
  title: "Tags",
  description: "Topic-level discovery across the archive.",
} satisfies Metadata;

interface TagPageProps {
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
  const sectionCounts = buildTaxonomySectionCounts(posts, "tags");
  return [
    { slug: [] },
    ...buildTaxonomyStaticParams(tax.tags, sectionCounts, pageSize),
  ];
}

export async function generateMetadata({ params }: TagPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) {
    const siteConfig = loadSiteConfig();
    return buildSectionLandingMetadata(siteConfig, "tags", landingMetadata);
  }
  const selection = parseTaxonomyRouteSlug(slug);
  if (!selection) {
    return { title: "Page Not Found" };
  }
  const term = decodeURIComponent(selection.term);
  const lang = loadSiteConfig().params.defaultLanguageCode;
  const decoded = tagDisplayName(term, lang);
  const robots = tagPageRobots(
    await countTagPagePosts(term, selection.section, lang),
  );

  const title = selection.section
    ? `Tag: ${decoded} · ${selection.section}`
    : `Tag: ${decoded}`;
  const description = selection.section
    ? `Posts tagged with ${decoded} in the ${selection.section} section`
    : `Posts tagged with ${decoded}`;
  const canonicalUrl = `/tags/${selection.term}${selection.section ? `/${selection.section}` : ""}${selection.page > 1 ? `/page/${selection.page}` : ""}/`;

  return {
    title,
    description,
    alternates: await getTaxonomyAlternates(
      canonicalUrl,
      lang,
      "tags",
      selection,
    ),
    ...(robots ? { robots } : {}),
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

export default async function TagPage({ params }: TagPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) return <TagsLanding />;
  const siteConfig = loadSiteConfig();
  const defaultLanguageCode = siteConfig.params.defaultLanguageCode;
  const selection = parseTaxonomyRouteSlug(slug);
  if (!selection) notFound();
  const decodedTag = decodeURIComponent(selection.term);

  return (
    <TaxonomyPage
      taxonomy="tags"
      slug={decodedTag}
      lang={defaultLanguageCode}
      pageNumber={selection.page}
      section={selection.section}
    />
  );
}
