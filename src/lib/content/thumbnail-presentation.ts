type ThumbnailTier = "representative";

/**
 * Resolution answers "which asset". Presentation answers "how it appears".
 * Keeping them apart is what stops a renderer from widening a resolution rule,
 * and what lets a second size tier exist without touching the resolver.
 *
 * A presentation never carries a candidate chain, a source path, or a registry
 * key. A resolved source never carries a rendered size or a slot identity.
 */
export type ThumbnailSlot =
  | "home-lead"
  /**
   * The authored cover on a single reader page. It is its own slot rather than
   * a reuse of `home-lead` so that a reader-only size or damping change cannot
   * silently move the home cover with it.
   */
  | "reader-lead"
  | "blog-representative"
  | "til-representative"
  | "search-classification"
  | "search-result"
  | "taxonomy-representative"
  | "series-cover";

export interface ThumbnailPresentation {
  readonly slot: ThumbnailSlot;
  readonly tier: ThumbnailTier;
  /** Rendered CSS px by viewport floor, widest first. Reserved before load. */
  readonly sizes: readonly {
    readonly minViewport: number;
    readonly rendered: number;
  }[];
  /** Always true. A plate has no accessible name and is never focusable. */
  readonly decorative: true;
  /**
   * Catalogue sources are opaque rasters on a pale studio field. Undamped they
   * measure roughly 10:1 against the dark canvas, which would make a decorative
   * element the loudest object on the page.
   */
  readonly dampInDarkTheme: boolean;
}

const REPRESENTATIVE_SIZES = Object.freeze([
  Object.freeze({ minViewport: 1024, rendered: 192 }),
  Object.freeze({ minViewport: 640, rendered: 128 }),
  Object.freeze({ minViewport: 360, rendered: 96 }),
  Object.freeze({ minViewport: 320, rendered: 88 }),
]);

function representative(slot: ThumbnailSlot): ThumbnailPresentation {
  return Object.freeze({
    slot,
    tier: "representative" as const,
    sizes: REPRESENTATIVE_SIZES,
    decorative: true as const,
    dampInDarkTheme: true,
  });
}

export const THUMBNAIL_PRESENTATIONS: Readonly<
  Record<ThumbnailSlot, ThumbnailPresentation>
> = Object.freeze({
  "home-lead": representative("home-lead"),
  "reader-lead": representative("reader-lead"),
  "blog-representative": representative("blog-representative"),
  "til-representative": representative("til-representative"),
  "search-classification": representative("search-classification"),
  "search-result": Object.freeze({
    ...representative("search-result"),
    sizes: Object.freeze([
      Object.freeze({ minViewport: 640, rendered: 96 }),
      Object.freeze({ minViewport: 320, rendered: 72 }),
    ]),
  }),
  "taxonomy-representative": representative("taxonomy-representative"),
  "series-cover": representative("series-cover"),
});

export function getThumbnailPresentation(
  slot: ThumbnailSlot,
): ThumbnailPresentation {
  return THUMBNAIL_PRESENTATIONS[slot];
}
