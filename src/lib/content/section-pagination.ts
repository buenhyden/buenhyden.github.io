import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { getSectionPosts } from "@/lib/posts";

export async function getSectionPaginationStaticParams(
  section: "posts" | "blog" | "til",
): Promise<{ slug: string[] }[]> {
  const config = loadSiteConfig();
  const posts = (
    await getSectionPosts(section, {
      lang: config.params.defaultLanguageCode,
    })
  ).filter((post) => section !== "posts" || post.slugSegments.length > 0);
  const totalPages = Math.ceil(posts.length / (config.paginate || 10));
  const params: { slug: string[] }[] = [];
  for (let page = 2; page <= totalPages; page += 1) {
    params.push({ slug: ["page", String(page)] });
  }
  return params;
}

export function parseSectionPaginationSlug(
  slug: readonly string[],
): number | null {
  if (slug.length !== 2 || slug[0] !== "page" || !/^[1-9]\d*$/u.test(slug[1])) {
    return null;
  }
  const page = Number(slug[1]);
  return Number.isSafeInteger(page) && page >= 2 ? page : null;
}
