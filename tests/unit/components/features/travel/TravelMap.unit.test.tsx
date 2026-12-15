import MapClientWrapper from "@/components/features/travel/MapClientWrapper";
import TravelMap from "@/components/features/travel/TravelMap";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));
vi.mock("next/dynamic", async () => {
  const { default: ActualTravelMap } =
    await import("@/components/features/travel/TravelMap");
  return { default: () => ActualTravelMap };
});

const geo = { lat: 0, lng: 0, zoom: 0 };
const markerLabel = "서울 & <b>Harbor</b>";

async function expectRealMarker(container: HTMLElement) {
  const marker = await waitFor(() => {
    const icon = container.querySelector<HTMLElement>(".leaflet-marker-icon");
    expect(icon).not.toBeNull();
    return icon!;
  });
  expect(marker).toHaveAccessibleName(markerLabel);
  expect(marker).toHaveAttribute("role", "button");
  expect(marker).toHaveAttribute("aria-label", markerLabel);
  expect(marker.tagName).toBe("DIV");
  expect(container.querySelector('img[src*="unpkg.com"]')).toBeNull();
  expect(marker).toHaveAttribute("title", markerLabel);
  expect(container.querySelector("b")).toBeNull();
  expect(
    container.querySelector(".leaflet-control-attribution"),
  ).toHaveTextContent("OpenStreetMap");
  return marker;
}

describe("real Leaflet marker name", () => {
  it("explains a failed background without removing the keyboard marker or attribution", async () => {
    const { container, unmount } = render(
      <TravelMap geo={geo} title="Article context" markerLabel={markerLabel} />,
    );
    try {
      await expectRealMarker(container);
      const tile = await waitFor(() => {
        const image =
          container.querySelector<HTMLImageElement>(".leaflet-tile");
        expect(image).not.toBeNull();
        return image!;
      });
      fireEvent.error(tile);
      expect(container.querySelector('[role="status"]')).toHaveTextContent(
        "Map background unavailable",
      );
      await expectRealMarker(container);
    } finally {
      unmount();
    }
  });

  it("uses authored label independently of the popup article title", async () => {
    const { container, unmount } = render(
      <TravelMap geo={geo} title="Article context" markerLabel={markerLabel} />,
    );
    try {
      const marker = await expectRealMarker(container);
      fireEvent.click(marker);
      expect(
        container.querySelector(".leaflet-popup-content"),
      ).toHaveTextContent("Article context");
      expect(
        container.querySelector(".leaflet-popup-content"),
      ).not.toHaveTextContent(markerLabel);
    } finally {
      unmount();
    }
  });

  it("keeps the label when the article title is empty", async () => {
    const { container, unmount } = render(
      <TravelMap geo={geo} title="" markerLabel={markerLabel} />,
    );
    try {
      await expectRealMarker(container);
    } finally {
      unmount();
    }
  });

  it("forwards the required label through the actual client wrapper", async () => {
    const { container, unmount } = render(
      <MapClientWrapper
        geo={geo}
        title="Article context"
        markerLabel={markerLabel}
      />,
    );
    try {
      const marker = await expectRealMarker(container);
      fireEvent.click(marker);
      expect(
        container.querySelector(".leaflet-popup-content"),
      ).toHaveTextContent("Article context");
    } finally {
      unmount();
    }
  });
});
