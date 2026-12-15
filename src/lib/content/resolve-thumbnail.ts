import type { ContentKind } from "@/lib/content/content-metadata";
import { getCurrentThumbnailRegistryRecord } from "@/lib/content/thumbnail-registry";

export type ContentSection = "posts" | "blog" | "til";
export type MediaSurface = "home" | "list" | "detail" | "related" | "og" | "search" | "taxonomy" | "series";
export type ThumbnailMedia = Readonly<{
  src: string;
  width: number;
  height: number;
  alt: string;
  semanticRole: "informative" | "decorative";
}>;

export interface ThumbnailCandidates {
  /** Build-only identity: never copied into the public projection. */
  sourceIdentity: string | null;
  locale: "ko" | "en";
  form: ContentKind | null;
  role: string | null;
  primaryArea: string | null;
  domain: string | null;
  surface: MediaSurface;
  authored: ThumbnailMedia | null;
}

export type ResolvedThumbnail = ThumbnailMedia & Readonly<{
  origin: "authored" | "registered";
}>;
export type ResolvedThumbnailSource = ResolvedThumbnail;

/** Project a single inspected asset without private provenance or retries. */
export function resolveThumbnail(input: ThumbnailCandidates): ResolvedThumbnail | null {
  const media = input.authored ?? getCurrentThumbnailRegistryRecord(input);
  if (!media) return null;
  if (
    typeof media.src !== "string" ||
    !/^\/(?:images|media|thumbnails)\//.test(media.src) ||
    /[\\%?#\s]/.test(media.src) || media.src.includes("..") ||
    !Number.isInteger(media.width) || media.width <= 0 ||
    !Number.isInteger(media.height) || media.height <= 0 ||
    typeof media.alt !== "string" ||
    !["informative", "decorative"].includes(media.semanticRole) ||
    (media.semanticRole === "informative" && !media.alt.trim()) ||
    (media.semanticRole === "decorative" && media.alt !== "")
  ) throw new TypeError("Invalid inspected thumbnail media.");
  return Object.freeze({
    src: media.src, width: media.width, height: media.height,
    alt: media.alt, semanticRole: media.semanticRole,
    origin: input.authored ? "authored" : "registered",
  });
}
