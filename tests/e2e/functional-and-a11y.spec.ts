import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Functional Flows, Static Feeds & WCAG AA Accessibility", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("supports search modal, Korean particle query, theme sync, JSON-LD, anti-harvesting About, legacy project redirect, skills, privacy, and 404", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const failedFontRequests: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("response", (res) => {
      if (
        (res.url().includes("maruburi.css") ||
          res.url().includes("hangeul_static/webfont/MaruBuri/")) &&
        res.status() >= 400
      ) {
        failedFontRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    // 1. Ctrl+K search modal accessible searchbox + Korean particle stripping query
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    const modal = page.getByRole("dialog");
    const modalSearchbox = modal.getByRole("searchbox");
    await expect(modalSearchbox).toBeVisible();
    await modalSearchbox.fill("아키텍처를");
    await expect(modal.locator("button[data-cmd-idx]").first()).toBeVisible();
    await modal.getByRole("button", { name: "검색 닫기" }).click();
    await expect(modal).toBeHidden();

    // 1b. Daylight/Midnight theme toggle syncs data-theme, meta color-scheme, and PortalWindowCarousel
    const initialTheme = await page.evaluate(
      () => document.documentElement.getAttribute("data-theme") || "light",
    );
    const themeButton = page.getByRole("button", { name: /조명 테마 전환/ });
    await themeButton.click();
    const toggledTheme = initialTheme === "dark" ? "light" : "dark";
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      toggledTheme,
    );
    const carouselPictures = page.locator(
      '[aria-roledescription="carousel"] a[data-category="daily"] picture',
    );
    await expect(carouselPictures).toHaveCount(2);
    const expectedActiveIdx = toggledTheme === "dark" ? 1 : 0;
    await expect(carouselPictures.nth(expectedActiveIdx)).toHaveClass(
      /opacity-100/,
    );
    const colorSchemeAfterToggle = await page.evaluate(() => ({
      count: document.querySelectorAll('meta[name="color-scheme"]').length,
      content: document
        .querySelector('meta[name="color-scheme"]')
        ?.getAttribute("content"),
    }));
    expect(colorSchemeAfterToggle.count).toBe(1);
    expect(colorSchemeAfterToggle.content).toBe(toggledTheme);
    // Toggle back so subsequent assertions see clean default state
    await themeButton.click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-theme",
      initialTheme,
    );

    // 2. Entry reader JSON-LD (BlogPosting & BreadcrumbList)
    await page.goto(
      "/ko/entries/mcp-architecture-host-client-server/?from=tech",
      { waitUntil: "networkidle" },
    );
    const jsonLdTypes = await page.evaluate(() =>
      Array.from(
        document.querySelectorAll('script[type="application/ld+json"]'),
      ).map((el) => {
        const parsed = JSON.parse(el.textContent || "{}");
        return parsed["@type"];
      }),
    );
    expect(jsonLdTypes).toContain("BlogPosting");
    expect(jsonLdTypes).toContain("BreadcrumbList");

    // 3. About anti-harvesting check (zero raw mailto:)
    await page.goto("/ko/pages/about/", { waitUntil: "networkidle" });
    expect(await page.locator('a[href^="mailto:"]').count()).toBe(0);

    // 4. Experiences track separation page
    await page.goto("/ko/pages/about/experiences/", {
      waitUntil: "networkidle",
    });
    await expect(page.locator("h1").first()).toBeVisible();

    // 5. Legacy project static redirect (`project-13` -> `hy-home-learned`)
    await page.goto("/ko/pages/about-projects/project-13/", {
      waitUntil: "networkidle",
    });
    await expect(page).toHaveURL(/\/ko\/pages\/projects\/hy-home-learned\/$/);

    // 6. Skills detail page & English privacy
    await page.goto("/ko/pages/skills/ai/", { waitUntil: "networkidle" });
    await expect(page.locator("h1").first()).toBeVisible();

    await page.goto("/en/privacy/", { waitUntil: "networkidle" });
    await expect(page.locator("h1").first()).toBeVisible();

    // 7. Static 404 surface
    const res404 = await page.goto("/this-page-does-not-exist-404/", {
      waitUntil: "networkidle",
    });
    expect(res404?.status()).toBe(404);
    await expect(page.locator("h1").first()).toBeVisible();

    expect(failedFontRequests).toEqual([]);
    expect(
      consoleErrors.filter((msg) => !msg.includes("404 (Not Found)")),
    ).toEqual([]);
  });

  test("serves pure static SEO feeds, sitemap, robots.txt, and KO/EN search indexes over HTTP 200", async ({
    request,
  }) => {
    for (const urlPath of [
      "/robots.txt",
      "/sitemap.xml",
      "/rss.ko.xml",
      "/rss.en.xml",
      "/feed.xml",
      "/search-index.ko.json",
      "/search-index.en.json",
    ]) {
      const res = await request.get(urlPath);
      expect(res.status(), `Expected 200 for ${urlPath}`).toBe(200);
      expect((await res.text()).length).toBeGreaterThan(20);
    }
  });

  for (const route of [
    "/",
    "/ko/archive/",
    "/ko/entries/mcp-architecture-host-client-server/",
    "/ko/pages/about/",
  ]) {
    test(`meets WCAG 2.1 A/AA (zero critical or consumer-owned serious axe violations) on ${route}`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: "networkidle" });
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      // Upstream vendored `@buenhyden/design-system` components currently carry tracked
      // `label-content-name-mismatch` (nav/footer/carousel aria-labels) and `color-contrast`
      // (`text-accent` on `bg-accent-soft` 4.15:1) findings; fail immediately on any critical
      // violation or any other serious WCAG 2.1 A/AA violation.
      const upstreamTrackedSerious = new Set([
        "label-content-name-mismatch",
        "color-contrast",
      ]);
      const blocking = results.violations.filter(
        (v) =>
          v.impact === "critical" ||
          (v.impact === "serious" && !upstreamTrackedSerious.has(v.id)),
      );
      expect(
        blocking,
        blocking
          .map((v) => `${v.id} (${v.impact}): ${v.help} [${v.nodes.length}]`)
          .join("\n"),
      ).toEqual([]);
    });
  }
});
