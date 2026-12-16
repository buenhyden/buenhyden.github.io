import { CONTENT_ROOT } from "../lib/workspace/repository-layout.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { resolveEditorialProfile } from "../lib/content/content-selection.mjs";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";
import { readContainedAsset } from "../../src/lib/media/asset-path.ts";
import { selectedAssetSources, toSluggedPath } from "./content-asset-scope.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const webDir = path.resolve(__dirname, "../..");
const routeMapPath = path.join(webDir, "src", "generated", "route-map.json");
const DEFAULT_PUBLIC_MEDIA_DIR = path.join(webDir, "public", "media");

export function readContentImageRouteMap(
  root = webDir,
  candidate = routeMapPath,
) {
  try {
    return JSON.parse(readContainedAsset(root, candidate).toString("utf8"));
  } catch {
    throw new Error("ERR_MEDIA_ROUTE_MAP_READ");
  }
}

/**
 * Copy only the assets one editorial profile's selected documents actually
 * use into public/media/, instead of every asset under content/. Fails
 * loudly when a selected page references an asset that does not exist.
 * (`toSluggedPath` is imported from content-asset-scope.mjs, the one
 * slugging implementation shared by the asset-scope and copy steps — that
 * file already imports `selectedAssetSources` from this direction.
 * src/lib/markdown.ts keeps its own copy for rewriting body image URLs and
 * is out of scope for this sharing.)
 */
export function processContentImages({
  routeMap,
  profile,
  contentRoot = CONTENT_ROOT,
  publicMediaDir = DEFAULT_PUBLIC_MEDIA_DIR,
  log = console.log,
}) {
  const sources = selectedAssetSources(routeMap, profile, { contentRoot });
  const copies = [];
  const destinations = new Map();
  let assetCount = 0;

  assertSafeAssetPath(publicMediaDir, true);
  for (const srcPath of sources) {
    if (!fs.existsSync(srcPath)) {
      throw new Error(`Selected asset is missing from content: ${srcPath}`);
    }

    const relativeDir = path.dirname(path.relative(contentRoot, srcPath));
    const sluggedRel = toSluggedPath(relativeDir);
    const destDir = path.join(publicMediaDir, sluggedRel);
    const dstPath = path.join(destDir, path.basename(srcPath));
    assertSafeAssetPath(dstPath);
    const key = path.resolve(dstPath).toLowerCase();
    const previousSource = destinations.get(key);
    if (previousSource && previousSource !== srcPath) {
      throw new Error(
        `Selected asset destination collision: ${previousSource} and ${srcPath}`,
      );
    }
    destinations.set(key, srcPath);
    copies.push([srcPath, dstPath]);
  }

  for (const [, dstPath] of copies) {
    let parent = path.dirname(path.resolve(dstPath));
    while (parent !== path.dirname(parent)) {
      if (destinations.has(parent.toLowerCase())) {
        throw new Error(`Selected asset destination collision: ${dstPath}`);
      }
      parent = path.dirname(parent);
    }
  }

  const pendingCopies = copies
    .filter(([, dstPath]) => !fs.existsSync(dstPath))
    .map(([srcPath, dstPath]) => [
      dstPath,
      readContainedAsset(path.resolve(contentRoot), srcPath),
    ]);
  for (const [dstPath, bytes] of pendingCopies) {
    fs.mkdirSync(path.dirname(dstPath), { recursive: true });
    fs.writeFileSync(dstPath, bytes, { flag: "wx" });
    assetCount++;
  }

  log("Normalized " + assetCount + " assets to public/media/");
  return { assetCount };
}

function main() {
  console.log("Starting image normalization (6.1)...");
  const routeMap = readContentImageRouteMap();
  const profile = resolveEditorialProfile(process.env);
  processContentImages({ routeMap, profile });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main();
}
