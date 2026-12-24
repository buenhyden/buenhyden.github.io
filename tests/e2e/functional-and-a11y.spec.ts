import AxeBuilder from "@axe-core/playwright";
import { expect, test as base } from "@playwright/test";

// Every flow below also fails on a page error, a console error or a missing font file.
const test = base.extend<{ cleanPage: void }>({
  cleanPage: [
    async ({ page }, use) => {
      const consoleErrors: string[] = [];
      const failedFontRequests: string[] = [];
      page.on("pageerror", (err) => consoleErrors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          consoleErrors.push(msg.text());
        }
      });
      page.on("response", (res) => {
        if (
          (res.url().includes("maruburi.css") ||
            res.url().includes("hangeul_static/webfont/MaruBuri/")) &&
          res.status() >= 400
        ) {
          failedFontRequests.push(`${res.status()} ${res.url()}`);
        }
      });
      await use();
      expect(failedFontRequests).toEqual([]);
      expect(
        consoleErrors.filter((msg) => !msg.includes("404 (Not Found)")),
      ).toEqual([]);
    },
    { auto: true },
  ],
});

test.use({ viewport: { width: 1440, height: 900 } });

test.describe("Functional flows", () => {
  test("Ctrl+K search finds entries for a query with a Korean particle", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    const modal = page.getByRole("dialog");
    const modalSearchbox = modal.getByRole("searchbox");
    await expect(modalSearchbox).toBeVisible();
    // The empty query lists default entries, so first prove the query filters them.
    await modalSearchbox.fill("zzqxjv");
    await expect(modal.locator("button[data-cmd-idx]")).toHaveCount(0);
    await modalSearchbox.fill("아키텍처를");
    await expect(modal.locator("button[data-cmd-idx]").first()).toBeVisible();
    await modal.getByRole("button", { name: "검색 닫기" }).click();
    await expect(modal).toBeHidden();
  });

  test("the theme toggle syncs the color mode, its meta tag and the carousel", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const initialTheme = await page.evaluate(
      () => document.documentElement.getAttribute("data-color-mode") || "light",
    );
    const themeButton = page.getByRole("button", { name: /조명 테마 전환/ });
    await themeButton.click();
    const toggledTheme = initialTheme === "dark" ? "light" : "dark";
    await expect(page.locator("html")).toHaveAttribute(
      "data-color-mode",
      toggledTheme,
    );
    const carouselPictures = page.locator(
      '[aria-roledescription="carousel"] a[data-category="daily"] picture',
    );
    await expect(carouselPictures).toHaveCount(2);
    const expectedActiveIdx = toggledTheme === "dark" ? 1 : 0;
    await expect(carouselPictures.nth(expectedActiveIdx)).toHaveClass(
      /opacity-100/,
    );
    const colorSchemeAfterToggle = await page.evaluate(() => ({
      count: document.querySelectorAll('meta[name="color-scheme"]').length,
      content: document
        .querySelector('meta[name="color-scheme"]')
        ?.getAttribute("content"),
    }));
    expect(colorSchemeAfterToggle.count).toBe(1);
    expect(colorSchemeAfterToggle.content).toBe(toggledTheme);
    await themeButton.click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-color-mode",
      initialTheme,
    );
  });

  test("an entry carries BlogPosting and BreadcrumbList JSON-LD", async ({
    page,
  }) => {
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
  });

  test("an entry can be read without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/ko/entries/mcp-architecture-host-client-server/");
    await expect(page.locator("article h1")).toBeVisible();
    await expect(page.locator(".ds-prose p").first()).toBeVisible();
    await context.close();
  });

  test("an entry follows the list the reader came from", async ({ page }) => {
    const entry = "/ko/entries/mcp-architecture-host-client-server/";
    const back = page.locator("article a").first();
    await page.goto(entry);
    await expect(back).toHaveAttribute("href", "/ko/archive/?topic=tech");
    await page.goto(`${entry}?from=all`);
    await expect(back).toHaveAttribute("href", "/ko/archive/");
    await expect(page.locator('article a[href$="?from=all"]')).not.toHaveCount(
      0,
    );
  });

  test("the reading toolbar changes the text size and keeps it after a reload", async ({
    page,
  }) => {
    await page.goto("/ko/entries/mcp-architecture-host-client-server/");
    const large = page.getByRole("button", { name: "아주 크게" });
    const column = page.locator("[data-reader-size]");
    await large.click();
    await expect(column).toHaveAttribute("data-reader-size", "xl");
    await page.reload();
    await expect(column).toHaveAttribute("data-reader-size", "xl");
    await expect(large).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".ds-prose")).toHaveCSS("font-size", "18px");
  });

  test("the reading toolbar says when the link cannot be copied", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error("denied"));
    });
    await page.goto("/ko/entries/mcp-architecture-host-client-server/");
    await page.getByRole("button", { name: "링크 복사" }).click();
    await expect(
      page.getByRole("button", { name: "복사하지 못했습니다" }),
    ).toBeVisible();
  });

  test("the profile menu shows every page on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto("/ko/pages/skills/");
    const menu = page.getByRole("navigation", { name: "프로필과 작업" });
    await expect(menu.getByRole("link")).toHaveCount(4);
    for (const link of await menu.getByRole("link").all()) {
      await expect(link).toBeInViewport({ ratio: 1 });
    }
  });

  // Each visible label is checked only on its own page, so a post may use the word.
  for (const { route, colorScheme = "light", label } of [
    { route: "/ko/", label: /^\d+ parts$/ },
    { route: "/ko/", colorScheme: "dark" },
    { route: "/ko/archive/", label: "Tags" },
    { route: "/ko/pages/projects/", label: "Project visibility" },
    { route: "/ko/pages/projects/hy-home-docker/", label: "Stack" },
    { route: "/ko/entries/mcp-architecture-host-client-server/" },
  ] as {
    route: string;
    colorScheme?: "light" | "dark";
    label?: string | RegExp;
  }[]) {
    test(`${route} has Korean names and labels in ${colorScheme} mode`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page.locator("html")).toHaveAttribute(
        "data-color-mode",
        colorScheme,
      );
      if (route.includes("/archive/") || route.includes("/entries/")) {
        // The slot swaps its static markup for the package part, then fills when near.
        const slot = page.locator('[data-ds-block="editorial-ad"]').first();
        await slot.scrollIntoViewIfNeeded();
        await expect(slot.getByRole("link")).toBeVisible();
      }
      if (route.includes("/archive/")) {
        const search = page.locator("#main-content").getByRole("searchbox");
        await search.fill("mcp");
        await expect(
          search.locator("xpath=..").getByRole("button"),
        ).toBeVisible();
      }
      const english = await page
        .locator(
          "body :is([aria-label], [alt], [placeholder], [title]):not(iframe)",
        )
        .evaluateAll((elements) => {
          // A post may have an English title, and its card picture repeats it.
          const headings = new Set(
            [...document.querySelectorAll("h1, h2, h3")].map((heading) =>
              heading.textContent?.trim(),
            ),
          );
          return elements
            .flatMap((el) => [
              ...["aria-label", "placeholder", "title"].map(
                (name) => el.getAttribute(name) ?? "",
              ),
              ...[el.getAttribute("alt") ?? ""].filter(
                (alt) => !headings.has(alt),
              ),
            ])
            .filter(
              (name) => /[A-Za-z]{3}/.test(name) && !/[가-힣]/.test(name),
            );
        });
      // The package names the carousel itself: buenhyden/hy.design-system#108.
      expect(new Set(english)).toEqual(
        new Set(route === "/ko/" ? ["Portal carousel"] : []),
      );
      if (label) {
        await expect(page.getByText(label, { exact: true })).toHaveCount(0);
      }
    });
  }

  test("cards and entries write the reading time the same way", async ({
    page,
  }) => {
    for (const [locale, time] of [
      ["ko", /^\d+분 읽기$/],
      ["en", /^\d+ min read$/],
    ] as const) {
      for (const path of [
        "",
        "archive/",
        "entries/mcp-architecture-host-client-server/",
      ]) {
        await page.goto(`/${locale}/${path}`);
        await expect(
          page.locator("#main-content").getByText(time).first(),
        ).toBeVisible();
      }
    }
  });

  for (const { path, names = [], texts = [], dark = false } of [
    { path: "?dark", names: ["Midnight horizon"], dark: true },
    {
      path: "",
      names: ["Primary", "Select language", "Daylight horizon"],
      texts: [/^\d+ parts$/],
    },
    {
      path: "archive/?q=mcp",
      names: [
        "Sort order",
        "Layout view",
        "Clear search",
        "Featured Promotion Slot",
      ],
      texts: ["Tags"],
    },
    { path: "pages/projects/", texts: ["Project visibility"] },
    { path: "pages/projects/hy-home-docker/", texts: ["Stack"] },
    {
      path: "entries/mcp-architecture-host-client-server/",
      names: ["Previous and Next Navigation"],
    },
  ] as {
    path: string;
    names?: string[];
    texts?: (string | RegExp)[];
    dark?: boolean;
  }[]) {
    test(`/en/${path} keeps its English labels`, async ({ page }) => {
      if (dark) await page.emulateMedia({ colorScheme: "dark" });
      await page.goto(`/en/${path}`);
      for (const name of names) {
        await expect(
          page.locator(`[aria-label="${name}"], [alt="${name}"]`).first(),
        ).toBeAttached();
      }
      for (const text of texts) {
        await expect(
          page.getByText(text, { exact: true }).first(),
        ).toBeVisible();
      }
    });
  }

  test("About names the revealed email in the page language", async ({
    page,
  }) => {
    for (const [locale, reveal, label] of [
      ["ko", "이메일 주소 보기", "이메일"],
      ["en", "Reveal Email Address", "Email"],
    ]) {
      await page.goto(`/${locale}/pages/about/`, {
        waitUntil: "networkidle",
      });
      await page.getByRole("button", { name: reveal }).click();
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
  });

  test("About exposes no raw mailto link", async ({ page }) => {
    await page.goto("/ko/pages/about/", { waitUntil: "networkidle" });
    await expect(page.locator("h1").first()).toBeVisible();
    expect(await page.locator('a[href^="mailto:"]').count()).toBe(0);
  });

  test("a legacy project URL redirects to its current page", async ({
    page,
  }) => {
    await page.goto("/ko/pages/about-projects/project-13/", {
      waitUntil: "networkidle",
    });
    await expect(page).toHaveURL(/\/ko\/pages\/projects\/hy-home-learned\/$/);
  });

  for (const route of [
    "/ko/pages/about/experiences/",
    "/ko/pages/skills/ai/",
    "/en/privacy/",
  ]) {
    test(`renders ${route}`, async ({ page }) => {
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }

  test("an unknown URL serves the branded 404 page", async ({ page }) => {
    const res404 = await page.goto("/this-page-does-not-exist-404/", {
      waitUntil: "networkidle",
    });
    expect(res404?.status()).toBe(404);
    await expect(page.locator("h1").first()).toContainText(
      "페이지를 찾을 수 없습니다",
    );
  });
});

base(
  "serves the SEO feeds, sitemap, robots.txt and search indexes over HTTP 200",
  async ({ request }) => {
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
  },
);

base.describe("WCAG 2.1 A/AA", () => {
  for (const route of [
    "/",
    "/en/",
    "/ko/archive/",
    "/ko/entries/mcp-architecture-host-client-server/",
    "/ko/pages/about/",
    "/ko/pages/about/experiences/",
    "/ko/pages/projects/",
    "/ko/pages/skills/ai/",
    "/en/privacy/",
  ]) {
    base(
      `has zero critical or consumer-owned serious axe violations on ${route}`,
      async ({ page }) => {
        await page.goto(route, { waitUntil: "networkidle" });
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .disableRules(["color-contrast"])
          .analyze();
        // prose.css gives article links the category color, and the light `learning` value
        // reaches only 3.21 to 3.62:1. The fix belongs in buenhyden/hy.design-system#98, so this
        // contrast scan, and no other rule, skips those links.
        const contrast = await new AxeBuilder({ page })
          .withRules(["color-contrast"])
          .exclude('[data-category="learning"] .ds-prose a')
          .analyze();
        // `label-content-name-mismatch` is experimental and rejects names such as "Search (⌘K)"
        // for a visible "⌘K". Every other critical or serious WCAG 2.1 A/AA violation fails.
        const upstreamTrackedSerious = new Set(["label-content-name-mismatch"]);
        const blocking = [...results.violations, ...contrast.violations].filter(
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
      },
    );
  }
});
