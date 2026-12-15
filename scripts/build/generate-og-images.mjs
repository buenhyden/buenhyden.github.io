/**
 * generate-og-images.mjs
 *
 * Prebuild script: generates 1200×630 OG PNG images for each page the
 * editorial profile selects from the route map, plus taxonomy covers.
 * Output: web/public/og/{routePath}.png (trailing slash stripped)
 *
 * Uses:
 *   - satori (SVG layout from virtual DOM)
 *   - sharp (SVG → PNG rasterization, already a production dependency)
 *   - IBM Plex Sans KR fonts bundled in src/app/fonts/
 *
 * Reuse is based on exact render inputs and validated PNG bytes, never mtime.
 */

import crypto from "crypto";
import fs from "fs";
import path from "path";
import satori from "satori";
import sharp from "sharp";
import satoriPackage from "satori/package.json" with { type: "json" };
import { fileURLToPath, pathToFileURL } from "url";

import {
  resolveEditorialProfile,
  selectRouteNodes,
} from "../lib/content/content-selection.mjs";
import { CONTENT_ROOT } from "../lib/workspace/repository-layout.mjs";
import { getSiteConfig } from "../lib/utils.mjs";
import { selectDiscoverableNodes } from "./discovery-index-policy.mjs";
import { collectTaxonomy } from "./generate-taxonomy-index.mjs";
import {
  ogCacheKey,
  publishOgPng,
  reuseCachedPng,
  storeCachedPng,
} from "./og-cache.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const WEB_DIR = path.resolve(__dirname, "../..");
const OG_DIR = path.join(WEB_DIR, "public", "og");
const ROUTE_MAP_PATH = path.join(WEB_DIR, "src", "generated", "route-map.json");
const FONTS_DIR = path.resolve(__dirname, "../../src/app/fonts");

// ── Font loading ────────────────────────────────────────────────────────────
const regularFontData = fs.readFileSync(
  path.join(FONTS_DIR, "IBMPlexSansKR-Regular.ttf"),
);
const semiboldFontData = fs.readFileSync(
  path.join(FONTS_DIR, "IBMPlexSansKR-SemiBold.ttf"),
);

// Identifies everything but the text that decides a render's bytes.
const GENERATOR_ID = crypto
  .createHash("sha256")
  .update(fs.readFileSync(__filename))
  .update(regularFontData)
  .update(semiboldFontData)
  .update(
    JSON.stringify({ satori: satoriPackage.version, sharp: sharp.versions }),
  )
  .digest("hex");

const fonts = [
  {
    name: "IBM Plex Sans KR",
    data: regularFontData,
    weight: 400,
    style: "normal",
  },
  {
    name: "IBM Plex Sans KR",
    data: semiboldFontData,
    weight: 600,
    style: "normal",
  },
];

function ogPngPath(outDir, urlPath) {
  // /posts/foo/bar/ → outDir/posts/foo/bar.png
  if (
    typeof urlPath !== "string" ||
    !urlPath.startsWith("/") ||
    urlPath.includes("\\") ||
    Array.from(urlPath).some(
      (character) =>
        character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127,
    )
  )
    throw new TypeError("Unsafe OG output path");
  const normalized = urlPath.replace(/^\/|\/$/g, ""); // strip leading+trailing /
  const root = path.resolve(outDir);
  const target = path.resolve(root, normalized + ".png");
  const relative = path.relative(root, target);
  if (
    relative === ".." ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  )
    throw new TypeError("Unsafe OG output path");
  return target;
}

// ── Layout helpers ──────────────────────────────────────────────────────────
const OG_W = 1200;
const OG_H = 630;

// Wrap title text at word boundaries — satori handles overflow but we
// want clean truncation at 3 lines for long titles.
function buildTitleEl(title) {
  // satori will truncate via CSS if title is very long
  return {
    type: "div",
    props: {
      style: {
        display: "flex",
        fontSize: 52,
        fontWeight: 600,
        fontFamily: "IBM Plex Sans KR",
        color: "#f1f5f9",
        lineHeight: 1.22,
        letterSpacing: "-0.03em",
        wordBreak: "break-word",
        overflow: "hidden",
        maxHeight: 310,
        flexShrink: 0,
      },
      children: title,
    },
  };
}

async function generateOgSvg(title, section, dateStr, siteTitle) {
  const element = {
    type: "div",
    props: {
      style: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: OG_W,
        height: OG_H,
        backgroundColor: "#0f172a",
        padding: "64px 72px",
        position: "relative",
        fontFamily: "IBM Plex Sans KR",
      },
      children: [
        // Top: site title
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              alignItems: "center",
              gap: 12,
            },
            children: [
              {
                type: "div",
                props: {
                  style: {
                    width: 6,
                    height: 24,
                    backgroundColor: "#3b82f6",
                    borderRadius: 3,
                    flexShrink: 0,
                  },
                  children: "",
                },
              },
              {
                type: "div",
                props: {
                  style: {
                    fontSize: 18,
                    fontWeight: 400,
                    color: "#94a3b8",
                    letterSpacing: "0.04em",
                  },
                  children: siteTitle,
                },
              },
            ],
          },
        },
        // Center: post title
        buildTitleEl(title),
        // Bottom: section + date
        {
          type: "div",
          props: {
            style: {
              display: "flex",
              alignItems: "center",
              gap: 16,
            },
            children: [
              section
                ? {
                    type: "div",
                    props: {
                      style: {
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#3b82f6",
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        backgroundColor: "rgba(59,130,246,0.12)",
                        padding: "4px 14px",
                        borderRadius: 999,
                      },
                      children: section,
                    },
                  }
                : null,
              dateStr
                ? {
                    type: "div",
                    props: {
                      style: {
                        fontSize: 15,
                        fontWeight: 400,
                        color: "#64748b",
                      },
                      children: dateStr,
                    },
                  }
                : null,
            ].filter(Boolean),
          },
        },
      ],
    },
  };

  return satori(element, { width: OG_W, height: OG_H, fonts });
}

function formatDate(rawDate) {
  if (!rawDate) return "";
  const d = rawDate instanceof Date ? rawDate : new Date(rawDate);
  if (isNaN(d.getTime())) return String(rawDate).slice(0, 10);
  return d.toISOString().slice(0, 10);
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function renderPng(
  pngPath,
  title,
  label,
  detail,
  siteTitle,
  cacheDir,
  boundaries,
) {
  const key = ogCacheKey({
    generatorId: GENERATOR_ID,
    title,
    label,
    detail,
    siteTitle,
  });
  if (await reuseCachedPng({ cacheDir, key, pngPath, ...boundaries }))
    return "reused";
  const svg = await generateOgSvg(title, label, detail, siteTitle);
  const bytes = await sharp(Buffer.from(svg)).png({ quality: 90 }).toBuffer();
  await publishOgPng(pngPath, bytes);
  await storeCachedPng({ cacheDir, key, pngPath, ...boundaries });
  return "rendered";
}

/**
 * Render OG images for the pages one editorial profile selects from the route
 * map (branch `_index` sections have none), then taxonomy covers for the terms
 * of the selected discoverable nodes. URLs are the map's routePaths.
 */
export async function generateOgImages({
  routeMap,
  profile,
  outDir = OG_DIR,
  contentRoot = CONTENT_ROOT,
  siteTitle = getSiteConfig().siteKey, // derived from config baseURL host
  log = console.log,
  cacheDir = process.env.BLOG_OG_CACHE_DIR || null, // opt-in, see og-cache.mjs
}) {
  let generated = 0;
  let skipped = 0;
  let errors = 0;
  let reused = 0;

  const render = async (urlPath, ...args) => {
    try {
      const outcome = await renderPng(
        ogPngPath(outDir, urlPath),
        ...args,
        siteTitle,
        cacheDir,
        { outputRoot: outDir, sourceRoots: [contentRoot] },
      );
      if (outcome === "reused") {
        reused++;
        skipped++;
      } else {
        generated++;
      }
    } catch {
      console.error(`[og-images] Required render failed for ${urlPath}`);
      errors++;
    }
  };

  // ── Posts ──────────────────────────────────────────────────────────────────
  const pages = selectRouteNodes(
    Object.values(routeMap).filter((node) => !node.isAlias && !node.isBranch),
    profile,
  );
  for (const node of pages) {
    const title = String(
      node.meta?.title || path.basename(node.sourcePath, ".md"),
    );
    await render(
      node.routePath,
      title,
      String(node.segments[0] || ""),
      formatDate(node.meta?.date),
    );
  }

  // ── Taxonomy covers (tags, categories, series) ─────────────────────────────
  const { tags, categories, series } = collectTaxonomy(
    selectDiscoverableNodes(routeMap, { profile }),
  );

  const taxonomyGroups = [
    { type: "tags", label: "TAG", terms: tags },
    { type: "categories", label: "CATEGORY", terms: categories },
    // Filter series to postCount >= 2 (matches getAllSeries behaviour)
    {
      type: "series",
      label: "SERIES",
      terms: series.filter((term) => term.count >= 2),
    },
  ];

  for (const { type, label, terms } of taxonomyGroups) {
    for (const term of terms) {
      const urlPath = `/${type}/${term.slug}/`;
      await render(
        urlPath,
        term.name,
        label,
        `${term.count} post${term.count !== 1 ? "s" : ""}`,
      );
    }
  }

  log(
    `[og-images] Done — generated: ${generated}, skipped: ${skipped} (cached: ${reused}), errors: ${errors}`,
  );
  if (errors)
    throw new Error(`Required OG generation failed for ${errors} image(s)`);
  return { generated, skipped, errors };
}

/** The native entry and isolated CLI regression share this failure boundary. */
export async function runOgImagesCli(options) {
  try {
    await generateOgImages(options);
    return 0;
  } catch {
    console.error("[og-images] Fatal: required OG production failed");
    return 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = await runOgImagesCli({
    routeMap: JSON.parse(fs.readFileSync(ROUTE_MAP_PATH, "utf8")),
    profile: resolveEditorialProfile(process.env),
  });
}
