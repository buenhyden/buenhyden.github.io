import type { Post } from "@/lib/posts";
import { resolveOgImageUrl } from "@/lib/og";
import { buildPostThumbnailCandidates } from "./thumbnail-candidates";
import { resolveThumbnail } from "./resolve-thumbnail";

export type PostOgImage = Readonly<{
  url: string;
  width: number;
  height: number;
  alt?: string;
}>;

/** Existing generated titlecard first; optional cover art uses one inspected projection. */
export async function resolvePostOgImages(
  post: Post,
  baseURL: string,
): Promise<PostOgImage[] | undefined> {
  const generated = resolveOgImageUrl(post.urlPath, baseURL);
  if (generated) return [generated];
  const media = resolveThumbnail(
    await buildPostThumbnailCandidates(post, { surface: "og" }),
  );
  if (!media) return undefined;
  return [
    {
      url: `${baseURL.replace(/\/$/, "")}${media.src}`,
      width: media.width,
      height: media.height,
      alt: media.alt,
    },
  ];
}
