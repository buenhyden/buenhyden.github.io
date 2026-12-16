import { expect, test } from "../fixtures/local-static";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "../fixtures/local-static";

function releaseBlockingViolations(
  violations: Array<{ impact?: string | null }>,
) {
  return violations.filter(
    (violation) =>
      violation.impact === "critical" || violation.impact === "serious",
  );
}

const skipLink = 'a[href="#main-content"]';

async function prepareSkipLink(
  page: Page,
  route: string,
  locale: "ko" | "en",
  theme: "light" | "dark",
  width: number,
) {
  await page.setViewportSize({ width, height: 900 });
  await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
  await page.addInitScript((storedTheme) => {
    localStorage.setItem("theme", storedTheme);
  }, theme);
  await page.goto(route, { waitUntil: "domcontentloaded" });
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.locator("html")).toHaveClass(
    new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`),
  );
  await page.evaluate(async () => document.fonts.ready);

  const link = page.locator(skipLink);
  await expect(link).toHaveCount(1);
  await expect(link).toHaveAttribute("href", "#main-content");
  await expect(link).toHaveText(
    locale === "en" ? "Skip to content" : "콘텐츠로 바로가기",
  );
  await expect
    .poll(async () => link.boundingBox())
    .toMatchObject({
      width: expect.any(Number),
      height: expect.any(Number),
    });
  const hiddenBox = await link.boundingBox();
  expect(hiddenBox?.width).toBeLessThanOrEqual(1);
  expect(hiddenBox?.height).toBeLessThanOrEqual(1);

  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await expect(link).toBeVisible();
  await expect
    .poll(async () => {
      const box = await link.boundingBox();
      return (
        !!box &&
        box.width > 1 &&
        box.height > 1 &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= width &&
        box.y + box.height <= 900
      );
    })
    .toBe(true);
  return link;
}

async function expectSkipLinkContrast(page: Page) {
  const results = await new AxeBuilder({ page })
    .include(skipLink)
    .withRules(["color-contrast"])
    .analyze();
  expect(
    results.violations.filter((rule) => rule.id === "color-contrast"),
  ).toHaveLength(0);
  expect(
    results.incomplete.filter((rule) => rule.id === "color-contrast"),
  ).toHaveLength(0);
  const evaluated = results.passes.find((rule) => rule.id === "color-contrast");
  expect(
    evaluated?.nodes.length,
    "focused link must receive an evaluated contrast pass",
  ).toBeGreaterThan(0);

  const ratio = await page.locator(skipLink).evaluate((node) => {
    const style = getComputedStyle(node);
    const luminance = (color: string) => {
      const channels = color
        .match(/[\d.]+/g)
        ?.slice(0, 3)
        .map(Number);
      if (!channels || channels.length !== 3)
        throw new Error(`Unresolved color: ${color}`);
      const linear = channels.map((value) => {
        const normalized = value / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      });
      return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
    };
    const foreground = luminance(style.color);
    const background = luminance(style.backgroundColor);
    return (
      (Math.max(foreground, background) + 0.05) /
      (Math.min(foreground, background) + 0.05)
    );
  });
  expect(
    ratio,
    "focused normal text contrast must meet WCAG 1.4.3 (4.5:1)",
  ).toBeGreaterThanOrEqual(4.5);
}

async function expectSkipLinkBypass(page: Page) {
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  await page.keyboard.press("Tab");
  await expect
    .poll(async () =>
      page
        .locator("main#main-content")
        .evaluate(
          (main) =>
            document.activeElement !== main &&
            main.contains(document.activeElement),
        ),
    )
    .toBe(true);
}

for (const locale of ["ko", "en"] as const) {
  for (const theme of ["light", "dark"] as const) {
    for (const width of [390, 1440]) {
      test(`skip link preserves keyboard bypass and contrast ${locale} ${theme} ${width}`, async ({
        page,
      }, testInfo) => {
        await prepareSkipLink(
          page,
          locale === "ko" ? "/" : "/en/",
          locale,
          theme,
          width,
        );
        await testInfo.attach("focused-skip-link", {
          body: await page.screenshot(),
          contentType: "image/png",
        });
        await expectSkipLinkContrast(page);
        await expectSkipLinkBypass(page);
      });
    }
  }
}

test("skip link contrast oracle rejects the old pair", async ({ page }) => {
  const link = await prepareSkipLink(page, "/", "ko", "light", 390);
  await expect(
    page.locator("[data-global-tools] [role='group']").first(),
  ).toBeAttached();
  const previousStyle = await link.getAttribute("style");
  try {
    await link.evaluate((node) => {
      const element = node as HTMLElement;
      element.style.setProperty("transition", "none", "important");
      element.style.setProperty("color", "white", "important");
      element.style.setProperty("background-color", "#2997ff", "important");
      element.style.setProperty("background-image", "none", "important");
    });
    await expect(link).toHaveCSS("color", "rgb(255, 255, 255)");
    await expect(link).toHaveCSS("background-color", "rgb(41, 151, 255)");
    const actual = await link.evaluate((node) => {
      const style = getComputedStyle(node);
      const luminance = (color: string) => {
        const rgb = color
          .match(/[\d.]+/g)
          ?.slice(0, 3)
          .map(Number);
        if (!rgb || rgb.length !== 3) throw new Error("Unresolved color");
        const linear = rgb.map((value) => {
          const normalized = value / 255;
          return normalized <= 0.04045
            ? normalized / 12.92
            : ((normalized + 0.055) / 1.055) ** 2.4;
        });
        return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
      };
      const foreground = luminance(style.color);
      const background = luminance(style.backgroundColor);
      return {
        foreground: style.color,
        background: style.backgroundColor,
        ratio:
          (Math.max(foreground, background) + 0.05) /
          (Math.min(foreground, background) + 0.05),
      };
    });
    expect(actual.foreground).toBe("rgb(255, 255, 255)");
    expect(actual.background).toBe("rgb(41, 151, 255)");
    expect(actual.ratio).toBeLessThan(4.5);
    const results = await new AxeBuilder({ page })
      .include(skipLink)
      .withRules(["color-contrast"])
      .analyze();
    const violations = results.violations.filter(
      (rule) => rule.id === "color-contrast",
    );
    expect(violations).toHaveLength(1);
    expect(violations[0].nodes.length).toBeGreaterThan(0);
    expect(JSON.stringify(violations[0].nodes)).toContain("4.5:1");
  } finally {
    await link.evaluate((node, style) => {
      if (style === null) node.removeAttribute("style");
      else node.setAttribute("style", style);
    }, previousStyle);
  }
});

for (const locale of ["ko", "en"] as const) {
  test(`skip link remains operable in forced colors ${locale}`, async ({
    page,
  }, testInfo) => {
    await page.emulateMedia({ forcedColors: "active" });
    const link = await prepareSkipLink(
      page,
      locale === "ko" ? "/" : "/en/",
      locale,
      "light",
      390,
    );
    await expect
      .poll(async () =>
        link.evaluate((node) => {
          const style = getComputedStyle(node);
          return {
            outline: style.outlineStyle,
            width: Number.parseFloat(style.outlineWidth),
            distinct: style.color !== style.backgroundColor,
          };
        }),
      )
      .toEqual({ outline: "solid", width: 2, distinct: true });
    await testInfo.attach("forced-colors-skip-link", {
      body: await page.screenshot(),
      contentType: "image/png",
    });
    await expectSkipLinkBypass(page);
  });
}

for (const { route, locale } of [
  { route: "/about/", locale: "ko" },
  { route: "/en/about/", locale: "en" },
  { route: "/404.html", locale: "ko" },
] as const) {
  test(`skip link works on reader and recovery routes ${route}`, async ({
    page,
  }) => {
    // The route must exist; a missing one would silently test the 404 shell.
    expect((await page.request.get(route)).status()).toBe(200);
    await prepareSkipLink(page, route, locale, "light", 390);
    await expectSkipLinkContrast(page);
    await expectSkipLinkBypass(page);
  });
}

test.describe("Accessibility smoke", () => {
  test("global mobile menu unlocks the page after a desktop resize", async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/");
    const main = page.locator("#main-content");
    const trigger = page.getByRole("button", {
      name: /Open site menu|사이트 메뉴 열기/i,
    });
    const previousOverflow = await page
      .locator("body")
      .evaluate((node) => node.style.overflow);
    await trigger.click();
    await expect(main).toHaveAttribute("inert", "");
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect
      .poll(() => main.evaluate((node) => node.hasAttribute("inert")))
      .toBe(false);
    await expect(main).not.toHaveAttribute("aria-hidden", "true");
    await expect
      .poll(() => page.locator("body").evaluate((node) => node.style.overflow))
      .toBe(previousOverflow);
    await page.setViewportSize({ width: 390, height: 900 });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await testInfo.attach("mobile-menu-after-resize", {
      body: await page.screenshot(),
      contentType: "image/png",
    });
  });

  test("global mobile menu unlocks the destination after locale navigation", async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/");
    await page
      .getByRole("button", { name: /Open site menu|사이트 메뉴 열기/i })
      .click();
    await expect(page.locator("#main-content")).toHaveAttribute("inert", "");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "en", exact: true })
      .click();
    await expect(page).toHaveURL(/\/en\/$/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect
      .poll(() =>
        page
          .locator("#main-content")
          .evaluate((node) => node.hasAttribute("inert")),
      )
      .toBe(false);
    await expect(page.locator("#main-content")).not.toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect
      .poll(() => page.locator("body").evaluate((node) => node.style.overflow))
      .not.toBe("hidden");
    await testInfo.attach("mobile-menu-after-locale-navigation", {
      body: await page.screenshot(),
      contentType: "image/png",
    });
  });

  test("home page has no release-blocking a11y violations", async ({
    page,
  }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(releaseBlockingViolations(results.violations)).toHaveLength(0);
  });

  test("keyboard navigation reaches all main nav items", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.locator(
        "[data-global-tools] [role='radiogroup'][aria-label='테마']",
      ),
    ).toBeAttached();
    const menu = page.getByRole("button", {
      name: /Open site menu|사이트 메뉴 열기/i,
    });
    const isMobile = await menu.isVisible();
    if (isMobile) {
      await menu.focus();
      await page.keyboard.press("Enter");
      await expect(page.getByRole("dialog")).toBeVisible();
    }
    const navLinks = isMobile
      ? page.getByRole("dialog").locator("nav a")
      : page.locator("header nav a").filter({ visible: true });
    const hrefs = await navLinks.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    );
    expect(hrefs.length).toBeGreaterThanOrEqual(4);
    if (isMobile) {
      await expect(navLinks.first()).toBeFocused();
    } else {
      await navLinks.first().focus();
    }
    for (const href of hrefs) {
      await expect(page.locator(":focus")).toHaveAttribute("href", href!);
      await expect(page.locator(":focus")).toBeVisible();
      await page.keyboard.press("Tab");
    }
    if (isMobile) {
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(menu).toBeFocused();
    }
  });

  test("search page has a dedicated aria-live status", async ({ page }) => {
    await page.goto("/");
    // The desktop search trigger is hidden on mobile; fall back to Ctrl+K.
    const searchTrigger = page.locator("[data-search-trigger]").first();
    const triggerVisible = await searchTrigger.isVisible();
    if (triggerVisible) {
      await searchTrigger.click();
    } else {
      await page.keyboard.press("Control+k");
    }
    await page.waitForURL(/\/search\/$/);

    const status = page.getByRole("status");
    await expect(status).toBeAttached();
    await expect(status).toHaveAttribute("aria-live", "polite");
  });

  test("Ctrl+K reaches the search page", async ({ page }) => {
    await page.goto("/");
    // The shortcut is bound in an effect, so it exists only after the header
    // hydrates. `[data-search-trigger]` ships in the SSR HTML and would prove
    // nothing; the theme group renders only once `mounted` flips, so it is the
    // signal this suite already uses. Without it the press races hydration and
    // is swallowed whenever the machine is busy with the rest of the suite.
    await expect(
      page.locator(
        "[data-global-tools] [role='radiogroup'][aria-label='테마']",
      ),
    ).toBeAttached({ timeout: 30_000 });

    await page.keyboard.press("Control+k");
    await page.waitForURL(/\/search\/$/);

    // A destination, not an overlay: nothing traps focus behind it.
    await expect(page.locator("[role='dialog']")).toHaveCount(0);
    await expect(page.getByRole("searchbox")).toBeVisible();
  });

  test("search page aria-live region announces result count", async ({
    page,
  }) => {
    await page.goto("/");

    const trigger = page
      .locator("[data-search-trigger]")
      .filter({ visible: true })
      .first();
    await expect(trigger).toBeVisible();
    await trigger.click();
    await page.waitForURL(/\/search\/$/);

    const liveRegion = page.getByRole("status");
    await expect(liveRegion).toBeAttached();

    await expect(liveRegion).toHaveAttribute("aria-live", "polite");
    await expect(liveRegion).toHaveAttribute("aria-atomic", "true");
    const response = await page.request.get("/search-index.json");
    expect(response.ok()).toBe(true);
    const documents: Array<{ lang: string; title: string }> =
      await response.json();
    expect(Array.isArray(documents)).toBe(true);
    const selected = documents.find((document) => document.lang === "ko");
    await page
      .getByRole("searchbox")
      .fill(selected?.title ?? "NO_PUBLIC_SEARCH_MATCH_7f32");

    if (selected) {
      await expect(
        page.locator("[data-search-page-result]").first(),
      ).toBeVisible();
      await expect(liveRegion).toContainText(/\d/);
    } else {
      await expect(liveRegion).toContainText(/결과.*없|No results/i);
      await expect(page.locator("[data-search-page-result]")).toHaveCount(0);
    }
    // The count is announced once; the list itself must not be a live region.
    await expect(
      page
        .locator("[data-search-page-result]")
        .locator('xpath=ancestor::*[@aria-live="polite"]'),
    ).toHaveCount(0);
  });

  test("taxonomy filter and recovery remain keyboard accessible", async ({
    page,
  }) => {
    await page.goto("/tags/");
    const filter = page.getByRole("searchbox", {
      name: /태그 필터|Filter tags/i,
    });
    await expect(filter).toBeVisible();
    await filter.focus();
    await page.keyboard.type("NO_MATCH_READER_TAG_93b1");
    const status = page.getByRole("status");
    await expect(status).toHaveAttribute("aria-live", "polite");
    await expect(status).toContainText("NO_MATCH_READER_TAG_93b1");
    const clear = page.getByRole("button", {
      name: /필터 지우기|Clear filter/i,
    });
    await page.keyboard.press("Tab");
    await expect(clear).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(filter).toHaveValue("");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("focus-visible ring is applied on keyboard navigation", async ({
    page,
  }) => {
    await page.goto("/");

    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");

    const focusedElement = page.locator(":focus-visible");
    const count = await focusedElement.count();
    expect(count).toBeGreaterThan(0);
  });

  test("prefers-reduced-motion: home page has no release-blocking a11y violations", async ({
    page,
  }) => {
    // WCAG 2.3.3: animations must be disableable via system preference.
    // MotionConfig reducedMotion="user" in ThemeProvider.tsx relies on
    // prefers-reduced-motion media query — this test verifies the contract
    // is not silently broken by future changes.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(releaseBlockingViolations(results.violations)).toHaveLength(0);
  });

  test("prefers-reduced-motion: search page arrives without animation delay", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");

    const trigger = page
      .locator("[data-search-trigger]")
      .filter({ visible: true })
      .first();
    await expect(trigger).toBeVisible();
    await trigger.click();

    await page.waitForURL(/\/search\/$/);
    await expect(page.locator("[data-surface='search']")).toBeVisible({
      timeout: 1000,
    });
  });

  test("forced colors preserve focus and missing-media boundaries", async ({
    page,
  }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/404.html");

    const recoveryLink = page
      .getByRole("navigation", { name: /계속 읽는 방법|Ways to continue/ })
      .getByRole("link")
      .first();
    await recoveryLink.focus();
    await expect(recoveryLink).toBeFocused();
    expect(
      await recoveryLink.evaluate((node) => {
        const style = getComputedStyle(node);
        return {
          style: style.outlineStyle,
          width: Number.parseFloat(style.outlineWidth),
        };
      }),
    ).toMatchObject({ style: "solid", width: 2 });

    const missingMedia = page.locator(".notebook-media-missing");
    await page.evaluate(() => {
      const fallback = document.createElement("span");
      fallback.className = "notebook-media-missing";
      fallback.textContent = "Synthetic missing media";
      document.querySelector("main")?.append(fallback);
    });
    await expect(missingMedia).toHaveCSS("border-top-style", "solid");
    await expect(missingMedia).toHaveCSS("border-top-width", "1px");
  });

  test("404 recovery surface has no release-blocking a11y violations", async ({
    page,
  }) => {
    await page.goto("/404.html");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(releaseBlockingViolations(results.violations)).toHaveLength(0);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`missing search media preserves text and keyboard recovery in ${theme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript((storedTheme) => {
        localStorage.setItem("theme", storedTheme);
      }, theme);
      await page.route("**/search-index.json", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([
            {
              title: "Synthetic reference entry",
              urlPath: "/posts/synthetic-reference/",
              contentKind: "reference",
              section: "posts",
              lang: "ko",
            },
          ]),
        }),
      );
      await page.goto("/search/?form=reference");
      await expect(page.locator("html")).toHaveClass(
        new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`),
      );
      const surface = page.locator(
        "[data-surface='search'][data-search-result-media]",
      );
      await expect(surface).toHaveCount(1);
      await expect(surface).toHaveAttribute(
        "data-search-result-media",
        "projected",
      );
      const result = page.locator("[data-search-page-result]");
      await expect(result).toHaveCount(1);
      const link = result.getByRole("link", {
        name: "Synthetic reference entry",
      });
      await expect(link).toHaveAttribute("href", "/posts/synthetic-reference/");
      await page.getByRole("searchbox").focus();
      // Traverse the three facet selects before reaching the first result.
      for (let step = 0; step < 4; step++) {
        await page.keyboard.press("Tab");
      }
      await expect(link).toBeFocused();
      await expect(link).toBeVisible();
      await expect(result.locator("img, [data-thumbnail-slot]")).toHaveCount(0);
    });

    test(`a failed image response preserves Search text and keyboard recovery in ${theme} mode`, async ({
      page,
    }) => {
      const failedPath = "/images/search-http-failure-fixture.webp";
      await page.emulateMedia({ colorScheme: theme });
      await page.addInitScript(
        (value) => localStorage.setItem("theme", value),
        theme,
      );
      await page.route("**/search-index.json", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify([
            {
              title: "Synthetic failed-image entry",
              description: "Readable text after an image request fails.",
              urlPath: "/posts/synthetic-failed-image/",
              contentKind: "reference",
              section: "posts",
              lang: "ko",
              thumbnail: {
                src: failedPath,
                width: 32,
                height: 32,
                alt: "",
                semanticRole: "decorative",
                origin: "registered",
              },
            },
          ]),
        }),
      );
      await page.route(`**${failedPath}`, (route) =>
        route.fulfill({
          status: 404,
          contentType: "image/webp",
          body: "missing",
        }),
      );
      const failedResponse = page.waitForResponse(
        (response) =>
          new URL(response.url()).pathname === failedPath &&
          response.status() === 404,
      );
      await page.goto("/search/?form=reference");
      await failedResponse;
      await expect(page.locator("html")).toHaveClass(
        new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`),
      );
      const result = page.locator("[data-search-page-result]");
      await expect(result).toHaveCount(1);
      const link = result.getByRole("link", {
        name: "Synthetic failed-image entry",
      });
      await expect(link).toHaveAttribute(
        "href",
        "/posts/synthetic-failed-image/",
      );
      await expect(result).toContainText(
        "Readable text after an image request fails.",
      );
      await expect(result.locator("img, [data-thumbnail-slot]")).toHaveCount(0);
      await page.getByRole("searchbox").focus();
      for (let step = 0; step < 4; step++) await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      await expect(link).toBeVisible();
    });
  }

  for (const locale of ["ko", "en"] as const) {
    for (const theme of ["light", "dark"] as const) {
      test(`projected Search thumbnails render from the selected export ${locale} ${theme}`, async ({
        page,
      }, testInfo) => {
        const response = await page.request.get("/search-index.json");
        expect(response.ok()).toBe(true);
        const documents = (await response.json()) as Array<{
          lang: string;
          contentKind: string;
        }>;
        // Filter by a form the export actually holds for this locale, so the
        // published cohort is covered whatever forms it contains.
        const form = documents.find((row) => row.lang === locale)?.contentKind;
        test.skip(
          !form,
          "No selected Search cohort for this locale in the current export; run against the development export for positive coverage.",
        );
        await page.emulateMedia({
          colorScheme: theme,
          reducedMotion: "reduce",
        });
        await page.addInitScript(
          (value) => localStorage.setItem("theme", value),
          theme,
        );
        for (const width of [320, 390, 768, 1440]) {
          await page.setViewportSize({ width, height: 1100 });
          await page.goto(
            `${locale === "ko" ? "" : "/en"}/search/?form=${form}`,
          );
          await expect(page.locator("html")).toHaveAttribute("lang", locale);
          await expect(page.locator("html")).toHaveClass(
            new RegExp(`(?:^|\\s)${theme}(?:\\s|$)`),
          );
          const results = page.locator("[data-search-page-result]");
          await expect.poll(() => results.count()).toBeGreaterThan(0);
          const count = await results.count();
          for (let index = 0; index < count; index++) {
            const row = results.nth(index);
            await row.scrollIntoViewIfNeeded();
            const image = row.locator("img");
            await expect(image).toHaveCount(1);
            await expect(image).toHaveAttribute("alt", "");
            await expect
              .poll(() =>
                image.evaluate(
                  (node) => (node as HTMLImageElement).naturalWidth,
                ),
              )
              .toBeGreaterThan(0);
            await expect(
              row.locator("[data-search-result-classification]"),
            ).toBeVisible();
          }
          expect(
            await page.evaluate(() => document.documentElement.scrollWidth),
          ).toBeLessThanOrEqual(width);
          await page.evaluate(() =>
            window.scrollTo({ top: 0, behavior: "instant" }),
          );
          await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
          await testInfo.attach(`search-${locale}-${theme}-${width}`, {
            body: await page.screenshot({ fullPage: true }),
            contentType: "image/png",
          });
        }
        const link = page
          .locator("[data-search-page-result]")
          .first()
          .getByRole("link");
        const title = await link.getAttribute("aria-label");
        const href = await link.getAttribute("href");
        expect(href).toBeTruthy();
        await link.click();
        await expect(page).toHaveURL(new URL(href!, response.url()).href);
        await expect(page.locator("main h1").first()).toHaveText(title!);
      });
    }
  }
});
