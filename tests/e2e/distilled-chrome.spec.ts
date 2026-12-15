import type { Page } from "@playwright/test";
import { expect, test } from "../fixtures/local-static";

// The reader under test is the first Korean entry the selected export
// publishes; a profile that publishes none (production) skips explicitly.
async function technicalReader(page: Page) {
  const response = await page.request.get("/search-index.json");
  expect(response.ok()).toBe(true);
  const documents = (await response.json()) as Array<{
    lang: string;
    urlPath: string;
  }>;
  const entry = documents.find(
    (document) =>
      document.lang === "ko" && document.urlPath.startsWith("/posts/entries/"),
  );
  test.skip(!entry, "The selected export publishes no Korean entry");
  return entry!.urlPath;
}

test("keeps reader orientation and metadata flat at desktop and phone widths", async ({
  page,
}, testInfo) => {
  const reader = await technicalReader(page);
  for (const state of [
    { width: 320, height: 844, scheme: "dark", name: "reader-320-dark" },
    {
      width: 1440,
      height: 1024,
      scheme: "light",
      name: "reader-1440-light",
    },
  ] as const) {
    await page.emulateMedia({ colorScheme: state.scheme });
    await page.setViewportSize({ width: state.width, height: state.height });
    await page.goto(reader, { waitUntil: "domcontentloaded" });
    await page.evaluate(async () => document.fonts.ready);

    const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(breadcrumb).toBeVisible();
    await expect(breadcrumb).not.toHaveClass(/rounded|bg-card/);
    await expect(
      page.getByText("분 읽기", { exact: false }).first(),
    ).toBeVisible();
    await expect(page.getByText("분류", { exact: true }).first()).toBeVisible();

    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
      ),
    ).toBe(false);

    await page.screenshot({
      path: testInfo.outputPath(`${state.name}.png`),
      fullPage: false,
    });
  }
});

test("keeps sequence and pagination controls as ruled text rails", async ({
  page,
}, testInfo) => {
  const reader = await technicalReader(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto(reader, { waitUntil: "domcontentloaded" });

  // No current manuscript declares series membership; the rail is checked
  // only when the selected reader actually renders it.
  const series = page.getByRole("region", { name: "시리즈 탐색" });
  if ((await series.count()) > 0) {
    await series.scrollIntoViewIfNeeded();
    await expect(series.locator(".notebook-chip")).toHaveCount(0);
    await expect(series.locator(".family-shell")).toHaveCount(0);
    await series.screenshot({
      path: testInfo.outputPath("series-navigation-320-light.png"),
    });
  } else {
    testInfo.annotations.push({
      type: "not-run",
      description: "series rail: no selected manuscript has series membership",
    });
  }

  await page.setViewportSize({ width: 1440, height: 1024 });
  await page.goto("/posts/", { waitUntil: "domcontentloaded" });
  const pagination = page.locator('[data-pagination-style="quiet"]');
  await pagination.scrollIntoViewIfNeeded();
  await expect(pagination).toBeVisible();
  await expect(pagination.locator(".notebook-chip")).toHaveCount(0);
  await expect(pagination.locator(".family-shell")).toHaveCount(0);
  await pagination.screenshot({
    path: testInfo.outputPath("pagination-1440-light.png"),
  });
});
