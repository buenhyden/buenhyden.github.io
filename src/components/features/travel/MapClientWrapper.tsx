"use client";

import dynamic from "next/dynamic";

const TravelMap = dynamic(() => import("./TravelMap"), { ssr: false });

interface MapClientWrapperProps {
  geo: { lat: number; lng: number; zoom?: number };
  title: string;
  markerLabel: string;
}

export default function MapClientWrapper({
  geo,
  title,
  markerLabel,
}: MapClientWrapperProps) {
  return <TravelMap geo={geo} title={title} markerLabel={markerLabel} />;
}
