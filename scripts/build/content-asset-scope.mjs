/** Selected content assets come only from authored images, attachments and covers. */

import { parseMarkdownDocument } from "../lib/docs/governed-markdown-parsing.mjs";
import fs from "node:fs";
import path from "node:path";

import {
  CONTENT_ROOT,
  IMAGES_ROOT,
  REPO_ROOT,
} from "../lib/workspace/repository-layout.mjs";
import { isNodeSelected } from "../lib/content/content-selection.mjs";
import { loadSiteConfig } from "../../src/lib/config/site-config-loader.ts";
import { markdownAssetTargets } from "../../src/lib/markdown/image-references.ts";
import { normalizeImageOptimizationConfig } from "../../src/lib/media/image-optimization.ts";
import {
  readContainedAsset,
  resolveContainedAsset,
} from "../../src/lib/media/asset-path.ts";

let cachedAssetResolutionConfig;

export function readSelectedAssetDocument(
  sourcePath,
  contentRoot = CONTENT_ROOT,
) {
  const raw = readContainedAsset(
    path.resolve(contentRoot),
    sourcePath,
  ).toString("utf8");
  if (/^---[^\r\n]+/u.test(raw))
    throw new TypeError("Selected asset frontmatter must be YAML.");
  const parsed = parseMarkdownDocument(raw, sourcePath);
  if (raw.startsWith("---") && parsed.findings.length)
    throw new TypeError("Invalid selected asset frontmatter.");
  return { data: parsed.frontmatter, content: parsed.body };
}

/** Mirrors markdown.ts's getAssetResolutionConfig defaults exactly. */
function getAssetResolutionConfig() {
  if (cachedAssetResolutionConfig) return cachedAssetResolutionConfig;
  const params = loadSiteConfig().params.assetResolution ?? {};
  cachedAssetResolutionConfig = {
    mode: params.mode ?? "local-first",
    globalRoots: params.globalRoots ?? ["images", "media"],
    allowSiblingAssets: params.allowSiblingAssets ?? true,
  };
  return cachedAssetResolutionConfig;
}

/** Local candidates in the renderer's exact precedence: raw sibling path
 * (when allowed), then the `./`-stripped path, both resolved against the
 * reference's own source directory and confined to contentRoot. Any symlink
 * component fails the step; a lexical escape (e.g. a `../` traversal, no
 * symlink involved) is simply not resolved here and the caller tries the
 * next candidate or the global fallback. */
function resolveLocalAsset(
  rawTarget,
  sourceDir,
  contentRootAbs,
  allowSiblingAssets,
) {
  const normalizedTarget = rawTarget.replace(/^\.\/+/, "");
  const candidates = new Set();
  if (allowSiblingAssets) candidates.add(path.resolve(sourceDir, rawTarget));
  candidates.add(path.resolve(sourceDir, normalizedTarget));

  for (const candidate of candidates) {
    if (resolveContainedAsset(contentRootAbs, candidate)) return candidate;
  }
  return null;
}

/** True when the renderer's global-root fallback (images, site/media/…)
 * would serve this reference. Mirrors markdown.ts's resolveGlobalAsset. */
function resolvesGlobally(rawTarget, globalRoots) {
  if (rawTarget.includes("\\")) return false;
  const normalizedTarget = path.posix.normalize(
    rawTarget.replace(/^\.\/+/, ""),
  );
  if (/^\/?(?:images\/)?thumbnails\//iu.test(normalizedTarget)) return false;

  for (const root of globalRoots) {
    const absoluteRoot =
      root === "images" ? IMAGES_ROOT : path.join(REPO_ROOT, root);
    const candidate = path.join(absoluteRoot, normalizedTarget);
    if (resolveContainedAsset(absoluteRoot, candidate)) return true;
  }
  return false;
}

/** First non-empty string among the given values. */
function firstNonEmptyString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim() !== "") return value;
  }
  return null;
}

/** Shared slugification, applied per path segment so "01. Mathematics"
 * becomes "mathematics" — the one implementation shared by the asset-scope
 * and copy steps (only `toSluggedPath` below calls it; not imported
 * elsewhere). `src/lib/markdown.ts` keeps its own copy
 * (`slugifyPathSegment` → `toSluggedMediaPath`) for rewriting body image
 * URLs and must stay in sync with this one. Also must stay in sync with
 * src/lib/content/slugify.ts's `slugify`, which the renderer uses. */
function slugifySegment(input) {
  if (typeof input !== "string" || input.length === 0) return "";
  const result = input
    .toLowerCase()
    .replace(/^\d{1,2}[\s.-]+/, "")
    .replace(/&/g, "and")
    .replace(/[ _]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .trim()
    .replace(/^-+|-+$/g, "");
  return result.length > 0
    ? result
    : input
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, "-")
        .replace(/-{2,}/g, "-")
        .replace(/^-+|-+$/g, "") || "unnamed";
}

/** Converts a raw filesystem-relative path into the canonical slugified URL
 * path the copy step derives its destination from — the one implementation
 * shared by the asset-scope and copy steps; process-content-images.mjs
 * imports this function. `src/lib/markdown.ts` keeps its own copy for
 * rewriting body image URLs (see `slugifySegment` above) and is out of
 * scope for this sharing. */
export function toSluggedPath(relativePath) {
  return relativePath
    .split(path.sep)
    .filter(Boolean)
    .map(slugifySegment)
    .join("/");
}

/** True when `node`'s route media base — `mediaBasePath`, computed once by
 * the indexer (`indexer.ts`'s `buildMediaPath`) and carried on the route
 * node — equals its slugged source directory (mirrors the copy step's
 * destination). `isIndex` alone does not guarantee this: a `slug:`/`url:`
 * frontmatter override moves the index's route segments (and so its
 * `mediaBasePath`) away from the directory name independently of `isIndex`. */
function nodeMediaBaseMatchesSourceDir(node) {
  const sluggedSourceDir = `/${toSluggedPath(path.dirname(node.sourcePath))}/`;
  return node.mediaBasePath === sluggedSourceDir;
}

/** Resolves a selected node's authored frontmatter thumbnail
 * (`thumbnail` || `image` || `featured` || `featuredImage`, first
 * non-empty string). Allowed only when `nodeMediaBaseMatchesSourceDir`
 * holds — the renderer's route media base (`node.mediaBasePath`, which a
 * `slug:`/`url:` frontmatter override can move independently of `isIndex`)
 * must equal the copy step's slugged source directory. When it doesn't, the
 * URL the renderer requests and the path the copy step would deliver to
 * always diverge, so the step fails outright naming the mismatch,
 * regardless of profile. A scheme (http:, data:, …) or public-root absolute (`/...`,
 * including `/thumbnails/...`) value is never a bundle asset. Unlike a body
 * reference, resolution never falls back to a global root: an unresolved
 * local candidate throws naming `sourcePath` and the reference. */
function frontmatterThumbnailAsset(
  data,
  node,
  sourceDir,
  sourcePath,
  contentRootAbs,
) {
  const target = firstNonEmptyString(
    data?.thumbnail,
    data?.image,
    data?.featured,
    data?.featuredImage,
  );
  if (!target) return null;
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return null; // scheme (http:, data:, …)
  if (target.startsWith("/")) return null; // public-root absolute, not a bundle asset

  if (!nodeMediaBaseMatchesSourceDir(node)) {
    throw new Error(
      `${sourcePath}: frontmatter thumbnail ${target} cannot be a bundle-relative ` +
        `asset — this node's route media base does not match its slugged ` +
        `source directory, so the copied asset would not be the URL the ` +
        `page requests`,
    );
  }

  const { allowSiblingAssets } = getAssetResolutionConfig();
  const real = resolveLocalAsset(
    target,
    sourceDir,
    contentRootAbs,
    allowSiblingAssets,
  );
  if (real) return real;

  throw new Error(
    `${sourcePath}: referenced asset does not resolve locally: ${target}`,
  );
}

function referencedImageAssets(body, sourceDir, sourcePath, contentRootAbs) {
  const { mode, globalRoots, allowSiblingAssets } = getAssetResolutionConfig();
  const order =
    mode === "global-first" ? ["global", "local"] : ["local", "global"];
  const assets = [];

  const imageOptimizationConfig = normalizeImageOptimizationConfig(
    loadSiteConfig().params.imageOptimization,
  );
  for (const { target: rawTarget, kind } of markdownAssetTargets(
    body,
    imageOptimizationConfig,
  )) {
    // Image schemes already passed the shared URI policy; opaque data is not a local path.
    if (kind === "image" && /^[a-z][a-z0-9+.-]*:/iu.test(rawTarget)) continue;
    const target = decodeURIComponent(rawTarget.split(/[?#]/u)[0]);
    if (/^[a-z]:/iu.test(target))
      throw new TypeError("Unsafe local asset path.");
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) continue; // scheme (http:, data:, …)
    if (target.includes(":")) throw new TypeError("Unsafe local asset path.");
    if (/\.md$/iu.test(target)) continue;
    if (target.startsWith("/")) continue; // public-root absolute, not a bundle asset

    let resolved = false;
    for (const kind of order) {
      if (kind === "local") {
        const real = resolveLocalAsset(
          target,
          sourceDir,
          contentRootAbs,
          allowSiblingAssets,
        );
        if (real) {
          assets.push(real);
          resolved = true;
          break;
        }
      } else if (resolvesGlobally(target, globalRoots)) {
        resolved = true; // shared asset: already synced elsewhere, not ours
        break;
      }
    }
    if (!resolved && kind === "link" && !/\.[a-z0-9]{1,12}$/iu.test(target))
      continue;
    if (!resolved) {
      throw new Error(
        `${sourcePath}: referenced asset does not resolve locally or globally: ${rawTarget}`,
      );
    }
  }

  return assets;
}

/**
 * Absolute paths of every non-markdown asset the selected nodes of one
 * editorial profile actually use: bundle-index directory contents (only for
 * a bundleDir where every route node whose sourcePath lives directly in it
 * is selected), images referenced from selected bodies, and — only on a
 * node whose route media base matches its slugged source directory — its
 * authored frontmatter thumbnail (`thumbnail` || `image` || `featured` ||
 * `featuredImage`). A node whose media base diverges (a flat page always;
 * an index with a `slug:`/`url:` override sometimes) throws instead of
 * being resolved (see `frontmatterThumbnailAsset`).
 */
export function selectedAssetSources(
  routeMap,
  profile,
  { contentRoot = CONTENT_ROOT } = {},
) {
  const sources = new Set();
  const contentRootAbs = path.resolve(contentRoot);

  for (const node of Object.values(routeMap)) {
    if (!isNodeSelected(node, profile)) continue;

    const absSourcePath = path.join(contentRootAbs, node.sourcePath);
    if (!fs.existsSync(absSourcePath)) continue;
    if (!resolveContainedAsset(contentRootAbs, absSourcePath))
      throw new TypeError("Unsafe selected content source.");
    const { content, data } = readSelectedAssetDocument(
      absSourcePath,
      contentRootAbs,
    );
    for (const asset of referencedImageAssets(
      content,
      path.dirname(absSourcePath),
      node.sourcePath,
      contentRootAbs,
    )) {
      sources.add(asset);
    }

    const thumbnailAsset = frontmatterThumbnailAsset(
      data,
      node,
      path.dirname(absSourcePath),
      node.sourcePath,
      contentRootAbs,
    );
    if (thumbnailAsset) sources.add(thumbnailAsset);
  }

  return sources;
}
