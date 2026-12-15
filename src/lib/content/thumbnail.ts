export type ThumbnailOrigin = "editorial" | "type-fallback" | "none";

export interface ThumbnailSelection {
  src?: string;
  origin: ThumbnailOrigin;
}

export function resolveThumbnailSelection({
  src,
  origin,
}: {
  src?: unknown;
  origin?: unknown;
}): ThumbnailSelection {
  const normalizedSrc =
    typeof src === "string" && src.trim().length > 0 ? src.trim() : undefined;
  const normalizedOrigin: ThumbnailOrigin =
    origin === "editorial" || origin === "type-fallback" || origin === "none"
      ? origin
      : normalizedSrc
        ? "editorial"
        : "none";

  if (normalizedOrigin === "editorial" && normalizedSrc) {
    return { src: normalizedSrc, origin: "editorial" };
  }
  if (normalizedOrigin === "type-fallback") {
    return { origin: "type-fallback" };
  }
  return { origin: "none" };
}
