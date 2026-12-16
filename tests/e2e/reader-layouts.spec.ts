import { expect, test } from "../fixtures/local-static";
import AxeBuilder from "@axe-core/playwright";

import {
  READER_ROUTES as fixtures,
  READER_TITLES,
} from "../fixtures/reader-corpus.mjs";

async function expectNoHorizontalPageOverflow(
  page: import("@playwright/test").Page,
) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
}

test.describe("content-mode reader layouts", () => {
  test("technical source has one canonical reader and its former locator is retired", async ({
    page,
    request,
  }) => {
    const response = await page.goto(fixtures.technical, {
      waitUntil: "domcontentloaded",
    });
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1")).toHaveText(READER_TITLES.technical);
    const oldResponse = await request.get(fixtures.formerTechnical, {
      maxRedirects: 0,
    });
    expect(oldResponse.status()).toBe(404);
    expect(oldResponse.headers().location).toBeUndefined();
  });
  test("technical post uses three rails only from 1440px", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(fixtures.technical, { waitUntil: "domcontentloaded" });

    const layout = page.locator("[data-documentation-layout]");
    const article = page.locator('[data-surface="article"]');
    const tree = layout.locator("nav").first();
    const toc = layout.locator("[data-toc-rail]");

    await expect(article).toHaveAttribute("data-content-mode", "technical");
    await expect(tree).toBeVisible();
    await expect(toc).toBeVisible();
    const [treeBox, articleBox, tocBox] = await Promise.all([
      tree.boundingBox(),
      article.boundingBox(),
      toc.boundingBox(),
    ]);
    expect(treeBox && articleBox && tocBox).toBeTruthy();
    expect(treeBox!.x + treeBox!.width).toBeLessThanOrEqual(articleBox!.x);
    expect(articleBox!.x + articleBox!.width).toBeLessThanOrEqual(tocBox!.x);
    await expect(article.locator(".notebook-prose h1")).toHaveCount(0);
    await expect(
      page.locator('[data-navigation-presentation="technical-reader"]'),
    ).toBeVisible();
    await expect(page.locator("[data-toc-rail]")).toBeVisible();
    await expect(page.locator("[data-toc-rail] .notebook-chip")).toHaveCount(0);
    await expectNoHorizontalPageOverflow(page);
  });

  test("technical post keeps the TOC inline and removes rails below 1440px", async ({
    page,
  }) => {
    for (const width of [1024, 768, 390]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(fixtures.technical, { waitUntil: "domcontentloaded" });
      const layout = page.locator("[data-documentation-layout]");
      const article = page.locator('[data-surface="article"]');
      const toc = layout.locator("[data-toc-rail]");
      const inlineToc = article.locator("[data-inline-toc]");

      await expect(toc).toBeHidden();
      await expect(inlineToc).toBeVisible();
      if (width === 1024) {
        await expect(layout.locator("nav").first()).toBeVisible();
      } else {
        await expect(layout.locator("nav").first()).toBeHidden();
      }
      await expectNoHorizontalPageOverflow(page);
    }
  });

  test("technical reader preserves keyboard, theme, and reduced-motion access", async ({
    page,
  }) => {
    for (const state of [
      { width: 1440, colorScheme: "light", reducedMotion: "no-preference" },
      { width: 1440, colorScheme: "dark", reducedMotion: "reduce" },
      { width: 390, colorScheme: "light", reducedMotion: "reduce" },
    ] as const) {
      await page.emulateMedia({
        colorScheme: state.colorScheme,
        reducedMotion: state.reducedMotion,
      });
      await page.setViewportSize({ width: state.width, height: 1000 });
      await page.goto(fixtures.technical, { waitUntil: "domcontentloaded" });

      await expect(page.locator("[data-documentation-layout]")).toBeVisible();
      const results = await new AxeBuilder({ page })
        .include("[data-documentation-layout]")
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(
        results.violations.filter(
          (violation) =>
            violation.impact === "critical" || violation.impact === "serious",
        ),
      ).toEqual([]);

      if (state.reducedMotion === "reduce") {
        expect(
          await page.evaluate(
            () => getComputedStyle(document.documentElement).scrollBehavior,
          ),
        ).toBe("auto");
      }

      if (state.width === 390) {
        const disclosure = page.locator("[data-inline-toc]");
        const summary = disclosure.locator("summary");
        await summary.focus();
        await expect(summary).toBeFocused();
        await page.keyboard.press("Enter");
        await expect(disclosure).toHaveAttribute("open", "");

        const firstLink = disclosure.locator("a").first();
        await firstLink.focus();
        await expect(firstLink).toBeFocused();
        expect((await summary.boundingBox())?.height).toBeGreaterThanOrEqual(
          44,
        );
        expect((await firstLink.boundingBox())?.height).toBeGreaterThanOrEqual(
          44,
        );
      }
    }
  });

  test("essay stays centered without a technical tree or desktop TOC", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(fixtures.essay, { waitUntil: "domcontentloaded" });

    await expect(page.locator("[data-blog-layout]")).toHaveAttribute(
      "data-reader-presentation",
      "essay-reader",
    );
    await expect(page.locator("[data-documentation-layout]")).toHaveCount(0);
    await expect(page.locator("[data-toc-rail]")).toHaveCount(0);
    const article = page.locator('[data-surface="article"]');
    await expect(article).toHaveAttribute("data-content-mode", "essay");
    await expect(article).toHaveAttribute("data-reading-rhythm", "reflective");
    await expect(page.locator("a[href]").first()).toHaveAttribute("href", /\S/);
    await expectNoHorizontalPageOverflow(page);
  });

  test("essay and TIL expose distinct wide-screen reading rhythms", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });

    await page.goto(fixtures.essay, { waitUntil: "domcontentloaded" });
    const essayArticle = page.locator('[data-content-mode="essay"]');
    const essayLayout = page.locator(
      '[data-reader-presentation="essay-reader"]',
    );
    const essayMetrics = await essayArticle.evaluate((node) => {
      const title = node.querySelector("h1");
      const header = node.querySelector("[data-reader-header]");
      const prose = node.querySelector("[data-reader-prose]");
      if (!title || !header || !prose) return null;
      const headerBox = header.getBoundingClientRect();
      const proseBox = prose.getBoundingClientRect();
      return {
        titleSize: Number.parseFloat(getComputedStyle(title).fontSize),
        headerToProse: proseBox.top - headerBox.bottom,
      };
    });
    await expect(essayLayout.locator("[data-reader-plane]")).toHaveAttribute(
      "data-reader-plane",
      "warm",
    );

    await page.goto(fixtures.til, { waitUntil: "domcontentloaded" });
    const tilArticle = page.locator('[data-content-mode="til"]');
    const tilLayout = page.locator('[data-reader-presentation="til-reader"]');
    const tilMetrics = await tilArticle.evaluate((node) => {
      const title = node.querySelector("h1");
      const header = node.querySelector("[data-reader-header]");
      const prose = node.querySelector("[data-reader-prose]");
      if (!title || !header || !prose) return null;
      const headerBox = header.getBoundingClientRect();
      const proseBox = prose.getBoundingClientRect();
      return {
        titleSize: Number.parseFloat(getComputedStyle(title).fontSize),
        headerToProse: proseBox.top - headerBox.bottom,
      };
    });
    await expect(tilLayout.locator("[data-reader-plane]")).toHaveAttribute(
      "data-reader-plane",
      "ledger",
    );
    await expect(tilArticle.locator("header time")).toBeVisible();

    expect(essayMetrics).not.toBeNull();
    expect(tilMetrics).not.toBeNull();
    expect(essayMetrics!.titleSize).toBeGreaterThan(tilMetrics!.titleSize);
    expect(essayMetrics!.headerToProse).toBeGreaterThan(
      tilMetrics!.headerToProse,
    );
    await expectNoHorizontalPageOverflow(page);
  });

  test("essay and TIL preserve keyboard access in dark reduced-motion mode", async ({
    page,
  }) => {
    for (const [mode, url, width] of [
      ["essay", fixtures.essay, 1440],
      ["til", fixtures.til, 390],
    ] as const) {
      await page.emulateMedia({
        colorScheme: "dark",
        reducedMotion: "reduce",
      });
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(url, { waitUntil: "domcontentloaded" });

      const article = page.locator(`[data-content-mode="${mode}"]`);
      const results = await new AxeBuilder({ page })
        .include(`[data-content-mode="${mode}"]`)
        .withTags(["wcag2a", "wcag2aa"])
        .analyze();
      expect(
        results.violations.filter(
          (violation) =>
            violation.impact === "critical" || violation.impact === "serious",
        ),
      ).toEqual([]);
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).scrollBehavior,
        ),
      ).toBe("auto");

      const returnLink = article.locator("footer a").first();
      await returnLink.focus();
      await expect(returnLink).toBeFocused();
      expect((await returnLink.boundingBox())?.height).toBeGreaterThanOrEqual(
        44,
      );
      await expectNoHorizontalPageOverflow(page);
    }
  });

  test("nontechnical readers remain one flow at every breakpoint", async ({
    page,
  }) => {
    // Eight static navigations are deliberate coverage of both nontechnical
    // modes at all contractual widths; allow the static server enough time.
    test.setTimeout(60_000);
    for (const [mode, url] of Object.entries({
      essay: fixtures.essay,
      til: fixtures.til,
    })) {
      for (const width of [1440, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(url, { waitUntil: "domcontentloaded" });
        const article = page.locator('[data-surface="article"]');
        await expect(article).toHaveAttribute("data-content-mode", mode);
        await expect(page.locator("[data-blog-layout]")).toHaveAttribute(
          "data-reader-presentation",
          `${mode}-reader`,
        );
        await expect(page.locator("[data-documentation-layout]")).toHaveCount(
          0,
        );
        await expect(page.locator("[data-toc-rail]")).toHaveCount(0);
        await expectNoHorizontalPageOverflow(page);
      }
    }
  });

  test("TIL is one flow at phone width and code remains contained", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(fixtures.til, { waitUntil: "domcontentloaded" });

    await expect(page.locator("[data-blog-layout]")).toBeVisible();
    await expect(page.locator("[data-documentation-layout]")).toHaveCount(0);
    await expect(page.locator('[data-surface="article"]')).toHaveAttribute(
      "data-content-mode",
      "til",
    );
    const codeBlocks = page.locator(
      'pre[role="region"][aria-label="코드 예제"]',
    );
    expect(await codeBlocks.count()).toBeGreaterThan(0);
    const code = codeBlocks.first();
    const copyButton = page.locator('button[data-copy-button="true"]').first();
    await expect(copyButton).toHaveAttribute("data-copy-state", "idle");
    const longCode = "very-long-token-".repeat(160);
    await code.evaluate((node, value) => {
      node.textContent = value;
    }, longCode);
    await page.evaluate(() => {
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: {
          writeText: async (value: string) => {
            (
              window as Window & {
                __hardeningCopiedCode?: string;
              }
            ).__hardeningCopiedCode = value;
          },
        },
      });
    });
    await code.focus();
    await expect(code).toBeFocused();
    expect(
      await code.evaluate((node) => node.scrollWidth > node.clientWidth),
    ).toBe(true);
    const codeBox = await code.boundingBox();
    expect(codeBox!.x + codeBox!.width).toBeLessThanOrEqual(390);
    await expect(copyButton).toBeVisible();
    await copyButton.focus();
    await expect(copyButton).toBeFocused();
    await expect(copyButton).toHaveAccessibleName(/복사|copy/i);
    expect((await copyButton.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    await copyButton.click();
    await expect(copyButton).toHaveAccessibleName(/복사됨|copied/i);
    expect(
      await page.evaluate(
        () =>
          (
            window as Window & {
              __hardeningCopiedCode?: string;
            }
          ).__hardeningCopiedCode,
      ),
    ).toBe(longCode);
    await expectNoHorizontalPageOverflow(page);
  });

  test("a failed reader image becomes a labelled fallback without losing its caption", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(fixtures.essay, { waitUntil: "domcontentloaded" });

    const prose = page.locator("[data-reader-prose]").first();
    // Wait for an actual client effect before injecting an error into the
    // React capture handler; DOMContentLoaded alone precedes dev hydration.
    await expect(
      prose.locator('button[data-copy-button="true"]').first(),
    ).toHaveAttribute("data-copy-state", "idle");
    await prose.evaluate((node) => {
      const figure = document.createElement("figure");
      const image = document.createElement("img");
      const caption = document.createElement("figcaption");
      image.src = "/definitely-missing-hardening-image.png";
      image.alt = "Architecture map";
      caption.textContent = "System overview";
      figure.append(image, caption);
      node.append(figure);
      image.dispatchEvent(new Event("error"));
    });

    await expect(
      page.getByRole("img", {
        name: "이미지를 불러올 수 없습니다: Architecture map",
      }),
    ).toBeVisible();
    await expect(page.getByText("System overview")).toBeVisible();
    await expect(
      prose.locator('img[src*="definitely-missing-hardening-image"]'),
    ).toHaveCount(0);
    await expectNoHorizontalPageOverflow(page);
  });

  test("localized documents, themes, and long Korean/English text remain readable", async ({
    page,
  }) => {
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(fixtures.essay, { waitUntil: "domcontentloaded" });
      await expect
        .poll(() =>
          page
            .locator("html")
            .evaluate(
              (node, scheme) => node.classList.contains(scheme),
              colorScheme,
            ),
        )
        .toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", "ko");
      await page.locator("h1").evaluate((node) => {
        node.textContent =
          "긴 한국어 제목과 ENGLISH_SUPER_LONG_UNBROKEN_TOKEN_0123456789".repeat(
            3,
          );
      });
      expect(
        await page
          .locator("h1")
          .evaluate((node) => node.scrollWidth <= node.clientWidth),
      ).toBe(true);
      await expectNoHorizontalPageOverflow(page);

      await page.goto(fixtures.essayEn, {
        waitUntil: "domcontentloaded",
      });
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(page.locator('[data-surface="article"]')).toHaveAttribute(
        "data-content-mode",
        "essay",
      );
    }
  });
});
