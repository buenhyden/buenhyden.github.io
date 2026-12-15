import fs from "node:fs";
import path from "node:path";
import { readSelectedAssetDocument } from "./content-asset-scope.mjs";
import {
  IMAGES_ROOT,
  CONTENT_ROOT,
  REPO_ROOT,
} from "../lib/workspace/repository-layout.mjs";
import { isNodeSelected } from "../lib/content/content-selection.mjs";
import { loadSiteConfig } from "../../src/lib/config/site-config-loader.ts";
import { markdownAssetTargets } from "../../src/lib/markdown/image-references.ts";
import { resolveContainedAsset } from "../../src/lib/media/asset-path.ts";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";

/** Site-owned sources stay separate from selectedAssetSources' content-only result. */
export function selectedGlobalAssetSources(
  routeMap,
  profile,
  { imagesRoot = IMAGES_ROOT, contentRoot = CONTENT_ROOT } = {},
) {
  const config = loadSiteConfig();
  const resolution = config.params.assetResolution ?? {};
  const globalRoots = resolution.globalRoots ?? ["images", "media"];
  const copies = new Map();
  const add = (target, sourceDir, runtime = false, kind = "image") => {
    if (
      typeof target !== "string" ||
      !target.trim() ||
      /^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu.test(target)
    )
      return;
    const raw = decodeURIComponent(target.split(/[?#]/u)[0]);
    if (/^\/?(?:images\/)?thumbnails\//iu.test(raw.replace(/^\.\//u, "")))
      throw new TypeError("Retired global thumbnail reference.");
    if (/\\|\0/u.test(raw) || raw.split("/").some((part) => part === ".."))
      throw new TypeError("Unsafe selected global asset reference.");
    if (/\.md$/iu.test(raw)) return;
    if (
      !runtime &&
      !raw.startsWith("/") &&
      resolution.mode !== "global-first" &&
      sourceDir &&
      resolveContainedAsset(
        path.resolve(contentRoot),
        path.resolve(sourceDir, raw.replace(/^\.\//u, "")),
      )
    )
      return;
    const candidates = raw.startsWith("/")
      ? [
          {
            root: imagesRoot,
            relative: raw.replace(/^\/(?:images\/)?/u, ""),
            publicPath: raw,
          },
        ]
      : globalRoots.map((root) => ({
          root: root === "images" ? imagesRoot : path.join(REPO_ROOT, root),
          relative: raw.replace(/^\.\//u, ""),
          publicPath: `/${root}/${raw.replace(/^\.\//u, "")}`,
        }));
    for (const candidate of candidates) {
      const source = path.resolve(candidate.root, candidate.relative);
      if (!resolveContainedAsset(path.resolve(candidate.root), source))
        continue;
      assertSafeAssetPath(source);
      const previous = copies.get(candidate.publicPath);
      if (previous && previous !== source)
        throw new TypeError("Global asset destination collision.");
      copies.set(candidate.publicPath, source);
      return;
    }
    if (runtime || (raw.startsWith("/") && kind === "image"))
      throw new TypeError(`Missing selected global asset: ${target}`);
  };
  for (const value of Object.values(config.params.assets ?? {}))
    add(value, null, true);
  add(config.params.profile?.imageUrl, null, true);
  add(config.params.label?.icon, null, true);
  // These two sources are explicit consumers in app/manifest.ts.
  add("/favicons/android-chrome-192x192.png", null, true);
  add("/favicons/android-chrome-512x512.png", null, true);
  for (const node of Object.values(routeMap)) {
    if (!isNodeSelected(node, profile)) continue;
    const source = path.resolve(contentRoot, node.sourcePath);
    if (!fs.existsSync(source)) continue;
    if (!resolveContainedAsset(path.resolve(contentRoot), source))
      throw new TypeError("Unsafe selected global content source.");
    const { data, content } = readSelectedAssetDocument(source, contentRoot);
    const thumbnail = [
      data.thumbnail,
      data.image,
      data.featured,
      data.featuredImage,
    ].find((value) => typeof value === "string" && value.trim());
    if (typeof thumbnail === "string" && thumbnail.startsWith("/"))
      add(thumbnail, path.dirname(source));
    for (const { target, kind } of markdownAssetTargets(
      content,
      config.params.imageOptimization ?? {},
    )) {
      add(target, path.dirname(source), false, kind);
    }
  }
  return [...copies].map(([publicPath, source]) => ({ publicPath, source }));
}
