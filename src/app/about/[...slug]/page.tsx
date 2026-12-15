import { resolvePostOgImages } from "@/lib/content/post-og-media";
import { getRouteAlternates } from "@/lib/metadata/route-alternates";
import { renderSectionPostPage } from "@/components/content/SectionPostPage";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { isSelected } from "@/lib/content/editorial-selection";
import { getStaticParamsByAttribute } from "@/lib/content/routing";
import { getSectionPostBySlug } from "@/lib/posts";
import { renderAboutProjectsIndexPage } from "@/lib/content/about-page";
import type { LanguageCode } from "@/lib/config/site-config";

interface AboutMePageProps {
  params: Promise<{
    slug: string[];
  }>;
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const allNodes = getStaticParamsByAttribute("about").filter(
    ({ slug }) => slug.length > 0,
  );
  const params: { slug: string[] }[] = [];

  for (const node of allNodes) {
    params.push({
      slug: node.slug,
      // @ts-expect-error - Next.js 15 bug workaround for missing param in static export
      "/about/[...slug]": node.slug,
    });
  }

  return params;
}

export async function generateMetadata({ params }: AboutMePageProps) {
  const { slug } = await params;
  const siteConfig = loadSiteConfig();
  const post = await getSectionPostBySlug("about", slug);

  if (!post) {
    return { title: "Page Not Found" };
  }
  if (!isSelected(post)) {
    return { title: "Page Not Found" };
  }
  const leaf = slug[slug.length - 1] || "";
  const defaultDescriptions: Record<string, string> = {
    projects: "Project work and implementation notes.",
    experiences: "Career timeline and selected experience.",
    skills: "Core skills and tools.",
  };
  const titleBase = String(post.meta.title || "About Me");
  const title =
    leaf && leaf !== "about" ? `${titleBase} | About Me` : titleBase;
  const description = String(
    post.meta.description ||
      defaultDescriptions[leaf] ||
      siteConfig.description ||
      "About Me",
  );
  const canonical = post.urlPath.endsWith("/")
    ? post.urlPath
    : `${post.urlPath}/`;
  const images = await resolvePostOgImages(post, siteConfig.baseURL);

  return {
    title,
    description,
    alternates: getRouteAlternates(canonical),
    openGraph: {
      type: "website",
      title,
      description,
      url: canonical,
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

export default async function AboutMeSubPage({ params }: AboutMePageProps) {
  const { slug } = await params;
  if (slug.length === 1 && slug[0] === "projects") {
    const siteConfig = loadSiteConfig();
    return renderAboutProjectsIndexPage(
      siteConfig.params.defaultLanguageCode as LanguageCode,
    );
  }
  return await renderSectionPostPage("about", slug);
}
