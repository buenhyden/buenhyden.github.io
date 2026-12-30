// @vitest-environment happy-dom
import React from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import TravelMaps from "@/components/TravelMaps";

afterEach(cleanup);

describe("TravelMaps", () => {
  it("renders nothing when there are no waypoints", () => {
    const { container } = render(
      <TravelMaps waypoints={[]} title="여정 경로" />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("orders waypoints by stop order and links each stop to OpenStreetMap via RouteMap", () => {
    render(
      <TravelMaps
        title="여정 경로: 부산 산책"
        waypoints={[
          {
            order: 2,
            name: "해운대",
            lat: 35.1587,
            lng: 129.1604,
            note: "오후 바닷바람",
          },
          {
            order: 1,
            name: "부산역",
            lat: 35.1152,
            lng: 129.0422,
            note: "아침 출발",
          },
        ]}
      />,
    );

    const region = screen.getByRole("region", { name: "여정 경로: 부산 산책" });
    expect(
      within(region).getByRole("heading", {
        level: 2,
        name: "여정 경로: 부산 산책",
      }),
    ).toBeTruthy();

    const text = region.textContent ?? "";
    expect(text.indexOf("부산역")).toBeGreaterThan(-1);
    expect(text.indexOf("부산역")).toBeLessThan(text.indexOf("해운대"));
    expect(text).toContain("아침 출발");
    expect(text).toContain("오후 바닷바람");
    expect(text).toContain("35.115, 129.042");

    const links = within(region).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      "https://www.openstreetmap.org/?mlat=35.1152&mlon=129.0422#map=14/35.1152/129.0422",
      "https://www.openstreetmap.org/?mlat=35.1587&mlon=129.1604#map=14/35.1587/129.1604",
    ]);
  });
});
