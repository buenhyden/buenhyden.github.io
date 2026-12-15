import {
  WEB_ROOT,
  IMAGES_ROOT,
  STATIC_ROOT,
  CONTENT_ROOT,
} from "../lib/workspace/repository-layout.mjs";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { retiredThumbnailPublicPaths } from "../lib/media/thumbnail-source-layout.mjs";
import { resolveEditorialProfile } from "../lib/content/content-selection.mjs";
import { selectedAssetSources, toSluggedPath } from "./content-asset-scope.mjs";
import { selectedGlobalAssetSources } from "./site-asset-scope.mjs";
import { inspectCurrentMediaRegistrations } from "./current-media-registrations.mjs";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";
import { readContainedAsset } from "../../src/lib/media/asset-path.ts";

const routeMapPath = path.join(WEB_ROOT, "src", "generated", "route-map.json");
export const forbiddenThumbnailAliases = retiredThumbnailPublicPaths;

export function readSyncRouteMap(root = WEB_ROOT, candidate = routeMapPath) {
  try {
    return JSON.parse(readContainedAsset(root, candidate).toString("utf8"));
  } catch {
    throw new Error("ERR_MEDIA_ROUTE_MAP_READ");
  }
}

function assertSafeDestination(target) {
  assertSafeAssetPath(target);
  try {
    if (fs.lstatSync(target).nlink !== 1)
      throw new Error("Unsafe asset destination link count.");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function pngNeedsMetadataRemoval(bytes) {
  let offset = 8;
  while (offset + 12 <= bytes.length) {
    const next = offset + 12 + bytes.readUInt32BE(offset);
    if (next > bytes.length) throw new TypeError("Truncated PNG chunk.");
    const type = bytes.toString("ascii", offset + 4, offset + 8);
    if (["tEXt", "iTXt", "zTXt", "eXIf"].includes(type)) return true;
    if (type === "IEND") {
      if (next !== offset + 12) throw new TypeError("Invalid PNG IEND length.");
      return next !== bytes.length;
    }
    offset = next;
  }
  throw new TypeError("Incomplete PNG chunk stream.");
}

/**
 * @param {{imagesRoot?: string, staticRoot?: string, contentRoot?: string,
 * publicRoot?: string, routeMap?: import("../../src/lib/indexer.ts").RouteMap,
 * profile?: string, registrations?: unknown[], site?: "blog" | "business"}} [options]
 */
export async function syncPublicAssets({
  imagesRoot = IMAGES_ROOT,
  staticRoot = STATIC_ROOT,
  contentRoot = CONTENT_ROOT,
  publicRoot = path.join(WEB_ROOT, "public"),
  routeMap,
  profile,
  registrations,
  site = "blog",
} = {}) {
  if (!routeMap)
    throw new Error(
      "syncPublicAssets requires routeMap: selected documents must be explicit.",
    );
  assertSafeAssetPath(publicRoot, true);
  // The business site ships the configured global assets only: no blog
  // content media, registered thumbnails, ads.txt or search verification.
  const business = site === "business";
  if (business) {
    routeMap = {};
    registrations = [];
  }
  const copies = new Map();
  const add = (source, publicPath) => {
    const target = path.resolve(publicRoot, publicPath.replace(/^\//u, ""));
    if (!target.startsWith(`${path.resolve(publicRoot)}${path.sep}`))
      throw new TypeError("Asset destination escapes public boundary.");
    assertSafeAssetPath(source);
    assertSafeDestination(target);
    const previous = copies.get(target);
    if (previous && previous !== source)
      throw new TypeError(
        "Authoritative source collision at public projection.",
      );
    copies.set(target, source);
  };
  const globalAssets = selectedGlobalAssetSources(routeMap, profile, {
    imagesRoot,
    contentRoot,
  });
  for (const { source, publicPath } of globalAssets) add(source, publicPath);
  for (const name of business
    ? []
    : ["ads.txt", "googlee06938ebbfcbac49.html"]) {
    const source = path.join(staticRoot, name);
    assertSafeAssetPath(source);
    if (fs.existsSync(source)) add(source, `/${name}`);
  }
  for (const source of selectedAssetSources(routeMap, profile, {
    contentRoot,
  })) {
    const relative = path.relative(contentRoot, source);
    add(
      source,
      `/media/${toSluggedPath(path.dirname(relative))}/${path.basename(source)}`,
    );
  }
  const currentTargets = new Set(copies.keys());
  for (const target of copies.keys()) {
    if (!/\.(?:png|jpe?g)$/iu.test(target)) continue;
    for (const extension of ["webp", "avif"])
      currentTargets.add(target.replace(/\.(?:png|jpe?g)$/iu, `.${extension}`));
  }
  const retired = new Set(
    [...retiredThumbnailPublicPaths(), "README.md", "images/README.md"].map(
      (relative) => path.resolve(publicRoot, relative),
    ),
  );
  for (const { source } of globalAssets) {
    const relative = path.relative(path.resolve(imagesRoot), source);
    if (relative.startsWith("..") || path.isAbsolute(relative)) continue;
    for (const legacy of [relative, path.join("images", relative)]) {
      const target = path.resolve(publicRoot, legacy);
      const candidates = [target];
      if (/\.(?:png|jpe?g)$/iu.test(source)) {
        for (const extension of ["webp", "avif"])
          candidates.push(
            target.replace(/\.(?:png|jpe?g)$/iu, `.${extension}`),
          );
      }
      for (const candidate of candidates)
        if (!currentTargets.has(candidate)) retired.add(candidate);
    }
  }
  const registeredTargets = new Set();
  for (const {
    source,
    publicSource,
    record,
  } of await inspectCurrentMediaRegistrations({
    entries: registrations,
    imagesRoot,
  })) {
    add(source, publicSource);
    registeredTargets.add(path.resolve(publicRoot, record.src.slice(1)));
  }
  for (const target of retired) {
    if (copies.has(target) || registeredTargets.has(target))
      throw new Error("Current asset collides with retired thumbnail target.");
    assertSafeAssetPath(target);
  }
  // Inspect and sanitize before any cleanup; a failed source never leaves a partial projection.
  const sanitized = new Map();
  const inspected = new Map();
  for (const source of copies.values()) {
    if (inspected.has(source)) continue;
    const bytes = readContainedAsset(path.dirname(source), source);
    inspected.set(source, bytes);
    if (!/\.(?:png|jpe?g)$/iu.test(source)) continue;
    const metadata = await sharp(bytes).metadata();
    if (
      !metadata.exif &&
      !metadata.xmp &&
      !metadata.iptc &&
      !metadata.comments?.length &&
      !(metadata.format === "png" && pngNeedsMetadataRemoval(bytes))
    )
      sanitized.set(source, bytes);
    else
      sanitized.set(
        source,
        await (
          metadata.format === "png"
            ? sharp(bytes).rotate().png({ palette: false })
            : sharp(bytes).rotate().jpeg({ quality: 100 })
        ).toBuffer(),
      );
  }
  for (const target of retired)
    if (fs.existsSync(target)) fs.unlinkSync(target);
  for (const [target, source] of copies) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const temporary = path.join(
      path.dirname(target),
      `.asset-${randomUUID()}.tmp`,
    );
    let created = false;
    try {
      const fd = fs.openSync(temporary, "wx");
      created = true;
      try {
        fs.writeFileSync(fd, sanitized.get(source) ?? inspected.get(source));
      } finally {
        fs.closeSync(fd);
      }
      assertSafeDestination(target);
      fs.renameSync(temporary, target);
      created = false;
    } finally {
      if (created) fs.unlinkSync(temporary);
    }
  }
  console.log(`Synced ${copies.size} selected public assets to ${publicRoot}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await syncPublicAssets({
    routeMap: readSyncRouteMap(),
    profile: resolveEditorialProfile(process.env),
    site: process.env.SITE_PROFILE?.trim() === "business" ? "business" : "blog",
  });
}
