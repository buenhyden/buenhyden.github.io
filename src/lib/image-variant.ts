import type { ImageManifestEntry } from "@/lib/content-loader";

/** Maps an image manifest entry to the variant props of the design system. */
export function toVariant(entry?: ImageManifestEntry) {
  if (!entry) return undefined;
  return {
    src: entry.src,
    webpSrcSet: entry.webpSrcSet || undefined,
    avifSrcSet: entry.avifSrcSet || undefined,
    blurDataURL: entry.blurDataURL,
  };
}
