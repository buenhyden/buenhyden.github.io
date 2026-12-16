import { expect, test } from "../fixtures/local-static";
import AxeBuilder from "@axe-core/playwright";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import routeMap from "../../src/generated/route-map.json" with { type: "json" };
import {
  generatedBlogPaginationRoutes,
  isBlogIndexArtifact,
} from "../support/blog-pagination-routes";
import {
  generatedTilPaginationRoutes,
  isTilIndexArtifact,
} from "../support/til-pagination-routes";

test.describe("UI Surfaces Smoke Tests", () => {
  test("Home Surface should render correctly", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    // Check for "Recent Highlights" or "Reading posture" section to confirm home main content
    const homeSection = page
      .locator("section")
      .filter({ hasText: /Recent Highlights|최신 하이라이트/i });
    if ((await homeSection.count()) > 0) {
      await expect(homeSection.first()).toBeVisible();
    }
  });

  test("Home preserves editorial hierarchy at every responsive gate", async ({
    page,
  }) => {
    for (const route of ["/", "/en/"]) {
      for (const [width, hasThreeColumns] of [
        [1440, true],
        [1024, false],
        [768, false],
        [390, false],
      ] as const) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(route, { waitUntil: "networkidle" });

        const cover = page.locator('[data-surface="home"]');
        const grid = cover.locator(":scope > section[aria-label]");
        const orderedRegions = [
          "[data-home-masthead]",
          "[data-home-editor-note]",
          "[data-home-featured-essay]",
          "[data-home-reading-paths]",
          "[data-home-now]",
        ];

        await expect(cover).toBeVisible();
        for (const selector of orderedRegions) {
          await expect(cover.locator(selector)).toBeVisible();
        }
        const firstHeading = cover.locator("h1, h2, h3, h4, h5, h6").first();
        await expect(firstHeading).toBeVisible();
        expect(
          await firstHeading.evaluate(
            (heading) =>
              heading.tagName === "H1" &&
              heading.closest("[data-home-featured-essay]") !== null,
          ),
        ).toBe(true);
        const columnCount = await grid.evaluate(
          (element) =>
            getComputedStyle(element)
              .gridTemplateColumns.split(" ")
              .filter(Boolean).length,
        );
        expect(columnCount).toBe(hasThreeColumns ? 3 : 1);
        const preservesDomOrder = await cover.evaluate((element, selectors) => {
          const regions = selectors.map((selector) =>
            element.querySelector(selector),
          );
          return (
            regions.every(Boolean) &&
            regions.every(
              (region, index) =>
                index === 0 ||
                Boolean(
                  regions[index - 1]!.compareDocumentPosition(region!) &
                  Node.DOCUMENT_POSITION_FOLLOWING,
                ),
            )
          );
        }, orderedRegions);
        expect(preservesDomOrder).toBe(true);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
    }
  });

  test("About Surface should render correctly", async ({ page }) => {
    await page.goto("/about/", { waitUntil: "networkidle" });
    // Check for about page content, e.g., "About Me" or a profile title
    const aboutHeader = page.locator("h1").first();
    await expect(aboutHeader).toBeVisible();
  });

  test("Blog index is one bounded editorial flow at every responsive gate", async ({
    page,
  }) => {
    for (const route of [
      "/blog/",
      "/en/blog/",
      ...generatedBlogPaginationRoutes(),
    ]) {
      for (const width of [1440, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(route, { waitUntil: "networkidle" });

        const surface = page.locator('[data-surface="blog-index"]');
        const flow = surface.locator("[data-blog-index-flow]");
        const titles = surface.locator("[data-blog-index-title]");
        const titleLinks = titles.locator("a");
        const excerpts = surface.locator("[data-blog-index-excerpt]");

        await expect(surface).toBeVisible();
        await expect(flow).toBeVisible();
        await expect(surface.locator("[data-post-card]")).toHaveCount(0);
        await expect(surface.locator("[data-technical-hierarchy]")).toHaveCount(
          0,
        );
        await expect(
          surface.locator('[aria-label="Table of Contents"]'),
        ).toHaveCount(0);
        expect(
          await flow.evaluate((element) => getComputedStyle(element).display),
        ).not.toBe("grid");

        expect(await titles.count()).toBeGreaterThan(0);
        expect(await titleLinks.count()).toBeGreaterThan(0);
        expect(await excerpts.count()).toBeGreaterThan(0);
        const [flowBox, titleBox] = await Promise.all([
          flow.boundingBox(),
          titles.first().boundingBox(),
        ]);
        const minimumReadableWidth = width <= 390 ? 280 : 320;
        expect(flowBox).not.toBeNull();
        expect(titleBox).not.toBeNull();
        expect(flowBox!.width).toBeGreaterThanOrEqual(minimumReadableWidth);
        expect(titleBox!.width).toBeGreaterThanOrEqual(minimumReadableWidth);
        expect(Math.abs(titleBox!.x - flowBox!.x)).toBeLessThanOrEqual(1);
        expect(titleBox!.width).toBeLessThanOrEqual(flowBox!.width + 1);

        await expect(
          surface.locator("nav[aria-label='Breadcrumb']"),
        ).toHaveCount(0);

        const titleLink = titleLinks.first();
        const titleHref = await titleLink.getAttribute("href");
        for (const stressContent of [
          "한국어장문에세이제목이모든반응형폭에서한글자열로무너지지않고읽기좋게줄바꿈되어야합니다".repeat(
            3,
          ),
          "SUPERCALIFRAGILISTICEXPIALIDOCIOUS_EDITORIAL_TITLE_MUST_WRAP_WITHOUT_HORIZONTAL_OVERFLOW".repeat(
            3,
          ),
        ]) {
          await titleLink.evaluate((node, value) => {
            node.textContent = value;
          }, stressContent);
          await expect(titleLink).toHaveAttribute("href", titleHref!);
          const measurement = await titles.first().evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return {
              clientWidth: node.clientWidth,
              scrollWidth: node.scrollWidth,
              lineCount: range.getClientRects().length,
              overflowWrap: getComputedStyle(node).overflowWrap,
            };
          });
          expect(measurement.overflowWrap).toBe("anywhere");
          expect(measurement.scrollWidth).toBeLessThanOrEqual(
            measurement.clientWidth,
          );
          expect(measurement.lineCount).toBeGreaterThan(1);
        }

        for (const stressContent of [
          "한국어장문에세이요약도실제제작요소에서읽기좋게여러줄로안정적으로줄바꿈되어야합니다".repeat(
            3,
          ),
          "SUPERCALIFRAGILISTICEXPIALIDOCIOUS_EDITORIAL_EXCERPT_MUST_WRAP_WITHOUT_HORIZONTAL_OVERFLOW".repeat(
            3,
          ),
        ]) {
          await excerpts.first().evaluate((node, value) => {
            node.textContent = value;
          }, stressContent);
          const measurement = await excerpts.first().evaluate((node) => {
            const range = document.createRange();
            range.selectNodeContents(node);
            return {
              clientWidth: node.clientWidth,
              scrollWidth: node.scrollWidth,
              lineCount: range.getClientRects().length,
              overflowWrap: getComputedStyle(node).overflowWrap,
            };
          });
          expect(measurement.overflowWrap).toBe("anywhere");
          expect(measurement.scrollWidth).toBeLessThanOrEqual(
            measurement.clientWidth,
          );
          expect(measurement.lineCount).toBeGreaterThan(1);
        }

        const paginationLinks = surface
          .locator('[data-pagination-style="quiet"] a')
          .all();
        for (const link of await paginationLinks) {
          const box = await link.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThanOrEqual(44);
          expect(box!.height).toBeGreaterThanOrEqual(44);
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
    }
  });

  test("Blog pagination inventory excludes non-index fallback artifacts", () => {
    for (const [artifactSegments, publicRoute] of [
      [["blog", "page", "2"], "/blog/page/2/"],
      [["en", "blog", "page", "2"], "/en/blog/page/2/"],
    ] as const) {
      const pageTwoArtifact = path.resolve(
        process.cwd(),
        "out",
        ...artifactSegments,
        "index.html",
      );
      if (existsSync(pageTwoArtifact)) {
        expect(generatedBlogPaginationRoutes().includes(publicRoute)).toBe(
          isBlogIndexArtifact(readFileSync(pageTwoArtifact, "utf8")),
        );
      }
    }
  });

  test("TIL keeps dated and present undated records in one flow at every responsive gate", async ({
    page,
  }) => {
    for (const route of [
      "/til/",
      "/en/til/",
      ...generatedTilPaginationRoutes(),
    ]) {
      for (const width of [1440, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(route, { waitUntil: "networkidle" });

        const surface = page.locator('[data-surface="til-index"]');
        const flow = surface.locator("[data-til-index-flow]");
        const datedGroups = surface.locator("[data-til-date-group]");
        const undatedGroup = surface.locator("[data-til-undated-group]");
        const rows = surface.locator("[data-til-index-row]");

        await expect(surface).toBeVisible();
        await expect(flow).toBeVisible();
        if ((await undatedGroup.count()) > 0) {
          await expect(undatedGroup).toBeVisible();
        } else {
          await expect(
            surface.getByText(/No undated entries|날짜 없는 항목이 없습니다/),
          ).toHaveCount(0);
        }
        await expect(surface.locator("[data-post-card]")).toHaveCount(0);
        await expect(surface.locator("[data-metric]")).toHaveCount(0);
        await expect(
          page.locator('[aria-label="Table of Contents"]'),
        ).toHaveCount(0);

        const [surfaceBox, flowBox] = await Promise.all([
          surface.boundingBox(),
          flow.boundingBox(),
        ]);
        expect(surfaceBox).not.toBeNull();
        expect(flowBox).not.toBeNull();
        expect(flowBox!.width).toBeLessThanOrEqual(surfaceBox!.width + 1);
        if ((await rows.count()) > 0) {
          const rowBox = await rows.first().boundingBox();
          expect(rowBox).not.toBeNull();
          expect(rowBox!.width).toBeLessThanOrEqual(flowBox!.width + 1);
          if ((await datedGroups.count()) > 0) {
            await expect(datedGroups.first()).toBeVisible();
          } else {
            await expect(undatedGroup).toBeVisible();
          }
        } else {
          await expect(surface.locator("[data-index-empty]")).toBeVisible();
        }
        expect(
          await flow.evaluate(
            (element) =>
              getComputedStyle(element)
                .gridTemplateColumns.split(" ")
                .filter(Boolean).length,
          ),
        ).toBeLessThanOrEqual(1);

        const reentryControls = surface.locator("[data-til-reentry-link]");
        expect(await reentryControls.count()).toBeGreaterThanOrEqual(4);
        for (const control of await reentryControls.all()) {
          const box = await control.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThanOrEqual(44);
          expect(box!.height).toBeGreaterThanOrEqual(44);
          await control.focus();
          await expect(control).toBeFocused();
          expect(
            await control.evaluate(
              (element) =>
                getComputedStyle(element).outlineStyle !== "none" ||
                getComputedStyle(element).boxShadow !== "none",
            ),
          ).toBe(true);
        }

        const taxonomyLink = surface
          .locator("[data-til-entry-taxonomy-link]")
          .first();
        if ((await taxonomyLink.count()) > 0) {
          const taxonomyBox = await taxonomyLink.boundingBox();
          expect(taxonomyBox).not.toBeNull();
          expect(taxonomyBox!.width).toBeGreaterThanOrEqual(44);
          expect(taxonomyBox!.height).toBeGreaterThanOrEqual(44);
        }

        const title = surface.locator("[data-til-index-title]").first();
        if ((await title.count()) > 0) {
          for (const stressTitle of [
            "한국어장문학습제목이작은화면에서도한글자열로무너지지않고읽기좋게줄바꿈되어야합니다".repeat(
              3,
            ),
            "SUPERCALIFRAGILISTICEXPIALIDOCIOUS_TIL_TITLE_MUST_WRAP_WITHOUT_HORIZONTAL_OVERFLOW".repeat(
              3,
            ),
          ]) {
            await title.evaluate((node, value) => {
              node.textContent = value;
            }, stressTitle);
            const measurement = await title.evaluate((node) => {
              const range = document.createRange();
              range.selectNodeContents(node);
              return {
                clientWidth: node.clientWidth,
                scrollWidth: node.scrollWidth,
                lineCount: range.getClientRects().length,
                overflowWrap: getComputedStyle(node).overflowWrap,
              };
            });
            expect(measurement.overflowWrap).toBe("anywhere");
            expect(measurement.scrollWidth).toBeLessThanOrEqual(
              measurement.clientWidth,
            );
            expect(measurement.lineCount).toBeGreaterThan(1);
          }
        }

        for (const paginationLink of await surface
          .locator('[data-pagination-style="quiet"] a')
          .all()) {
          const box = await paginationLink.boundingBox();
          expect(box).not.toBeNull();
          expect(box!.width).toBeGreaterThanOrEqual(44);
          expect(box!.height).toBeGreaterThanOrEqual(44);
        }

        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
    }
  });

  test("TIL pagination inventory excludes marker-free fallback artifacts", () => {
    for (const [artifactSegments, publicRoute] of [
      [["til", "page", "2"], "/til/page/2/"],
      [["en", "til", "page", "2"], "/en/til/page/2/"],
    ] as const) {
      const artifact = path.resolve(
        process.cwd(),
        "out",
        ...artifactSegments,
        "index.html",
      );
      if (existsSync(artifact)) {
        expect(generatedTilPaginationRoutes().includes(publicRoute)).toBe(
          isTilIndexArtifact(readFileSync(artifact, "utf8")),
        );
      }
    }
  });

  test("TIL muted ledger states remain readable in the light theme", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem("theme", "light");
    });

    for (const route of ["/til/", "/en/til/"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      const results = await new AxeBuilder({ page })
        .include('[data-surface="til-index"]')
        .withRules(["color-contrast"])
        .analyze();

      expect(
        results.violations,
        `${route} has insufficient TIL text contrast`,
      ).toEqual([]);
    }
  });

  test("section roots use distinct index surfaces", async ({ page }) => {
    for (const [route, surface] of [
      ["/posts/", "posts-index"],
      ["/blog/", "blog-index"],
      ["/til/", "til-index"],
      ["/en/posts/", "posts-index"],
      ["/en/blog/", "blog-index"],
      ["/en/til/", "til-index"],
    ] as const) {
      await page.goto(route);
      await expect(page.locator(`[data-surface="${surface}"]`)).toBeVisible();
      await expect(page.locator('[data-surface="archive"]')).toHaveCount(0);
    }
  });

  test("Posts index is two-column at wide widths and never mounts an article TOC", async ({
    page,
  }) => {
    let measuredWideHierarchyTarget = false;
    let measuredHierarchyLink = false;
    for (const [route, taxonomyLabel] of [
      ["/posts/", "기술 분류 탐색"],
      ["/en/posts/", "Technical taxonomy"],
    ] as const) {
      for (const width of [1440, 1024, 768, 390]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(route, { waitUntil: "networkidle" });

        const surface = page.locator('[data-surface="posts-index"]');
        const layout = page.locator("[data-documentation-layout]");
        const hierarchy = layout.getByRole("navigation", {
          name: /Section Navigation|섹션 탐색/,
        });

        await expect(surface).toBeVisible();
        await expect(
          surface.getByRole("navigation", { name: taxonomyLabel }),
        ).toBeVisible();
        await expect(
          page.locator('[aria-label="Table of Contents"]'),
        ).toHaveCount(0);

        const columnCount = await layout.evaluate(
          (element) =>
            getComputedStyle(element)
              .gridTemplateColumns.split(" ")
              .filter(Boolean).length,
        );
        expect(columnCount).toBe(width >= 1024 ? 2 : 1);

        if (width >= 1024) {
          await expect(hierarchy).toBeVisible();
          const [hierarchyBox, surfaceBox] = await Promise.all([
            hierarchy.boundingBox(),
            surface.boundingBox(),
          ]);
          expect(hierarchyBox).not.toBeNull();
          expect(surfaceBox).not.toBeNull();
          expect(hierarchyBox!.x).toBeLessThan(surfaceBox!.x);

          const hierarchyTargetRects = await hierarchy
            .locator("a[href], button")
            .evaluateAll((nodes) =>
              nodes
                .map((node) => {
                  const rect = node.getBoundingClientRect();
                  return {
                    width: rect.width,
                    height: rect.height,
                    label:
                      node.getAttribute("aria-label") ??
                      node.textContent?.trim() ??
                      node.tagName,
                  };
                })
                .filter((rect) => rect.width > 0 && rect.height > 0),
            );
          if (hierarchyTargetRects.length > 0) {
            for (const rect of hierarchyTargetRects) {
              expect(
                rect.width,
                `${route} ${width}px hierarchy target "${rect.label}" width`,
              ).toBeGreaterThanOrEqual(44);
              expect(
                rect.height,
                `${route} ${width}px hierarchy target "${rect.label}" height`,
              ).toBeGreaterThanOrEqual(44);
            }
            measuredWideHierarchyTarget = true;
          }
        } else {
          const [layoutBox, surfaceBox] = await Promise.all([
            layout.boundingBox(),
            surface.boundingBox(),
          ]);
          const inlineHierarchy = surface.locator(
            "[data-posts-inline-hierarchy]",
          );
          expect(layoutBox).not.toBeNull();
          expect(surfaceBox).not.toBeNull();
          expect(surfaceBox!.width).toBeLessThanOrEqual(layoutBox!.width);
          await expect(inlineHierarchy).toBeVisible();
          const catalogue = surface.locator("[data-posts-index-catalogue]");
          if ((await catalogue.count()) > 0) {
            const catalogueElement = await catalogue.elementHandle();
            expect(catalogueElement).not.toBeNull();
            expect(
              await inlineHierarchy.evaluate(
                (element, catalogueElement) =>
                  Boolean(
                    element.compareDocumentPosition(catalogueElement) &
                    Node.DOCUMENT_POSITION_FOLLOWING,
                  ),
                catalogueElement!,
              ),
            ).toBe(true);
          }
          const summary = inlineHierarchy.locator("summary");
          await summary.focus();
          await expect(summary).toBeFocused();
          await summary.press("Enter");
          await expect(inlineHierarchy).toHaveAttribute("open", "");
          const hierarchyLinks = inlineHierarchy.locator("a");
          const hierarchyCount = await hierarchyLinks.count();
          if (hierarchyCount > 0) {
            const hierarchyRects = await hierarchyLinks.evaluateAll((nodes) =>
              nodes.map((node) => {
                const rect = node.getBoundingClientRect();
                return {
                  width: rect.width,
                  height: rect.height,
                  text: node.textContent ?? "",
                };
              }),
            );
            for (const rect of hierarchyRects) {
              expect(rect.width).toBeGreaterThanOrEqual(44);
              expect(rect.height).toBeGreaterThanOrEqual(44);
            }
            measuredHierarchyLink = true;
            const firstHierarchyLink = hierarchyLinks.first();
            await firstHierarchyLink.focus();
            await expect(firstHierarchyLink).toBeFocused();
          } else {
            await expect(
              surface.getByText(
                /No hierarchy yet\.|아직 탐색할 계층이 없습니다\./,
              ),
            ).toBeVisible();
          }
        }

        const taxonomyControl = surface
          .locator("[data-posts-taxonomy-link]")
          .first();
        await expect(taxonomyControl).toBeVisible();
        const taxonomyBox = await taxonomyControl.boundingBox();
        expect(taxonomyBox).not.toBeNull();
        expect(taxonomyBox!.width).toBeGreaterThanOrEqual(44);
        expect(taxonomyBox!.height).toBeGreaterThanOrEqual(44);
        await taxonomyControl.focus();
        await expect(taxonomyControl).toBeFocused();

        const titles = surface.locator("[data-posts-index-title]");
        if (route === "/posts/") {
          await expect(titles.first()).toBeVisible();
          for (const stressTitle of [
            "한국어장문기술계층제목이작은화면에서도한글자열로무너지지않고읽기좋게줄바꿈되어야합니다".repeat(
              3,
            ),
            "SUPERCALIFRAGILISTICEXPIALIDOCIOUS_TECHNICAL_HIERARCHY_TITLE_MUST_WRAP_WITHOUT_HORIZONTAL_OVERFLOW".repeat(
              3,
            ),
          ]) {
            await titles.first().evaluate((node, value) => {
              node.textContent = value;
            }, stressTitle);
            const measurement = await titles.first().evaluate((node) => {
              const range = document.createRange();
              range.selectNodeContents(node);
              return {
                clientWidth: node.clientWidth,
                scrollWidth: node.scrollWidth,
                lineCount: range.getClientRects().length,
                overflowWrap: getComputedStyle(node).overflowWrap,
              };
            });
            expect(measurement.overflowWrap).toBe("anywhere");
            expect(measurement.clientWidth).toBeGreaterThan(200);
            expect(measurement.scrollWidth).toBeLessThanOrEqual(
              measurement.clientWidth,
            );
            expect(measurement.lineCount).toBeGreaterThan(1);
          }
        } else if ((await titles.count()) === 0) {
          await expect(surface.locator("[data-index-empty]")).toBeVisible();
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
      }
    }
    expect(measuredWideHierarchyTarget).toBe(true);
    expect(measuredHierarchyLink).toBe(true);
  });

  test("Article Surface should render correctly", async ({ page }) => {
    const postEntry = Object.entries(
      routeMap as Record<
        string,
        {
          kind?: string;
          isAlias?: boolean;
          meta?: { content_subkind?: string };
        }
      >,
    ).find(
      ([path, node]) =>
        path.startsWith("/posts/") &&
        !node.isAlias &&
        (node.kind === "page" ||
          node.meta?.content_subkind === "concept-reference"),
    );
    expect(postEntry, "Need an exported technical reader route.").toBeDefined();
    const postPath = postEntry![0];

    await page.goto(postPath, { waitUntil: "networkidle" });

    // Check for Article Title (using first to avoid ambiguity if cards are present)
    await expect(page.locator("article h1").first()).toBeVisible();

    // Check for Article Content
    const articleContent = page
      .locator("article .prose, article [data-article-content]")
      .first();
    await expect(articleContent).toBeVisible();
  });

  test("the posts index carries no retired Pillar catalogue", async ({
    page,
  }) => {
    await page.goto("/posts/");
    await expect(page.locator("[data-posts-pillar-catalogue]")).toHaveCount(0);
    await expect(page.locator("[data-pillar-row]")).toHaveCount(0);
  });
});
