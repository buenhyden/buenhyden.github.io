import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildBusinessRouteAvailability,
  collectBusinessSitemapPaths,
  generateBusinessPublic,
} from "../../../scripts/build/generate-business-public.mjs";

const languages = {
  defaultLanguage: "ko",
  supportedLanguages: ["ko", "en"],
};
const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

describe("business public files", () => {
  it("lists the cover and privacy notice in every language", () => {
    expect(collectBusinessSitemapPaths(languages)).toEqual([
      "/",
      "/en/",
      "/en/privacy/",
      "/privacy/",
    ]);
  });

  it("pairs each business page across languages for the switcher", () => {
    expect(buildBusinessRouteAvailability(languages)).toEqual({
      schemaVersion: 1,
      defaultLanguage: "ko",
      routes: {
        "/": { section: "", locales: { ko: "/", en: "/en/" } },
        "/privacy/": {
          section: "privacy",
          locales: { ko: "/privacy/", en: "/en/privacy/" },
        },
      },
    });
  });

  it("writes the sitemap, robots and route table on the business origin", () => {
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "business-public-"));
    roots.push(outDir);
    generateBusinessPublic({
      ...languages,
      baseUrl: "https://buenhyden.pages.dev/",
      outDir,
      log: () => {},
    });
    const sitemap = fs.readFileSync(path.join(outDir, "sitemap.xml"), "utf8");
    expect(sitemap).toContain("<loc>https://buenhyden.pages.dev/en/</loc>");
    expect(sitemap).not.toContain("github.io");
    expect(fs.readFileSync(path.join(outDir, "robots.txt"), "utf8")).toContain(
      "Sitemap: https://buenhyden.pages.dev/sitemap.xml",
    );
    expect(
      JSON.parse(
        fs.readFileSync(
          path.join(outDir, "localized-route-availability.json"),
          "utf8",
        ),
      ).routes["/privacy/"].locales.en,
    ).toBe("/en/privacy/");
  });
});
