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
    const modalSearchbox = modal.getByRole("combobox");
    await expect(modalSearchbox).toBeVisible();
    // The empty query lists default entries, so first prove the query filters them.
    await expect(modal.getByRole("option").first()).toBeVisible();
    await modalSearchbox.fill("zzqxjv");
    await expect(modal.getByRole("option")).toHaveCount(0);
    await modalSearchbox.fill("아키텍처를");
    await expect(modal.getByRole("option").first()).toBeVisible();
    await modal.getByRole("button", { name: "검색 닫기" }).click();
    await expect(modal).toBeHidden();
  });

  test("the search says when its index cannot be loaded and loads it again", async ({
    page,
  }) => {
    const index = "**/search-index.ko.json";
    await page.route(index, (route) => route.fulfill({ status: 404 }));
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    const modal = page.getByRole("dialog");
    await expect(modal.getByRole("status")).toHaveText(
      "검색 데이터를 불러오지 못했습니다",
    );
    await page.unroute(index);
    // The file of an older deployment is not an empty result either.
    await page.route(index, (route) =>
      route.fulfill({
        json: { version: "3.0.0", locale: "ko", documents: [] },
      }),
    );
    await modal.getByRole("button", { name: "다시 시도" }).click();
    await expect(modal.getByRole("status")).toHaveText(
      "검색 데이터를 불러오지 못했습니다",
    );
    await page.unroute(index);
    await modal.getByRole("button", { name: "다시 시도" }).click();
    await expect(modal.getByRole("option").first()).toBeVisible();
  });

  test("Enter opens the best result, also when it is not an entry", async ({
    page,
  }) => {
    await page.route("**/search-index.ko.json", async (route) => {
      const index = await (await route.fetch()).json();
      const entry = index.documents.find(
        (d: { kind: string }) => d.kind === "entry",
      );
      const project = index.documents.find(
        (d: { kind: string }) => d.kind === "project",
      );
      entry.body = "본문의 갈매기";
      project.title = "갈매기";
      await route.fulfill({ json: { ...index, documents: [entry, project] } });
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.keyboard.press("Control+k");
    const modal = page.getByRole("dialog");
    const options = modal.getByRole("option");
    await expect(options).toHaveCount(2);
    await modal.getByRole("combobox").fill("갈매기");
    await expect(options.first()).toContainText("갈매기");
    await expect(options.first()).toHaveAttribute("aria-selected", "true");
    await modal.getByRole("combobox").press("Enter");
    await expect(page).toHaveURL(/\/ko\/pages\/projects\/[^/]+\/$/);
  });

  for (const { path, query, note, found, tab, width, scheme } of [
    {
      path: "/",
      query: "인댁스",
      note: "정확히 일치하는 글이 없어 비슷한 결과를 보여줍니다: 인덱스",
      found: "인덱스",
      tab: "기록",
      width: 390,
      scheme: "light",
    },
    {
      path: "/en/",
      query: "docekr",
      note: "No exact match — similar results for: docker",
      found: "docker",
      tab: "Projects",
      width: 1440,
      scheme: "dark",
    },
  ] as const) {
    test(`the search of ${path} says what it found instead and counts all of it`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(path, { waitUntil: "networkidle" });
      const locale = path === "/" ? "ko" : "en";
      const { documentCount } = await (
        await page.request.get(`/search-index.${locale}.json`)
      ).json();
      await page.keyboard.press("Control+k");
      const modal = page.getByRole("dialog");
      const options = modal.getByRole("option");
      await expect(options).toHaveCount(documentCount);

      await modal.getByRole("combobox").fill(query);
      await expect(modal.getByText(note, { exact: true })).toBeVisible();
      await expect(modal.getByRole("status")).toContainText(note);
      await expect(modal.locator("mark").first()).toHaveText(
        new RegExp(`^${found}$`, "i"),
      );
      const count = await options.count();
      await expect(modal.getByRole("status")).toHaveText(
        new RegExp(locale === "ko" ? `결과 ${count}건$` : `${count} results?$`),
      );

      const { violations } = await new AxeBuilder({ page })
        .include("dialog[open]")
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      expect(violations.map((v) => v.id)).toEqual([]);
      expect(
        await modal.evaluate((el) => el.scrollWidth - el.clientWidth),
      ).toBeLessThanOrEqual(0);

      const scope = modal.getByRole("button", { name: tab }).first();
      const inScope = Number((await scope.innerText()).match(/\d+$/)?.[0]);
      expect(inScope).toBeGreaterThan(0);
      expect(inScope).toBeLessThan(count);
      await scope.click();
      await expect(options).toHaveCount(inScope);
      await modal.getByRole("combobox").press("Enter");
      await expect(page).toHaveURL(new RegExp(`/${locale}/(entries|pages)/`));
    });
  }

  test("the theme toggle syncs the color mode, its meta tag and the cover", async ({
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
    const coverPictures = page
      .locator('.ds-plane[data-depth="0"]')
      .first()
      .locator("picture");
    await expect(coverPictures).toHaveCount(2);
    const expectedActiveIdx = toggledTheme === "dark" ? 1 : 0;
    await expect(coverPictures.nth(expectedActiveIdx)).toHaveClass(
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

  test("the profile menu shows the current page on a phone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto("/ko/pages/skills/");
    const menu = page.getByRole("navigation", { name: "프로필과 작업" });
    await expect(menu.getByRole("link")).toHaveCount(4);
    // The row is wider than a narrow phone, so it must have scrolled to its last page.
    await expect(menu.getByRole("link").first()).not.toBeInViewport({
      ratio: 1,
    });
    await expect(menu.locator('[aria-current="page"]')).toBeInViewport({
      ratio: 1,
    });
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
      // A code block is named after its language, such as "python".
      const english = await page
        .locator(
          "body :is([aria-label], [aria-roledescription], [alt], [placeholder], [title]):not(iframe, .ds-code-scroll)",
        )
        .evaluateAll((elements) =>
          elements
            .flatMap((el) =>
              [
                "aria-label",
                "aria-roledescription",
                "alt",
                "placeholder",
                "title",
              ].map((name) => el.getAttribute(name) ?? ""),
            )
            .filter(
              (name) => /[A-Za-z]{3}/.test(name) && !/[가-힣]/.test(name),
            ),
        );
      expect(english).toEqual([]);
      if (label) {
        await expect(page.getByText(label, { exact: true })).toHaveCount(0);
      }
    });
  }

  // A filter hides the featured projects, so the list follows the title there.
  for (const route of [
    "/ko/archive/",
    "/ko/pages/projects/?visibility=public",
  ]) {
    test(`${route} goes from its title to its cards without a heading gap`, async ({
      page,
    }) => {
      await page.goto(route, { waitUntil: "networkidle" });
      await expect(
        page.getByText("대표 프로젝트", { exact: true }),
      ).toHaveCount(0);
      const levels = await page
        .locator("#main-content")
        .locator("h1, h2, h3, h4")
        .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
      expect(levels.slice(0, 2)).toEqual([1, 2]);
    });
  }

  test("the project list keeps its filters and its page in the address", async ({
    page,
  }) => {
    await page.goto("/ko/pages/projects/", { waitUntil: "networkidle" });
    const cards = page.locator("#project-results ~ div").getByRole("link");
    await expect(cards).toHaveCount(6);
    const first = await cards.first().getAttribute("href");
    await page
      .getByRole("navigation", { name: "프로젝트 목록 페이지" })
      .getByRole("button", { name: /다음/ })
      .click();
    await expect(page).toHaveURL(/\?page=2$/);
    await expect(cards.first()).not.toHaveAttribute("href", first!);

    const running = page
      .getByRole("group", { name: "마친 해" })
      .getByRole("button", { name: /^현재/ });
    const count = Number(/\d+/.exec((await running.textContent())!)![0]);
    await running.click();
    await expect(page).toHaveURL(/\?year=present$/);
    await page.reload();
    await expect(cards).toHaveCount(Math.min(count, 6));

    await page.getByRole("searchbox").first().fill("zzz");
    await expect(cards).toHaveCount(0);
    await page.getByRole("button", { name: "필터 초기화" }).click();
    await expect(page).toHaveURL(/\/projects\/$/);
    await expect(cards).toHaveCount(6);
  });

  for (const path of ["/ko/archive/", "/ko/pages/projects/"]) {
    test(`fast typing on ${path} changes the address seldom and keeps the text`, async ({
      page,
    }) => {
      // WebKit stops the page after 100 changes in ten seconds.
      await page.addInitScript(() => {
        const replace = history.replaceState;
        const times: number[] = [];
        history.replaceState = function (...args) {
          times.push(Date.now());
          return replace.apply(this, args);
        };
        Object.assign(window, { addressChanges: times });
      });
      await page.goto(path, { waitUntil: "networkidle" });
      const field = page.locator("#main-content").getByRole("searchbox");
      const text = "all" + "z".repeat(150);
      await field.pressSequentially(text);
      await expect(field).toHaveValue(text);
      await expect(page).toHaveURL(new RegExp(`[?&]q=${text}$`));
      const most = await page.evaluate(() => {
        const { addressChanges: t } = window as unknown as {
          addressChanges: number[];
        };
        return Math.max(
          ...t.map((s) => t.filter((n) => n >= s && n < s + 10_000).length),
        );
      });
      expect(most).toBeLessThan(100);
      await field.fill("");
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    });
  }

  test("the about page leads to the career", async ({ page }) => {
    await page.goto("/ko/pages/about/");
    const section = page.getByRole("region", { name: "전환점" });
    await expect(
      section.getByRole("heading", { level: 3 }).first(),
    ).toBeVisible();
    await section.getByRole("link", { name: "경력 전체 보기" }).click();
    await expect(page).toHaveURL(/\/ko\/pages\/about\/experiences\/$/);
  });

  for (const width of [390, 1440]) {
    test(`a year of the career opens at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      // Without this the page glides, and the heading passes the check below on its way.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/ko/pages/about/experiences/", {
        waitUntil: "networkidle",
      });
      if (width < 1024) {
        await page.locator("summary", { hasText: "연도별 이동" }).click();
      }
      const jump = page.getByRole("navigation", { name: "연도별 이동" });
      await jump.getByRole("link", { name: /^2017/ }).click();
      await expect(page).toHaveURL(/#year-2017$/);
      const year = page.getByRole("heading", { level: 2, name: "2017" });
      await expect(year).toBeInViewport();
      // The header of the site must not cover it.
      await expect
        .poll(async () => (await year.boundingBox())!.y)
        .toBeGreaterThan(60);
      if (width < 1024) await expect(jump).toBeHidden();

      await page
        .getByRole("group", { name: "경력" })
        .getByRole("button", { name: /^실무/ })
        .click();
      await expect(page).toHaveURL(/\?track=career/);
      await expect(page.locator("#main-content h2")).toHaveText([
        "2024",
        "2017",
      ]);
    });
  }

  for (const [name, path, link] of [
    ["the career", "pages/about/experiences/", "/ko/pages/skills/ai/"],
    [
      "the project list",
      "pages/projects/",
      "/ko/pages/projects/content-platform-modernization/",
    ],
    // Any entry: a named one moves to the next page as posts are added.
    ["the archive", "archive/", "/ko/entries/"],
  ]) {
    test(`${name} keeps its text and links without JavaScript`, async ({
      browser,
      baseURL,
    }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${baseURL}/ko/${path}`);
      await expect(page.locator("h1")).toBeVisible();
      await expect(
        page.locator(`#main-content a[href^="${link}"]`).first(),
      ).toBeVisible();
      await context.close();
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
      names: ["Primary", "Select language: EN", "Daylight horizon"],
      texts: [/^\d+ parts$/],
    },
    {
      path: "archive/?q=mcp",
      names: [
        "Sort order",
        "Layout view",
        "Clear search",
        "Recommendations & ads",
      ],
      texts: ["Tags"],
    },
    { path: "pages/projects/", texts: ["Project visibility"] },
    { path: "pages/projects/hy-home-docker/", texts: ["Stack"] },
    {
      path: "entries/mcp-architecture-host-client-server/",
      names: ["Previous and next entries"],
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

  test("the archive filters a topic, opens a tag and goes back to all entries", async ({
    page,
  }) => {
    const count = page.locator("#archive-results");
    await page.goto("/ko/archive/", { waitUntil: "networkidle" });
    const all = await count.textContent();
    await page.getByRole("button", { name: /^기술/ }).click();
    await page.getByRole("button", { name: /^MCP/ }).click();
    await expect(page).toHaveURL(/\?topic=tech&facet=mcp$/);
    await expect(count).not.toHaveText(all!);
    await page.reload();
    await expect(count).not.toHaveText(all!);
    await page.getByRole("link", { name: "전체 기록으로" }).press("Enter");
    await expect(page.locator("h1")).toHaveText("기록 아카이브");
    await expect(count).toBeFocused();
    await expect(count).toHaveText(all!);
    // The menu and the footer link to a topic of the page that is already open.
    await page.locator('footer a[href="/ko/archive/?topic=tech"]').click();
    await expect(page.locator("h1")).toHaveText("기술");
    await page.goBack();
    await expect(page.locator("h1")).toHaveText("기록 아카이브");

    await page.getByRole("radio", { name: "태그" }).click();
    await page
      .locator('#main-content a[href="/ko/archive/?tag=mcp"]')
      .first()
      .click();
    await expect(page).toHaveURL(/\?tag=mcp$/);
    await expect(count).toBeFocused();
    await expect(count).toHaveText(/편의 기록$/);
    await page.getByRole("button", { name: /^#mcp/ }).click();
    await expect(count).toHaveText(all!);
  });

  // The first filter hides the year. The second shows it, and the years above it come back.
  for (const [track, shown] of [
    ["personal", 0],
    ["study", 1],
  ] as const) {
    test(`a career result opens its year from the filter "${track}"`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`/ko/pages/about/experiences/?track=${track}`, {
        waitUntil: "networkidle",
      });
      const year = page.getByRole("heading", { level: 2, name: "2017" });
      await expect(year).toHaveCount(shown);
      await page.keyboard.press("Control+k");
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("combobox").fill("공공 보건 연구기관");
      await dialog
        .locator('a[href$="#year-2017"], [role="option"]')
        .filter({ hasText: "공공 보건 연구기관" })
        .first()
        .click();
      await expect(page).toHaveURL(/experiences\/#year-2017$/);
      await expect(page.locator("#year-2024")).toHaveCount(1);
      await expect
        .poll(async () => Math.abs((await year.boundingBox())!.y))
        .toBeLessThan(200);
    });
  }

  for (const [path, id, scrolled] of [
    ["/ko/entries/agent-memory-boundaries/", "evaluation", 150],
    [
      "/ko/entries/llm-evaluation-graders-regression/",
      "능력-평가와-회귀-평가",
      150,
    ],
    ["/ko/pages/about/experiences/?track=study", "year-2017", -100],
  ] as const) {
    for (const moved of [0, scrolled]) {
      test(`a new address ${moved ? "leaves a reader who scrolled" : "opens at its target"}: ${path}#${id}`, async ({
        page,
      }) => {
        await page.emulateMedia({ reducedMotion: "reduce" });
        // Chromium follows the target by itself and WebKit does not, so look for the call of the page too.
        await page.addInitScript((target) => {
          window.localStorage.setItem("buenhyden-reader-font-size", "xl");
          const scroll = Element.prototype.scrollIntoView;
          Element.prototype.scrollIntoView = function (...options) {
            if (this.id === target)
              document.documentElement.dataset.pulled = "true";
            scroll.apply(this, options);
          };
        }, id);
        await page.route("https://giscus.app/**", (route) =>
          route.fulfill({ body: "" }),
        );
        // The text can be read and scrolled before the scripts change the page above the target.
        let release = () => {};
        const held = new Promise<void>((resolve) => (release = resolve));
        await page.route("**/_next/static/chunks/**", async (route) => {
          await held;
          await route.continue();
        });
        await page.goto(`${path}#${id}`, { waitUntil: "commit" });
        const place = () =>
          page.evaluate((target) => {
            const top = document
              .getElementById(target)
              ?.getBoundingClientRect();
            return top ? Math.round(top.top) : NaN;
          }, id);
        const height = () =>
          page.evaluate(() => document.documentElement.scrollHeight);
        await expect.poll(place).toBe(88);
        await page.evaluate(() => document.fonts.ready);
        if (moved) {
          await page.mouse.move(640, 400);
          await page.mouse.wheel(0, moved);
          await expect.poll(place).toBe(88 - moved);
        }
        const before = await height();

        release();
        await expect.poll(height).not.toBe(before);
        await page.waitForLoadState("networkidle");
        if (moved) {
          // Larger text still moves what the reader sees, but the page must not go back to the target.
          await page.waitForTimeout(300);
          await expect(page.locator("html")).not.toHaveAttribute("data-pulled");
        } else {
          await expect(page.locator("html")).toHaveAttribute("data-pulled");
          await expect.poll(place).toBe(88);
        }
      });
    }
  }

  // Chromium goes back to the target by itself while the page loads, so the second call of the page, once the fonts are
  // ready, shows only in WebKit.
  for (const [name, hash, pulls] of [
    ["a link to a phrase stays at the phrase", "#evaluation:~:text=", null],
    ["late fonts leave a reader who moved", "#evaluation", "1"],
  ] as const) {
    test(name, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.addInitScript(() => {
        const scroll = Element.prototype.scrollIntoView;
        let count = 0;
        Element.prototype.scrollIntoView = function (...options) {
          if (this.id === "evaluation")
            document.documentElement.dataset.pulls = String(++count);
          scroll.apply(this, options);
        };
      });
      await page.route("https://giscus.app/**", (route) =>
        route.fulfill({ body: "" }),
      );
      let release = () => {};
      const held = new Promise<void>((resolve) => (release = resolve));
      await page.route(/\.woff2?(\?|$)/, async (route) => {
        await held;
        await route.continue();
      });
      await page.goto(
        `/ko/entries/agent-memory-boundaries/${hash}${pulls ? "" : encodeURIComponent("에이전트")}`,
        { waitUntil: "commit" },
      );
      const html = page.locator("html");
      if (pulls) {
        await expect(html).toHaveAttribute("data-pulls", pulls);
        expect(await page.evaluate(() => document.fonts.status)).toBe(
          "loading",
        );
        await page.evaluate(() => window.scrollBy(0, 150));
      }

      release();
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready.then(() => {}));
      await page.waitForTimeout(300);
      expect(await html.getAttribute("data-pulls")).toBe(pulls);
    });
  }

  test("back to an entry does not scroll to the heading of the address again", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    // The saved size is applied after the page appears, so every heading moves.
    // Chromium goes to the heading by itself, Firefox and WebKit keep the place, so count the calls of the page.
    await page.addInitScript(() => {
      window.localStorage.setItem("buenhyden-reader-font-size", "xl");
      const scroll = Element.prototype.scrollIntoView;
      Element.prototype.scrollIntoView = function (...options) {
        if (this.id === "evaluation")
          document.documentElement.dataset.pulled = "true";
        scroll.apply(this, options);
      };
    });
    await page.route("https://giscus.app/**", (route) =>
      route.fulfill({ body: "" }),
    );
    await page.goto("/ko/entries/agent-memory-boundaries/#evaluation", {
      waitUntil: "networkidle",
    });
    await expect(page.locator("#evaluation")).toBeInViewport();
    const title = await page.locator("h1").innerText();
    await page.locator('#main-content a[href^="/ko/entries/"]').last().click();
    await expect(page.locator("h1")).not.toHaveText(title);
    await page.evaluate(() => delete document.documentElement.dataset.pulled);
    await page.goBack();
    // The page that is left has the same size, so wait for the title first.
    await expect(page.locator("h1")).toHaveText(title);
    await expect(page.locator('[data-reader-size="xl"]')).toBeAttached();
    await page.waitForTimeout(300);
    await expect(page.locator("html")).not.toHaveAttribute("data-pulled");
  });

  test("the series card of the home page opens the list of all parts", async ({
    page,
  }) => {
    await page.goto("/ko/", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "전체 목차" }).click();
    await expect(page.locator("#archive-results")).toHaveText(/개의 연재$/);
    await expect(
      page.locator(
        '#main-content a[href^="/ko/entries/mcp-architecture-host-client-server/"]',
      ),
    ).toBeVisible();
  });

  test("About names the revealed email in the page language", async ({
    page,
  }) => {
    for (const [locale, reveal, label] of [
      ["ko", "이메일 주소 보기", "이메일"],
      ["en", "Reveal email address", "Email"],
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

  for (const [locale, heading, activeTopic, seriesLabel] of [
    ["ko", "아직 글이 없습니다", /^기술/, "연재 시리즈 보기"],
    ["en", "No entries yet", /^Tech/, "Browse series"],
  ] as const) {
    test(`an empty topic shelf in /${locale}/ states it has no entries and links to active content`, async ({
      page,
    }) => {
      await page.goto(`/${locale}/archive/?topic=travel`, {
        waitUntil: "networkidle",
      });
      await expect(
        page.getByRole("heading", { level: 2, name: heading }),
      ).toBeVisible();
      await expect(
        page.locator("#main-content").getByRole("searchbox"),
      ).toHaveCount(0);
      await expect(
        page.getByRole("link", { name: seriesLabel }),
      ).toHaveAttribute("href", `/${locale}/archive/?tab=series`);
      const activeLink = page
        .locator("#main-content")
        .getByRole("link", { name: activeTopic });
      await expect(activeLink).toHaveAttribute(
        "href",
        `/${locale}/archive/?topic=tech`,
      );
      await activeLink.click();
      await expect(page).toHaveURL(
        new RegExp(`/${locale}/archive/\\?topic=tech$`),
      );
      await expect(page.locator("#archive-results")).not.toHaveClass(/sr-only/);
    });
  }

  test("a filtered archive address hides the unfiltered page until the filter applies", async ({
    page,
  }) => {
    const mark = page.locator("html[data-archive-filter]");
    await page.goto("/ko/archive/?topic=tech");
    await expect(mark).toHaveCount(0);
    await expect(page.locator("h1")).toHaveText("기술");

    // Without the code of the site nothing applies the filter, and the page still shows.
    await page.route("**/_next/static/**/*.js", (route) =>
      route.fulfill({ contentType: "text/javascript", body: "" }),
    );
    await page.goto("/ko/archive/?topic=tech", {
      waitUntil: "domcontentloaded",
    });
    await expect(mark).toHaveCount(1);
    await expect(page.locator("h1")).toBeHidden();
    await expect(page.locator("h1")).toBeVisible();

    await page.goto("/ko/archive/", { waitUntil: "domcontentloaded" });
    await expect(mark).toHaveCount(0);
  });

  test("the archive menu separates active topics from empty shelves", async ({
    page,
  }) => {
    await page.goto("/ko/", { waitUntil: "networkidle" });
    await page
      .locator("[data-ds-floating-nav]")
      .getByRole("button", { name: "기록" })
      .click();
    const menu = page.locator("[popover]:popover-open");
    const activeHeading = menu.getByText("주제별 서재", { exact: true });
    const emptyHeading = menu.getByText("글이 없는 서재", { exact: true });
    await expect(activeHeading).toBeVisible();
    await expect(emptyHeading).toBeVisible();
    const activeBox = await activeHeading.boundingBox();
    const emptyBox = await emptyHeading.boundingBox();
    expect(activeBox!.y).toBeLessThan(emptyBox!.y);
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
    "/ko/archive/?topic=tech",
    "/ko/archive/?topic=daily",
    "/en/archive/?topic=daily",
    "/ko/archive/?tab=series",
    "/ko/archive/?tab=tags",
    "/ko/entries/mcp-architecture-host-client-server/",
    "/ko/pages/about/",
    "/ko/pages/about/experiences/",
    "/ko/pages/projects/",
    "/en/pages/projects/",
    "/en/pages/projects/?q=zzz",
    "/en/pages/about/",
    "/ko/pages/skills/",
    "/ko/pages/skills/ai/",
    "/en/privacy/",
  ]) {
    base(
      `has zero critical or serious axe violations on ${route}`,
      async ({ page }) => {
        await page.goto(route, { waitUntil: "networkidle" });
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();
        const blocking = results.violations.filter(
          (v) => v.impact === "critical" || v.impact === "serious",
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
