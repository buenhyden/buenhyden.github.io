import { CONTENT_KIND_KEYS as CANONICAL_CONTENT_KIND_KEYS } from "./classification-catalogue";
import type renderingProfile from "../../../config/content/content-rendering-profile.json";

export const CONTENT_KIND_KEYS = CANONICAL_CONTENT_KIND_KEYS;
/** The editorial forms: the rendering profile keys, kept equal to the dictionary's forms. */
export type ContentKind = keyof (typeof renderingProfile)["kind_defaults"];

export type GeoMetadata = {
  latitude: number;
  longitude: number;
  zoom?: number;
};

export type LeafletGeo = {
  lat: number;
  lng: number;
  zoom?: number;
};

export type PlaceJsonLd = {
  "@type": "Place";
  /** Absent for a geo-only place: the name is never invented. */
  name?: string;
  geo?: {
    "@type": "GeoCoordinates";
    latitude: number;
    longitude: number;
  };
};

export type ContentSpatialMeta = {
  content_kind?: ContentKind;
  location?: string;
  geo?: GeoMetadata;
  /** LOC-01=B/LOC-02=A: no opt-in is needed; an authored false withholds the place. */
  location_public?: unknown;
  /** R1: "exact" keeps authored coordinates; otherwise they round to 3 decimals. */
  geo_precision?: unknown;
};

const GEO_PUBLIC_DECIMALS = 3;

/** LOC-01=B/LOC-02=A: a place is public unless the author withheld it with false. */
export function isLocationPublic(meta: ContentSpatialMeta): boolean {
  if (
    meta.location_public !== undefined &&
    typeof meta.location_public !== "boolean"
  ) {
    throw new TypeError("location_public must be a boolean");
  }
  return meta.location_public !== false;
}

/** The authored place name, or undefined when none was written. */
export function contentLocationName(
  meta: ContentSpatialMeta,
): string | undefined {
  return typeof meta.location === "string" && meta.location.trim().length > 0
    ? meta.location.trim()
    : undefined;
}

/**
 * LOC-01=B: a location without geo links to a map search the reader opens;
 * nothing is geocoded or fetched before the click.
 */
export function buildLocationSearchHref(name: string): string {
  const url = new URL("https://www.openstreetmap.org/search");
  url.searchParams.set("query", name);
  return url.href;
}

/** R1: about 110 m of precision unless the author asked for exact coordinates. */
function publicCoordinate(value: number, meta: ContentSpatialMeta): number {
  if (meta.geo_precision === "exact") return value;
  const factor = 10 ** GEO_PUBLIC_DECIMALS;
  return Math.round(value * factor) / factor;
}

/** Authored `toc` as a three-state value: undefined means "not authored". */
export function isContentTocEnabled(meta: {
  toc?: unknown;
}): boolean | undefined {
  return typeof meta.toc === "boolean" ? meta.toc : undefined;
}

function assertFiniteRange(
  value: unknown,
  field: "latitude" | "longitude",
  minimum: number,
  maximum: number,
): asserts value is number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < minimum ||
    value > maximum
  ) {
    throw new TypeError(
      `geo.${field} must be a finite number between ${minimum} and ${maximum}`,
    );
  }
}

export function assertValidContentGeo(meta: ContentSpatialMeta): void {
  // Location metadata is independent of the editorial form, and LOC-02=A
  // lets valid geo stand without a place name.
  if (meta.geo === undefined) return;
  if (
    meta.geo === null ||
    typeof meta.geo !== "object" ||
    Array.isArray(meta.geo)
  ) {
    throw new TypeError("geo must be an object");
  }
  const unsupportedKeys = Object.keys(meta.geo)
    .filter((key) => !["latitude", "longitude", "zoom"].includes(key))
    .sort();
  if (unsupportedKeys.length > 0) {
    throw new TypeError(
      `geo contains unsupported keys: ${unsupportedKeys.join(", ")}`,
    );
  }
  assertFiniteRange(meta.geo.latitude, "latitude", -90, 90);
  assertFiniteRange(meta.geo.longitude, "longitude", -180, 180);
  if (
    meta.geo.zoom !== undefined &&
    (!Number.isInteger(meta.geo.zoom) ||
      meta.geo.zoom < 0 ||
      meta.geo.zoom > 22)
  ) {
    throw new TypeError("geo.zoom must be an integer between 0 and 22");
  }
}

export function toValidLeafletGeo(meta: ContentSpatialMeta): LeafletGeo | null {
  assertValidContentGeo(meta);
  if (meta.geo === undefined || !isLocationPublic(meta)) return null;
  return {
    lat: publicCoordinate(meta.geo.latitude, meta),
    lng: publicCoordinate(meta.geo.longitude, meta),
    ...(meta.geo.zoom === undefined ? {} : { zoom: meta.geo.zoom }),
  };
}

export function buildContentLocationJsonLd(
  meta: ContentSpatialMeta,
): PlaceJsonLd | undefined {
  assertValidContentGeo(meta);
  const name = contentLocationName(meta);
  if ((name === undefined && meta.geo === undefined) || !isLocationPublic(meta))
    return undefined;
  const place: PlaceJsonLd = {
    "@type": "Place",
    ...(name === undefined ? {} : { name }),
  };
  if (meta.geo !== undefined) {
    place.geo = {
      "@type": "GeoCoordinates",
      latitude: publicCoordinate(meta.geo.latitude, meta),
      longitude: publicCoordinate(meta.geo.longitude, meta),
    };
  }
  return place;
}
