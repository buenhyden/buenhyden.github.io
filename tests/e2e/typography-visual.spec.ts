import { READER_ROUTES, READER_TITLES } from "../fixtures/reader-corpus.mjs";
import { expect, test, type Page } from "../fixtures/local-static";
import { readFile, readdir } from "node:fs/promises";

type CaptureState = Readonly<{
  path: string;
  language: "ko" | "en";
  heading: string;
  width: number;
  scheme: "light" | "dark";
  name: string;
}>;

async function awaitTypographyCaptureReady(
  page: Page,
  state: CaptureState,
): Promise<void> {
  await expect.poll(() => new URL(page.url()).pathname).toBe(state.path);
  const main = page.locator("main");
  const heading = main.locator("h1");
  await expect(main).toBeVisible();
  await expect(heading).toBeVisible();
  await expect(heading).toHaveText(state.heading);
  await expect(page.locator("html")).toHaveAttribute("lang", state.language);
  if (state.scheme === "dark") {
    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  } else {
    await expect(page.locator("html")).not.toHaveClass(/\bdark\b/);
  }

  await expect
    .poll(
      () =>
        page.evaluate((language) => {
          const title = document.querySelector<HTMLElement>("main h1");
          const body =
            document.querySelector<HTMLElement>("main p") ??
            document.querySelector<HTMLElement>("main");
          if (!title || !body) return { heading: "missing", body: "missing" };
          const variables = getComputedStyle(document.body);
          const firstFamily = (stack: string) =>
            stack
              .split(",")[0]
              ?.trim()
              .replace(/^(['"])(.*)\1$/, "$2");
          const sans = firstFamily(
            variables.getPropertyValue("--font-body-sans"),
          );
          const serif = firstFamily(
            variables.getPropertyValue("--font-display-serif"),
          );
          const inspect = (
            element: HTMLElement,
            family: string,
            fallback?: string,
          ) => {
            const style = getComputedStyle(element);
            const families = style.fontFamily
              .split(",")
              .map((item) => item.trim().replace(/^(['"])(.*)\1$/, "$2"));
            if (
              !family ||
              families[0] !== family ||
              (fallback && !families.includes(fallback))
            )
              return "wrong authority";
            const weight = Number(style.fontWeight);
            const matching = Array.from(document.fonts).filter((face) => {
              const faceFamily = face.family.replace(/^(['"])(.*)\1$/, "$2");
              const [minimum, maximum = minimum] = face.weight
                .split(" ")
                .map(Number);
              return (
                faceFamily === family &&
                face.style === style.fontStyle &&
                weight >= minimum &&
                weight <= maximum
              );
            });
            if (matching.length === 0) return "missing face";
            return "present";
          };
          return {
            heading: inspect(
              title,
              language === "ko" ? sans : serif,
              language === "en" ? sans : undefined,
            ),
            body: inspect(body, sans),
          };
        }, state.language),
      { timeout: 5000 },
    )
    .toEqual({ heading: "present", body: "present" });

  const loaded = await page.evaluate(async () => {
    const title = document.querySelector<HTMLElement>("main h1")!;
    const body =
      document.querySelector<HTMLElement>("main p") ??
      document.querySelector<HTMLElement>("main")!;
    const elements = [title, body];
    let timeoutId: number | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timeoutId = window.setTimeout(
        () =>
          reject(
            new Error("Required displayed font did not load within 5000 ms"),
          ),
        5000,
      );
    });
    const requiredFaces = Promise.all(
      elements.map(async (element) => {
        const style = getComputedStyle(element);
        const family = style.fontFamily.split(",")[0].trim();
        const weight = Number(style.fontWeight);
        const faces = await document.fonts.load(
          `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${family}`,
          element.textContent?.trim() || " ",
        );
        return faces.filter((face) => {
          const [minimum, maximum = minimum] = face.weight
            .split(" ")
            .map(Number);
          return (
            document.fonts.has(face) &&
            face.status === "loaded" &&
            face.family.replace(/^(['"])(.*)\1$/, "$2") ===
              family.replace(/^(['"])(.*)\1$/, "$2") &&
            face.style === style.fontStyle &&
            weight >= minimum &&
            weight <= maximum
          );
        }).length;
      }),
    );
    try {
      return await Promise.race([requiredFaces, timeout]);
    } finally {
      window.clearTimeout(timeoutId);
    }
  });
  expect(loaded[0]).toBeGreaterThan(0);
  expect(loaded[1]).toBeGreaterThan(0);

  await expect
    .poll(
      () =>
        heading.evaluate((element) => {
          const relevant = element.getAnimations().filter((animation) => {
            const endTime = animation.effect?.getComputedTiming().endTime;
            return (
              "animationName" in animation &&
              animation.animationName === "home-cover-typeset" &&
              Number.isFinite(endTime)
            );
          });
          return relevant.every(
            (animation) => animation.playState === "finished",
          )
            ? "ready"
            : "running";
        }),
      { timeout: 5000 },
    )
    .toBe("ready");
}

const syntheticState: CaptureState = {
  path: "/__typography-ready__/",
  language: "en",
  heading: "Expected heading",
  width: 390,
  scheme: "light",
  name: "synthetic-typography",
};

async function bundledFontRules() {
  const cssDirectory = "out/_next/static/css";
  const css = (
    await Promise.all(
      (await readdir(cssDirectory)).map((file) =>
        readFile(`${cssDirectory}/${file}`, "utf8"),
      ),
    )
  ).join("\n");
  const rules = css.match(/@font-face\{[^}]+\}/g) ?? [];
  const body = rules.filter((rule) => /font-family:bodySans;/.test(rule));
  const serif = rules.filter((rule) =>
    /font-family:"displaySerif";/.test(rule),
  );
  expect(body.length).toBeGreaterThanOrEqual(2);
  expect(serif.length).toBeGreaterThanOrEqual(1);
  return { body, serif };
}

type SyntheticFault =
  | "missing main"
  | "missing heading"
  | "wrong path"
  | "wrong heading"
  | "generic soft404"
  | "wrong locale"
  | "wrong theme"
  | "unsettled required face"
  | "missing required face"
  | "failed required face"
  | "unused font"
  | "unused same-family subset"
  | "pending local background"
  | "pending title animation"
  | "unrelated animation";

async function syntheticTypographyPage(
  page: Page,
  context: ReturnType<Page["context"]>,
  fault: SyntheticFault,
) {
  const { body, serif } = await bundledFontRules();
  let releasePending: (() => void) | undefined;
  let pendingStarted: Promise<unknown> | undefined;
  const pendingPath =
    fault === "unsettled required face"
      ? "/_next/static/media/"
      : "/__background__/";
  if (fault === "unsettled required face") {
    const fontUrl = body[0].match(/url\(([^)]+)\)/)?.[1];
    if (!fontUrl) throw new Error("Missing bundled body font URL");
    await context.route(`**${fontUrl}`, async (route) => {
      await new Promise<void>((resolve) => {
        releasePending = resolve;
      });
      await route.continue();
    });
    pendingStarted = page.waitForRequest((request) =>
      request.url().endsWith(fontUrl),
    );
  } else if (fault === "pending local background") {
    await context.route("**/__background__/", async (route) => {
      await new Promise<void>((resolve) => {
        releasePending = resolve;
      });
      await route.fulfill({ status: 200, body: "ready" });
    });
    pendingStarted = page.waitForRequest((request) =>
      request.url().endsWith(pendingPath),
    );
  }

  const fontRules = [
    ...body,
    ...(fault === "missing required face" ? [] : serif),
  ];
  if (fault === "failed required face") {
    fontRules.splice(
      body.length,
      1,
      '@font-face{font-family:"displaySerif";src:url(/__missing-required-font__.woff2);font-weight:400 700;font-style:normal}',
    );
  }
  if (fault === "unused font") {
    fontRules.push(
      '@font-face{font-family:"displayMono";src:url(/__unused-font__.woff2);font-weight:400;font-style:normal}',
    );
  }
  if (fault === "unused same-family subset") {
    fontRules[body.length] = fontRules[body.length].replace(
      /}$/,
      ";unicode-range:U+20-7E}",
    );
    fontRules.push(
      '@font-face{font-family:"displaySerif";src:url(/__unused-serif-subset__.woff2);font-weight:400 700;font-style:normal;unicode-range:U+F0000-F00FF}',
    );
  }
  const heading =
    fault === "wrong heading"
      ? "Wrong heading"
      : fault === "generic soft404"
        ? "Not Found"
        : syntheticState.heading;
  const animateTitle = fault === "pending title animation";
  const animateSibling = fault === "unrelated animation";
  const animationCss =
    animateTitle || animateSibling
      ? "@keyframes home-cover-typeset{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(-0.08em 0)}}.home-cover-typeset{animation:home-cover-typeset 520ms linear both}"
      : "";
  const html = `<!doctype html><html lang="${fault === "wrong locale" ? "ko" : "en"}" class="${fault === "wrong theme" ? "dark" : ""}"><head><meta charset="utf-8"><style>${fontRules.join("\n")}${animationCss}body{--font-body-sans:bodySans;--font-display-serif:displaySerif;--font-display-active:var(--font-display-serif),var(--font-body-sans);font-family:var(--font-body-sans);font-weight:400}h1{font-family:var(--font-display-active);font-weight:600}</style></head><body>${fault === "missing main" ? "" : `<main>${fault === "missing heading" ? "" : `<h1${animateTitle ? ' class="home-cover-typeset"' : ""}>${heading}</h1>`}<p>Visible body copy is ready.</p>${animateSibling ? '<div class="home-cover-typeset">Unrelated motion</div>' : ""}</main>`}${fault === "pending local background" ? '<script>fetch("/__background__/")</script>' : ""}${animateTitle || animateSibling ? '<script>document.querySelector(".home-cover-typeset").getAnimations()[0].pause()</script>' : ""}</body></html>`;
  await context.route("**/__typography-ready__/", (route) =>
    route.fulfill({ status: 200, contentType: "text/html", body: html }),
  );
  await page.goto(syntheticState.path, { waitUntil: "domcontentloaded" });
  if (pendingStarted) await pendingStarted;
  if (animateTitle || animateSibling) {
    const playState = await page
      .locator(".home-cover-typeset")
      .evaluate((element) => element.getAnimations()[0]?.playState);
    expect(playState).toBe("paused");
  }
  if (fault === "unused same-family subset") {
    await expect(
      page.evaluate(() =>
        document.fonts.load(
          '600 32px "displaySerif"',
          String.fromCodePoint(0xf0000),
        ),
      ),
    ).rejects.toThrow();
  }
  return () => releasePending?.();
}

for (const fault of [
  "pending local background",
  "unused font",
  "unused same-family subset",
  "unrelated animation",
] as const) {
  test(`ready typography ignores ${fault}`, async ({ page, context }) => {
    const release = await syntheticTypographyPage(page, context, fault);
    let captures = 0;
    try {
      if (fault === "pending local background") {
        await expect(
          page.waitForLoadState("networkidle", { timeout: 5000 }),
        ).rejects.toThrow();
      }
      await awaitTypographyCaptureReady(page, syntheticState);
      captures += 1;
      expect(captures).toBe(1);
    } finally {
      release();
      await context.unrouteAll({ behavior: "wait" });
    }
  });
}

test("ready typography continues after title animation finishes", async ({
  page,
  context,
}) => {
  const release = await syntheticTypographyPage(
    page,
    context,
    "pending title animation",
  );
  let captures = 0;
  try {
    const ready = awaitTypographyCaptureReady(page, syntheticState);
    await page.locator("main h1").evaluate((element) => {
      const animation = element.getAnimations()[0];
      if (!animation || animation.playState !== "paused")
        throw new Error("Expected paused title animation");
      animation.finish();
    });
    await ready;
    captures += 1;
    expect(captures).toBe(1);
  } finally {
    release();
    await context.unrouteAll({ behavior: "wait" });
  }
});

for (const fault of [
  "missing main",
  "missing heading",
  "wrong path",
  "wrong heading",
  "generic soft404",
  "wrong locale",
  "wrong theme",
  "unsettled required face",
  "missing required face",
  "failed required face",
  "pending title animation",
] as const) {
  test(`rejects typography readiness with ${fault}`, async ({
    page,
    context,
  }) => {
    const release = await syntheticTypographyPage(page, context, fault);
    const expected: CaptureState = {
      ...syntheticState,
      path:
        fault === "wrong path"
          ? "/__different-expected-route__/"
          : syntheticState.path,
    };
    let captures = 0;
    const capture = async () => {
      await awaitTypographyCaptureReady(page, expected);
      captures += 1;
    };
    try {
      await expect(capture()).rejects.toThrow();
      expect(captures).toBe(0);
    } finally {
      release();
      await context.unrouteAll({ behavior: "wait" });
    }
  });
}

const routes = [
  { path: "/", language: "ko", surface: "home" },
  { path: "/en/", language: "en", surface: "home" },
  { path: READER_ROUTES.essay, language: "ko", surface: "reader" },
  {
    path: READER_ROUTES.essayEn,
    language: "en",
    surface: "reader",
  },
] as const;

const widths = [320, 390, 768, 1024, 1440] as const;

const roleRoutes = [
  {
    path: "/posts/",
    language: "ko",
    role: "type-page-title",
    evidence: { width: 320, scheme: "light", name: "posts-ko-320-light" },
  },
  {
    path: "/en/blog/",
    language: "en",
    role: "type-page-title",
    evidence: { width: 1440, scheme: "dark", name: "blog-en-1440-dark" },
  },
  {
    path: "/til/",
    language: "ko",
    role: "type-page-title",
    evidence: undefined,
  },
  {
    path: READER_ROUTES.technical,
    language: "ko",
    role: "type-reader-title",
    evidence: {
      width: 1440,
      scheme: "light",
      name: "technical-reader-ko-1440-light",
    },
  },
  {
    path: READER_ROUTES.essayEn,
    language: "en",
    role: "type-reader-title",
    evidence: undefined,
  },
  {
    path: READER_ROUTES.til,
    language: "ko",
    role: "type-reader-title",
    evidence: {
      width: 320,
      scheme: "dark",
      name: "til-reader-ko-320-dark",
    },
  },
  {
    path: "/search/?q=algorithm",
    language: "ko",
    role: "type-page-title",
    evidence: undefined,
  },
  {
    path: "/about/",
    language: "ko",
    role: "type-page-title",
    evidence: undefined,
  },
] as const;

async function readTypography(page: Page, expectedLanguage: "ko" | "en") {
  await expect(page.locator("html")).toHaveAttribute("lang", expectedLanguage);

  await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load("16px bodySans"),
      document.fonts.load('16px "displaySerif"'),
    ]);
  });

  return page.evaluate(() => {
    const title = document.querySelector("h1");
    const body = document.body;
    const prose = document.querySelector(".type-reader-prose");
    if (!title) throw new Error("Missing page title");

    const titleStyle = getComputedStyle(title);
    const bodyStyle = getComputedStyle(body);
    const titleBox = title.getBoundingClientRect();
    const proseStyle = prose ? getComputedStyle(prose) : null;
    const proseBox = prose?.getBoundingClientRect();

    return {
      language: document.documentElement.lang,
      authorityFontsReady:
        document.fonts.check("16px bodySans") &&
        document.fonts.check('16px "displaySerif"'),
      overflow:
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
      titleFirstFamily: titleStyle.fontFamily.split(",")[0]?.trim(),
      bodyFirstFamily: bodyStyle.fontFamily.split(",")[0]?.trim(),
      displayActive: titleStyle
        .getPropertyValue("--font-display-active")
        .trim(),
      titleSize: Number.parseFloat(titleStyle.fontSize),
      titleLineHeight: Number.parseFloat(titleStyle.lineHeight),
      titleRight: titleBox.right,
      viewportWidth: document.documentElement.clientWidth,
      proseWidth: proseBox?.width ?? null,
      proseSize: proseStyle ? Number.parseFloat(proseStyle.fontSize) : null,
      proseLineHeight: proseStyle
        ? Number.parseFloat(proseStyle.lineHeight)
        : null,
    };
  });
}

test("uses separate bundled display authorities for Korean and English", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });

  await page.goto("/", { waitUntil: "domcontentloaded" });
  const korean = await readTypography(page, "ko");

  await page.goto("/en/", { waitUntil: "domcontentloaded" });
  const english = await readTypography(page, "en");

  expect(korean.language).toBe("ko");
  expect(english.language).toBe("en");
  expect(korean.authorityFontsReady).toBe(true);
  expect(english.authorityFontsReady).toBe(true);
  expect(korean.displayActive).toContain("bodySans");
  expect(english.displayActive).toContain("displaySerif");
  expect(korean.titleFirstFamily).toBe(korean.bodyFirstFamily);
  expect(english.titleFirstFamily).not.toBe(english.bodyFirstFamily);
});

for (const route of routes) {
  for (const width of widths) {
    test(`keeps real Korean and English copy readable at ${route.path} at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(route.path, { waitUntil: "domcontentloaded" });
      const metrics = await readTypography(page, route.language);

      expect(metrics.language).toBe(route.language);
      expect(metrics.authorityFontsReady).toBe(true);
      expect(metrics.overflow).toBe(false);
      expect(metrics.titleRight).toBeLessThanOrEqual(
        metrics.viewportWidth + 0.5,
      );
      expect(metrics.titleSize).toBeGreaterThanOrEqual(32);
      expect(metrics.titleSize).toBeLessThanOrEqual(68);
      expect(
        metrics.titleLineHeight / metrics.titleSize,
      ).toBeGreaterThanOrEqual(1.05);
      expect(metrics.titleLineHeight / metrics.titleSize).toBeLessThanOrEqual(
        1.25,
      );

      if (route.surface === "reader") {
        expect(metrics.proseWidth).not.toBeNull();
        expect(metrics.proseWidth!).toBeLessThanOrEqual(720.5);
        expect(metrics.proseSize!).toBeGreaterThanOrEqual(16);
        expect(
          metrics.proseLineHeight! / metrics.proseSize!,
        ).toBeGreaterThanOrEqual(1.7);
      }
    });
  }
}

test("preserves reflow in dark mode, reduced motion, and 200% text scaling", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto(READER_ROUTES.essay, {
    waitUntil: "domcontentloaded",
  });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "200%";
  });

  const metrics = await readTypography(page, "ko");
  expect(page.locator("html")).toHaveClass(/dark/);
  expect(metrics.overflow).toBe(false);
  expect(metrics.titleRight).toBeLessThanOrEqual(metrics.viewportWidth + 0.5);
});

test("keeps the shared title roles optically stable across page families", async ({
  page,
}, testInfo) => {
  for (const route of roleRoutes) {
    for (const width of [320, 1440] as const) {
      const scheme = route.evidence?.scheme ?? "light";
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: width === 320 ? 844 : 1024 });
      const response = await page.goto(route.path, {
        waitUntil: "domcontentloaded",
      });
      expect(response?.status()).toBe(200);
      await page.evaluate(async () => {
        await document.fonts.ready;
      });

      // Client-rendered surfaces can remount the title after DOMContentLoaded.
      const title = page.locator("h1");
      await expect(title).toBeVisible();
      const metrics = await title.evaluate(
        (title, { expectedRole }) => {
          const surface = title.closest<HTMLElement>("[data-surface]");
          if (!surface) throw new Error("Missing title surface");
          const style = getComputedStyle(title);
          const size = Number.parseFloat(style.fontSize);
          const lineHeight = Number.parseFloat(style.lineHeight);
          return {
            hasRole: title.classList.contains(expectedRole),
            surfaceLanguage: surface.lang,
            weight: style.fontWeight,
            size,
            lineHeightRatio: lineHeight / size,
            overflow:
              document.documentElement.scrollWidth >
              document.documentElement.clientWidth,
          };
        },
        { expectedRole: route.role },
      );

      expect(metrics.hasRole).toBe(true);
      expect(metrics.surfaceLanguage).toBe(route.language);
      expect(metrics.weight).toBe("600");
      expect(metrics.size).toBeGreaterThanOrEqual(
        route.role === "type-reader-title" ? 28 : 32,
      );
      expect(metrics.size).toBeLessThanOrEqual(44);
      expect(metrics.lineHeightRatio).toBeGreaterThanOrEqual(1.1);
      expect(metrics.lineHeightRatio).toBeLessThanOrEqual(1.24);
      expect(metrics.overflow).toBe(false);

      if (route.evidence?.width === width) {
        await page.screenshot({
          path: testInfo.outputPath(`${route.evidence.name}.png`),
          fullPage: false,
        });
      }
    }
  }
});

test("renders code and metadata at their shared data-role sizes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(READER_ROUTES.til, {
    waitUntil: "domcontentloaded",
  });

  const roleMetrics = await page.evaluate(() => {
    const meta = document.querySelector<HTMLElement>(".type-meta");
    const code = document.querySelector<HTMLElement>(
      ".code-block-wrapper pre, .type-code-block",
    );
    if (!meta || !code) throw new Error("Missing data typography roles");
    const metaStyle = getComputedStyle(meta);
    const codeStyle = getComputedStyle(code);
    return {
      metaSize: Number.parseFloat(metaStyle.fontSize),
      codeSize: Number.parseFloat(codeStyle.fontSize),
      codeLineHeight: Number.parseFloat(codeStyle.lineHeight),
      codeFamily: codeStyle.fontFamily,
    };
  });

  expect(roleMetrics.metaSize).toBe(13);
  expect(roleMetrics.codeSize).toBe(14);
  expect(roleMetrics.codeLineHeight / roleMetrics.codeSize).toBeCloseTo(1.7, 1);
  expect(roleMetrics.codeFamily.toLowerCase()).toContain("displaymono");
});

test("captures representative bilingual typography evidence", async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => localStorage.setItem("theme", "system"));
  const states = [
    {
      path: "/",
      language: "ko",
      heading: "기록과 생각", // the authored editor note is the cover without a lead
      width: 390,
      scheme: "light",
      name: "home-ko-390-light",
    },
    {
      path: "/en/",
      language: "en",
      heading: "Notes and reflections",
      width: 1440,
      scheme: "dark",
      name: "home-en-1440-dark",
    },
    {
      path: READER_ROUTES.essay,
      language: "ko",
      heading: READER_TITLES.essay,
      width: 390,
      scheme: "dark",
      name: "reader-ko-390-dark",
    },
    {
      path: READER_ROUTES.essayEn,
      language: "en",
      heading: READER_TITLES.essay,
      width: 1440,
      scheme: "light",
      name: "reader-en-1440-light",
    },
  ] as const satisfies readonly CaptureState[];

  for (const state of states) {
    await page.emulateMedia({ colorScheme: state.scheme });
    await page.setViewportSize({ width: state.width, height: 1000 });
    await page.goto(state.path, { waitUntil: "domcontentloaded" });
    await awaitTypographyCaptureReady(page, state);
    await page.screenshot({
      path: testInfo.outputPath(`${state.name}.png`),
      fullPage: false,
    });
  }
});
