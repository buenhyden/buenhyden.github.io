import type { Metadata } from "next";
import { buildSectionLandingMetadata } from "@/lib/metadata/localized-page-metadata";
import { getRouteAlternates } from "@/lib/metadata/route-alternates";
import { renderSectionIndexPage } from "@/components/content/SectionIndexPage";
import {
  getSectionPaginationStaticParams,
  parseSectionPaginationSlug,
} from "@/lib/content/section-pagination";
import { notFound } from "next/navigation";
import { renderSectionPostPage } from "@/components/content/SectionPostPage";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { isSelected } from "@/lib/content/editorial-selection";
import { getStaticParamsByAttribute } from "@/lib/content/routing";
import { getSectionPostBySlug } from "@/lib/posts";
import { resolvePostOgImages } from "@/lib/content/post-og-media";

const landingMetadata: Metadata = buildSectionLandingMetadata(
  loadSiteConfig(),
  "blog",
  {
    title: "Blog",
    description: "Long-form publishing and editorial writing.",
  },
);

interface BlogPageProps {
  params: Promise<{
    slug?: string[];
  }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  return [
    { slug: [] },
    ...getStaticParamsByAttribute("blog").filter(({ slug }) => slug.length > 0),
    ...(await getSectionPaginationStaticParams("blog")),
  ];
}

export async function generateMetadata({ params }: BlogPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) return landingMetadata;
  if (slug[0] === "page") {
    const pageNumber = parseSectionPaginationSlug(slug);
    if (pageNumber === null) return { title: "Page Not Found" };
    return buildSectionLandingMetadata(
      loadSiteConfig(),
      "blog",
      {
        title: "Blog",
        description: "Long-form publishing and editorial writing.",
      },
      pageNumber,
    );
  }
  const siteConfig = loadSiteConfig();
  const post = await getSectionPostBySlug("blog", slug);

  if (!post) {
    return { title: "Page Not Found" };
  }
  if (!isSelected(post)) {
    return { title: "Page Not Found" };
  }
  const title = String(post.meta.title || "Blog");
  const description = String(
    post.meta.description || siteConfig.description || "Blog",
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

export default async function BlogPage({ params }: BlogPageProps) {
  const { slug = [] } = await params;
  if (slug.length === 0) return await renderSectionIndexPage("blog", 1);
  if (slug[0] === "page") {
    const pageNumber = parseSectionPaginationSlug(slug);
    if (pageNumber === null) notFound();
    return await renderSectionIndexPage("blog", pageNumber);
  }
  return await renderSectionPostPage("blog", slug);
}
