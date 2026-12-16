"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useTheme } from "next-themes";
import { useEffect, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";

const locationIcon = L.divIcon({
  className: "travel-map-marker",
  html: '<span aria-hidden="true">●</span>',
  iconSize: [44, 44],
  iconAnchor: [22, 22],
});

interface GeoData {
  lat: number;
  lng: number;
  zoom?: number;
}

interface TravelMapProps {
  geo: GeoData;
  title: string;
  markerLabel: string;
}

export default function TravelMap({ geo, title, markerLabel }: TravelMapProps) {
  const { lat, lng, zoom = 13 } = geo;
  const { resolvedTheme } = useTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map>(null);
  const [mounted, setMounted] = useState(false);
  const [isKo, setIsKo] = useState(false);
  const [tilesUnavailable, setTilesUnavailable] = useState(false);

  useEffect(() => {
    setIsKo(
      containerRef.current?.closest("[lang]")?.getAttribute("lang") === "ko",
    );
    setMounted(true);
  }, []);

  useEffect(() => {
    if (tilesUnavailable) mapRef.current?.invalidateSize();
  }, [tilesUnavailable]);

  if (!mounted)
    return (
      <div ref={containerRef} className="py-4 text-sm text-muted-foreground">
        {markerLabel}
      </div>
    );

  const isDark = resolvedTheme === "dark";

  return (
    <div ref={containerRef} className="overflow-hidden border border-border">
      {tilesUnavailable ? (
        <p
          role="status"
          className="border-b border-border bg-surface px-4 py-3 text-sm text-foreground"
        >
          {isKo
            ? "지도 배경을 불러올 수 없습니다. 아래 위치와 OpenStreetMap 링크를 이용할 수 있습니다."
            : "Map background unavailable. The location and OpenStreetMap link remain available below."}
        </p>
      ) : null}
      <div className={tilesUnavailable ? "h-56" : "h-[400px]"}>
        <MapContainer
          ref={mapRef}
          center={[lat, lng]}
          zoom={zoom}
          scrollWheelZoom={false}
          className="h-full w-full z-0"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            eventHandlers={{ tileerror: () => setTilesUnavailable(true) }}
            className={isDark ? "dark-map-tiles" : ""}
          />
          <Marker
            position={[lat, lng]}
            icon={locationIcon}
            title={markerLabel}
            keyboard
            eventHandlers={{
              add: (event) => {
                (event.target as L.Marker)
                  .getElement()
                  ?.setAttribute("aria-label", markerLabel);
              },
            }}
          >
            <Popup>
              <div className="font-semibold">{title}</div>
            </Popup>
          </Marker>
        </MapContainer>
      </div>

      <style jsx global>{`
        .dark-map-tiles {
          filter: brightness(0.6) invert(1) contrast(1.2) hue-rotate(180deg)
            saturate(0.5) brightness(0.8) !important;
        }
        .travel-map-marker {
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid rgb(var(--background));
          border-radius: 50%;
          background: rgb(var(--primary-strong));
          color: rgb(var(--primary-foreground));
          font-size: 20px;
        }
        .travel-map-marker:focus-visible {
          outline: 3px solid rgb(var(--ring));
          outline-offset: 3px;
        }
        .leaflet-container {
          background: rgb(var(--background));
          font-family: inherit;
        }
        .leaflet-popup-content-wrapper {
          background: rgb(var(--card));
          color: rgb(var(--foreground));
          border-radius: 12px;
          border: 1px solid rgb(var(--border) / 0.3);
        }
        .leaflet-popup-tip {
          background: rgb(var(--card));
        }
      `}</style>
    </div>
  );
}
