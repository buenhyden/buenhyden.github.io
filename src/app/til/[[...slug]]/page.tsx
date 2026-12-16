import type { Metadata } from "next";
import { buildSectionLandingMetadata } from "@/lib/metadata/localized-page-metadata";
import { getRouteAlternates } from "@/lib/metadata/route-alternates";
import { renderSectionIndexPage } from "@/components/content/SectionIndexPage";
import {
  getSectionPaginationStaticParams,
  parseSectionPaginationSlug,
} from "@/lib/content/section-pagination";
import { notFound } from "next/navigation";
import { getRouteMap, isDateBucketSection } from "@/lib/content/routing";
import { renderSectionPostPage } from "@/components/content/SectionPostPage";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { isSelected } from "@/lib/content/editorial-selection";
import { getSectionPostBySlug } from "@/lib/posts";
import { resolvePostOgImages } from "@/lib/content/post-og-media";

const landingMetadata: Metadata = buildSectionLandingMetadata(
  loadSiteConfig(),
  "til",
  {
    title: "TIL",
    description:
      "A day-by-day stream of technical notes and working knowledge.",
  },
);

interface TilPageProps {
  params: Promise<{
    slug?: string[];
  }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const siteConfig = loadSiteConfig();
  const routeMap = getRouteMap();
  const defaultLang = siteConfig.params.defaultLanguageCode;
  const params: { slug: string[] }[] = [{ slug: [] }];

  for (const node of Object.values(routeMap)) {
    if (node.isAlias || node.lang !== defaultLang) continue;
    if (node.segments[0] !== "til" || node.segments.length <= 1) continue;
    if (!isSelected(node)) continue;
    if (isDateBucketSection(node)) continue;

    const slugSegments = node.segments.slice(1);
    params.push({
      slug: slugSegments,
    });
  }

  return [...params, ...(await getSectionPaginationStaticParams("til"))];
}

export async function generateMetadata({ params }: TilPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) return landingMetadata;
  if (slug[0] === "page") {
    const pageNumber = parseSectionPaginationSlug(slug);
    if (pageNumber === null) return { title: "Page Not Found" };
    return buildSectionLandingMetadata(
      loadSiteConfig(),
      "til",
      {
        title: "TIL",
        description:
          "A day-by-day stream of technical notes and working knowledge.",
      },
      pageNumber,
    );
  }
  const siteConfig = loadSiteConfig();
  const post = await getSectionPostBySlug("til", slug);

  if (!post) {
    return { title: "Page Not Found" };
  }
  if (!isSelected(post)) {
    return { title: "Page Not Found" };
  }
  const title = String(post.meta.title || "TIL");
  const description = String(
    post.meta.description || siteConfig.description || "TIL",
  );
  const images = await resolvePostOgImages(post, siteConfig.baseURL);

  return {
    title,
    description,
    alternates: getRouteAlternates(post.urlPath),
    openGraph: {
      type: "article",
      title,
      description,
      url: post.urlPath,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images,
    },
  };
}

export default async function TilPage({ params }: TilPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) return await renderSectionIndexPage("til", 1);
  if (slug[0] === "page") {
    const pageNumber = parseSectionPaginationSlug(slug);
    if (pageNumber === null) notFound();
    return await renderSectionIndexPage("til", pageNumber);
  }
  return await renderSectionPostPage("til", slug);
}
