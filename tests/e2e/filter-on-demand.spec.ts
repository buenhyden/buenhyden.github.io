import { expect, test } from "../fixtures/local-static";
import AxeBuilder from "@axe-core/playwright";

const VIEWPORTS = [
  { width: 1440, height: 960 },
  { width: 1024, height: 900 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
] as const;

test.describe("Taxonomy editorial index navigation", () => {
  for (const viewport of VIEWPORTS) {
    test(`scope and sort remain native links at ${viewport.width}px`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.goto("/tags/?scope=posts&sort=name");
      await page.waitForLoadState("networkidle");

      const index = page.locator('[data-taxonomy-index="tags"]');
      await expect(index).toBeVisible();
      await expect(page.getByText(/용어|Terms/).first()).toBeVisible();
      await expect(page.locator("main aside")).toHaveCount(0);
      await expect(page.locator("[role='tablist']")).toHaveCount(0);

      const scopeNavigation = page.getByRole("navigation", {
        name: /분류 범위 선택|Taxonomy section scope/i,
      });
      const sortNavigation = page.getByRole("navigation", {
        name: /정렬 방식 선택|Taxonomy sort order/i,
      });
      await expect(
        scopeNavigation.getByRole("link", { name: /기술 노트|Posts/i }),
      ).toHaveAttribute("aria-current", "page");

      const countLink = sortNavigation.getByRole("link", {
        name: /개수순|Count/i,
      });
      await expect(countLink).toBeVisible();
      const target = await countLink.boundingBox();
      expect(target?.width).toBeGreaterThanOrEqual(44);
      expect(target?.height).toBeGreaterThanOrEqual(44);
      await countLink.focus();
      await expect(countLink).toBeFocused();
      const focusRing = await countLink.evaluate(
        (element) => getComputedStyle(element).boxShadow,
      );
      expect(focusRing).not.toBe("none");
      await countLink.press("Enter");

      await expect(page).toHaveURL(/\/tags\/\?scope=posts&sort=count$/);
      await expect(
        page
          .getByRole("navigation", {
            name: /정렬 방식 선택|Taxonomy sort order/i,
          })
          .getByRole("link", { name: /개수순|Count/i }),
      ).toHaveAttribute("aria-current", "page");

      const metrics = await page.evaluate(() => {
        const doc = document.documentElement;
        return {
          width: doc.clientWidth,
          scrollWidth: doc.scrollWidth,
        };
      });
      expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.width + 1);
    });
  }

  test("Categories, Tags, and Series keep distinct KO and EN identities", async ({
    page,
  }) => {
    const routes = [
      ["/categories/", "categories", "주제"],
      ["/tags/", "tags", "용어"],
      ["/series/", "series", "이어 읽기"],
      ["/en/categories/", "categories", "Subjects"],
      ["/en/tags/", "tags", "Terms"],
      ["/en/series/", "series", "Series"],
    ] as const;

    for (const [route, identity, label] of routes) {
      await page.goto(route);
      await expect(
        page.locator(`[data-taxonomy-index="${identity}"]`),
      ).toBeVisible();
      await expect(
        page.getByText(label, { exact: true }).first(),
      ).toBeVisible();
      await expect(page.locator('[role="tablist"]')).toHaveCount(0);
    }
  });

  test("taxonomy navigation remains symmetric in light and dark at audited edges", async ({
    page,
  }) => {
    for (const width of [1440, 390]) {
      for (const theme of ["light", "dark"] as const) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("/categories/");
        await page.evaluate((value) => {
          document.documentElement.classList.toggle("dark", value === "dark");
        }, theme);

        await expect(
          page.locator('[data-taxonomy-index="categories"]'),
        ).toBeVisible();
        await expect(
          page.getByRole("navigation", { name: "분류 범위 선택" }),
        ).toBeVisible();
        const metrics = await page.evaluate(() => ({
          clientWidth: document.documentElement.clientWidth,
          scrollWidth: document.documentElement.scrollWidth,
        }));
        expect(metrics.scrollWidth).toBeLessThanOrEqual(
          metrics.clientWidth + 1,
        );
      }
    }
  });

  test("empty scope preserves URL state and offers a full-index reset", async ({
    page,
  }) => {
    await page.goto("/en/tags/?scope=til");
    await expect(page).toHaveURL(/\/en\/tags\/\?scope=til$/);
    const emptyState = page.locator('[data-recovery-state="empty"]');
    await expect(emptyState).toBeVisible();
    const reset = emptyState.getByRole("link", {
      name: "View all tags",
    });
    await expect(reset).toHaveAttribute("href", "/en/tags/");
    const target = await reset.boundingBox();
    expect(target?.height).toBeGreaterThanOrEqual(44);
  });

  test("no surface carries the retired 14 Pillars label", async ({ page }) => {
    for (const route of [
      "/posts/",
      "/categories/",
      "/tags/?scope=blog",
      "/series/?scope=til",
      "/en/categories/",
    ]) {
      await page.goto(route);
      await expect(page.locator("main")).not.toContainText("14 Pillars");
    }
  });

  test("taxonomy surfaces keep ordered headings and readable theme contrast", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const route of [
      "/categories/",
      "/tags/",
      "/series/",
      "/categories/coding-test/",
      "/tags/algorithm/",
      "/series/greedy-algorithms-heuristics/",
      "/en/tags/algorithm/",
      "/en/series/greedy-algorithms-heuristics/",
    ]) {
      for (const theme of ["light", "dark"] as const) {
        await page.goto(route);
        await page.evaluate((value) => {
          window.localStorage.setItem("theme", value);
        }, theme);
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.waitForTimeout(350);

        const results = await new AxeBuilder({ page })
          .withRules(["heading-order", "color-contrast"])
          .analyze();

        expect(
          results.violations,
          `${route} ${theme}: ${results.violations
            .map((violation) => violation.id)
            .join(", ")}`,
        ).toEqual([]);
      }
    }
  });

  test("series detail remains a localized ordered sequence without card chrome", async ({
    page,
  }) => {
    const response = await page.request.get("/taxonomy-index.json");
    expect(response.ok()).toBe(true);
    const catalogue = (await response.json()) as {
      localized: Record<"ko" | "en", { series: Array<{ slug: string }> }>;
    };
    for (const language of ["ko", "en"] as const) {
      const prefix = language === "ko" ? "" : "/en";
      const series = catalogue.localized[language].series;
      expect(Array.isArray(series)).toBe(true);
      if (series.length === 0) {
        const retired = await page.goto(
          `${prefix}/series/greedy-algorithms-heuristics/`,
        );
        expect(retired?.status()).toBe(404);
        await page.goto(`${prefix}/series/`);
        const index = page.locator('[data-taxonomy-index="series"]');
        await expect(index).toBeVisible();
        const empty = index.locator('[data-recovery-state="empty"]');
        await expect(empty).toBeVisible();
        await expect(empty.getByRole("link")).toHaveAttribute(
          "href",
          `${prefix}/search/`,
        );
        await expect(
          page.locator('[data-surface="series-detail"]'),
        ).toHaveCount(0);
        continue;
      }
      const status = language === "ko" ? "발행" : "Published";
      await page.goto(`${prefix}/series/${series[0].slug}/`);

      const surface = page.locator('[data-surface="series-detail"]');
      await expect(surface).toBeVisible();
      await expect(surface).toHaveAttribute("data-language", language);
      await expect(
        surface.locator("[data-series-position]").first(),
      ).toHaveText("01");
      await expect(
        surface.getByText(status, { exact: true }).first(),
      ).toBeVisible();
      await expect(surface.locator("aside")).toHaveCount(0);
      await expect(surface.locator(".notebook-chip")).toHaveCount(0);
      await expect(surface.locator("[data-search-result]")).toHaveCount(0);
    }
  });
});
