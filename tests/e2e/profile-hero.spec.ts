import { expect, test } from "../fixtures/local-static";

test.describe("About profile hero smoke tests", () => {
  for (const language of ["ko", "en"] as const) {
    for (const theme of ["light", "dark"] as const) {
      test(`About portrait frame resolves its panel color in ${language} ${theme}`, async ({
        page,
      }) => {
        await page.addInitScript(
          (value) => localStorage.setItem("theme", value),
          theme,
        );
        await page.emulateMedia({ colorScheme: theme });
        await page.goto(language === "ko" ? "/about/" : "/en/about/", {
          waitUntil: "domcontentloaded",
        });
        await expect(page.locator("html")).toHaveClass(new RegExp(theme));

        const frame = page.locator(
          '[data-about-surface="profile-annotation"] > .bg-card',
        );
        await expect(frame).toBeVisible();
        const colors = await frame.evaluate((node) => {
          const style = getComputedStyle(node);
          const panel = style.getPropertyValue("--panel").trim();
          return {
            actual: style.backgroundColor,
            expected: `rgb(${panel.split(/\s+/).join(", ")})`,
          };
        });
        expect(colors.actual).toBe(colors.expected);
      });
    }
  }

  test("About introduction leads its annotation at phone and wide widths", async ({
    page,
  }, testInfo) => {
    for (const viewport of [
      { width: 320, height: 844 },
      { width: 1440, height: 1024 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/about/", { waitUntil: "domcontentloaded" });

      const introduction = page.locator(
        '[data-about-surface="page-introduction"]',
      );
      const profile = page.locator('[data-about-surface="profile-annotation"]');
      const directory = page.locator('[data-about-profile-links="modules"]');

      await expect(introduction).toBeVisible();
      await expect(profile).toBeVisible();
      await expect(directory).toBeVisible();

      await page.evaluate(() => document.fonts.ready);
      const geometry = await page.evaluate(() => {
        const surfaceNode = document.querySelector('[data-surface="about"]');
        const introductionNode = document.querySelector(
          '[data-about-surface="page-introduction"]',
        );
        const profileNode = document.querySelector(
          '[data-about-surface="profile-annotation"]',
        );
        const directoryNode = document.querySelector(
          '[data-about-profile-links="modules"]',
        );
        if (
          !surfaceNode ||
          !introductionNode ||
          !profileNode ||
          !directoryNode
        ) {
          throw new Error("About layout evidence nodes are incomplete");
        }
        const surfaceBox = surfaceNode.getBoundingClientRect();
        const introductionBox = introductionNode.getBoundingClientRect();
        const profileBox = profileNode.getBoundingClientRect();
        const directoryBox = directoryNode.getBoundingClientRect();

        return {
          surfaceWidth: surfaceBox.width,
          introductionTop: introductionBox.top,
          profileTop: profileBox.top,
          directoryTop: directoryBox.top,
          domOrder:
            Boolean(
              introductionNode.compareDocumentPosition(profileNode) &
              Node.DOCUMENT_POSITION_FOLLOWING,
            ) &&
            Boolean(
              profileNode.compareDocumentPosition(directoryNode) &
              Node.DOCUMENT_POSITION_FOLLOWING,
            ),
          overflow:
            document.documentElement.scrollWidth >
            document.documentElement.clientWidth,
        };
      });

      expect(geometry.surfaceWidth).toBeLessThanOrEqual(1024);
      expect(geometry.introductionTop).toBeLessThan(geometry.profileTop);
      expect(geometry.domOrder).toBe(true);
      expect(geometry.overflow).toBe(false);
      if (viewport.width === 320) {
        expect(geometry.profileTop).toBeLessThan(geometry.directoryTop);
      } else {
        expect(
          Math.abs(geometry.profileTop - geometry.directoryTop),
        ).toBeLessThan(2);
      }

      await page.screenshot({
        fullPage: true,
        path: testInfo.outputPath(`about-${viewport.width}.png`),
      });
    }
  });

  test("About page should render the profile hero correctly in Korean", async ({
    page,
  }) => {
    await page.goto("/about/", { waitUntil: "domcontentloaded" });

    // Check main container
    const hero = page.locator('[data-about-surface="profile-hero"]');
    await expect(hero).toBeVisible();

    // Check Profile component inside
    await expect(hero.locator("h1")).toBeVisible();

    // Check section links
    const moduleLinks = page.locator('[data-about-profile-links="modules"] a');
    const count = await moduleLinks.count();
    expect(count).toBeGreaterThan(0);
  });

  test("About page should render the profile hero correctly in English", async ({
    page,
  }) => {
    await page.goto("/en/about/", { waitUntil: "domcontentloaded" });

    const hero = page.locator('[data-about-surface="profile-hero"]');
    await expect(hero).toBeVisible();

    await expect(hero).toHaveAttribute("aria-label", "About overview");
    await expect(hero.locator("h1")).toBeVisible();
  });
});
