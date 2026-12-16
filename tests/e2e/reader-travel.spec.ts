import { expect, test } from "../fixtures/local-static";
import { READER_ROUTES } from "../fixtures/reader-corpus.mjs";

const markerName = "Synthetic map fixture";
const articleTitle = "Reader fixture: a synthetic journey";
const syntheticTile =
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#efe9de"/><path d="M0 128H256M128 0V256" stroke="#6c6a64" stroke-width="8"/></svg>';

for (const route of [READER_ROUTES.travel, READER_ROUTES.travelEn]) {
  test(`synthetic travel map loads mocked tiles and supports keyboard exit for ${route}`, async ({
    page,
  }, testInfo) => {
    const tileRequests: string[] = [];
    await page.route("https://tile.openstreetmap.org/**", async (request) => {
      tileRequests.push(request.request().url());
      await request.fulfill({
        contentType: "image/svg+xml",
        body: syntheticTile,
      });
    });
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    const map = page.locator('[data-travel-map-slot="inline"]');
    await expect(map.locator(".leaflet-tile-loaded").first()).toBeVisible();
    expect(tileRequests.length).toBeGreaterThan(0);
    await expect(map.getByRole("status")).toHaveCount(0);
    const marker = map.getByRole("button", { name: markerName, exact: true });
    await expect(marker).toBeVisible();
    await marker.focus();
    await marker.press("Enter");
    await expect(map.locator(".leaflet-popup-content")).toHaveText(
      articleTitle,
    );
    await expect(map.locator(".leaflet-control-attribution")).toContainText(
      "OpenStreetMap",
    );
    await expect(
      map.locator(
        '.leaflet-control-attribution a[href="https://www.openstreetmap.org/copyright"]',
      ),
    ).toBeVisible();
    // A finite Tab sequence must leave the interactive map and reach its server-rendered provider link.
    const providerLink = map.locator("[data-travel-map-fallback] a");
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press("Tab");
      if (
        await providerLink.evaluate((link) => link === document.activeElement)
      )
        break;
    }
    await expect(providerLink).toBeFocused();
    await expect(page.getByText("웹 빌드 시 지도 렌더링 영역")).toHaveCount(0);
    const jsonLd = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(jsonLd.join("\n")).toContain('"contentLocation"');
    expect(jsonLd.join("\n")).toContain('"GeoCoordinates"');
    await testInfo.attach("synthetic-tile-success-not-live-provider.png", {
      body: await map.screenshot(),
      contentType: "image/png",
    });
  });
}

test.describe("travel location without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  for (const route of [READER_ROUTES.travel, READER_ROUTES.travelEn]) {
    test(`server location and provider link survive for ${route}`, async ({
      page,
    }) => {
      const response = await page.goto(route, {
        waitUntil: "domcontentloaded",
      });
      expect(response?.status()).toBe(200);
      const fallback = page.locator("[data-travel-map-fallback]");
      await expect(fallback).toContainText(markerName);
      await expect(fallback.getByRole("link")).toHaveAttribute(
        "href",
        "https://www.openstreetmap.org/?mlat=37.567&mlon=126.978#map=13/37.567/126.978",
      );
      await expect(page.locator(".leaflet-container")).toHaveCount(0);
      await expect(
        page.getByRole("heading", { name: articleTitle }),
      ).toBeVisible();
      await expect(page.locator(".notebook-prose p").first()).toBeVisible();
    });
  }
});

for (const route of [READER_ROUTES.travel, READER_ROUTES.travelEn]) {
  test(`travel reader explains blocked providers and preserves its location for ${route}`, async ({
    page,
  }, testInfo) => {
    // local-static aborts every external HTTP(S) request; no live provider is contacted.
    const pageErrors: string[] = [];
    const externalResponses: string[] = [];
    const externalRequests: string[] = [];
    const isExternal = (rawUrl: string) => {
      const url = new URL(rawUrl);
      return (
        ["http:", "https:"].includes(url.protocol) &&
        !["localhost", "127.0.0.1"].includes(url.hostname)
      );
    };
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("request", (request) => {
      if (isExternal(request.url())) externalRequests.push(request.url());
    });
    page.on("response", (response) => {
      if (isExternal(response.url())) externalResponses.push(response.url());
    });
    const response = await page.goto(route, { waitUntil: "domcontentloaded" });
    expect(response?.status()).toBe(200);
    const map = page.locator('[data-travel-map-slot="inline"]');
    await expect(map.getByRole("status")).toContainText(
      route.startsWith("/en/")
        ? "Map background unavailable"
        : "지도 배경을 불러올 수 없습니다",
    );
    const marker = map.getByRole("button", {
      name: "Synthetic map fixture",
      exact: true,
    });
    await marker.focus();
    await expect(marker).toBeFocused();
    await marker.press("Enter");
    await expect(map.locator(".leaflet-popup-content")).toHaveText(
      "Reader fixture: a synthetic journey",
    );
    await expect(map.locator(".leaflet-control-attribution")).toBeVisible();
    await expect(map.locator(".leaflet-control-attribution")).toContainText(
      "OpenStreetMap",
    );
    const fallback = map.locator("[data-travel-map-fallback]");
    await expect(fallback).toContainText("Synthetic map fixture");
    await expect(fallback.getByRole("link")).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "Reader fixture: a synthetic journey",
      }),
    ).toBeVisible();
    await expect(page.locator(".notebook-prose p").first()).toBeVisible();
    expect(
      externalRequests.some((url) =>
        url.startsWith("https://tile.openstreetmap.org/"),
      ),
    ).toBe(true);
    expect(externalRequests.some((url) => url.includes("unpkg.com"))).toBe(
      false,
    );
    expect(externalResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
    await testInfo.attach("travel-provider-failure.png", {
      body: await map.screenshot(),
      contentType: "image/png",
    });
    await testInfo.attach("provider-observations.json", {
      body: Buffer.from(
        JSON.stringify(
          { externalRequests, externalResponses, pageErrors },
          null,
          2,
        ),
      ),
      contentType: "application/json",
    });
  });
}

// LOC-01=B: a place name alone renders the name and a map-search link that the
// reader opens; nothing is geocoded, tiled or prefetched before the click.
for (const [route, prefix] of [
  [READER_ROUTES.place, "위치: "],
  [READER_ROUTES.placeEn, "Location: "],
] as const) {
  test(`location-only place makes no provider request before the click for ${route}`, async ({
    page,
  }) => {
    const providerRequests: string[] = [];
    page.on("request", (request) => {
      const { hostname } = new URL(request.url());
      if (/openstreetmap\.org$|nominatim/u.test(hostname))
        providerRequests.push(request.url());
    });
    const response = await page.goto(route, { waitUntil: "networkidle" });
    expect(response?.status()).toBe(200);
    const place = page.locator("[data-content-location]");
    await expect(place).toContainText(`${prefix}Synthetic Harbor & Market #2`);
    const link = place.locator("[data-location-search]");
    const url = new URL((await link.getAttribute("href")) ?? "");
    expect(url.origin + url.pathname).toBe(
      "https://www.openstreetmap.org/search",
    );
    expect([...url.searchParams.keys()]).toEqual(["query"]);
    expect(url.searchParams.get("query")).toBe("Synthetic Harbor & Market #2");
    expect(url.hash).toBe("");
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await expect(page.locator("[data-travel-map-slot]")).toHaveCount(0);
    await expect(page.locator(".leaflet-container")).toHaveCount(0);
    expect(providerRequests).toEqual([]);
  });
}

// LOC-02=A: coordinates alone map with a coordinate label and a nameless Place.
test("geo-only place maps without inventing a place name", async ({ page }) => {
  await page.route("https://tile.openstreetmap.org/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: syntheticTile,
    }),
  );
  const response = await page.goto(READER_ROUTES.coordinates, {
    waitUntil: "domcontentloaded",
  });
  expect(response?.status()).toBe(200);
  await expect(page.locator("[data-travel-map-fallback]")).toContainText(
    "위도·경도 35.18, 129.076",
  );
  await expect(page.locator(".leaflet-container")).toBeVisible();
  const places = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) =>
      nodes
        .map((node) => JSON.parse(node.textContent ?? "{}"))
        .map((data) => data.contentLocation)
        .filter(Boolean),
    );
  expect(places).toEqual([
    {
      "@type": "Place",
      geo: { "@type": "GeoCoordinates", latitude: 35.18, longitude: 129.076 },
    },
  ]);
});
