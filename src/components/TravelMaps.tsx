"use client";

import React from "react";
import { RouteMap } from "@buenhyden/design-system/domains/place";
import type { TravelWaypoint } from "@/lib/content-loader";

export interface TravelMapsProps {
  waypoints: readonly TravelWaypoint[];
  title: string;
}

/**
 * Lazy-loaded route map adapter (`next/dynamic({ ssr: false })` only when `waypoints` exist).
 * Delegates schematic rendering, accessible text listing, and OSM deep links to
 * `@buenhyden/design-system/domains/place`'s `<RouteMap />`.
 */
export default function TravelMaps({ waypoints, title }: TravelMapsProps) {
  if (waypoints.length === 0) return null;

  const stops = [...waypoints]
    .sort((a, b) => a.order - b.order)
    .map((pt) => ({
      id: `waypoint-${pt.order}`,
      name: pt.name,
      lat: pt.lat,
      lng: pt.lng,
      meta: `${pt.lat.toFixed(3)}, ${pt.lng.toFixed(3)}`,
      description: pt.note,
      href: `https://www.openstreetmap.org/?mlat=${pt.lat}&mlon=${pt.lng}#map=14/${pt.lat}/${pt.lng}`,
    }));

  return (
    <RouteMap
      title={title}
      stops={stops}
      kind="route"
      as="h2"
      className="my-8"
    />
  );
}
