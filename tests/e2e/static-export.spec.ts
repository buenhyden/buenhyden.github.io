import { expect, test, type Page } from "@playwright/test";

const VIEWPORTS = [
  { name: "mobile-375", width: 375, height: 812 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

const canScrollX = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo(80, 0);
    const scrolled = window.scrollX !== 0;
    window.scrollTo(0, 0);
    return scrolled;
  });

for (const vp of VIEWPORTS) {
  test.describe(`Responsive Layout & Visual Invariants @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    let pageErrors: string[];
    test.beforeEach(({ page }) => {
      pageErrors = [];
      page.on("pageerror", (err) => pageErrors.push(err.message));
    });
    test.afterEach(() => expect(pageErrors).toEqual([]));

    test("the landing page has no overflow and the expected layout", async ({
      page,
    }) => {
      await page.goto("/", { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();

      expect(await canScrollX(page)).toBe(false);

      const landingChecks = await page.evaluate(async () => {
        await document.fonts.ready;
        const mainCount = document.querySelectorAll("main").length;
        const hasMaruBuri = Array.from(document.fonts).some((f) =>
          f.family.replace(/["']/g, "").includes("MaruBuri"),
        );
        // The browser drops the sheet when the file does not fit its hash.
        const hasPretendard = Boolean(
          document.querySelector<HTMLLinkElement>(
            'link[rel="stylesheet"][href*="pretendard"][integrity]',
          )?.sheet,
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
        const headings = Array.from(
          document.querySelectorAll("main h2"),
          (h2) => h2.textContent,
        );
        const width = (selector: string) =>
          document.querySelector(selector)?.getBoundingClientRect().width ?? 0;
        const topicCardOverflow =
          width('[aria-roledescription="캐러셀"] a[data-category]') -
          width('[aria-roledescription="캐러셀"] .nb-no-scrollbar');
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
          headings,
          topicCardOverflow,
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
      // The topics come first once three of them have entries, and a card fits its track.
      const hasTopics = landingChecks.headings[0] === "주제별 서재";
      expect(landingChecks.headings.slice(hasTopics ? 1 : 0)).toEqual([
        "대표 글",
        "연재 시리즈",
        "골라 읽는 기록",
        "대표 프로젝트 4선",
      ]);
      expect(landingChecks.topicCardOverflow).toBeLessThanOrEqual(1);
      expect(landingChecks.planes).toEqual([true, true, true]);
    });

    test("the landing hero stays pinned while its track scrolls", async ({
      page,
    }) => {
      await page.goto("/", { waitUntil: "networkidle" });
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
    });

    test("the landing images all load", async ({ page }) => {
      await page.goto("/", { waitUntil: "networkidle" });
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
    });

    test("the archive has no horizontal overflow", async ({ page }) => {
      await page.goto("/ko/archive/?topic=tech", { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
      expect(await canScrollX(page)).toBe(false);
    });

    test("the entry reader has no overflow and one color-scheme tag", async ({
      page,
    }) => {
      await page.goto(
        "/ko/entries/mcp-architecture-host-client-server/?from=tech",
        { waitUntil: "networkidle" },
      );
      await expect(page.locator("article h1").first()).toBeVisible();
      expect(await canScrollX(page)).toBe(false);
      const readerColorSchemeCount = await page.evaluate(
        () => document.querySelectorAll('meta[name="color-scheme"]').length,
      );
      expect(readerColorSchemeCount).toBe(1);
    });
  });
}
