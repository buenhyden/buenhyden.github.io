import { IMAGES_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import path from "node:path";
import { createHash } from "node:crypto";

import type { Post } from "@/lib/posts";

import type { MediaSurface, ThumbnailCandidates } from "./resolve-thumbnail";
import { isThumbnailArea, type ThumbnailAreaSlug } from "./thumbnail-registry";
import { readContainedAsset, resolveContainedAsset } from "../media/asset-path";

const explicitMetadataCache = new Map<
  string,
  { fingerprint: string; dimensions: { width: number; height: number } }
>();

export type ThumbnailCandidateOptions = Readonly<{
  thumbnailSourceRoot?: string;
  surface?: MediaSurface;
  sourceDir?: string;
}>;

/** A post's knowledge area: its first category that names one, or null. */
export function deriveThumbnailArea(post: {
  meta?: { categories?: unknown };
}): ThumbnailAreaSlug | null {
  const categories = Array.isArray(post.meta?.categories)
    ? post.meta.categories
    : [];
  return (
    categories
      .map((category) => String(category).trim().toLowerCase())
      .find(isThumbnailArea) ?? null
  );
}

function resolveExplicitSource(
  src: string,
  thumbnailSourceRoot?: string,
  sourceDir?: string,
): { sourcePath: string; sourceRoot: string; publicPath: string } {
  if (sourceDir && !src.startsWith("/")) {
    const relative = src.startsWith("./") ? src.slice(2) : src;
    if (!relative || /[\\%?#:]/.test(relative) || relative.includes("..")) {
      throw new TypeError("Invalid explicit thumbnail path.");
    }
    const sourceRoot = path.resolve(sourceDir);
    const sourcePath = path.resolve(sourceRoot, relative);
    if (!sourcePath.startsWith(`${sourceRoot}${path.sep}`))
      throw new TypeError("Invalid explicit thumbnail path.");
    return { sourceRoot, sourcePath, publicPath: src };
  }
  if (
    src !== src.trim() ||
    !src.startsWith("/") ||
    src.startsWith("//") ||
    src.includes("?") ||
    src.includes("#") ||
    src.includes("\\") ||
    src.includes("%") ||
    src.includes("..")
  ) {
    throw new TypeError("Invalid explicit thumbnail path.");
  }
  if (!src.startsWith("/images/") || src.startsWith("/images/thumbnails/")) {
    throw new TypeError("Invalid or retired explicit thumbnail path.");
  }
  const relativePath = src.slice("/images/".length);
  if (!relativePath) throw new TypeError("Invalid explicit thumbnail path.");
  const sourceRoot = thumbnailSourceRoot
    ? path.resolve(thumbnailSourceRoot)
    : IMAGES_ROOT;
  const sourcePath = path.resolve(sourceRoot, relativePath);
  if (!sourcePath.startsWith(`${sourceRoot}${path.sep}`)) {
    throw new TypeError("Invalid explicit thumbnail path.");
  }
  return { sourcePath, sourceRoot, publicPath: src };
}

async function getExplicitMetadata(
  src: string,
  options?: ThumbnailCandidateOptions,
): Promise<{ src: string; width: number; height: number }> {
  const { sourcePath, sourceRoot, publicPath } = resolveExplicitSource(
    src,
    options?.thumbnailSourceRoot,
    options?.sourceDir,
  );

  const containedSource = resolveContainedAsset(sourceRoot, sourcePath);
  if (!containedSource) {
    throw new TypeError(`Unreadable explicit thumbnail source: ${publicPath}`);
  }

  try {
    const bytes = readContainedAsset(sourceRoot, containedSource);
    const fingerprint = createHash("sha256").update(bytes).digest("hex");
    const cached = explicitMetadataCache.get(containedSource);
    if (cached?.fingerprint === fingerprint) {
      return { src: publicPath, ...cached.dimensions };
    }
    const sharp = (await import("sharp")).default;
    const metadata = await sharp(bytes).metadata();
    if (
      !metadata.width ||
      !metadata.height ||
      metadata.width <= 0 ||
      metadata.height <= 0
    ) {
      throw new Error("missing dimensions");
    }
    const dimensions = { width: metadata.width, height: metadata.height };
    explicitMetadataCache.set(containedSource, { fingerprint, dimensions });
    return { src: publicPath, ...dimensions };
  } catch {
    throw new TypeError(`Unreadable explicit thumbnail source: ${publicPath}`);
  }
}

export async function buildPostThumbnailCandidates(
  post: Post,
  options?: ThumbnailCandidateOptions,
): Promise<ThumbnailCandidates> {
  // Intrinsic size is read from the authored original, which always exists in
  // the image tree. `thumbnail` has been rewritten to the delivered artifact,
  // which lives only under the generated public tree, so measuring it here
  // would make resolution depend on preflight having already run. The rendered
  // `src` still points at that delivered artifact — measure the original,
  // serve the optimized copy.
  const authoredSrc = post.meta.thumbnail_source ?? post.meta.thumbnail;
  const measured =
    post.meta.thumbnail_origin !== "type-fallback" &&
    typeof authoredSrc === "string" &&
    authoredSrc.length > 0
      ? await getExplicitMetadata(authoredSrc, {
          ...options,
          sourceDir: post.sourceDir,
        })
      : undefined;
  const alt =
    typeof post.meta.thumbnail_alt === "string"
      ? post.meta.thumbnail_alt.trim()
      : "";
  const authored = measured
    ? {
        ...measured,
        src: post.meta.thumbnail ?? measured.src,
        alt,
        semanticRole: alt ? ("informative" as const) : ("decorative" as const),
      }
    : null;
  return { ...postMediaIdentity(post, options?.surface ?? "detail"), authored };
}

export function postMediaIdentity(
  post: Post,
  surface: MediaSurface,
): Omit<ThumbnailCandidates, "authored"> {
  return {
    sourceIdentity: post.logicalSourceIdentity ?? post.sourcePath,
    locale: post.lang === "en" ? "en" : "ko",
    form: post.meta.content_kind ?? null,
    role:
      typeof post.meta.content_subkind === "string"
        ? post.meta.content_subkind
        : null,
    primaryArea:
      typeof post.meta.categories?.[0] === "string" &&
      isThumbnailArea(post.meta.categories[0])
        ? post.meta.categories[0]
        : null,
    domain: typeof post.meta.domain === "string" ? post.meta.domain : null,
    surface,
  };
}
