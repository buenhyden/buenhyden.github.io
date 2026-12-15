import fs from "node:fs";
import { expect, test } from "@playwright/test";

const formerTechnical =
  "/posts/computer-architecture-embedded-systems/robotics-control-systems-mechanics/kinematics-planning/";

const coreRoutes = [
  "/",
  "/about/",
  "/about/projects/",
  "/about/experiences/",
  "/about/skills/",
  "/blog/",
  "/search/",
  "/en/search/",
  "/posts/",
  "/til/",
  "/tags/",
  "/categories/",
];
const retiredCompatibilityRoutes = [
  "/archives/",
  "/highlights/",
  "/en/archives/",
  "/en/highlights/",
  "/coding-test/",
  "/coding-test/page/2/",
  "/coding-test/2026/04/binary-search-variations/",
  "/en/coding-test/",
  "/en/coding-test/page/2/",
  "/en/coding-test/2026/04/binary-search-variations/",
];

test.describe("Core export request smoke", () => {
  test.beforeEach(async ({ request: _request }, testInfo) => {
    test.skip(
      testInfo.project.name !== "chromium",
      "Request-only export smoke should execute once per run.",
    );
  });

  coreRoutes.forEach((routePath) => {
    test(`Route ${routePath} should load correctly`, async ({ request }) => {
      const response = await request.get(routePath);
      expect(response.status()).toBe(200);

      const body = await response.text();
      expect(body.toLowerCase()).toContain("<main");
      if (routePath === "/search/" || routePath === "/en/search/") {
        expect(body).toContain('data-surface="search"');
      }
    });
  });

  test("Home route should expose UTF-8 charset metadata", async ({
    request,
  }) => {
    const response = await request.get("/");
    expect(response.status()).toBe(200);

    const body = (await response.text()).toLowerCase();
    expect(body).toMatch(/<meta[^>]+charset=["']?utf-8["']?/);
    expect(body.match(/<meta[^>]+charset=/g) ?? []).toHaveLength(1);
  });

  test("exported documents carry one build identity and raw locale", async ({
    request,
  }) => {
    const manifestResponse = await request.get("/build-manifest.json");
    expect(manifestResponse.ok()).toBe(true);
    const manifest = await manifestResponse.json();

    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.artifact.htmlSignature).toBe("quiet-editorial-notebook:v1");

    const routes = [
      ["/", "ko"],
      ["/posts/", "ko"],
      ["/blog/", "ko"],
      ["/til/", "ko"],
      ["/search/", "ko"],
      ["/about/", "ko"],
      ["/en/", "en"],
      ["/en/posts/", "en"],
      ["/en/blog/", "en"],
      ["/en/til/", "en"],
      ["/en/search/", "en"],
      ["/en/about/", "en"],
    ] as const;

    for (const [routePath, language] of routes) {
      const response = await request.get(routePath);
      expect(response.status()).toBe(200);
      const body = await response.text();

      expect(body).toContain(
        'data-site-signature="quiet-editorial-notebook:v1"',
      );
      expect(body).toContain(`data-source-sha="${manifest.source.sha}"`);
      expect(body).toContain(
        `<meta name="blog-source-sha" content="${manifest.source.sha}"`,
      );
      expect(body).toMatch(new RegExp(`<html[^>]*\\blang="${language}"`, "i"));
    }
  });
});

test.describe("Current technical route and retired source locator", () => {
  test("published technical content or its empty index resolves while drafts and the former locator stay retired", async ({
    request,
  }) => {
    const indexResponse = await request.get("/search-index.json");
    expect(indexResponse.status()).toBe(200);
    const index = (await indexResponse.json()) as {
      urlPath: string;
      section: string;
      lang: string;
    }[];
    const technical = index.find(
      (row) => row.lang === "ko" && row.section === "posts",
    );
    const current = await request.get(technical?.urlPath ?? "/posts/", {
      maxRedirects: 0,
    });
    expect(current.status()).toBe(200);
    const currentBody = await current.text();
    expect(currentBody.toLowerCase()).toContain("<main");
    if (!technical) {
      expect(
        index.filter((row) => row.lang === "ko" && row.section === "posts"),
      ).toEqual([]);
      const routes = JSON.parse(
        fs.readFileSync("src/generated/route-map.json", "utf8"),
      ) as Record<string, { routePath: string; meta?: { draft?: boolean } }>;
      const drafts = Object.values(routes).filter(
        (node) =>
          node.routePath.startsWith("/posts/entries/") &&
          node.meta?.draft === true,
      );
      // Drafts never enter this repository, so no draft route is generated;
      // any that appears must still answer 404.
      for (const node of drafts) {
        const response = await request.get(node.routePath, { maxRedirects: 0 });
        expect(response.status(), node.routePath).toBe(404);
        expect(response.headers().location).toBeUndefined();
        expect(await response.text()).not.toContain(
          'data-surface="compatibility"',
        );
      }
    }

    const former = await request.get(formerTechnical, { maxRedirects: 0 });
    expect(former.status()).toBe(404);
    expect(former.headers().location).toBeUndefined();
    expect(await former.text()).not.toContain('data-surface="compatibility"');
  });
});

test.describe("Retired compatibility URL families", () => {
  for (const routePath of retiredCompatibilityRoutes) {
    test(`${routePath} remains a 404 without a Location header`, async ({
      request,
    }) => {
      const response = await request.get(routePath, { maxRedirects: 0 });
      expect(response.status()).toBe(404);
      expect(response.headers().location).toBeUndefined();

      const body = await response.text();
      expect(body).not.toContain('data-surface="compatibility"');
    });
  }
});

test.describe("Branded static 404 fallback", () => {
  for (const [routePath, title] of [
    ["/release-candidate-missing/", "페이지를 찾을 수 없습니다"],
    ["/en/release-candidate-missing/", "Page not found"],
  ] as const) {
    test(`${routePath} keeps the recovery surface at the requested URL`, async ({
      page,
    }) => {
      const response = await page.goto(routePath);

      expect(response?.status()).toBe(404);
      expect(response?.headers().location).toBeUndefined();
      await expect(page.locator('[data-surface="recovery"]')).toBeVisible();
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page).toHaveURL(routePath);
    });
  }
});
