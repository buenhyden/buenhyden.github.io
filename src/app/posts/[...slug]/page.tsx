import { buildSectionLandingMetadata } from "@/lib/metadata/localized-page-metadata";
import { getRouteAlternates } from "@/lib/metadata/route-alternates";
import {
  getSectionPaginationStaticParams,
  parseSectionPaginationSlug,
} from "@/lib/content/section-pagination";
import {
  getPostsAreaDescriptors,
  renderSectionIndexPage,
} from "@/components/content/SectionIndexPage";
import { renderSectionPostPage } from "@/components/content/SectionPostPage";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { isSelected } from "@/lib/content/editorial-selection";
import { getStaticParamsByAttribute } from "@/lib/content/routing";
import { resolvePostOgImages } from "@/lib/content/post-og-media";
import { getSectionPostBySlug } from "@/lib/posts";
import { notFound } from "next/navigation";

interface PostsPageProps {
  params: Promise<{
    slug: string[];
  }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const allNodes = getStaticParamsByAttribute("posts").filter(
    ({ slug }) => slug.length > 0,
  );
  const params: { slug: string[] }[] = [];

  for (const node of allNodes) {
    params.push({
      slug: node.slug,
    });
  }

  const areas = await getPostsAreaDescriptors(
    loadSiteConfig().params.defaultLanguageCode,
  );
  for (const area of areas) params.push({ slug: ["areas", area.slug] });
  return [...params, ...(await getSectionPaginationStaticParams("posts"))];
}

export async function generateMetadata({ params }: PostsPageProps) {
  const { slug } = await params;
  const siteConfig = loadSiteConfig();
  if (slug[0] === "page") {
    const pageNumber = parseSectionPaginationSlug(slug);
    if (pageNumber === null) return { title: "Page Not Found" };
    return buildSectionLandingMetadata(
      loadSiteConfig(),
      "posts",
      {
        title: "Technical notes",
        description: "Structured technical notes and references.",
      },
      pageNumber,
    );
  }
  if (slug[0] === "areas") {
    if (slug.length !== 2) return { title: "Page Not Found" };
    const area = (
      await getPostsAreaDescriptors(siteConfig.params.defaultLanguageCode)
    ).find((candidate) => candidate.slug === slug[1]);
    if (!area) return { title: "Page Not Found" };
    return {
      title: area.label,
      description: `Explore entries in ${area.label}.`,
      alternates: getRouteAlternates(area.href),
      openGraph: { type: "website", title: area.label, url: area.href },
    };
  }
  const post = await getSectionPostBySlug("posts", slug);

  if (!post) {
    return { title: "Page Not Found" };
  }
  if (!isSelected(post)) {
    return { title: "Page Not Found" };
  }
  const title = String(post.meta.title || "Post");
  const description = String(
    post.meta.description || siteConfig.description || "Post",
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

export default async function SectionPostPage({ params }: PostsPageProps) {
  const { slug } = await params;
  if (slug[0] === "page") {
    const pageNumber = parseSectionPaginationSlug(slug);
    if (pageNumber === null) notFound();
    return await renderSectionIndexPage("posts", pageNumber);
  }
  if (slug[0] === "areas") {
    if (slug.length !== 2) notFound();
    return await renderSectionIndexPage("posts", 1, undefined, slug[1]);
  }
  return await renderSectionPostPage("posts", slug);
}
