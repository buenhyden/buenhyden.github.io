import AxeBuilder from "@axe-core/playwright";
import {
  createStoryTimeline,
  storySceneAnchor,
} from "@buenhyden/design-system/core/story-math";
import {
  findStoryBoundaryProblems,
  measureTextContrast,
  textProblems,
} from "@buenhyden/design-system/testing/playwright";
import { expect, test, type Page } from "@playwright/test";

const STORY = "[data-ds-story]";
const SCENES = `${STORY} [data-ds-story-scene]`;
const TOPICS = ["daily", "travel", "learning", "tech", "making", "culture"];
const TIMELINE = createStoryTimeline(6);
const SIZES = [
  { width: 375, height: 812 },
  { width: 744, height: 1133 },
  { width: 768, height: 954 },
  { width: 768, height: 1024 },
  { width: 1024, height: 1366 },
  { width: 1440, height: 900 },
];

/** Opens the story and waits until its script has measured the stage. */
async function openStory(page: Page, locale = "ko") {
  await page.goto(`/${locale}/story/`);
  await page.waitForFunction(() =>
    document
      .querySelector<HTMLElement>("[data-ds-stage]")
      ?.style.getPropertyValue("--ds-range-start"),
  );
}

async function decodePictures(page: Page, index: number) {
  const scene = page.locator(SCENES).nth(index);
  await expect(scene).toHaveAttribute("data-ds-current", "true");
  await scene.evaluate((el) =>
    Promise.all(
      [...el.querySelectorAll("img")].map((img) =>
        img.decode().catch(() => undefined),
      ),
    ),
  );
}

/** Scrolls to the moment in which a scene stands still, with its pictures decoded. */
async function showScene(page: Page, index: number) {
  await page.locator(STORY).evaluate(
    (track, p) => {
      const stage = track.firstElementChild as HTMLElement;
      window.scrollTo({
        top: p * (track.clientHeight - stage.clientHeight),
        behavior: "instant",
      });
    },
    storySceneAnchor(TIMELINE, index),
  );
  await decodePictures(page, index);
}

/** Opens a scene with `?p=`, which pins it: the contrast is read from a picture of the whole page. */
async function openStill(page: Page, locale: string, index: number) {
  await page.goto(`/${locale}/story/?p=${storySceneAnchor(TIMELINE, index)}`);
  await page.waitForFunction(
    () =>
      document.querySelector<HTMLElement>("[data-ds-stage]")?.dataset
        .qaLockedProgress !== undefined,
  );
  await decodePictures(page, index);
}

test.describe("Story page", () => {
  for (const locale of ["ko", "en"]) {
    test(`/${locale}/story/ has six scenes, is in the sitemap and is linked from the home page`, async ({
      page,
      request,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (err) => errors.push(err.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });
      await openStory(page, locale);
      await expect(page.locator(SCENES)).toHaveCount(6);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(
        page.locator('meta[name="robots"][content*="noindex"]'),
      ).toHaveCount(0);
      expect(await (await request.get("/sitemap.xml")).text()).toContain(
        `/${locale}/story/</loc>`,
      );
      const index = await request.get(`/search-index.${locale}.json`);
      expect(index.ok()).toBe(true);
      expect(await index.text()).not.toContain(`/${locale}/story/`);
      const pictures: string[] = [];
      page.on("request", (req) => {
        if (req.url().includes("/parallax/story/")) pictures.push(req.url());
      });
      await page.goto(`/${locale}/`);
      // One link below the cover, none in the menu; the home page loads no picture of the story.
      const link = page.locator('a[href*="/story/"]');
      await expect(link).toHaveCount(1);
      await page.waitForLoadState("networkidle");
      expect(pictures).toEqual([]);
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(40);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/story/$`));
      expect(errors).toEqual([]);
    });
  }

  test("no button of the story or topic of the home page opens an empty list", async ({
    page,
    request,
  }) => {
    const { documents } = await (
      await request.get("/search-index.ko.json")
    ).json();
    const written = new Set(
      documents
        .filter((d: { kind: string }) => d.kind === "entry")
        .map((d: { topic: string }) => d.topic),
    );
    expect(written.size).toBeGreaterThan(0);
    // The address filters the list only after hydration, so wait for the title of the topic.
    const cards = page.locator('#archive-results ~ * a[href*="/ko/entries/"]');
    for (const topic of written) {
      await page.goto(`/ko/archive/?topic=${topic}`);
      await expect(page.locator("h1")).not.toHaveText("기록 아카이브");
      await expect(cards.first()).toBeVisible();
    }

    const empty = TOPICS.filter((topic) => !written.has(topic));
    for (const path of ["/ko/story/", "/ko/"]) {
      await page.goto(path);
      // The page has arrived once its link to the archive is there.
      await expect(
        page.locator('a[href*="/ko/archive/"]').first(),
      ).toBeAttached();
      for (const topic of empty) {
        await expect(
          page.locator(`main a[href*="topic=${topic}"]`),
        ).toHaveCount(0);
      }
    }
    await page.goto("/ko/story/");
    const buttons = page.locator(`${SCENES} .ds-story-actions a`);
    await expect(buttons.first()).toHaveAttribute("href", "/ko/archive/");
    await expect(buttons.last()).toHaveAttribute("href", "/ko/archive/");
  });

  test("the menu is away on the opening frame and comes with the scroll", async ({
    page,
  }) => {
    await openStory(page);
    const header = page.locator("[data-ds-floating-nav]");
    await expect(header).toHaveAttribute("inert", "");
    await showScene(page, 1);
    await expect(header).not.toHaveAttribute("inert", "");
    await page.goto("/ko/");
    await expect(header).not.toHaveAttribute("inert", "");
  });

  test("the first load asks for the pictures of the opening scene only", async ({
    page,
  }) => {
    const pictures: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/parallax/story/")) {
        pictures.push(new URL(req.url()).pathname);
      }
    });
    await openStory(page);
    await page.waitForLoadState("networkidle");
    expect(pictures).toHaveLength(3);
    expect(pictures.every((path) => /\/s1-/.test(path))).toBe(true);
  });

  for (const [viewport, colorScheme, locale] of SIZES.flatMap((size) =>
    (["light", "dark"] as const).flatMap((mode) =>
      ["ko", "en"].map((lang) => [size, mode, lang] as const),
    ),
  )) {
    const title = `every scene of /${locale}/story/ can be read at ${viewport.width}x${viewport.height} in ${colorScheme} mode`;
    // CI leaves this tag out of publication pull requests: no post changes a scene.
    test(title, { tag: "@story-matrix" }, async ({ page }) => {
      test.slow();
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme });
      for (let index = 0; index < 6; index += 1) {
        await openStill(page, locale, index);
        expect(
          textProblems(await measureTextContrast(page)),
          `scene ${index + 1}`,
        ).toEqual([]);
      }
      await openStory(page, locale);
      expect(await findStoryBoundaryProblems(page)).toEqual([]);
      await showScene(page, 0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes[0].html])).toEqual(
        [],
      );
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth,
        ),
      ).toBeLessThanOrEqual(0);
    });
  }

  test("reduced motion stacks the scenes with all their text", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/ko/story/");
    await expectStacked(page);
  });

  for (const locale of ["ko", "en"]) {
    test(`the stacked scenes of /${locale}/story/ can be read on an upright tablet`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 768, height: 954 });
      await page.emulateMedia({
        colorScheme: "light",
        reducedMotion: "reduce",
      });
      await page.goto(`/${locale}/story/`);
      for (const scene of await page.locator(SCENES).all()) {
        await scene.scrollIntoViewIfNeeded();
        await scene.evaluate((el) =>
          Promise.all(
            [...el.querySelectorAll("img")].map((img) =>
              img.decode().catch(() => undefined),
            ),
          ),
        );
      }
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" }),
      );
      // The menu fades out at the top; its text is not part of the story.
      await expect(page.locator("[data-ds-floating-nav]")).toHaveCSS(
        "opacity",
        "0",
      );
      expect(textProblems(await measureTextContrast(page))).toEqual([]);
    });
  }

  // On such a low screen the scenes are stacked, so one measurement covers all six.
  for (const [viewport, locale] of [
    { width: 568, height: 320 },
    { width: 812, height: 375 },
    { width: 932, height: 430 },
  ].flatMap((size) => ["ko", "en"].map((lang) => [size, lang] as const))) {
    test(`the scenes of /${locale}/story/ can be read at night on a phone held sideways at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ colorScheme: "dark" });
      await page.goto(`/${locale}/story/?p=0`);
      // The night pictures arrive with the script.
      await page.waitForFunction(
        () =>
          document.querySelector<HTMLElement>("[data-ds-stage]")?.dataset
            .qaLockedProgress !== undefined,
      );
      await expectStacked(page);
      await page.locator(SCENES).evaluateAll((scenes) =>
        Promise.all(
          scenes.flatMap((scene) =>
            [...scene.querySelectorAll("img")].map((img) => {
              img.loading = "eager";
              return img.decode().catch(() => undefined);
            }),
          ),
        ),
      );
      const measured = await measureTextContrast(page);
      // Only the text of a scene has a deviation: six titles and five lines under them, less the cover.
      expect(
        measured.filter(({ deviation }) => deviation !== undefined),
      ).toHaveLength(10);
      expect(textProblems(measured)).toEqual([]);
    });
  }

  test("the scenes are stacked without JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/ko/story/");
    // The menu stands above the scenes here, and its height changes when the font arrives.
    await page.evaluate(() => document.fonts.ready);
    await expectStacked(page);
    await context.close();
  });
});

async function expectStacked(page: Page) {
  const scenes = await page.locator(SCENES).all();
  expect(scenes).toHaveLength(6);
  let bottom = -1;
  for (const scene of scenes) {
    const box = (await scene.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(bottom - 1);
    bottom = box.y + box.height;
    await expect(scene.getByRole("heading")).toHaveCSS("opacity", "1");
  }
  // The scenes with a button that does not depend on a topic.
  for (const i of [0, 2, 5]) {
    await expect(scenes[i].getByRole("link")).toBeVisible();
  }
}

test.describe("From a card to its page", () => {
  /** Names of the picture and title pairs that the browser moved while the entry opened. */
  async function openEntry(page: Page) {
    await page.addInitScript(() => {
      const names = new Set<string>();
      Object.assign(window, { movedPairs: names });
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (options) => {
        const transition = start(options as ViewTransitionUpdateCallback);
        transition.ready
          .then(() => {
            for (const animation of document.getAnimations()) {
              const name = (
                animation.effect as KeyframeEffect
              ).pseudoElement?.match(
                /group\((ds-(?:image|title)-[^)]+)\)/,
              )?.[1];
              if (name) names.add(name);
            }
          })
          .catch(() => undefined);
        return transition;
      };
    });
    await page.goto("/ko/archive/", { waitUntil: "networkidle" });
    // Any card will do: a named post moves to the next page as posts are added.
    const card = page.locator('main a[href^="/ko/entries/"]').first();
    const slug = (await card.getAttribute("href"))?.split("/")[3];
    await card.click();
    await expect(page).toHaveURL(new RegExp(`/ko/entries/${slug}/`));
    await expect(page.locator("article h1")).toBeVisible();
    const moved = () =>
      page.evaluate(() =>
        [
          ...(window as unknown as { movedPairs: Set<string> }).movedPairs,
        ].sort(),
      );
    return { slug, moved };
  }

  test("the picture and the title of the card move into the header", async ({
    page,
  }) => {
    const { slug, moved } = await openEntry(page);
    await expect.poll(moved).toEqual([`ds-image-${slug}`, `ds-title-${slug}`]);
  });

  test("the page changes at once with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { moved } = await openEntry(page);
    await page.waitForTimeout(500);
    expect(await moved()).toEqual([]);
  });
});

test.describe("Series", () => {
  test("a post leads to the other parts of its series", async ({ page }) => {
    await page.goto("/ko/entries/agent-memory-retrieval/?from=all");
    const box = page.locator("details", { hasText: "이 글이 속한 시리즈" });
    await expect(box).toContainText("2/4");
    const parts = box.getByRole("link");
    await expect(parts).toHaveCount(4);
    await expect(parts.nth(1)).toHaveAttribute("aria-current", "page");
    await parts.nth(2).click();
    await expect(page).toHaveURL(
      /\/ko\/entries\/llm-evaluation-graders-regression\/\?from=all$/,
    );
    await expect(box).toContainText("3/4");
  });

  for (const [slug, isInSeries] of [
    ["agent-memory-retrieval", true],
    ["sql-index-design", false],
  ] as const) {
    test(`${slug} ends with two other entries of its topic`, async ({
      page,
    }) => {
      await page.goto(`/ko/entries/${slug}/?from=all`);
      const related = page.getByRole("region", { name: "같은 주제의 글" });
      await expect(related.getByRole("article")).toHaveCount(2);
      // The address of the reader reaches the links with hydration.
      await expect(related.getByRole("link").first()).toHaveAttribute(
        "href",
        /\?from=all$/,
      );
      const parts = page
        .locator("details", { hasText: "이 글이 속한 시리즈" })
        .getByRole("link");
      await expect(parts).toHaveCount(isInSeries ? 4 : 0);
      const slugsOf = (links: Element[]) =>
        links.map((a) => a.getAttribute("href")!.split("/")[3]);
      const shown = await related.getByRole("link").evaluateAll(slugsOf);
      const left = [slug, ...(await parts.evaluateAll(slugsOf))];
      expect(shown.filter((item) => left.includes(item))).toEqual([]);
      await related.getByRole("link").first().click();
      await expect(page).toHaveURL(new RegExp(`/${shown[0]}/\\?from=all$`));
    });
  }

  test("the home page shows three of the four parts and starts the first", async ({
    page,
  }) => {
    await page.goto("/ko/");
    const series = page.getByRole("region", { name: "연재 시리즈" });
    await expect(series.getByText("1/4", { exact: true })).toBeVisible();
    await expect(series.getByRole("listitem")).toHaveCount(3);
    await series.getByRole("link", { name: /^1편부터 읽기/ }).click();
    await expect(page).toHaveURL(
      /\/ko\/entries\/agent-memory-boundaries\/\?from=tech$/,
    );
  });
});
