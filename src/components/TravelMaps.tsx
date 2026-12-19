"use client";

import React, { useMemo, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import type { LocaleCode, TravelWaypoint } from "@/lib/content-loader";

export interface TravelMapsProps {
  waypoints: readonly TravelWaypoint[];
  locale: LocaleCode;
  title?: string;
}

/**
 * Lazy-loaded client Travel Map (`next/dynamic({ ssr: false })` only when `waypoints` exist).
 * Projects real lat/lng waypoints onto a crisp interactive SVG map with external OSM deep links
 * so it remains lightweight, zero-CLS, and resilient even when WebGL is unavailable.
 */
export default function TravelMaps({
  waypoints,
  locale,
  title,
}: TravelMapsProps) {
  const [selectedOrder, setSelectedOrder] = useState<number>(
    waypoints[0]?.order ?? 1,
  );

  const projected = useMemo(() => {
    if (waypoints.length === 0) return [];
    const lats = waypoints.map((w) => w.lat);
    const lngs = waypoints.map((w) => w.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latSpan = Math.max(maxLat - minLat, 0.01);
    const lngSpan = Math.max(maxLng - minLng, 0.01);

    return waypoints.map((w) => ({
      ...w,
      x: 48 + ((w.lng - minLng) / lngSpan) * 544,
      y: 232 - ((w.lat - minLat) / latSpan) * 184,
    }));
  }, [waypoints]);

  if (waypoints.length === 0) return null;
  const active =
    projected.find((w) => w.order === selectedOrder) ?? projected[0];
  const polylinePoints = projected.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <section
      aria-label={
        title || (locale === "en" ? "Journey Waypoints Map" : "여정 경로 지도")
      }
      className="my-8 rounded-2xl border border-rim bg-canvas-subtle/50 p-5 sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs font-medium text-category">
          <Navigation className="h-3.5 w-3.5" />
          <span>
            {locale === "en"
              ? `Route Map · ${waypoints.length} Waypoints`
              : `여정 경로 지도 · ${waypoints.length}개 지점`}
          </span>
        </div>
        {active && (
          <a
            href={`https://www.openstreetmap.org/?mlat=${active.lat}&mlon=${active.lng}#map=14/${active.lat}/${active.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono text-xs text-category underline underline-offset-4"
          >
            {active.lat.toFixed(3)}, {active.lng.toFixed(3)} ↗
          </a>
        )}
      </div>

      <div className="overflow-hidden rounded-xl border border-rim bg-surface">
        <svg
          viewBox="0 0 640 280"
          role="img"
          aria-label={locale === "en" ? "Travel route plot" : "여행 경로 플롯"}
          className="h-56 w-full"
        >
          <polyline
            fill="none"
            stroke="var(--nb-category-accent)"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            points={polylinePoints}
          />
          {projected.map((pt) => {
            const isSelected = pt.order === active?.order;
            return (
              <g
                key={pt.order}
                transform={`translate(${pt.x}, ${pt.y})`}
                className="cursor-pointer"
                onClick={() => setSelectedOrder(pt.order)}
              >
                <circle
                  r={isSelected ? 12 : 9}
                  fill={
                    isSelected
                      ? "var(--nb-category-accent)"
                      : "var(--nb-surface)"
                  }
                  stroke="var(--nb-category-accent)"
                  strokeWidth="2"
                />
                <text
                  textAnchor="middle"
                  dy="0.35em"
                  fontSize="10"
                  fill={isSelected ? "#FFFFFF" : "var(--nb-ink)"}
                  fontFamily="var(--font-mono)"
                >
                  {pt.order}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {projected.map((pt) => {
          const isSelected = pt.order === active?.order;
          return (
            <button
              key={pt.order}
              type="button"
              onClick={() => setSelectedOrder(pt.order)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                isSelected
                  ? "border-category bg-category-soft font-semibold text-ink"
                  : "border-rim bg-surface text-ink-secondary hover:text-ink"
              }`}
            >
              <MapPin className="h-3 w-3 text-category" />
              <span>
                {String(pt.order).padStart(2, "0")}. {pt.name}
              </span>
            </button>
          );
        })}
      </div>

      {active?.note && (
        <p className="mt-3 text-xs leading-relaxed text-ink-secondary">
          {active.note}
        </p>
      )}
    </section>
  );
}
