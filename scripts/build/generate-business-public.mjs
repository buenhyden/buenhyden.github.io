#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadSiteConfig } from "../../src/lib/config/site-config-loader.ts";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(scriptDir, "../..", "public");

/**
 * The business site's pages, as route segments. The cover and the
 * privacy notice exist in every supported language even while their text is a
 * draft, because an unpublished page still renders the mail inquiry.
 */
export const BUSINESS_ROUTES = [[], ["privacy"]];

function localizedPath(segments, language, defaultLanguage) {
  const prefix = language === defaultLanguage ? "" : `/${language}`;
  return segments.length ? `${prefix}/${segments.join("/")}/` : `${prefix}/`;
}

/** The language switcher's route table for the business pages. */
export function buildBusinessRouteAvailability({
  defaultLanguage,
  supportedLanguages,
}) {
  return {
    schemaVersion: 1,
    defaultLanguage,
    routes: Object.fromEntries(
      BUSINESS_ROUTES.map((segments) => [
        localizedPath(segments, defaultLanguage, defaultLanguage),
        {
          section: segments[0] ?? "",
          locales: Object.fromEntries(
            supportedLanguages.map((language) => [
              language,
              localizedPath(segments, language, defaultLanguage),
            ]),
          ),
        },
      ]),
    ),
  };
}

/** Every business page path in every supported language, sorted. */
export function collectBusinessSitemapPaths({
  defaultLanguage,
  supportedLanguages,
}) {
  return BUSINESS_ROUTES.flatMap((segments) =>
    supportedLanguages.map((language) =>
      localizedPath(segments, language, defaultLanguage),
    ),
  ).sort();
}

/**
 * Write the business site's sitemap.xml, robots.txt and
 * localized-route-availability.json.
 * @param {{baseUrl: string, defaultLanguage: string, supportedLanguages: string[], outDir?: string, log?: (line: string) => void}} options
 */
export function generateBusinessPublic({
  baseUrl,
  defaultLanguage,
  supportedLanguages,
  outDir = PUBLIC_DIR,
  log = console.log,
}) {
  const origin = baseUrl.replace(/\/$/u, "");
  const languages = { defaultLanguage, supportedLanguages };
  const paths = collectBusinessSitemapPaths(languages);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (route) => `  <url>
    <loc>${origin}${route}</loc>
    <changefreq>monthly</changefreq>
    <priority>${/^\/([a-z]{2}\/)?$/u.test(route) ? "1.0" : "0.3"}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;
  const robots = `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml`;
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemap);
  fs.writeFileSync(path.join(outDir, "robots.txt"), robots);
  fs.writeFileSync(
    path.join(outDir, "localized-route-availability.json"),
    `${JSON.stringify(buildBusinessRouteAvailability(languages), null, 2)}\n`,
  );
  log(`Generated business sitemap.xml with ${paths.length} entries.`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const config = loadSiteConfig({ site: "business" });
  generateBusinessPublic({
    baseUrl: config.baseURL,
    defaultLanguage: config.params.defaultLanguageCode,
    supportedLanguages: config.params.supportedLanguages,
  });
}
