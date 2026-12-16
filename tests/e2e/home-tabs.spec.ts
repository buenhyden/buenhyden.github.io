import { expect, test, type Page } from "../fixtures/local-static";

async function readHomeLeadMetrics(page: Page) {
  return page.evaluate(() => {
    const lead = document.querySelector<HTMLElement>(
      "[data-home-featured-essay]",
    );
    const title = lead?.querySelector<HTMLElement>("h1");
    const thumbnail = lead?.querySelector<HTMLElement>(
      "[data-home-featured-image]",
    );
    const regions = [
      "[data-home-masthead]",
      "[data-home-editor-note]",
      "[data-home-featured-essay]",
      "[data-home-reading-paths]",
      "[data-home-now]",
    ].map((selector) => document.querySelector(selector));
    // The plate is deliberately optional: the approved editorial cover is
    // text-only unless the pinned document carries authored documentary media.
    // Requiring it here made this test fail on a correctly-rendered Home.
    if (!lead || !title || regions.some((region) => !region)) {
      throw new Error("Home editorial lead is incomplete.");
    }
    const imageBox = thumbnail?.getBoundingClientRect();
    const titleBox = title.getBoundingClientRect();
    return {
      hasPlate: Boolean(thumbnail),
      leadImageCount: lead.querySelectorAll("img").length,
      imageWidth: imageBox?.width ?? 0,
      imageHeight: imageBox?.height ?? 0,
      titleBeforeThumbnail: thumbnail
        ? Boolean(
            title.compareDocumentPosition(thumbnail) &
            Node.DOCUMENT_POSITION_FOLLOWING,
          )
        : null,
      titleFontSize: Number.parseFloat(getComputedStyle(title).fontSize),
      titleWidth: titleBox.width,
      horizontalOverflow:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
      semanticOrder: regions.every(
        (region, index) =>
          index === 0 ||
          Boolean(
            regions[index - 1]!.compareDocumentPosition(region!) &
            Node.DOCUMENT_POSITION_FOLLOWING,
          ),
      ),
    };
  });
}

test.describe("Home reading path rail", () => {
  test("routes each primary reading mode without a global taxonomy band", async ({
    page,
  }) => {
    await page.goto("/");

    const readingPaths = page.getByRole("navigation", { name: "읽는 방식" });
    await expect(readingPaths).toBeVisible();

    const postsLink = readingPaths.getByRole("link", {
      name: /기술 노트/i,
    });
    const blogLink = readingPaths.getByRole("link", {
      name: /에세이와 기록/i,
    });
    const tilLink = readingPaths.getByRole("link", { name: /^TIL/i });

    await expect(postsLink).toBeVisible();
    await expect(blogLink).toBeVisible();
    await expect(tilLink).toBeVisible();

    await expect(postsLink).toHaveAttribute("href", "/posts/");
    await expect(blogLink).toHaveAttribute("href", "/blog/");
    await expect(tilLink).toHaveAttribute("href", "/til/");
    await expect(page.getByRole("region", { name: "주제 탐색" })).toHaveCount(
      0,
    );
  });

  test("keeps the localized representative subordinate across audited viewports and themes", async ({
    page,
  }, testInfo) => {
    const cases = [
      { route: "/", language: "ko", width: 1440, theme: "light", size: 192 },
      { route: "/", language: "ko", width: 390, theme: "dark", size: 96 },
      { route: "/", language: "ko", width: 320, theme: "light", size: 88 },
      { route: "/en/", language: "en", width: 1440, theme: "dark", size: 192 },
      { route: "/en/", language: "en", width: 390, theme: "light", size: 96 },
      { route: "/en/", language: "en", width: 320, theme: "dark", size: 88 },
    ] as const;

    for (const current of cases) {
      await page.setViewportSize({ width: current.width, height: 1000 });
      await page.goto(current.route, { waitUntil: "domcontentloaded" });
      await page.evaluate((theme) => {
        document.documentElement.classList.toggle("dark", theme === "dark");
      }, current.theme);

      const metrics = await readHomeLeadMetrics(page);
      expect(
        await page.locator("[data-home-featured-essay]").getAttribute("lang"),
      ).toBe(current.language);
      // A pinned lead takes the cover-title role; without one the authored
      // editor note is the cover at page-title size (DESIGN Home).
      const editorNoteCover =
        (await page
          .locator("[data-home-featured-essay]")
          .getAttribute("data-home-editor-note-cover")) !== null;
      if (editorNoteCover)
        expect(metrics.titleFontSize).toBeGreaterThanOrEqual(32);
      else expect(metrics.titleFontSize).toBeGreaterThan(32);
      expect(metrics.semanticOrder).toBe(true);
      expect(metrics.horizontalOverflow).toBe(false);

      if (metrics.hasPlate) {
        // Subordinate to the title: it sits after it, is narrower than it, and
        // holds the home-lead size ladder exactly.
        expect(metrics.imageWidth).toBeCloseTo(current.size, 0);
        expect(metrics.imageHeight).toBeCloseTo(current.size, 0);
        expect(metrics.titleBeforeThumbnail).toBe(true);
        expect(metrics.titleWidth).toBeGreaterThan(metrics.imageWidth);
      } else {
        // The other admissible state is genuinely text-only. Asserted rather
        // than skipped so an image appearing outside the plate still fails.
        expect(
          metrics.leadImageCount,
          `${current.route} @${current.width}`,
        ).toBe(0);
      }

      await page.screenshot({
        path: testInfo.outputPath(
          `home-${current.language}-${current.width}-${current.theme}.png`,
        ),
        fullPage: false,
      });
    }
  });
});
