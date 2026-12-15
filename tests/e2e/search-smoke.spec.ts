import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { SearchDocument } from "@/lib/search/search-engine";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { normalizeSearchRuntimeConfig } from "@/lib/config/search-settings";

async function selectedSearchSample(page: Page) {
  const response = await page.request.get("/search-index.json");
  expect(response.ok()).toBe(true);
  const documents = (await response.json()) as SearchDocument[];
  const sample = documents.find(
    (document) => document.lang === "ko" && document.contentKind,
  );
  test.skip(
    !sample,
    "The selected export has no Korean classified Search cohort",
  );
  return { documents, sample: sample! };
}

const fixtureRecords = (["ko", "en"] as const).flatMap((lang) =>
  [
    {
      title: `Network algorithm ${lang} A`,
      urlPath: `/posts/wu12-${lang}-a/`,
      contentKind: "reference",
    },
    {
      title: `Network algorithm ${lang} B`,
      urlPath: `/posts/wu12-${lang}-b/`,
      contentKind: "tutorial",
    },
    {
      title: `Network algorithm ${lang} C`,
      urlPath: `/posts/wu12-${lang}-c/`,
      contentKind: "tutorial",
    },
  ].map((record) => ({ ...record, section: "posts", lang })),
);

test.describe("Search Functionality Smoke Test", () => {
  test("should find results on the search page", async ({ page }) => {
    const { sample } = await selectedSearchSample(page);
    await page.goto("/");

    const trigger = page
      .locator("[data-search-trigger]")
      .filter({ visible: true })
      .first();
    await expect(trigger).toBeVisible();
    await trigger.click();
    await page.waitForURL(/\/search\/$/);

    const searchInput = page.getByRole("searchbox");
    await expect(searchInput).toBeVisible();
    await searchInput.fill(sample.title);

    const results = page.locator("[data-search-page-result]");
    await expect(results.first()).toBeVisible({ timeout: 15000 });
    expect(await results.count()).toBeGreaterThan(0);

    const resultLink = results
      .filter({ hasText: sample.title })
      .locator("a")
      .first();
    await expect(resultLink).toHaveAttribute("href", sample.urlPath);
    const targetPath = await resultLink.getAttribute("href");
    await resultLink.click();

    if (targetPath) {
      const cleanPath = targetPath.split("#")[0].replace(/\/$/, "");
      await page.waitForURL((url) =>
        url.pathname.replace(/\/$/, "").endsWith(cleanPath),
      );
    }
  });

  test("should reach the search page using the keyboard shortcut", async ({
    page,
  }) => {
    const { sample } = await selectedSearchSample(page);
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await page.waitForURL(/\/search\/$/);

    await page.getByRole("searchbox").fill(sample.title);
    await expect(
      page
        .locator("[data-search-page-result]")
        .filter({ hasText: sample.title })
        .first(),
    ).toBeVisible();
  });

  test("a classification scope filters without any typed query", async ({
    page,
  }) => {
    const { documents, sample } = await selectedSearchSample(page);
    await page.goto(`/search/?form=${sample.contentKind}`);

    // The whole point of a classification link: results with an empty box.
    await expect(page.locator("[data-search-page-result]").first()).toBeVisible(
      { timeout: 15000 },
    );
    await expect(page.getByRole("searchbox")).toHaveValue("");
    const results = page.locator("[data-search-page-result]");
    for (const row of await results.all()) {
      const href = await row.locator("a").first().getAttribute("href");
      const document = documents.find(
        (candidate) =>
          candidate.lang === "ko" &&
          candidate.contentKind === sample.contentKind &&
          candidate.urlPath === href,
      );
      expect(document).toBeDefined();
      expect(document?.thumbnail).toBeDefined();
      await expect(
        row.locator("[data-search-result-classification]"),
      ).toBeVisible();
      await expect(row.locator("img")).toHaveJSProperty(
        "src",
        new URL(document!.thumbnail!.src, page.url()).href,
      );
    }
  });
});

test.describe("selected export facets", () => {
  const dictionary = JSON.parse(
    readFileSync(
      new URL(
        "../../../config/content/content-classification-dictionary.json",
        import.meta.url,
      ),
      "utf8",
    ),
  ) as {
    knowledge_areas: Array<{ id: string; slug: string }>;
    views: Array<{ id: string; members: string[] }>;
  };
  const registeredAreas = new Map(
    dictionary.knowledge_areas.map((area) => [area.id, area.slug]),
  );
  const viewAreas = new Map(
    dictionary.views.map((view) => [
      view.id,
      view.members.map((id) => registeredAreas.get(id)),
    ]),
  );
  const resultLimit =
    normalizeSearchRuntimeConfig(loadSiteConfig().params.fuseOpts).limit ??
    Infinity;
  for (const language of ["ko", "en"] as const) {
    test(`${language} filters independent Area, View and form cohorts before typing`, async ({
      page,
    }) => {
      const response = await page.request.get("/search-index.json");
      expect(response.ok()).toBe(true);
      const documents = (await response.json()) as SearchDocument[];
      const cohort = documents.filter((document) => document.lang === language);
      test.skip(
        cohort.length === 0,
        "No selected Search cohort for this locale",
      );
      const path = language === "ko" ? "/search/" : "/en/search/";
      const facets = [
        {
          family: "area",
          label: language === "ko" ? "지식 영역" : "Area",
          values: cohort.flatMap((document) => document.knowledgeAreas ?? []),
          matches: (document: SearchDocument, key: string) =>
            document.knowledgeAreas?.includes(key),
        },
        {
          family: "view",
          label: language === "ko" ? "관점" : "View",
          values: [...viewAreas.keys()],
          matches: (document: SearchDocument, key: string) =>
            document.knowledgeAreas?.some((area) =>
              viewAreas.get(key)?.includes(area),
            ),
        },
        {
          family: "form",
          label: language === "ko" ? "글 형식" : "Form",
          values: cohort.flatMap((document) =>
            document.contentKind ? [document.contentKind] : [],
          ),
          matches: (document: SearchDocument, key: string) =>
            document.contentKind === key,
        },
      ];
      for (const facet of facets) {
        // A small complete cohort avoids confusing the configured result cap
        // with membership. At least one same-language nonmember must exist.
        const key = [...new Set(facet.values)].find((value) => {
          const count = cohort.filter((document) =>
            facet.matches(document, value),
          ).length;
          return count > 0 && count <= resultLimit && count < cohort.length;
        });
        test.skip(!key, `No small member/nonmember cohort for ${facet.family}`);
        const expected = cohort.filter((document) =>
          facet.matches(document, key!),
        );
        const expectedHrefs = expected
          .map((document) => document.urlPath)
          .sort();
        await page.goto(`${path}?keep=one&keep=two`);
        await page
          .getByRole("combobox", { name: facet.label, exact: true })
          .selectOption(key!);
        await page.waitForURL(
          (url) => url.searchParams.get(facet.family) === key,
        );
        const rows = page.locator("[data-search-page-result]");
        const hrefs = () =>
          rows
            .locator("a")
            .evaluateAll((links) =>
              links.map((link) => link.getAttribute("href")).sort(),
            );
        await expect(page.getByRole("searchbox")).toHaveValue("");
        await expect(rows).toHaveCount(expected.length);
        expect(await hrefs()).toEqual(expectedHrefs);
        await page.getByRole("searchbox").fill(expected[0].title);
        await page.waitForURL(
          (url) => url.searchParams.get("q") === expected[0].title,
        );
        await expect(
          rows.locator(`a[href='${expected[0].urlPath}']`),
        ).toBeVisible();
        expect(new URL(page.url()).searchParams.getAll("keep")).toEqual([
          "one",
          "two",
        ]);
        await page.getByRole("searchbox").fill("");
        await page.waitForURL(
          (url) =>
            !url.searchParams.has("q") &&
            url.searchParams.get(facet.family) === key,
        );
        await expect(rows).toHaveCount(expected.length);
        expect(await hrefs()).toEqual(expectedHrefs);
        expect(new URL(page.url()).searchParams.getAll("keep")).toEqual([
          "one",
          "two",
        ]);
      }
    });
  }
});

test.describe("query preservation", () => {
  for (const [language, path] of [
    ["ko", "/search/"],
    ["en", "/en/search/"],
  ] as const) {
    test(`${language} keeps URL scope and actual engine rows through edits and clear`, async ({
      page,
    }, testInfo) => {
      const title = (letter: "A" | "B" | "C") =>
        `Network algorithm ${language} ${letter}`;
      const consoleMessages: string[] = [];
      const pageErrors: string[] = [];
      page.on("console", (message) =>
        consoleMessages.push(`${message.type()}: ${message.text()}`),
      );
      page.on("pageerror", (error) => pageErrors.push(error.message));
      await page.route("**/search-index.json", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(fixtureRecords),
        }),
      );

      const rows = page.locator("[data-search-page-result]");
      const titles = async () => rows.locator("a").allTextContents();
      const expectTitles = async (names: string[]) => {
        await expect(rows).toHaveCount(names.length);
        for (const name of names)
          await expect(rows.filter({ hasText: name })).toHaveCount(1);
      };
      const urlHas = (query: string, scopeKey: string, scopeValue: string) =>
        page.waitForURL(
          (url) =>
            url.pathname === path &&
            url.searchParams.get("q") === query &&
            url.searchParams.get(scopeKey) === scopeValue,
        );

      await page.goto(`${path}?form=reference&q=network&view=a&view=b`);
      await expectTitles([title("A")]);
      await expect(
        rows.filter({
          hasText: `Network algorithm ${language === "ko" ? "en" : "ko"}`,
        }),
      ).toHaveCount(0);
      const input = page.getByRole("searchbox");
      await input.fill("algorithm");
      await urlHas("algorithm", "form", "reference");
      expect(new URL(page.url()).searchParams.getAll("view")).toEqual([
        "a",
        "b",
      ]);
      await expectTitles([title("A")]);
      await input.fill("Network algorithm");
      await urlHas("Network algorithm", "form", "reference");
      await expectTitles([title("A")]);
      await input.fill("");
      await page.waitForURL(
        (url) => url.pathname === path && !url.searchParams.has("q"),
      );
      expect(new URL(page.url()).searchParams.get("form")).toBe("reference");
      expect(new URL(page.url()).searchParams.getAll("view")).toEqual([
        "a",
        "b",
      ]);
      await expectTitles([title("A")]);

      // The retired pillar parameter activates no scope and stays opaque.
      await page.goto(`${path}?pillar=machine-learning-ai&q=network`);
      await expectTitles([title("A"), title("B"), title("C")]);
      await expect(page.locator("[data-search-classification]")).toHaveCount(0);
      await input.fill("algorithm");
      await urlHas("algorithm", "pillar", "machine-learning-ai");
      await expectTitles([title("A"), title("B"), title("C")]);

      await page.goto(
        `${path}?pillar=machine-learning-ai&form=reference&q=network`,
      );
      await expectTitles([title("A")]);
      await input.fill("algorithm");
      await urlHas("algorithm", "pillar", "machine-learning-ai");
      expect(new URL(page.url()).searchParams.get("form")).toBe("reference");
      await expectTitles([title("A")]);

      await page.goto(`${path}?pillar=invalid&q=network`);
      await expectTitles([title("A"), title("B"), title("C")]);
      await expect(page.locator("[data-search-classification]")).toHaveCount(0);
      await input.fill("algorithm");
      await urlHas("algorithm", "pillar", "invalid");
      await expectTitles([title("A"), title("B"), title("C")]);
      expect(await titles()).toHaveLength(3);
      await testInfo.attach(`${language}-query-preservation.png`, {
        body: await page.screenshot({ fullPage: true }),
        contentType: "image/png",
      });
      await testInfo.attach(`${language}-browser-messages.json`, {
        body: JSON.stringify({ consoleMessages, pageErrors }, null, 2),
        contentType: "application/json",
      });
      // Hydration errors (React #418) used to appear here only as an attachment.
      expect(pageErrors).toEqual([]);
    });

    test(`${language} restores independent URLs with back and forward`, async ({
      page,
    }) => {
      const title = (letter: "A" | "B" | "C") =>
        `Network algorithm ${language} ${letter}`;
      await page.route("**/search-index.json", (route) =>
        route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(fixtureRecords),
        }),
      );
      await page.goto(`${path}?form=reference&q=network`);
      await expect(page.locator("[data-search-page-result]")).toHaveCount(1);
      await page.goto(`${path}?form=tutorial&q=algorithm`);
      await expect(page.locator("[data-search-page-result]")).toHaveCount(2);
      await page.goBack();
      await page.waitForURL(
        (url) =>
          url.pathname === path &&
          url.searchParams.get("q") === "network" &&
          url.searchParams.get("form") === "reference",
      );
      await expect(page.locator("[data-search-page-result]")).toHaveCount(1);
      await expect(page.locator("[data-search-page-result]")).toContainText([
        title("A"),
      ]);
      await page.goForward();
      await page.waitForURL(
        (url) =>
          url.pathname === path &&
          url.searchParams.get("q") === "algorithm" &&
          url.searchParams.get("form") === "tutorial",
      );
      await expect(page.locator("[data-search-page-result]")).toHaveCount(2);
      await expect(page.locator("[data-search-page-result]")).toContainText([
        title("B"),
        title("C"),
      ]);
    });
  }
});
