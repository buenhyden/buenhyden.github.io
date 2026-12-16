/**
 * The brand / product register boundary.
 *
 * Every surface in the publication carries the same authorial voice, so the
 * boundary is a difference in emphasis rather than a split into branded and
 * unbranded pages. What the register decides is which instrument a surface may
 * use to help a reader recognize an entry before opening it:
 *
 * - `brand` surfaces may carry selective documentary imagery, because the image
 *   is part of the editorial argument.
 * - `product` surfaces may carry a catalogue classmark only, because the reader
 *   is retrieving rather than being addressed.
 *
 * Making the register explicit is what keeps the technical and TIL surfaces
 * from drifting into an image card feed: on a product surface the entry's
 * recognition slot is structurally incapable of holding a photograph.
 */

export type SurfaceRegister = "brand" | "product";

/**
 * The recognition instrument a surface may render beside an entry.
 *
 * - `editorial-image`: a real documentary image, when the entry supplies one.
 * - `type-mark`: a ruled catalogue classmark naming the content kind.
 */
export type RecognitionAffordance = "editorial-image" | "type-mark";

export type LayoutFamily =
  | "editorial-cover"
  | "essay-index"
  | "essay-reader"
  | "author-context"
  | "about-project-index"
  | "about-reader"
  | "recovery"
  | "technical-index"
  | "technical-reader"
  | "learning-ledger"
  | "til-reader"
  | "classification"
  | "classification-detail"
  | "search";

const registerByFamily: Record<LayoutFamily, SurfaceRegister> = {
  // Brand register: the publication speaks in its own voice.
  "editorial-cover": "brand",
  "essay-index": "brand",
  "essay-reader": "brand",
  "author-context": "brand",
  "about-project-index": "brand",
  "about-reader": "brand",
  recovery: "brand",

  // Product register: the reader is retrieving, classifying, or scanning.
  "technical-index": "product",
  "technical-reader": "product",
  "learning-ledger": "product",
  "til-reader": "product",
  classification: "product",
  "classification-detail": "product",
  search: "product",
};

export function registerForFamily(family: LayoutFamily): SurfaceRegister {
  return registerByFamily[family];
}

export function recognitionAffordanceFor(
  register: SurfaceRegister,
): RecognitionAffordance {
  return register === "brand" ? "editorial-image" : "type-mark";
}

/**
 * Whether a surface may render a documentary image beside an entry.
 *
 * Product surfaces answer `false` regardless of what an entry supplies, so an
 * authored `thumbnail` on a technical note or TIL entry never reaches an index.
 */
export function allowsEditorialImagery(family: LayoutFamily): boolean {
  return registerForFamily(family) === "brand";
}

/**
 * Whether a list of entries earns a type-mark column.
 *
 * A mark that reads the same on every visible row is decoration, not
 * navigation: it costs a fixed column on narrow viewports and distinguishes
 * nothing. The mark is therefore shown only when the rows actually differ,
 * which is also why the TIL ledger never shows one.
 */
export function marksDistinguishEntries(kinds: Array<string | undefined>) {
  const distinct = new Set(
    kinds.map((kind) => (kind ?? "").trim().toLowerCase() || "technical"),
  );
  return distinct.size > 1;
}
