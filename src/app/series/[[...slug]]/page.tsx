import { SeriesLanding } from "@/components/surfaces/taxonomy/SeriesLanding";
import { notFound } from "next/navigation";
import { SeriesDetailSurface } from "@/components/surfaces/taxonomy/SeriesDetailSurface";
import { getLocalizedString } from "@/lib/config/localized";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { getAllSeries } from "@/lib/posts";
import type { Metadata } from "next";
import { buildLocalizedMetadata } from "@/lib/metadata/localized-page-metadata";
import { getSeriesAlternates } from "@/lib/metadata/derived-alternates";

const metadataSiteConfig = loadSiteConfig();
const landingMetadata = {
  title: getLocalizedString(
    metadataSiteConfig.params.uiText.seriesPage.title,
    metadataSiteConfig.params.defaultLanguageCode,
  ),
  description: getLocalizedString(
    metadataSiteConfig.params.uiText.seriesPage.intro,
    metadataSiteConfig.params.defaultLanguageCode,
  ),
} satisfies Metadata;

interface SeriesDetailPageProps {
  params: Promise<{ slug?: string[] }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const siteConfig = loadSiteConfig();
  // Scoped to the default language because that is what the surface resolves
  // against. Without it the unfiltered set leaks any series that exists only in
  // another language, and the build emits a route whose page then renders its
  // own not-found branch. `/en/**` serves those through the `[lang]` route.
  const series = await getAllSeries({
    lang: siteConfig.params.defaultLanguageCode,
  });

  const params = series.map((s) => ({ slug: [s.slug] }));

  return [{ slug: [] }, ...params];
}

export async function generateMetadata({
  params,
}: SeriesDetailPageProps): Promise<Metadata> {
  const { slug = [] } = await params;
  if (slug.length === 0) {
    return buildLocalizedMetadata({
      ...landingMetadata,
      language: metadataSiteConfig.params.defaultLanguageCode,
      canonicalPath: "/series/",
      baseUrl: metadataSiteConfig.baseURL,
      type: "website",
    });
  }
  if (slug.length !== 1) return { title: "Series not found" };
  const series = await getAllSeries({
    lang: loadSiteConfig().params.defaultLanguageCode,
  });
  const entry = series.find((s) => s.slug === slug[0]);

  if (!entry) {
    return { title: "Series not found" };
  }

  const title = `Series: ${entry.title}`;
  const description = `${entry.postCount} posts in the "${entry.title}" series.`;
  const canonicalUrl = `/series/${slug[0]}/`;

  return {
    title,
    description,
    alternates: await getSeriesAlternates(
      canonicalUrl,
      loadSiteConfig().params.defaultLanguageCode,
      entry.slug,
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

export default async function SeriesDetailPage({
  params,
}: SeriesDetailPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) return <SeriesLanding />;
  if (slug.length !== 1) notFound();
  return <SeriesDetailSurface slug={slug[0]} />;
}
