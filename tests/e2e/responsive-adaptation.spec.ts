import { READER_ROUTES, READER_TITLES } from "../fixtures/reader-corpus.mjs";
import { expect, test } from "../fixtures/local-static";

const VIEWPORTS = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 900 },
  { width: 1440, height: 1000 },
] as const;

const PAGE_FAMILIES = [
  { name: "home", route: "/", surface: "home" },
  { name: "technical index", route: "/posts/", surface: "posts-index" },
  { name: "essay index", route: "/blog/", surface: "blog-index" },
  { name: "TIL index", route: "/til/", surface: "til-index" },
  {
    name: "technical reader",
    route: READER_ROUTES.technical,
    surface: "article",
  },
  {
    name: "essay reader",
    route: READER_ROUTES.essay,
    surface: "article",
  },
  {
    name: "TIL reader",
    route: READER_ROUTES.til,
    surface: "article",
  },
  { name: "categories", route: "/categories/", surface: "taxonomy" },
  { name: "tags", route: "/tags/", surface: "taxonomy" },
  { name: "series", route: "/series/", surface: "taxonomy" },
  {
    // The checked dictionary has no registered series members. Its former
    // detail URL must keep a usable recovery surface at every viewport.
    name: "unpublished series detail",
    route: "/series/greedy-algorithms-heuristics/",
    surface: "recovery",
  },
  { name: "search", route: "/search/", surface: "search" },
  { name: "About", route: "/about/", surface: "about" },
  {
    name: "About detail",
    route: "/about/projects/",
    surface: "about-projects",
  },
  { name: "404", route: "/404.html", surface: "recovery" },
] as const;

test.describe("contract viewport adaptation", () => {
  test("technical source resolves canonically and retires its former locator", async ({
    page,
    request,
  }) => {
    const response = await page.goto(READER_ROUTES.technical, {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1")).toHaveText(READER_TITLES.technical);
    const oldResponse = await request.get(READER_ROUTES.formerTechnical, {
      maxRedirects: 0,
    });
    expect(oldResponse.status()).toBe(404);
    expect(oldResponse.headers().location).toBeUndefined();
  });
  test("every page family keeps the shell, primary content, and input model intact", async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);

      for (const family of PAGE_FAMILIES) {
        await page.goto(family.route, { waitUntil: "domcontentloaded" });
        await page.evaluate(() => window.scrollTo(0, 0));

        const header = page.locator('[data-site-header="editorial"]');
        const surface = page.locator(`[data-surface="${family.surface}"]`);
        await expect(
          header,
          `${family.name} header at ${viewport.width}px`,
        ).toBeVisible();
        await expect(
          surface,
          `${family.name} surface at ${viewport.width}px`,
        ).toBeVisible();
        await expect(header).toHaveCSS("position", "sticky");

        const measurements = await page.evaluate(() => {
          const main = document.querySelector("main#main-content");
          const heading = main?.querySelector("h1");
          const mainBox = main?.getBoundingClientRect();
          const headingBox = heading?.getBoundingClientRect();
          return {
            viewportWidth: document.documentElement.clientWidth,
            documentWidth: document.documentElement.scrollWidth,
            mainLeft: mainBox?.left ?? 0,
            mainRight: mainBox?.right ?? 0,
            headingLeft: headingBox?.left ?? 0,
            headingRight: headingBox?.right ?? 0,
          };
        });
        expect(measurements.documentWidth).toBeLessThanOrEqual(
          measurements.viewportWidth,
        );
        expect(measurements.mainLeft).toBeGreaterThanOrEqual(0);
        expect(measurements.mainRight).toBeLessThanOrEqual(
          measurements.viewportWidth,
        );
        expect(measurements.headingLeft).toBeGreaterThanOrEqual(0);
        expect(measurements.headingRight).toBeLessThanOrEqual(
          measurements.viewportWidth,
        );

        const primaryNavigation = header.getByRole("navigation", {
          name: /주요 탐색|Primary navigation/,
        });
        const mobileMenu = header.getByRole("button", {
          name: /사이트 메뉴 열기|Open site menu/,
        });
        if (viewport.width >= 1024) {
          await expect(primaryNavigation).toBeVisible();
          await expect(mobileMenu).toBeHidden();
        } else {
          await expect(primaryNavigation).toBeHidden();
          await expect(mobileMenu).toBeVisible();
        }

        const canScroll = await page.evaluate(
          () =>
            document.documentElement.scrollHeight > window.innerHeight + 200,
        );
        if (canScroll) {
          await page.evaluate(() => window.scrollTo(0, 480));
          await expect
            .poll(async () => (await header.boundingBox())?.y ?? -1)
            .toBe(0);
          await page.evaluate(() => window.scrollTo(0, 0));
        }
      }
    }
  });

  test("page-family column changes happen only at their useful breakpoints", async ({
    page,
  }) => {
    // Twenty navigations (5 viewports x 4 pages) measured 29.6s locally,
    // right at the 30s default, so the test timed out on slower runs.
    test.slow();
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);

      await page.goto("/", { waitUntil: "domcontentloaded" });
      const homeColumns = await page
        .locator('[data-surface="home"] > section')
        .evaluate(
          (node) =>
            getComputedStyle(node).gridTemplateColumns.split(" ").length,
        );
      expect(homeColumns).toBe(viewport.width === 1440 ? 3 : 1);

      await page.goto("/posts/", { waitUntil: "domcontentloaded" });
      const indexColumns = await page
        .locator("[data-documentation-layout]")
        .evaluate(
          (node) =>
            getComputedStyle(node).gridTemplateColumns.split(" ").length,
        );
      expect(indexColumns).toBe(viewport.width >= 1024 ? 2 : 1);

      const readerResponse = await page.goto(READER_ROUTES.technical, {
        waitUntil: "domcontentloaded",
      });
      expect(readerResponse?.status()).toBe(200);
      await expect(page.locator("main h1")).toHaveText(READER_TITLES.technical);
      const readerColumns = await page
        .locator("[data-documentation-layout]")
        .evaluate(
          (node) =>
            getComputedStyle(node).gridTemplateColumns.split(" ").length,
        );
      expect(readerColumns).toBe(
        viewport.width === 1440 ? 3 : viewport.width === 1024 ? 2 : 1,
      );

      await page.goto("/about/", { waitUntil: "domcontentloaded" });
      const aboutColumns = await page
        .locator('[data-about-surface="profile-hero"]')
        .evaluate(
          (node) =>
            getComputedStyle(node).gridTemplateColumns.split(" ").length,
        );
      expect(aboutColumns).toBe(viewport.width >= 1024 ? 2 : 1);
    }
  });

  test("mobile reader recovery links retain a full touch target", async ({
    page,
  }) => {
    for (const width of [390, 768]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(READER_ROUTES.essay, {
        waitUntil: "domcontentloaded",
      });

      const allWriting = page.getByRole("link", { name: "전체 →" });
      await expect(allWriting).toBeVisible();
      const box = await allWriting.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.width).toBeGreaterThanOrEqual(44);
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("short landscape viewports keep the search page fully operable", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(
      page.locator("[data-global-tools] [role='group']").first(),
    ).toBeAttached({ timeout: 30_000 });
    const searchTrigger = page
      .locator("[data-global-tools]")
      .locator("[data-search-trigger]");
    await searchTrigger.click();
    await page.waitForURL(/\/search\/$/);

    // The overlay used to have to fit inside 375px of height. The page scrolls
    // instead, so what matters is that the box is reachable without one.
    const input = page.getByRole("searchbox");
    await expect(input).toBeVisible();
    await expect(input).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("status")).toBeAttached();
  });

  for (const width of [320, 390, 768, 1024, 1440]) {
    test(`no page-level horizontal overflow at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ["/", "/posts/", "/blog/", "/til/", "/search/"]) {
        await page.goto(route);
        const overflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        );
        expect(overflow, `${route} at ${width}px`).toBe(false);
      }
    });
  }
});
