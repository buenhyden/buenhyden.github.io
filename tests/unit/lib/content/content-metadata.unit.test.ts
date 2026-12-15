import { describe, expect, it } from "vitest";

import {
  assertValidContentGeo,
  buildContentLocationJsonLd,
  buildLocationSearchHref,
  CONTENT_KIND_KEYS,
  isContentTocEnabled,
  toValidLeafletGeo,
} from "../../../../src/lib/content/content-metadata";
import { CONTENT_KIND_CATALOGUE } from "../../../../src/lib/content/classification-catalogue";

describe("content metadata", () => {
  it("uses the canonical Task 1 content-kind key list", () => {
    expect(CONTENT_KIND_KEYS).toEqual(
      CONTENT_KIND_CATALOGUE.map(({ key }) => key),
    );
  });
  it("passes the authored toc boolean through and leaves absent or non-boolean values undefined", () => {
    expect(isContentTocEnabled({ toc: true })).toBe(true);
    expect(isContentTocEnabled({ toc: false })).toBe(false);
    expect(isContentTocEnabled({})).toBeUndefined();
    expect(isContentTocEnabled({ toc: "false" })).toBeUndefined();
  });

  it("adapts canonical geo to Leaflet and emits Schema.org Place", () => {
    const meta = {
      content_kind: "essay" as const,
      location: "Seoul, Korea",
      location_public: true,
      geo: { latitude: 37.5665, longitude: 126.978, zoom: 13 },
    };
    // R1: public coordinates round to 3 decimals by default.
    expect(toValidLeafletGeo(meta)).toEqual({
      lat: 37.567,
      lng: 126.978,
      zoom: 13,
    });
    expect(buildContentLocationJsonLd(meta)).toEqual({
      "@type": "Place",
      name: "Seoul, Korea",
      geo: {
        "@type": "GeoCoordinates",
        latitude: 37.567,
        longitude: 126.978,
      },
    });
  });

  it("R1: keeps exact coordinates only when geo_precision is exact", () => {
    const meta = {
      location: "Seoul, Korea",
      location_public: true,
      geo_precision: "exact",
      geo: { latitude: 37.566535, longitude: 126.9779692 },
    };
    expect(toValidLeafletGeo(meta)).toEqual({
      lat: 37.566535,
      lng: 126.9779692,
    });
    expect(buildContentLocationJsonLd(meta)?.geo).toEqual({
      "@type": "GeoCoordinates",
      latitude: 37.566535,
      longitude: 126.9779692,
    });
  });

  it("LOC: an authored false withholds both the place and the map", () => {
    const meta = {
      location: "Seoul, Korea",
      location_public: false,
      geo: { latitude: 37.5665, longitude: 126.978 },
    };
    expect(toValidLeafletGeo(meta)).toBeNull();
    expect(buildContentLocationJsonLd(meta)).toBeUndefined();
  });

  it("LOC: needs no location_public opt-in", () => {
    const meta = {
      location: "Seoul, Korea",
      geo: { latitude: 37.5665, longitude: 126.978 },
    };
    expect(toValidLeafletGeo(meta)).toEqual({ lat: 37.567, lng: 126.978 });
    expect(buildContentLocationJsonLd(meta)?.name).toBe("Seoul, Korea");
  });

  it.each(["true", "false", 1, null])(
    "LOC: rejects a non-boolean location_public %o instead of guessing",
    (location_public) => {
      expect(() =>
        buildContentLocationJsonLd({
          location: "Seoul, Korea",
          location_public,
        }),
      ).toThrow("location_public must be a boolean");
    },
  );

  it("LOC-02=A: geo alone maps and emits a Place without an invented name", () => {
    const meta = { geo: { latitude: 0, longitude: 0, zoom: 4 } };
    expect(toValidLeafletGeo(meta)).toEqual({ lat: 0, lng: 0, zoom: 4 });
    expect(buildContentLocationJsonLd(meta)).toEqual({
      "@type": "Place",
      geo: { "@type": "GeoCoordinates", latitude: 0, longitude: 0 },
    });
  });

  it("LOC-01=B: builds a map-search link without letting the name alter the URL", () => {
    const href = buildLocationSearchHref('Café & Bar #2 "x"/?q=1');
    const url = new URL(href);
    expect(url.origin + url.pathname).toBe(
      "https://www.openstreetmap.org/search",
    );
    expect(url.hash).toBe("");
    expect([...url.searchParams.keys()]).toEqual(["query"]);
    expect(url.searchParams.get("query")).toBe('Café & Bar #2 "x"/?q=1');
  });

  it("R1: still rejects invalid geo on a private location", () => {
    expect(() =>
      toValidLeafletGeo({
        location: "x",
        geo: { latitude: 91, longitude: 0 },
      }),
    ).toThrow("latitude");
  });

  it.each([
    [{ latitude: 91, longitude: 0 }, "latitude"],
    [{ latitude: 0, longitude: -181 }, "longitude"],
    [{ latitude: Number.NaN, longitude: 0 }, "latitude"],
    [{ latitude: 0, longitude: Number.POSITIVE_INFINITY }, "longitude"],
    [{ latitude: 0, longitude: 0, zoom: 2.5 }, "zoom"],
    [{ latitude: 0, longitude: 0, zoom: 23 }, "zoom"],
  ])("rejects invalid canonical geo %o", (geo, field) => {
    expect(() =>
      assertValidContentGeo({
        content_kind: "essay",
        location: "x",
        geo,
      }),
    ).toThrow(field);
  });

  it.each([[0], [null], ["37.5,126.9"], [[37.5, 126.9]]])(
    "rejects non-object geo %o as a type error",
    (geo) => {
      expect(() =>
        assertValidContentGeo({
          content_kind: "essay",
          location: "x",
          geo,
        } as unknown as Parameters<typeof assertValidContentGeo>[0]),
      ).toThrow(new TypeError("geo must be an object"));
    },
  );

  it("rejects extra canonical geo keys", () => {
    expect(() =>
      assertValidContentGeo({
        content_kind: "essay",
        location: "Seoul, Korea",
        geo: {
          latitude: 37.5665,
          longitude: 126.978,
          lat: 37.5665,
        },
      } as Parameters<typeof assertValidContentGeo>[0]),
    ).toThrow("geo contains unsupported keys: lat");
  });

  it.each([
    { latitude: -90, longitude: -180, zoom: 0 },
    { latitude: 90, longitude: 180, zoom: 22 },
  ])("accepts inclusive canonical geo boundaries %o", (geo) => {
    expect(() =>
      assertValidContentGeo({
        content_kind: "essay",
        location: "Boundary",
        geo,
      }),
    ).not.toThrow();
  });

  it("FORM-GEO-03: keeps location-only metadata as Place without inventing coordinates", () => {
    const meta = {
      content_kind: "essay" as const,
      location: "Seoul, Korea",
      location_public: true,
    };
    expect(toValidLeafletGeo(meta)).toBeNull();
    expect(buildContentLocationJsonLd(meta)).toEqual({
      "@type": "Place",
      name: "Seoul, Korea",
    });
  });

  it.each([
    "essay",
    "review",
    "note",
    "reference",
    "report",
    "tutorial",
  ] as const)(
    "FORM-GEO-01/02: accepts valid geo on %s without a travel kind",
    (content_kind) => {
      const meta = {
        content_kind,
        location: "Null Island",
        location_public: true,
        geo: { latitude: 0, longitude: 0, zoom: 0 },
      };
      expect(toValidLeafletGeo(meta)).toEqual({ lat: 0, lng: 0, zoom: 0 });
      expect(buildContentLocationJsonLd(meta)).toEqual({
        "@type": "Place",
        name: "Null Island",
        geo: { "@type": "GeoCoordinates", latitude: 0, longitude: 0 },
      });
    },
  );

  it("FORM-GEO-04: rejects string coordinates and accepts geo without a place name", () => {
    expect(() =>
      assertValidContentGeo({
        content_kind: "note",
        location: "x",
        geo: { latitude: "37.5", longitude: 0 },
      } as unknown as Parameters<typeof assertValidContentGeo>[0]),
    ).toThrow("latitude");
    expect(() =>
      assertValidContentGeo({
        content_kind: "essay",
        geo: { latitude: 37.5665, longitude: 126.978 },
      }),
    ).not.toThrow();
  });

  it("omits spatial JSON-LD for non-spatial content", () => {
    expect(
      buildContentLocationJsonLd({
        content_kind: "note",
      }),
    ).toBeUndefined();
    expect(
      toValidLeafletGeo({
        content_kind: "essay",
        location: "Seoul, Korea",
      }),
    ).toBeNull();
  });
});
