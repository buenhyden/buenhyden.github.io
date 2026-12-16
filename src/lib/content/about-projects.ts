import type { AboutProject } from "@/components/features/about/AboutMeProjects";
import { isSelected } from "./editorial-selection";

export type AboutProjectSource = {
  slug: string;
  urlPath: string;
  slugSegments: string[];
  meta: Record<string, unknown>;
};

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function normalizeProjectLinks(value: unknown): {
  code?: string;
  demo?: string;
} {
  if (!value || typeof value !== "object") return {};

  const rawLinks = value as Record<string, unknown>;
  const code =
    typeof rawLinks.code === "string" && rawLinks.code.trim().length > 0
      ? rawLinks.code.trim()
      : undefined;
  const demo =
    typeof rawLinks.demo === "string" && rawLinks.demo.trim().length > 0
      ? rawLinks.demo.trim()
      : undefined;

  return { code, demo };
}

function normalizeProjectCategory(categories: string[]): string {
  const fallbackCategory = categories.find(
    (category) => !["project", "projects"].includes(category.toLowerCase()),
  );
  if (fallbackCategory) {
    return fallbackCategory;
  }
  return "";
}

export function mapAboutProject(post: AboutProjectSource): AboutProject {
  const categories = normalizeStringArray(post.meta.categories);
  const externalLink =
    typeof post.meta.link === "string" && post.meta.link.trim().length > 0
      ? post.meta.link.trim()
      : undefined;
  const links = normalizeProjectLinks(post.meta.links);

  return {
    title: String(post.meta.title || post.slug),
    summary: String(post.meta.description || ""),
    category: normalizeProjectCategory(categories),
    stack: normalizeStringArray(post.meta.stack),
    thumbnail: (post.meta.thumbnail as string | undefined) || undefined,
    thumbnailOrigin:
      post.meta.thumbnail_origin === "editorial"
        ? "editorial"
        : post.meta.thumbnail_origin === "type-fallback"
          ? "type-fallback"
          : "none",
    links,
    featured: Boolean(post.meta.featured),
    detailHref: post.urlPath,
    externalLink,
  };
}

export function selectAboutProjects(
  posts: readonly AboutProjectSource[],
): AboutProject[] {
  return posts
    .filter(
      (post) =>
        isSelected(post) &&
        post.slugSegments[0]?.toLowerCase() === "projects" &&
        post.slugSegments.length > 1,
    )
    .sort((left, right) => {
      const leftWeight =
        typeof left.meta.weight === "number" ? left.meta.weight : 999;
      const rightWeight =
        typeof right.meta.weight === "number" ? right.meta.weight : 999;
      return (
        leftWeight - rightWeight ||
        String(left.meta.title ?? left.slug).localeCompare(
          String(right.meta.title ?? right.slug),
          "en",
        )
      );
    })
    .map(mapAboutProject);
}
