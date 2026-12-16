import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";

import {
  resolveEditorialProfile,
  selectRouteNodes,
} from "../lib/content/content-selection.mjs";
import { loadSiteConfig } from "../../src/lib/config/site-config-loader.ts";
import { selectDiscoverableNodes } from "./discovery-index-policy.mjs";
import { buildTaxonomyPayload } from "./generate-taxonomy-index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, "../..");
const PUBLIC_DIR = path.join(WEB_DIR, "public");
const ROUTE_MAP_PATH = path.join(WEB_DIR, "src", "generated", "route-map.json");

// App routes with no content node; each exists once per language prefix.
const STATIC_ROUTES = ["/", "/search/", "/series/", "/tags/", "/categories/"];
const TAXONOMY_TYPES = ["tags", "categories", "series"];
// Tag pages are built only at this count (src/lib/posts.ts getTaxonomyIndex
// filters `item.count >= 2`, a literal there); categories and series are not
// filtered. Keep the two in step or the sitemap lists pages that 404.
const MIN_COUNT = { tags: 2, categories: 1, series: 1 };

/**
 * The language prefix exactly as the map's routePaths carry it: "" for the
 * default language, "/<lang>" for the others.
 */
function languagePrefix(nodes, lang) {
  const prefixed = nodes.some((node) => node.routePath.startsWith(`/${lang}/`));
  return prefixed ? `/${lang}` : "";
}

/**
 * Sitemap paths for one editorial profile: selected content routePaths
 * (section roots included, aliases and date buckets excluded), the taxonomy
 * terms of those nodes, and the static app routes per language.
 */
export function collectSitemapPaths(routeMap, profile) {
  const discoverable = selectDiscoverableNodes(routeMap, { profile });
  const sectionRoots = selectRouteNodes(
    Object.values(routeMap).filter(
      (node) => !node.isAlias && node.segments.length === 1,
    ),
    profile,
  );
  const nodes = [...sectionRoots, ...discoverable];
  const paths = new Set();

  const { localized } = buildTaxonomyPayload(discoverable);
  for (const lang of Object.keys(localized).sort()) {
    const prefix = languagePrefix(nodes, lang);
    for (const route of STATIC_ROUTES) paths.add(`${prefix}${route}`);
    for (const type of TAXONOMY_TYPES) {
      for (const term of localized[lang][type]) {
        if (term.count < MIN_COUNT[type]) continue;
        paths.add(`${prefix}/${type}/${term.slug}/`);
      }
    }
  }
  for (const node of nodes) paths.add(node.routePath);
  return [...paths].sort();
}

/**
 * Write sitemap.xml and robots.txt for one editorial profile.
 * @param {{routeMap: Record<string, any>, profile: "development" | "production", baseUrl?: string, outDir?: string, log?: (message: string) => void}} options
 */
export function generateSeo({
  routeMap,
  profile,
  baseUrl = loadSiteConfig({ env: profile }).baseURL,
  outDir = PUBLIC_DIR,
  log = console.log,
}) {
  const origin = baseUrl.replace(/\/$/, "");
  const paths = collectSitemapPaths(routeMap, profile);

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths
  .map(
    (route) => `  <url>
    <loc>${origin}${route}</loc>
    <changefreq>weekly</changefreq>
    <priority>${/^\/([a-z]{2}\/)?$/.test(route) ? "1.0" : "0.7"}</priority>
  </url>`,
  )
  .join("\n")}
</urlset>`;

  const robots = `User-agent: *
Allow: /

Sitemap: ${origin}/sitemap.xml`;

  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "sitemap.xml"), sitemap);
  log(`Generated sitemap.xml with ${paths.length} entries.`);
  fs.writeFileSync(path.join(outDir, "robots.txt"), robots);
  log("Generated robots.txt");
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (!fs.existsSync(ROUTE_MAP_PATH)) {
    console.error("Route map not found. Run generate-route-map first.");
    process.exit(1);
  }
  generateSeo({
    routeMap: JSON.parse(fs.readFileSync(ROUTE_MAP_PATH, "utf8")),
    profile: resolveEditorialProfile(process.env),
  });
}
