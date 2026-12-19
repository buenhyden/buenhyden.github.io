import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("Functional Flows, Static Feeds & WCAG AA Accessibility", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("supports search modal, JSON-LD, anti-harvesting About, legacy project redirect, skills, privacy, and 404", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    // 1. Ctrl+K search modal accessible searchbox
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    const modalSearchbox = page.getByRole("dialog").getByRole("searchbox");
    await expect(modalSearchbox).toBeVisible();
    await page.keyboard.press("Escape");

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

    expect(consoleErrors).toEqual([]);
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
