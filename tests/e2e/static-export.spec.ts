import { expect, test } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-375", width: 375, height: 812 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

for (const vp of VIEWPORTS) {
  test.describe(`Responsive Layout & Visual Invariants @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("renders landing, archive, and entry reader with zero overflow, valid parallax, and loaded images", async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      page.on("pageerror", (err) => consoleErrors.push(err.message));

      // 1. Root Korean Landing (`/`)
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();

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

      const landingChecks = await page.evaluate(async () => {
        await document.fonts.ready;
        const mainCount = document.querySelectorAll("main").length;
        const hasMaruBuri = Array.from(document.fonts).some((f) =>
          f.family.replace(/["']/g, "").includes("MaruBuri"),
        );
        const hasPretendard = Boolean(
          document.querySelector('link[href*="pretendard"]'),
        );
        const colorSchemeMetas = document.querySelectorAll(
          'meta[name="color-scheme"]',
        );
        const colorSchemeMetaCount = colorSchemeMetas.length;
        const colorScheme = colorSchemeMetas[0]?.getAttribute("content");
        const cta = document.querySelector<HTMLElement>(
          'main a[href="/ko/archive/"]',
        );
        const ctaHeight = cta ? cta.getBoundingClientRect().height : 0;
        const ctaFontSize = cta
          ? parseFloat(getComputedStyle(cta).fontSize)
          : 0;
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
          '.ds-plane[data-depth="0"]',
          '.ds-plane[data-depth="1"]',
          '.ds-plane[data-depth="2"]',
        ].map((sel) => Boolean(document.querySelector(sel)));
        return {
          mainCount,
          hasMaruBuri,
          hasPretendard,
          colorSchemeMetaCount,
          colorScheme,
          ctaHeight,
          ctaFontSize,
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
      expect(landingChecks.ctaHeight).toBeGreaterThan(0);
      expect(landingChecks.ctaHeight).toBeLessThanOrEqual(52);
      expect(landingChecks.ctaFontSize).toBeGreaterThanOrEqual(13);
      expect(landingChecks.portalImgCount).toBe(12);
      expect(landingChecks.portalCardFitsTrack).toBe(true);
      expect(landingChecks.planes).toEqual([true, true, true]);

      // The hero stage stays pinned while its track scrolls.
      await page.evaluate(() => window.scrollTo(0, 200));
      await expect
        .poll(() =>
          page.evaluate(() => [
            window.scrollY,
            Math.round(
              document.querySelector("[data-ds-stage]")!.getBoundingClientRect()
                .top,
            ),
          ]),
        )
        .toEqual([200, 0]);

      // Materialize lazy / content-visibility:auto images across scroll height
      await page.evaluate(async () => {
        const step = Math.max(300, window.innerHeight);
        for (let y = 0; y <= document.body.scrollHeight; y += step) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 120));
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

      // 2. Archive Hub (`/ko/archive/?topic=tech`)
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
        { waitUntil: "networkidle" },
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
      const readerColorSchemeCount = await page.evaluate(
        () => document.querySelectorAll('meta[name="color-scheme"]').length,
      );
      expect(readerColorSchemeCount).toBe(1);

      expect(consoleErrors).toEqual([]);
    });
  });
}
