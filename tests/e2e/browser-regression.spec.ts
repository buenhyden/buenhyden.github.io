import { CONTENT_ROOT } from "../../scripts/lib/workspace/repository-layout.mjs";
import { selectContent } from "../../scripts/lib/content/content-selection.mjs";
import { parseMarkdownDocument } from "../../scripts/lib/docs/governed-markdown-parsing.mjs";
import { splitTravelMarkdownAtMapMarker } from "../../src/lib/content/travel-map";
import { expect, test } from "../fixtures/local-static";
import fs from "node:fs";
import path from "node:path";

const exportRoot = process.env.TEST_EXPORT_DIR
  ? path.resolve(process.env.TEST_EXPORT_DIR)
  : path.join(process.cwd(), "out");
const requestedProfile = process.env.BLOG_ENV ?? "production";
if (requestedProfile !== "production" && requestedProfile !== "development") {
  throw new TypeError("BLOG_ENV must be development or production");
}
const editorialProfile: "development" | "production" = requestedProfile;

type RouteMapNode = {
  kind: "section" | "page" | "term";
  routePath: string;
  segments: string[];
  sourcePath: string;
  isAlias?: boolean;
  isBranch?: boolean;
  meta?: {
    title?: unknown;
    link?: unknown;
    draft?: boolean;
  };
};

function routeExists(routePath: string): boolean {
  const htmlPath = path.join(
    exportRoot,
    ...routePath.split("/").filter(Boolean),
    "index.html",
  );
  return fs.existsSync(htmlPath);
}

function readBuiltRoute(routePath: string): string | null {
  const htmlPath = path.join(
    exportRoot,
    ...routePath.split("/").filter(Boolean),
    "index.html",
  );
  if (!fs.existsSync(htmlPath)) return null;
  return fs.readFileSync(htmlPath, "utf8");
}

function readSourceForNode(node: RouteMapNode): string | null {
  const sourcePath = path.join(CONTENT_ROOT, node.sourcePath);
  if (!fs.existsSync(sourcePath)) return null;
  return fs.readFileSync(sourcePath, "utf8");
}

function hasSelectablePublicGeo(
  source: string,
  sourcePath: string,
  renderedHtml: string,
  profile: "development" | "production" = editorialProfile,
): boolean {
  const parsed = parseMarkdownDocument(source, sourcePath);
  if (parsed.findings.length)
    throw new TypeError("Invalid content frontmatter");
  const meta = parsed.frontmatter as Record<string, unknown>;
  const normalized = `content/${sourcePath.replaceAll("\\", "/").replace(/^content\//u, "")}`;
  const selected = selectContent(meta, { profile, sourcePath: normalized });
  // The server-rendered slot is emitted only after the real renderer has
  // validated the geo object; LOC-01=B/LOC-02=A needs no opt-in and an
  // authored false withholds the place.
  return (
    selected.included &&
    meta.location_public !== false &&
    renderedHtml.includes('data-travel-map-slot="inline"')
  );
}

function getMetaString(
  node: RouteMapNode,
  field: keyof NonNullable<RouteMapNode["meta"]>,
) {
  const value = node.meta?.[field];
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readRouteMap(): Record<string, RouteMapNode> {
  const routeMapPath = path.join(
    process.cwd(),
    "src",
    "generated",
    "route-map.json",
  );
  return JSON.parse(fs.readFileSync(routeMapPath, "utf8")) as Record<
    string,
    RouteMapNode
  >;
}

const routeMap = readRouteMap();
const publicDocumentationNodes = Object.values(routeMap).filter((node) => {
  const descendants = node.segments.slice(1);
  const isDateBucket =
    node.kind === "section" &&
    descendants.length > 0 &&
    descendants.every((segment) => /^\d{1,4}$/.test(segment));
  const isReaderDocument =
    node.kind === "page" ||
    (node.kind === "section" &&
      !isDateBucket &&
      (!node.isBranch || node.segments.length > 1));

  return (
    isReaderDocument &&
    !node.isAlias &&
    node.meta?.draft !== true &&
    node.routePath.startsWith("/posts/") &&
    !node.routePath.startsWith("/en/") &&
    routeExists(node.routePath)
  );
});

const documentationNode =
  publicDocumentationNodes.find((node) => node.segments.length >= 3) ??
  publicDocumentationNodes[0] ??
  null;

// Exercise the actual export without assuming a published sample corpus.
const taxonomyIndex = JSON.parse(
  fs.readFileSync(path.join(exportRoot, "taxonomy-index.json"), "utf8"),
).localized.ko as {
  categories: Array<{ slug: string }>;
  tags: Array<{ slug: string }>;
};

const aboutProjectWithExternalLink =
  Object.values(routeMap).find((node) => {
    if (
      node.kind !== "page" ||
      !node.routePath.startsWith("/about/projects/") ||
      node.routePath === "/about/projects/" ||
      node.routePath.startsWith("/en/")
    ) {
      return false;
    }

    return getMetaString(node, "link") != null;
  }) ?? null;

const aboutProjectExternalLink = aboutProjectWithExternalLink
  ? getMetaString(aboutProjectWithExternalLink, "link")
  : null;

const tableRoute =
  Object.values(routeMap).find((node) => {
    if (
      node.kind !== "page" ||
      node.routePath.startsWith("/en/") ||
      !routeExists(node.routePath)
    ) {
      return false;
    }

    return readBuiltRoute(node.routePath)?.includes("<table") ?? false;
  })?.routePath ?? null;

const codeBlockRoute =
  Object.values(routeMap).find((node) => {
    if (
      node.kind !== "page" ||
      node.routePath.startsWith("/en/") ||
      !routeExists(node.routePath)
    ) {
      return false;
    }

    return (
      readBuiltRoute(node.routePath)?.includes("code-block-wrapper") ?? false
    );
  })?.routePath ?? null;

const geoRoute =
  Object.values(routeMap).find((node) => {
    if (
      node.kind !== "page" ||
      node.isAlias ||
      node.routePath.startsWith("/en/") ||
      !routeExists(node.routePath)
    ) {
      return false;
    }

    const source = readSourceForNode(node);
    if (!source) return false;
    return hasSelectablePublicGeo(
      source,
      node.sourcePath,
      readBuiltRoute(node.routePath) ?? "",
    );
  })?.routePath ?? null;

const anchoredGeoRoute =
  Object.values(routeMap).find((node) => {
    if (
      node.kind !== "page" ||
      node.isAlias ||
      node.routePath.startsWith("/en/") ||
      !routeExists(node.routePath)
    ) {
      return false;
    }

    const source = readSourceForNode(node);
    if (!source) return false;

    return (
      hasSelectablePublicGeo(
        source,
        node.sourcePath,
        readBuiltRoute(node.routePath) ?? "",
      ) && splitTravelMarkdownAtMapMarker(source).hasMarker
    );
  })?.routePath ?? null;

const detailRoute = documentationNode?.routePath ?? "/posts/";

test("geo sample selection follows authored privacy and draft policy", () => {
  const sourcePath = "entries/synthetic-geo/_index.md";
  const base =
    "---\nlocation: Example\nlocation_public: true\ngeo:\n  latitude: 0\n  longitude: 0\n";
  const slot = '<div data-travel-map-slot="inline">';
  expect(
    hasSelectablePublicGeo(
      `${base}draft: false\n---\n`,
      sourcePath,
      slot,
      "production",
    ),
  ).toBe(true);
  expect(
    hasSelectablePublicGeo(
      `${base}draft: true\n---\n`,
      sourcePath,
      slot,
      "production",
    ),
  ).toBe(false);
  expect(
    hasSelectablePublicGeo(
      `${base}draft: true\n---\n`,
      sourcePath,
      slot,
      "development",
    ),
  ).toBe(true);
  expect(
    hasSelectablePublicGeo(
      `${base.replace("location_public: true", "location_public: false")}draft: false\n---\n`,
      sourcePath,
      slot,
    ),
  ).toBe(false);
  expect(
    hasSelectablePublicGeo(`${base}draft: false\n---\n`, sourcePath, ""),
  ).toBe(false);
  expect(
    hasSelectablePublicGeo(
      `${base.replace("location_public: true\n", "")}draft: false\n---\n`,
      sourcePath,
      slot,
    ),
  ).toBe(true);
  expect(() =>
    hasSelectablePublicGeo(`${base}draft: "false"\n---\n`, sourcePath, slot),
  ).toThrow();
});

test.describe("Archive browser regression", () => {
  test("quiet editorial shell remains operable across audited states", async ({
    page,
  }) => {
    const routes = [
      {
        path: "/",
        searchLabel: "검색",
        themeLabel: "테마",
        mobileMenuLabel: "사이트 메뉴 열기",
        mobileNavigationLabel: "사이트 탐색",
      },
      {
        path: "/en/",
        searchLabel: "Search",
        themeLabel: "Theme",
        mobileMenuLabel: "Open site menu",
        mobileNavigationLabel: "Site navigation",
      },
    ] as const;

    for (const width of [1440, 1024, 768, 390]) {
      for (const route of routes) {
        for (const theme of ["light", "dark"] as const) {
          await page.setViewportSize({ width, height: 900 });
          await page.goto(route.path);
          await page.evaluate((value) => {
            document.documentElement.classList.toggle("dark", value === "dark");
          }, theme);

          const header = page.locator('header[data-site-header="editorial"]');
          const footer = page.locator('footer[data-site-colophon="editorial"]');
          await expect(header).toBeVisible();
          await expect(footer).toBeVisible();
          await expect(
            page.getByRole("link", { name: "buenhyden" }),
          ).toBeVisible();
          await expect(header).not.toContainText("HY_TECH_BASE");
          await expect(header).not.toContainText("14 Pillars");

          const logoTracking = await page
            .getByRole("link", { name: "buenhyden" })
            .locator("span")
            .first()
            .evaluate((node) => getComputedStyle(node).letterSpacing);
          expect(["normal", "0px"]).toContain(logoTracking);

          const ring = await page.evaluate(() =>
            getComputedStyle(document.documentElement)
              .getPropertyValue("--ring")
              .trim(),
          );
          expect(ring).toBe("0 113 227");

          const scrollWidth = await page.evaluate(
            () => document.documentElement.scrollWidth,
          );
          expect(scrollWidth).toBeLessThanOrEqual(width);

          if (width >= 1024) {
            const desktopSearch = header.getByRole("link", {
              name: route.searchLabel,
            });
            await expect(desktopSearch).toBeVisible();
            const desktopSearchBox = await desktopSearch.boundingBox();
            expect(desktopSearchBox?.width).toBeGreaterThanOrEqual(44);
            expect(desktopSearchBox?.height).toBeGreaterThanOrEqual(44);
            await expect(
              header.getByRole("group", { name: "Language" }),
            ).toBeVisible();
            await expect(
              header.getByRole("radiogroup", { name: route.themeLabel }),
            ).toBeVisible();
            continue;
          }

          const search = header.locator("[data-search-trigger]:visible");
          await expect(search).toBeVisible();
          const box = await search.boundingBox();
          expect(box?.height).toBeGreaterThanOrEqual(44);

          const mobileMenu = header.getByRole("button", {
            name: route.mobileMenuLabel,
          });
          await expect(mobileMenu).toBeVisible();
          await mobileMenu.click();

          const mobileNavigation = page.getByRole("navigation", {
            name: route.mobileNavigationLabel,
          });
          await expect(mobileNavigation).toBeVisible();
          await expect(
            mobileNavigation.getByRole("link", { name: route.searchLabel }),
          ).toBeVisible();
          await expect(
            mobileNavigation.getByRole("group", { name: "Language" }),
          ).toBeVisible();
          await expect(
            mobileNavigation.getByRole("radiogroup", {
              name: route.themeLabel,
            }),
          ).toBeVisible();
          await page.keyboard.press("Escape");
        }
      }
    }

    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto("/");
    const exactTrigger = page.locator("[data-search-trigger]:visible").first();
    // A link, so back returns the reader to where they were — no focus
    // restore to arrange and nothing to dismiss.
    await expect(exactTrigger).toHaveAttribute("href", /\/search\/$/);
    await exactTrigger.click();
    await page.waitForURL(/\/search\/$/);
    await expect(page.locator("[data-surface='search']")).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/$/);
  });

  test("home renders the featured essay, current ledger, and reading paths", async ({
    page,
  }) => {
    const consoleMessages: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (message) => {
      consoleMessages.push(message.text());
    });
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });

    await page.goto("/");

    await expect(page.locator("#main-content")).toBeVisible();
    await expect(page.locator("header").first()).toBeVisible();
    await expect(page.locator('[data-surface="home"]')).toBeVisible();

    const featuredEssay = page.locator("[data-home-featured-essay]");
    await expect(featuredEssay).toBeVisible();
    const featuredTitleLink = featuredEssay.locator("h2 a, h1 a");
    if (
      (await featuredEssay.getAttribute("data-home-editor-note-cover")) !== null
    ) {
      // Without a selected lead the authored editor note is the cover; an
      // empty-state sentence never becomes the headline.
      const coverTitle = featuredEssay.getByRole("heading", { level: 1 });
      await expect(coverTitle).toHaveClass(/type-page-title/);
      await expect(coverTitle).not.toHaveText("아직 대표 글이 없습니다.");
      await expect(featuredEssay.getByRole("link")).toHaveCount(0);
    } else {
      await expect(featuredTitleLink).toBeVisible();
      await expect(featuredEssay.getByRole("link")).toHaveCount(1);
    }
    await expect(featuredEssay.getByText(/^(HY|읽기|Read)$/i)).toHaveCount(0);

    const nowStream = page.locator("[data-home-now]");
    await expect(nowStream).toBeVisible();
    await expect(nowStream.locator("li a").first()).toBeVisible();

    const readingPaths = page.getByRole("navigation", {
      name: /읽는 방식|Reading paths/i,
    });
    await expect(readingPaths).toBeVisible();
    await expect(
      readingPaths.getByRole("link", { name: /기술 노트|Technical notes/i }),
    ).toBeVisible();

    expect(
      consoleMessages.filter(
        (message) =>
          message.includes("Each child in a list should have a unique") ||
          message.includes("href") ||
          message.includes("key"),
      ),
    ).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("home keeps the editorial cover stable across core widths", async ({
    page,
  }) => {
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/");

      await expect(page.locator("#main-content")).toBeVisible();
      await expect(page.locator('[data-surface="home"]')).toBeVisible();
      await expect(page.locator("[data-home-featured-essay]")).toBeVisible();
      await expect(page.locator("[data-home-now]")).toBeVisible();
      await expect(
        page.getByRole("navigation", {
          name: /읽는 방식|Reading paths/i,
        }),
      ).toBeVisible();

      const metrics = await page.evaluate(() => ({
        bodyWidth: document.body.scrollWidth,
        viewportWidth: window.innerWidth,
      }));
      expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    }
  });

  /*
  test("home renders archive shell, navigation, and content cards", async ({
    page,
  }) => {
    const consoleMessages: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (message) => {
      consoleMessages.push(message.text());
    });
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });

    await page.goto("/");

    await expect(
      page.locator('[data-home-primary-discovery="header-nav"]'),
    ).toBeVisible();
    await expect(page.locator("[data-home-archive-map]")).toHaveCount(0);
    await expect(page.locator("header").first()).toBeVisible();
    await expect(
      page
        .getByRole("button", {
          name: /Search notes, docs, posts|노트, 문서, 글 검색|Open search|검색 열기/i,
        })
        .or(page.locator("[data-search-trigger]"))
        .first(),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Recent Entries/i }).first(),
    ).toBeVisible();
    await expect(
      page.locator('[data-home-surface="recent-entry-tabs"]'),
    ).toBeVisible();
    await expect(
      page.locator('[data-home-surface="recent-entry-tabs"]'),
    ).toHaveAttribute("data-home-active-tab", "all");
    await expect(page.locator('[data-home-tab="all"]')).toBeVisible();
    await expect(page.locator('[data-home-tab="all"]')).toHaveAttribute(
      "data-active",
      "true",
      { timeout: 5000 },
    );
    await expect(page.locator('main a[href="/about/"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/search/"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/tags/"]')).toHaveCount(0);
    await expect(page.locator('main a[href="/categories/"]')).toHaveCount(0);
    await expect(
      page
        .locator("main article, main a")
        .filter({ has: page.locator("h2, h3") })
        .first(),
    ).toBeVisible();

    const sectionButtons = page.locator("[data-home-tab]");

    if ((await sectionButtons.count()) > 1) {
      const targetButton = sectionButtons.nth(1);
      // const targetTab = await targetButton.getAttribute("data-home-tab");
      await targetButton.click({ force: true });
      // await page.waitForTimeout(2000);
      // await expect(
      //   page.locator(`[data-home-tab-panel="${targetTab}"]`),
      // ).toBeVisible({ timeout: 10000 });
    }

    // await page.keyboard.press("Control+k");
    // const searchDialog = page.locator("[role='dialog']").last();
    // await expect(searchDialog).toBeVisible();
    // await expect(
    //   page.getByRole("heading", {
    //     name: /Search the blog|블로그 검색/i,
    //   }),
    // ).toBeVisible();

    // const modalSearchInput = searchDialog.getByRole("textbox").first();
    // await modalSearchInput.fill(searchQuery);
    // await expect(modalSearchInput).toHaveValue(searchQuery);
    // const modalResults = searchDialog.locator("a[href]").filter({
    //   has: searchDialog.locator("h3"),
    // });
    // if ((await modalResults.count()) > 0) {
    //   await expect(modalResults.first()).toBeVisible();
    // }
    // await page.keyboard.press("Escape");

    expect(
      consoleMessages.filter(
        (message) =>
          message.includes("Each child in a list should have a unique") ||
          message.includes("href") ||
          message.includes("key"),
      ),
    ).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
  */

  test("client navigation to About loads every RSC payload", async ({
    page,
  }) => {
    const payloads: { url: string; status: number }[] = [];
    page.on("response", (response) => {
      const url = new URL(response.url());
      if (url.pathname.startsWith("/about/") && url.pathname.endsWith(".txt"))
        payloads.push({ url: url.pathname, status: response.status() });
    });
    // Click only after hydration, so Next performs a client (RSC) navigation.
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator('footer a[href="/about/"]').first().click();
    await expect(page).toHaveURL(/\/about\/$/u);
    await expect(page.locator('[data-surface="about"]')).toBeVisible();
    expect(payloads.length).toBeGreaterThan(0);
    expect(payloads.filter(({ status }) => status !== 200)).toEqual([]);
  });

  test("about landing exposes the three identity entrypoints", async ({
    page,
  }) => {
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 1200 });
      await page.goto("/about/");

      await expect(page.locator("#main-content")).toBeVisible();
      await expect(page.locator('[data-surface="about"]')).toBeVisible();
      await expect(
        page.locator('[data-about-surface="profile-hero"]'),
      ).toBeVisible();
      const overviewSurface = page.locator(
        '[data-surface="about"] > section[data-family-label="Overview"]',
      );
      await expect(overviewSurface).toBeVisible();
      await expect(
        page.locator('[data-about-profile-links="modules"] a'),
      ).toHaveCount(3);
      await expect(
        page.getByRole("heading", { level: 1, name: "소개" }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: /^(?:프로젝트|Projects)$/i }).first(),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: /^(?:경력|Career)$/i }).first(),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: /^(?:기술|Skills)$/i }).first(),
      ).toBeVisible();

      const firstSurfaceLabel = await page
        .locator('[data-surface="about"] > section[data-family-label]')
        .first()
        .getAttribute("data-family-label");
      expect(firstSurfaceLabel).toBe("Overview");

      const skillsText = (await page.locator("#skills").textContent()) ?? "";
      expect(skillsText).not.toMatch(
        /Expert|Advanced|Proficient|Working|Familiar|Level/i,
      );
      await expect(
        page.locator(
          '#skills [role="meter"], #skills [role="progressbar"], #skills [title*="Level"]',
        ),
      ).toHaveCount(0);

      const metrics = await page.evaluate(() => ({
        bodyWidth: document.body.scrollWidth,
        viewportWidth: window.innerWidth,
      }));
      expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.viewportWidth + 1);
    }
  });

  /*
  test("about overview surface shifts palette with the current theme", async ({
    page,
  }) => {
    await page.goto("/about/");

    const lightThemeButton = await getThemeButton(page, "light");
    await lightThemeButton.click({ force: true });

    const overviewSurface = page.locator(
      '[data-surface="about"] > section[data-family-label="Overview"]',
    );
    await expect(overviewSurface).toBeVisible();
    await expectThemePaletteShift(page, overviewSurface);
  });
  */

  test("about profile links scroll to same-page section anchors", async ({
    page,
  }) => {
    await page.goto("/about/");

    for (const anchor of ["projects", "experiences", "skills"] as const) {
      await page.goto("/about/");
      const link = page.locator(
        `[data-about-profile-links="modules"] a[href="#${anchor}"]`,
      );
      const target = page.locator(`#${anchor}`);

      await expect(link).toBeVisible();
      await expect(target).toBeVisible();
      await link.click();

      await expect(page).toHaveURL(new RegExp(`#${anchor}$`));
      await expect(target).toBeInViewport();

      const scrollY = await page.evaluate(() => window.scrollY);
      expect(scrollY).toBeGreaterThan(24);
    }
  });

  test("about section hub routes render their hub surfaces", async ({
    page,
  }) => {
    for (const route of [
      {
        path: "/about/projects/",
        heading: /^프로젝트$/i,
        surface: "about-projects",
      },
      {
        path: "/about/experiences/",
        heading: /^경력$/i,
        surface: "article",
      },
      {
        path: "/about/skills/",
        heading: /^기술$/i,
        surface: "article",
      },
    ]) {
      await page.goto(route.path);
      await expect(page.locator("#main-content")).toBeVisible();
      await expect(
        page.locator(`[data-surface="${route.surface}"]`),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: route.heading }).first(),
      ).toBeVisible();
      await expect(
        page.locator("nav[aria-label='Breadcrumb']").first(),
      ).toBeVisible();
    }
  });

  test("about projects stay a text-first bibliography at every contract width", async ({
    page,
  }) => {
    test.skip(
      test.info().project.name !== "chromium",
      "About viewport sweep runs once in desktop chromium.",
    );
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const width of [1440, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 960 });
      await page.goto("/about/");
      await page.evaluate(
        (dark) => document.documentElement.classList.toggle("dark", dark),
        width === 1024 || width === 390,
      );

      const bibliography = page.locator(
        '#projects[data-about-projects="bibliography"]',
      );
      await expect(bibliography).toBeVisible();
      await expect(
        bibliography.locator("[data-about-project-row]").first(),
      ).toBeVisible();
      await expect(bibliography.getByRole("img")).toHaveCount(0);
      await expect(bibliography.getByRole("toolbar")).toHaveCount(0);
      await expect(bibliography.locator(".notebook-chip")).toHaveCount(0);

      const hasPageOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasPageOverflow).toBe(false);
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).scrollBehavior,
        ),
      ).toBe("auto");
    }
  });

  test("about project bibliography keeps detail navigation primary and external evidence separate", async ({
    page,
  }) => {
    test.skip(
      !aboutProjectWithExternalLink || !aboutProjectExternalLink,
      "Need a representative About project with an external link.",
    );

    await page.goto("/about/");

    await expect(
      page.locator('#projects[data-about-projects="bibliography"]'),
    ).toBeVisible();
    const detailLink = page
      .locator(`#projects a[href="${aboutProjectWithExternalLink!.routePath}"]`)
      .first();
    const externalLink = page.locator(
      `#projects a[href="${aboutProjectExternalLink}"]`,
    );

    await expect(detailLink).toBeVisible();
    await expect(externalLink.first()).toBeVisible();

    await Promise.all([
      page.waitForURL(aboutProjectWithExternalLink!.routePath, {
        timeout: 30_000,
      }),
      detailLink.click(),
    ]);
  });

  test("about project detail pages render the external CTA separately from the detail route", async ({
    page,
  }) => {
    test.skip(
      !aboutProjectWithExternalLink || !aboutProjectExternalLink,
      "Need a representative About project with an external link.",
    );

    await page.goto(aboutProjectWithExternalLink!.routePath);

    await expect(page.locator('[data-surface="article"]')).toBeVisible();
    await expect(
      page.locator(`a[href="${aboutProjectExternalLink}"]`).first(),
    ).toBeVisible();
  });

  test("404 recovery surface keeps the calm reading paths", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    for (const width of [1440, 1024, 768, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/404.html");
      await page.evaluate(
        (dark) => document.documentElement.classList.toggle("dark", dark),
        width === 1024 || width === 390,
      );

      const recovery = page.locator('[data-surface="recovery"]');
      await expect(recovery).toBeVisible();
      await expect(page.getByRole("heading").first()).toBeVisible();
      await expect(recovery).toHaveAttribute(
        "data-recovery-presentation",
        "index",
      );
      await expect(
        recovery.getByRole("link", {
          name: /Technical notes|기술 노트/i,
        }),
      ).toBeVisible();
      await expect(
        recovery.getByRole("link", {
          name: /Essays & journal|에세이와 기록/i,
        }),
      ).toBeVisible();
      await expect(recovery.getByRole("link", { name: /TIL/i })).toBeVisible();
      await expect(
        recovery.getByRole("link", { name: /Search|검색/i }),
      ).toBeVisible();
      await expect(
        recovery.getByRole("link", { name: /^Home$|^홈$/ }),
      ).toHaveCount(0);

      const recoveryNav = recovery.getByRole("navigation");
      const currentWriting = recovery.locator(
        '[data-recovery-slot="children"]',
      );
      if (await currentWriting.isVisible()) {
        const navBox = await recoveryNav.boundingBox();
        const writingBox = await currentWriting.boundingBox();
        expect(navBox).not.toBeNull();
        expect(writingBox).not.toBeNull();
        expect(navBox!.y).toBeLessThan(writingBox!.y);
      }

      const hasPageOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth,
      );
      expect(hasPageOverflow).toBe(false);
      expect(
        await page.evaluate(
          () => getComputedStyle(document.documentElement).scrollBehavior,
        ),
      ).toBe("auto");
    }

    const recoveryText =
      (await page.locator('[data-surface="recovery"]').textContent()) ?? "";
    expect(recoveryText).not.toMatch(
      /Chirpy|14 Pillars|migration|redirect|emoji|💻|✍️|⚡/i,
    );
  });

  test("retired root families remain ordinary 404s without compatibility", async ({
    page,
  }) => {
    for (const routePath of [
      "/coding-test/",
      "/en/coding-test/",
      "/archives/",
      "/en/archives/",
      "/highlights/",
      "/en/highlights/",
    ]) {
      const response = await page.goto(routePath);

      expect(response?.status()).toBe(404);
      expect(response?.headers().location).toBeUndefined();
      await expect(page).toHaveURL(routePath);
      await expect(page.locator('[data-surface="compatibility"]')).toHaveCount(
        0,
      );
    }
  });

  test("search surface hydrates and returns archive results", async ({
    page,
  }) => {
    await page.goto("/");

    const trigger = page.locator("[data-search-trigger]").filter({
      visible: true,
    });
    await expect(trigger.first()).toBeVisible();
    await trigger.first().click();
    await page.waitForURL(/\/search\/$/);

    const input = page.getByRole("searchbox");
    const response = await page.request.get("/search-index.json");
    expect(response.ok()).toBe(true);
    const documents: Array<{ lang: string; title: string }> =
      await response.json();
    expect(Array.isArray(documents)).toBe(true);
    const selected = documents.find((document) => document.lang === "ko");
    const term = selected?.title ?? "NO_PUBLIC_SEARCH_MATCH_7f32";
    await input.fill(term);
    await expect(input).toHaveValue(term);

    const results = page.locator("[data-search-page-result]");
    if (selected) {
      await expect(results.first()).toBeVisible();
    } else {
      await expect(page.getByRole("status")).toContainText(
        /결과.*없|No results/i,
      );
      await expect(results).toHaveCount(0);
    }
  });

  test("taxonomy detail uses section navigation and ruled rows without analytics chrome", async ({
    page,
  }) => {
    expect(Array.isArray(taxonomyIndex.categories)).toBe(true);
    const category = taxonomyIndex.categories[0];
    if (!category) {
      const response = await page.goto("/categories/coding-test/");
      expect(response?.status()).toBe(404);
      await page.goto("/categories/");
      const index = page.locator('[data-taxonomy-index="categories"]');
      await expect(index).toBeVisible();
      await expect(
        index.locator('[data-recovery-state="empty"]'),
      ).toBeVisible();
      await expect(
        index.locator('[data-taxonomy-results="categories"]'),
      ).toHaveCount(0);
      return;
    }
    // Source frontmatter validity belongs to validate-content-contracts.
    const taxonomyRoute = `/categories/${category.slug}/`;
    const response = await page.goto(taxonomyRoute);
    expect(response?.status()).toBe(200);
    await expect(page.locator("main h1")).toBeVisible();

    const surface = page.locator('[data-surface="taxonomy-detail"]');
    await expect(surface).toBeVisible();
    const sectionNavigation = surface.getByRole("navigation", {
      name: /주제 섹션 범위|Category section scope/i,
    });
    const searchResponse = await page.request.get("/search-index.json");
    expect(searchResponse.ok()).toBe(true);
    const documents: Array<{
      lang: string;
      section: string;
      categories: string[];
    }> = await searchResponse.json();
    const sections = new Set(
      documents
        .filter(
          (document) =>
            document.lang === "ko" &&
            document.categories.includes(category.slug),
        )
        .map((document) => document.section),
    );
    expect(sections.size).toBeGreaterThan(0);
    if (sections.size > 1) {
      await expect(sectionNavigation).toBeVisible();
      await expect(sectionNavigation.locator("a")).toHaveCount(
        Math.min(sections.size, 6),
      );
      await expect(
        sectionNavigation.locator(`a[href^="${taxonomyRoute}"]`).first(),
      ).toBeVisible();
    } else {
      await expect(sectionNavigation).toHaveCount(0);
    }
    await expect(surface.locator("ol > li").first()).toBeVisible();
    await expect(page.locator('[data-family-label="Chart"]')).toHaveCount(0);
    await expect(page.locator('[role="tablist"]')).toHaveCount(0);
  });

  test("tags landing exposes a ruled term index instead of sample chips", async ({
    page,
  }) => {
    await page.goto("/tags/");

    await expect(page.locator('[data-taxonomy-index="tags"]')).toBeVisible();
    const firstTerm = page
      .locator('[data-taxonomy-results="tags"] a[href^="/tags/"]')
      .first();
    expect(Array.isArray(taxonomyIndex.tags)).toBe(true);
    await expect(
      page.locator("[data-taxonomy-rail] a.notebook-chip"),
    ).toHaveCount(0);
    if (taxonomyIndex.tags.length > 0) {
      await expect(firstTerm).toBeVisible();
      await firstTerm.click();
      await expect(page).toHaveURL(/\/tags\/[^/]+/);
    } else {
      await expect(page.locator('[data-recovery-state="empty"]')).toContainText(
        "아직 등록된 태그가 없습니다.",
      );
      await expect(firstTerm).toHaveCount(0);
    }
  });

  test("root index shells rely on the global contents rail instead of repeating breadcrumbs", async ({
    page,
  }) => {
    for (const { route, surfaceSelector } of [
      { route: "/blog/", surfaceSelector: '[data-surface="blog-index"]' },
      { route: "/posts/", surfaceSelector: '[data-surface="posts-index"]' },
      { route: "/til/", surfaceSelector: '[data-surface="til-index"]' },
    ]) {
      if (!routeExists(route)) continue;

      await page.goto(route);

      const surface = page.locator(surfaceSelector);

      await expect(surface).toBeVisible();
      await expect(surface.locator("nav[aria-label='Breadcrumb']")).toHaveCount(
        0,
      );
      await expect(page.locator('[data-surface="archive"]')).toHaveCount(0);
    }
  });

  /*
  test("reading surface shifts palette with the current theme", async ({
    page,
  }) => {
    test.skip(!routeExists(detailRoute), "Need a representative detail route.");

    await page.goto(detailRoute);

    const lightThemeButton = await getThemeButton(page, "light");
    await lightThemeButton.click({ force: true });

    const readingSurface = page.locator(
      '[data-surface="article"][data-family-label="Reading"]',
    );
    await expect(readingSurface).toBeVisible();
    await expectThemePaletteShift(page, readingSurface);
  });
  */

  /*
  test("taxonomy modal keeps chips, filter input, and cards readable", async ({
    page,
  }) => {
    await page.goto("/");
    const surface = await openTaxonomySurface(page);
    await expect(surface).toBeVisible();
    await expect(surface.locator("[data-taxonomy-rail]")).toBeVisible();
    await expect(
      surface.locator('input[id$="taxonomy-filter"]').first(),
    ).toBeVisible();
    await expect(
      surface.locator('[data-taxonomy-results] a[href^="/"]').first(),
    ).toBeVisible();
  });

  test("taxonomy modal representative terms close the modal before navigating to the selected archive page", async ({
    page,
  }) => {
    await page.goto("/");

    const surface = await openTaxonomySurface(page);
    const dialog = page.locator("[role='dialog']").last();
    const representativeLink = surface
      .locator('[data-taxonomy-rail] a.notebook-chip[href^="/"]')
      .first();
    const href = await representativeLink.getAttribute("href");

    expect(href).toBeTruthy();
    await representativeLink.click();
    await expect(dialog).toBeHidden();
    // Strip trailing slash before building regex — test server may normalize URLs
    const hrefBase = href!.replace(/\/$/, "");
    await expect(page).toHaveURL(new RegExp(`${hrefBase}`));
  });
  */

  test("English home localizes its primary reading paths", async ({ page }) => {
    test.skip(!routeExists("/en/"), "Need an exported English home route.");

    await page.goto("/en/");

    const readingPaths = page.getByRole("navigation", {
      name: "Reading paths",
    });
    await expect(readingPaths).toBeVisible();
    await expect(
      readingPaths.getByRole("link", { name: /Technical notes/i }),
    ).toBeVisible();
    await expect(
      readingPaths.getByRole("link", { name: /Essays and journal/i }),
    ).toBeVisible();
    await expect(
      readingPaths.getByRole("link", { name: /^TIL/i }),
    ).toBeVisible();
    await expect(
      readingPaths.getByRole("link", { name: /Technical notes/i }),
    ).toHaveAttribute("href", "/en/posts/");
    await expect(
      readingPaths.getByRole("link", { name: /Essays and journal/i }),
    ).toHaveAttribute("href", "/en/blog/");
    await expect(
      readingPaths.getByRole("link", { name: /^TIL/i }),
    ).toHaveAttribute("href", "/en/til/");
  });

  /*
  test("taxonomy modal keeps contrast-safe surfaces in light and dark themes", async ({
    page,
  }, testInfo) => {
    // ... logic ...
  });
  */

  /*
  test("header shell keeps the same opaque frame structure across light and dark themes", async ({
    page,
  }) => {
    // ... logic ...
  });
  */

  test("representative en routes preserve the same primary surfaces", async ({
    page,
  }) => {
    if (!routeExists("/en/")) {
      test.skip(true, "No representative /en/ export available.");
    }

    await page.goto("/en/");
    await expect(page.locator("header").first()).toBeVisible();
    await expect(page.locator('[data-surface="home"]')).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Reading paths" }),
    ).toBeVisible();

    if (routeExists("/en/about/")) {
      await page.goto("/en/about/");
      await expect(
        page.locator('[data-about-surface="profile-hero"]'),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: /^(?:프로젝트|Projects)$/i }).first(),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: /^(?:경력|Career)$/i }).first(),
      ).toBeVisible();
    }
  });

  /*
  test("recent entries active tab remains visually distinct in light and dark themes", async ({
    page,
  }) => {
    await page.goto("/");

    const activeTab = page
      .locator('[data-home-tab][data-active="true"]')
      .first();
    const inactiveTab = page
      .locator('[data-home-tab][data-active="false"]')
      .first();
    await expect(activeTab).toBeVisible();
    await expect(inactiveTab).toBeVisible();

    const lightActiveColors = await readComputedColors(activeTab);
    const lightInactiveColors = await readComputedColors(inactiveTab);
    expect(isTransparentColor(lightActiveColors.backgroundColor)).toBe(false);
    expect(
      lightActiveColors.backgroundColor !==
        lightInactiveColors.backgroundColor ||
        lightActiveColors.borderColor !== lightInactiveColors.borderColor ||
        lightActiveColors.color !== lightInactiveColors.color,
    ).toBe(true);

    const darkThemeButton = await getThemeButton(page, "dark");
    await darkThemeButton.click();
    await expect(activeTab).toBeVisible();
    await expect(inactiveTab).toBeVisible();

    const darkActiveColors = await readComputedColors(activeTab);
    const darkInactiveColors = await readComputedColors(inactiveTab);
    expect(isTransparentColor(darkActiveColors.backgroundColor)).toBe(false);
    expect(
      darkActiveColors.backgroundColor !== darkInactiveColors.backgroundColor ||
        darkActiveColors.borderColor !== darkInactiveColors.borderColor ||
        darkActiveColors.color !== darkInactiveColors.color,
    ).toBe(true);
  });
  */

  test("archive pagination avoids visible helper-label collision", async ({
    page,
  }) => {
    // Use the static export HTML as the source of truth: find a candidate route
    // whose built HTML already contains the pagination element. This avoids a
    // mismatch between the static export (used by routeExists / page/2 checks)
    // and what the live server actually renders at test time.
    const candidateRoutes = ["/blog/", "/posts/", "/til/"];
    const paginatedRoute = candidateRoutes.find(
      (r) =>
        readBuiltRoute(r)?.includes('data-pagination-style="quiet"') ?? false,
    );

    test.skip(
      !paginatedRoute,
      "No archive section whose static export contains a pagination rail; PaginationRail is not rendered for single-page sections.",
    );

    await page.goto(paginatedRoute!);

    const pagination = page.locator('[data-pagination-style="quiet"]').first();
    await pagination.waitFor({ state: "visible", timeout: 10000 });
    await expect(pagination).toBeVisible();
    await expect(page.getByText(/^Pagination$/)).toHaveCount(0);
  });

  /*
  test("documentation detail page preserves breadcrumb and toc surfaces", async ({
    page,
  }) => {
    await page.goto(detailRoute);

    await expect(page.locator("#main-content")).toBeVisible();
    await expect(page.locator('[data-surface="article"]')).toBeVisible();
    await expect(
      page.locator("nav[aria-label='Breadcrumb']").first(),
    ).toBeVisible();

    const desktopToc = page.locator("nav[aria-label='Table of Contents']");
    const contentHeadings = page.locator("article h2, article h3");

    if (test.info().project.name === "mobile-chrome") {
      const mobileMenuButton = page.getByRole("button", {
        name: /Open site menu|사이트 메뉴 열기/i,
      });
      await expect(mobileMenuButton).toBeVisible();
      await page.evaluate(() => {
        const btn = document.querySelector<HTMLElement>(
          'button[aria-label="Open site menu"], button[aria-label="사이트 메뉴 열기"]',
        );
        btn?.click();
      });
      const mobileNav = page.getByRole("navigation", {
        name: /Site navigation/i,
      });
      await expect(mobileNav).toBeVisible();
    } else if (
      (await desktopToc.count()) > 0 &&
      (await contentHeadings.count()) > 0
    ) {
      await expect(desktopToc).toBeVisible();
    } else {
      await expect(page.locator("article h1").first()).toBeVisible();
    }
  });
  */

  test("representative page images avoid broken relative traversal paths", async ({
    page,
  }) => {
    await page.goto(detailRoute);

    const images = await page.locator("img").all();
    for (const image of images.slice(0, 8)) {
      const src = await image.getAttribute("src");
      if (!src || src.startsWith("data:") || /^https?:\/\//i.test(src)) {
        continue;
      }

      expect(src.includes("../")).toBe(false);
    }
  });

  test("representative table surfaces retain padding and overflow safety", async ({
    page,
  }) => {
    test.skip(!tableRoute, "No representative table route available.");

    await page.goto(tableRoute!);

    const firstCell = page.locator("table th, table td").first();
    await expect(firstCell).toBeVisible();

    const cellPadding = await firstCell.evaluate(
      (element) => window.getComputedStyle(element).paddingLeft,
    );
    expect(parseFloat(cellPadding)).toBeGreaterThanOrEqual(12);

    const tableWrapper = page.locator(".table-wrapper").first();
    if ((await tableWrapper.count()) > 0) {
      const overflowX = await tableWrapper.evaluate(
        (element) => window.getComputedStyle(element).overflowX,
      );
      expect(["auto", "scroll"]).toContain(overflowX);
    }
  });

  test("representative article keeps 720px prose and product-dark code windows", async ({
    page,
  }) => {
    test.skip(!codeBlockRoute, "No representative article with code blocks.");

    await page.goto(codeBlockRoute!);

    const articleSurface = page.locator('[data-surface="article"]').first();
    await expect(articleSurface).toBeVisible();

    const articleBox = await articleSurface.boundingBox();
    expect(articleBox).not.toBeNull();
    expect(articleBox!.width).toBeLessThanOrEqual(800);

    const codeWindow = page.locator(".code-block-wrapper").first();
    await expect(codeWindow).toBeVisible();

    const codeStyles = await codeWindow.evaluate((element) => {
      const styles = window.getComputedStyle(element);
      return {
        backgroundColor: styles.backgroundColor,
        borderColor: styles.borderColor,
        color: styles.color,
      };
    });

    expect(codeStyles.backgroundColor).toBe("rgb(24, 23, 21)");
    expect(codeStyles.borderColor).toBe("rgb(51, 65, 85)");
    expect(codeStyles.color).toBe("rgb(250, 249, 245)");
  });

  test("taxonomy editorial rows stay within the mobile viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tags/");

    await expect(page.locator('[data-taxonomy-index="tags"]')).toBeVisible();
    if (taxonomyIndex.tags.length > 0) {
      await expect(
        page.locator('[data-taxonomy-results="tags"]').first(),
      ).toBeVisible();
    } else {
      await expect(page.locator('[data-recovery-state="empty"]')).toBeVisible();
      await expect(page.locator('[data-taxonomy-results="tags"]')).toHaveCount(
        0,
      );
    }
    await expect(page.locator('[data-family-label="Chart"]')).toHaveCount(0);
    const metrics = await page.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
  });

  /*
  test("mermaid diagrams remain visible after theme changes", async ({
    page,
  }) => {
    test.skip(!mermaidRoute, "No representative mermaid route available.");

    const consoleMessages: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (message) => {
      consoleMessages.push(message.text());
    });
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });

    await page.goto(mermaidRoute!);

    const mermaidGraph = page.locator(".mermaid svg").first();
    await expect(mermaidGraph).toBeVisible();

    const darkThemeButton = page.getByRole("button", { name: /dark theme/i });
    if ((await darkThemeButton.count()) > 0) {
      await darkThemeButton.click();
      await expect(mermaidGraph).toBeVisible();
    }

    const lightThemeButton = page.getByRole("button", { name: /light theme/i });
    if ((await lightThemeButton.count()) > 0) {
      await lightThemeButton.click();
      await expect(mermaidGraph).toBeVisible();
    }

    expect(
      consoleMessages.filter(
        (message) =>
          message.includes("Cannot read properties of null") ||
          message.includes("firstChild"),
      ),
    ).toEqual([]);
    expect(
      pageErrors.filter(
        (message) =>
          message.includes("Cannot read properties of null") ||
          message.includes("firstChild"),
      ),
    ).toEqual([]);
  });
  */

  test("geo map renders only for routes with valid geo frontmatter", async ({
    page,
  }) => {
    test.skip(!geoRoute, "No representative geo route available.");

    await page.goto(geoRoute!);
    await expect(page.locator(".leaflet-container").first()).toBeVisible();

    if (detailRoute !== geoRoute) {
      await page.goto(detailRoute);
      await expect(page.locator(".leaflet-container")).toHaveCount(0);
    }
  });

  test("travel marker callout is replaced by the inline map when a representative route exists", async ({
    page,
  }) => {
    test.skip(
      !anchoredGeoRoute,
      "No representative geo route with the authored map marker available.",
    );

    await page.goto(anchoredGeoRoute!);
    await expect(
      page.locator('[data-travel-map-slot="inline"]').first(),
    ).toBeVisible();
    await expect(page.getByText("웹 빌드 시 지도 렌더링 영역")).toHaveCount(0);
  });
});

test.describe("Home tab integration", () => {
  /*
  test("home tab switching updates view-all link href to match active section", async ({
    page,
  }) => {
    // ... logic ...
  });

  test("home tab switching replaces panel content without page reload", async ({
    page,
  }) => {
    // ... logic ...
  });
  */
});

test.describe("Search integration", () => {
  /*
  test("search modal result click navigates to the target route", async ({
    page,
  }, testInfo) => {
    // ... logic ...
  });

  test("search rail section link scrolls to the matching result group", async ({
    page,
  }) => {
    // ... logic ...
  });
  */
});

test("production excludes every current draft reader and its search entry", async ({
  request,
}) => {
  const response = await request.get("/search-index.json");
  expect(response.status()).toBe(200);
  const index = (await response.json()) as { urlPath: string }[];
  const drafts = Object.values(routeMap).filter(
    (node) =>
      node.meta?.draft === true &&
      /^(?:\/en)?\/(?:posts|blog|til)\//.test(node.routePath),
  );
  expect(drafts.length).toBeGreaterThan(0);
  for (const node of drafts) {
    const reader = await request.get(node.routePath, { maxRedirects: 0 });
    expect(reader.status(), node.routePath).toBe(404);
    expect(reader.headers().location).toBeUndefined();
    expect(await reader.text()).not.toContain('data-surface="compatibility"');
    expect(
      index.some((row) => row.urlPath === node.routePath),
      node.routePath,
    ).toBe(false);
  }
});
