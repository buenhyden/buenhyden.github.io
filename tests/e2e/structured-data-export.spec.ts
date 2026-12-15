import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { parse, type DefaultTreeAdapterMap } from "parse5";

type Node = DefaultTreeAdapterMap["node"];
function descendants(node: Node): Node[] {
  return [
    node,
    ...("childNodes" in node ? node.childNodes.flatMap(descendants) : []),
  ];
}
function attr(node: Node, name: string) {
  return "attrs" in node
    ? node.attrs.find((item) => item.name === name)?.value
    : undefined;
}
function text(node: Node): string {
  if (node.nodeName === "script" || node.nodeName === "style") return "";
  return "value" in node
    ? node.value
    : "childNodes" in node
      ? node.childNodes.map(text).join(" ")
      : "";
}
const normalize = (value: string) =>
  value.normalize("NFKC").replace(/\s+/g, " ").trim();

test.describe("Exported structured data", () => {
  test.beforeEach(({ request: _request }, info) => {
    test.skip(
      process.env.TEST_EXPORT !== "1" || info.project.name !== "chromium",
      "Requires one production export inspection.",
    );
  });

  test("every successful HTML page describes its actual content and canonical URL", async () => {
    const selectedExportDir = process.env.TEST_EXPORT_DIR;
    if (selectedExportDir !== undefined && !selectedExportDir.trim()) {
      throw new Error("TEST_EXPORT_DIR must name an existing directory");
    }
    const root =
      selectedExportDir === undefined
        ? path.resolve("out")
        : fs.realpathSync(path.resolve(selectedExportDir));
    if (selectedExportDir !== undefined && !fs.statSync(root).isDirectory()) {
      throw new Error("TEST_EXPORT_DIR must name an existing directory");
    }
    const files = fs
      .readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".html"));
    let inspected = 0;
    for (const file of files) {
      const html = fs.readFileSync(path.join(root, file), "utf8");
      const nodes = descendants(parse(html));
      const main = nodes.find((node) => node.nodeName === "main");
      if (
        !main ||
        /(?:^|\/)(?:404|_not-found)(?:\/|\.html)/.test(
          file.replaceAll("\\", "/"),
        )
      )
        continue;
      const canonical = nodes.find(
        (node) => node.nodeName === "link" && attr(node, "rel") === "canonical",
      );
      const url = attr(canonical!, "href");
      expect(url, file).toBeTruthy();
      const scripts = nodes.filter(
        (node) =>
          node.nodeName === "script" &&
          attr(node, "type") === "application/ld+json",
      );
      const payloads = scripts.map((script) => {
        const raw =
          "childNodes" in script
            ? script.childNodes
                .map((node) => ("value" in node ? node.value : ""))
                .join("")
            : "";
        expect(raw, file).not.toContain("<");
        return JSON.parse(raw);
      });
      expect(payloads.length, file).toBeGreaterThan(0);
      expect(
        payloads.some((item) => item["@type"] === "Organization"),
        file,
      ).toBe(false);
      const pages = payloads.filter((item) => item["@type"] !== "WebSite");
      expect(pages, file).toHaveLength(1);
      const page = pages[0];
      expect(page.url, file).toBe(url);
      if (/^\/(?:en\/)?about(?:\/|$)/.test(new URL(url!).pathname)) {
        const ogType = nodes.find(
          (node) =>
            node.nodeName === "meta" && attr(node, "property") === "og:type",
        );
        expect(attr(ogType!, "content"), file).toBe("website");
      }
      expect(page.inLanguage, file).toBe(
        new URL(url!).pathname.startsWith("/en/") ? "en" : "ko",
      );
      const visible = normalize(text(main));
      if (page.contentLocation?.name) {
        expect(visible, `${file}: contentLocation`).toContain(
          normalize(page.contentLocation.name),
        );
      }
      const title = nodes.find((node) => node.nodeName === "title");
      const pendingSearch =
        /\/(?:en\/)?search\/$/.test(new URL(url!).pathname) &&
        nodes.some(
          (node) =>
            attr(node, "data-surface") === "search" &&
            attr(node, "aria-busy") === "true",
        );
      if (!pendingSearch)
        expect(
          normalize(`${visible} ${title ? text(title) : ""}`),
          file,
        ).toContain(normalize(page.headline ?? page.name));
      if (page["@type"] === "BlogPosting") {
        expect(new URL(url!).pathname, file).toMatch(
          /^\/(?:en\/)?(?:posts|blog|til)\//,
        );
        expect(page.mainEntityOfPage["@id"], file).toBe(url);
        if (page.datePublished) {
          expect(
            nodes.some(
              (node) =>
                node.nodeName === "time" &&
                attr(node, "datetime") === page.datePublished,
            ),
            file,
          ).toBe(true);
        }
        if (page.author)
          expect(visible, file).toContain(normalize(page.author.name));
        if (page.image) {
          expect(
            nodes.some(
              (node) =>
                node.nodeName === "img" &&
                new URL(attr(node, "src") ?? "", url).href === page.image,
            ),
            file,
          ).toBe(true);
        }
      }
      if (/^\/(?:en\/)?about\/projects\/$/.test(new URL(url!).pathname)) {
        // The page shows one project list: the generated rows, or the authored
        // manuscript's links when it already lists every project. Positions
        // follow that visible order.
        const rows = descendants(main).filter(
          (node) => attr(node, "data-about-project-row") !== undefined,
        );
        const visibleHrefs = rows.length
          ? rows.map((row) => {
              const heading = descendants(row).find(
                (node) => node.nodeName === "h3",
              );
              const link = heading
                ? descendants(heading).find((node) => node.nodeName === "a")
                : undefined;
              expect(link, file).toBeDefined();
              return attr(link!, "href") ?? "";
            })
          : [
              ...new Set(
                descendants(main)
                  .filter((node) => node.nodeName === "a")
                  .map((node) => attr(node, "href") ?? "")
                  .filter((href) => /\/about\/projects\/[^/]+\/$/u.test(href)),
              ),
            ];
        expect(page.mainEntity?.["@type"], file).toBe("ItemList");
        expect(visibleHrefs.length, file).toBeGreaterThan(0);
        expect(
          page.mainEntity.itemListElement.map(
            (item: { position: number; url: string }) => [
              item.position,
              item.url,
            ],
          ),
          file,
        ).toEqual(
          visibleHrefs.map((href, index) => [
            index + 1,
            new URL(href, url).href,
          ]),
        );
      }
      for (const item of page.mainEntity?.itemListElement ?? []) {
        expect(
          nodes.some(
            (node) =>
              node.nodeName === "a" &&
              new URL(attr(node, "href") ?? "", url).href === item.url &&
              normalize(text(node)).includes(normalize(item.name)),
          ),
          `${file}: ${item.url}`,
        ).toBe(true);
      }
      const breadcrumb = page.breadcrumb ?? page.mainEntityOfPage?.breadcrumb;
      const nav = nodes.find(
        (node) =>
          node.nodeName === "nav" && attr(node, "aria-label") === "Breadcrumb",
      );
      for (const [index, item] of (
        breadcrumb?.itemListElement ?? []
      ).entries()) {
        expect(item.position, file).toBe(index + 1);
        const trail = normalize(nav ? text(nav) : "");
        expect(
          [item.name, item.name.replaceAll("-", " ")].some((label) =>
            trail.includes(normalize(label)),
          ),
          file,
        ).toBe(true);
      }
      for (const website of payloads.filter(
        (item) => item["@type"] === "WebSite",
      )) {
        expect(website.url, file).toBe(new URL("/", url).href);
        expect(website["@id"], file).toBe(new URL("/#website", url).href);
      }
      inspected++;
    }
    expect(inspected).toBeGreaterThan(20);
    console.log(
      `Validated structured data against ${inspected} exported application pages.`,
    );
  });

  test("server JSON-LD survives browser hydration across both languages and page families", async ({
    page,
  }) => {
    for (const route of [
      "/",
      "/en/",
      "/about/",
      "/en/about/",
      "/about/projects/",
      "/en/about/projects/",
      "/posts/",
      "/blog/",
      "/til/",
      "/categories/",
      "/tags/",
      "/series/",
      "/search/",
      "/en/search/",
    ]) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBe(200);
      await expect(page.locator("main")).toBeVisible();
      const scripts = await page
        .locator('script[type="application/ld+json"]')
        .allTextContents();
      expect(scripts.length, route).toBeGreaterThan(0);
      for (const script of scripts) {
        const data = JSON.parse(script);
        expect(data["@context"], route).toBe("https://schema.org");
        if (route.endsWith("/about/projects/")) {
          // One visible list: generated rows, else the manuscript's links.
          const hrefs = await page.evaluate(() => {
            const rows = [
              ...document.querySelectorAll("[data-about-project-row] h3 a"),
            ];
            const links = rows.length
              ? rows
              : [...document.querySelectorAll("main a")].filter((node) =>
                  /\/about\/projects\/[^/]+\/$/u.test(
                    node.getAttribute("href") ?? "",
                  ),
                );
            return [...new Set(links.map((node) => node.getAttribute("href")))];
          });
          expect(hrefs.length, route).toBeGreaterThan(0);
          expect(
            data.mainEntity?.itemListElement.map(
              (item: { position: number; url: string }) => [
                item.position,
                item.url,
              ],
            ),
            route,
          ).toEqual(
            hrefs.map((href, index) => [
              index + 1,
              new URL(href ?? "", data.url).href,
            ]),
          );
        }
        if (route.endsWith("/search/")) {
          await expect(page.getByRole("heading", { level: 1 })).toHaveText(
            data.name,
          );
          await expect(page.locator("main")).toContainText(data.description);
        }
      }
    }
  });
});
