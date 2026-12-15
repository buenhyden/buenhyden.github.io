import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadSiteConfig } from "../../../src/lib/config/site-config-loader";
import { generateSeo } from "../../../scripts/build/generate-seo.mjs";
import { getSiteConfig } from "../../../scripts/lib/utils.mjs";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

describe.each(["development", "production"] as const)(
  "SEO origin in %s",
  (profile) => {
    it("uses the same configured origin as page metadata and leaves OG identity unchanged", () => {
      const output = fs.mkdtempSync(path.join(os.tmpdir(), "seo-origin-"));
      roots.push(output);
      const baseUrl = loadSiteConfig({ env: profile }).baseURL;
      expect(baseUrl).toBe(
        profile === "development"
          ? "http://localhost:3000"
          : "https://buenhyden.github.io/",
      );
      const routeMap = JSON.parse(
        fs.readFileSync(path.resolve("src/generated/route-map.json"), "utf8"),
      );
      generateSeo({ routeMap, profile, outDir: output, log: () => undefined });
      expect(
        fs.readFileSync(path.join(output, "sitemap.xml"), "utf8"),
      ).toContain(`<loc>${baseUrl.replace(/\/$/u, "")}/`);
      expect(
        fs.readFileSync(path.join(output, "robots.txt"), "utf8"),
      ).toContain(`Sitemap: ${baseUrl.replace(/\/$/u, "")}/sitemap.xml`);
      expect(getSiteConfig().siteKey).toBe("buenhyden");
    });
  },
);
