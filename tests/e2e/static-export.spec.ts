import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-375", width: 375, height: 812 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`Static Export Smoke @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test(`renders landing, archive, entry reader, and profile routes with zero horizontal overflow`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      page.on("pageerror", (err) => consoleErrors.push(err.message));

      // 1. Root Korean Landing (`/`)
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
      // Verify zero user-scrollable horizontal overflow (accounting for clipped parallax scale overscan)
      const rootCanScrollX = await page.evaluate(() => {
        window.scrollTo(80, 0);
        const x = window.scrollX;
        window.scrollTo(0, 0);
        return x;
      });
      expect(
        rootCanScrollX,
        `Horizontal scroll overflow on / at ${vp.name}`,
      ).toBe(0);

      // Verify renewed landing P0/P1 invariants: single <main>, webfont links,
      // color-scheme meta, zero scroll cue, single-line CTA, 6 Topic Portal cards
      // (12 light/dark images) without mobile clipping, and 3-plane parallax
      const landingChecks = await page.evaluate(() => {
        const mainCount = document.querySelectorAll("main").length;
        const hasMaruBuri = Boolean(
          document.querySelector('link[href*="maruburi.css"]'),
        );
        const hasPretendard = Boolean(
          document.querySelector('link[href*="pretendard"]'),
        );
        const colorSchemeMetas = document.querySelectorAll(
          'meta[name="color-scheme"]',
        );
        const colorSchemeMetaCount = colorSchemeMetas.length;
        const colorScheme = colorSchemeMetas[0]?.getAttribute("content");
        const scrollCueCount = document.querySelectorAll(
          ".nb-hero-scroll-cue",
        ).length;
        const cta = document.querySelector<HTMLElement>(
          'main a[href="/ko/archive/"]',
        );
        const ctaHeight = cta ? cta.getBoundingClientRect().height : 0;
        const portalImgCount = document.querySelectorAll(
          'a[href^="/ko/archive/?topic="] img',
        ).length;
        const portalTrack = document.querySelector<HTMLElement>(
          '[aria-roledescription="carousel"] .nb-no-scrollbar',
        );
        const firstPortalCard = document.querySelector<HTMLElement>(
          '[aria-roledescription="carousel"] a[data-category]',
        );
        const portalCardFitsTrack =
          portalTrack && firstPortalCard
            ? firstPortalCard.getBoundingClientRect().width <=
              portalTrack.getBoundingClientRect().width + 1
            : false;
        const planes = [
          ".nb-hero-plane-0",
          ".nb-hero-plane-1",
          ".nb-hero-plane-2",
        ].map((sel) => Boolean(document.querySelector(sel)));
        return {
          mainCount,
          hasMaruBuri,
          hasPretendard,
          colorSchemeMetaCount,
          colorScheme,
          scrollCueCount,
          ctaHeight,
          portalImgCount,
          portalCardFitsTrack,
          planes,
        };
      });
      expect(landingChecks.mainCount).toBe(1);
      expect(landingChecks.hasMaruBuri).toBe(true);
      expect(landingChecks.hasPretendard).toBe(true);
      expect(landingChecks.colorSchemeMetaCount).toBe(1);
      expect(landingChecks.colorScheme).toBe("light dark");
      expect(landingChecks.scrollCueCount).toBe(0);
      expect(landingChecks.ctaHeight).toBeGreaterThan(0);
      expect(landingChecks.ctaHeight).toBeLessThanOrEqual(52);
      expect(landingChecks.portalImgCount).toBe(12);
      expect(landingChecks.portalCardFitsTrack).toBe(true);
      expect(landingChecks.planes).toEqual([true, true, true]);

      // Scroll through page so content-visibility:auto & lazy images materialize, then verify
      // zero broken eager or in-viewport active-theme images on landing
      await page.evaluate(async () => {
        const step = Math.max(300, window.innerHeight);
        for (let y = 0; y <= document.body.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 150));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForLoadState("networkidle");
      const brokenHomeImages = await page.evaluate(() =>
        Array.from(document.querySelectorAll("img"))
          .filter((img) => {
            if (img.offsetParent === null) return false;
            const pic = img.closest("picture");
            const picOpacity = pic
              ? parseFloat(getComputedStyle(pic).opacity)
              : 1;
            const imgOpacity = parseFloat(getComputedStyle(img).opacity);
            if (picOpacity === 0 || imgOpacity === 0) return false;
            const rect = img.getBoundingClientRect();
            const isOffscreen =
              rect.right <= 0 ||
              rect.left >= window.innerWidth ||
              rect.bottom <= 0 ||
              rect.top >= window.innerHeight;
            if (img.loading === "lazy" && isOffscreen) return false;
            return !img.complete || img.naturalWidth === 0;
          })
          .map((img) => img.getAttribute("src")),
      );
      expect(brokenHomeImages).toEqual([]);

      // Verify search modal opens via Ctrl+K with an accessible searchbox
      await page.keyboard.press("Control+k");
      const modalSearchbox = page.getByRole("dialog").getByRole("searchbox");
      await expect(modalSearchbox).toBeVisible();
      await page.keyboard.press("Escape");

      // 2. Archive Hub (`/ko/archive/`) + URL-synced facet filter
      await page.goto("/ko/archive/?topic=tech", { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
      const archiveCanScrollX = await page.evaluate(() => {
        window.scrollTo(80, 0);
        const x = window.scrollX;
        window.scrollTo(0, 0);
        return x;
      });
      expect(
        archiveCanScrollX,
        `Horizontal scroll overflow on /ko/archive/ at ${vp.name}`,
      ).toBe(0);

      // 3. Entry Reader (`/ko/entries/mcp-architecture-host-client-server/`)
      await page.goto(
        "/ko/entries/mcp-architecture-host-client-server/?from=tech",
        {
          waitUntil: "networkidle",
        },
      );
      await expect(page.locator("article h1").first()).toBeVisible();
      const readerCanScrollX = await page.evaluate(() => {
        window.scrollTo(80, 0);
        const x = window.scrollX;
        window.scrollTo(0, 0);
        return x;
      });
      expect(
        readerCanScrollX,
        `Horizontal scroll overflow on entry reader at ${vp.name}`,
      ).toBe(0);

      // Verify JSON-LD BlogPosting & BreadcrumbList exist and parse cleanly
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

      // 4. About page anti-harvesting email check
      await page.goto("/ko/pages/about/", { waitUntil: "networkidle" });
      const initialMailtoCount = await page
        .locator('a[href^="mailto:"]')
        .count();
      expect(initialMailtoCount).toBe(0);

      // 5. Experiences track separation page
      await page.goto("/ko/pages/about/experiences/", {
        waitUntil: "networkidle",
      });
      await expect(page.locator("h1").first()).toBeVisible();

      // 6. Legacy project static redirect (`/ko/pages/about-projects/project-13/` -> `hy-home-learned`)
      await page.goto("/ko/pages/about-projects/project-13/", {
        waitUntil: "networkidle",
      });
      await expect(page).toHaveURL(/\/ko\/pages\/projects\/hy-home-learned\/$/);

      // 7. Skills detail page with backlinks
      await page.goto("/ko/pages/skills/ai/", { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();

      // 8. English locale & Privacy
      await page.goto("/en/privacy/", { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();

      // 9. Static 404 page
      const res404 = await page.goto("/this-page-does-not-exist-404/", {
        waitUntil: "networkidle",
      });
      expect(res404?.status()).toBe(404);
      await expect(page.locator("h1").first()).toBeVisible();

      expect(consoleErrors).toEqual([]);
    });
  });
}

test("serves pure static SEO feeds, sitemap, robots.txt, and partitioned KO/EN search indexes", async ({
  request,
}) => {
  for (const path of [
    "/robots.txt",
    "/sitemap.xml",
    "/rss.ko.xml",
    "/rss.en.xml",
    "/feed.xml",
    "/search-index.ko.json",
    "/search-index.en.json",
  ]) {
    const res = await request.get(path);
    expect(res.status(), `Expected 200 for ${path}`).toBe(200);
    const body = await res.text();
    expect(body.length).toBeGreaterThan(20);
  }

  const koIndex = await (await request.get("/search-index.ko.json")).json();
  const enIndex = await (await request.get("/search-index.en.json")).json();
  expect(koIndex.locale).toBe("ko");
  expect(enIndex.locale).toBe("en");
  expect(
    koIndex.documents.every((d: { locale: string }) => d.locale === "ko"),
  ).toBe(true);
  expect(
    enIndex.documents.every((d: { locale: string }) => d.locale === "en"),
  ).toBe(true);
});
