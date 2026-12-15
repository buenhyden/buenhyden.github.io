import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { retiredThumbnailPublicPaths } from "../lib/media/thumbnail-source-layout.mjs";
import { loadSiteConfig } from "../../src/lib/config/site-config-loader.ts";
import { normalizeImageOptimizationConfig } from "../../src/lib/media/image-optimization.ts";

// Avoid Bus error by limiting concurrency and disabling cache in resource-constrained environments
sharp.concurrency(1);
sharp.cache(false);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, "../..");
const repoDir = webDir;
const publicDir = path.join(webDir, "public");
const defaultCacheDir = path.join(webDir, ".image-optimization-cache");
const config = normalizeImageOptimizationConfig(
  loadSiteConfig().params.imageOptimization,
);
const sources = new Set(config.sourceExtensions.map((ext) => `.${ext}`));
const hash = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
const within = (child, parent) =>
  child === parent || child.startsWith(`${parent}${path.sep}`);

// Check existing ancestors as well as the final component; never follow a link.
function safePath(target, kind) {
  const absolute = path.resolve(target);
  let current = path.parse(absolute).root;
  const parts = absolute.slice(current.length).split(path.sep).filter(Boolean);
  for (const [index, part] of parts.entries()) {
    current = path.join(current, part);
    let stat;
    try {
      stat = fs.lstatSync(current);
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    const expected = index === parts.length - 1 ? kind : "directory";
    if (
      stat.isSymbolicLink() ||
      (expected === "directory" ? !stat.isDirectory() : !stat.isFile())
    ) {
      throw new Error(`Unsafe image path: ${current}`);
    }
  }
}

function readSource(sourcePath) {
  safePath(sourcePath, "file");
  const descriptor = fs.openSync(
    sourcePath,
    fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
  );
  try {
    const opened = fs.fstatSync(descriptor);
    safePath(sourcePath, "file");
    const current = fs.lstatSync(sourcePath);
    if (
      !opened.isFile() ||
      opened.nlink !== 1 ||
      current.isSymbolicLink() ||
      opened.dev !== current.dev ||
      opened.ino !== current.ino
    ) {
      throw new Error("Unsafe image source");
    }
    return fs.readFileSync(descriptor);
  } finally {
    fs.closeSync(descriptor);
  }
}

function resolvedWithAncestors(target) {
  let ancestor = path.resolve(target);
  const missing = [];
  while (!fs.existsSync(ancestor)) {
    const parent = path.dirname(ancestor);
    if (parent === ancestor)
      throw new Error(`Cannot resolve image path: ${target}`);
    missing.unshift(path.basename(ancestor));
    ancestor = parent;
  }
  return path.resolve(fs.realpathSync(ancestor), ...missing);
}

function checkedRoots(publicRoot, cacheRoot, explicit) {
  const publicPath = path.resolve(publicRoot);
  const cachePath = path.resolve(cacheRoot);
  safePath(publicPath, "directory");
  safePath(cachePath, "directory");
  const realCache = resolvedWithAncestors(cachePath);
  const forbidden = [
    publicPath,
    resolvedWithAncestors(publicPath),
    path.join(webDir, "out"),
    path.join(repoDir, "content"),
    path.join(repoDir, "images"),
    path.join(repoDir, "root-files"),
    path.join(webDir, "assets"),
  ];
  for (const root of [...forbidden])
    forbidden.push(resolvedWithAncestors(root));
  if (
    forbidden.some(
      (root) =>
        within(cachePath, root) ||
        within(root, cachePath) ||
        within(realCache, root) ||
        within(root, realCache),
    )
  ) {
    throw new Error("Image cache overlaps public, source or export root");
  }
  if (
    explicit &&
    cachePath !== path.resolve(defaultCacheDir) &&
    (within(cachePath, repoDir) ||
      within(realCache, resolvedWithAncestors(repoDir)))
  ) {
    throw new Error(
      "Explicit image cache must be the excluded default or outside the repository",
    );
  }
  return { publicPath, cachePath };
}

const relativeFile = (value) =>
  typeof value === "string" &&
  value.length > 0 &&
  !value.startsWith("/") &&
  !value.includes("\\") &&
  value.split("/").every((part) => part && part !== "." && part !== "..");
const validHash = (value) =>
  typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);

function readManifest(file, rootKey) {
  let bytes;
  try {
    bytes = fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return { schema: 1, rootKey, entries: {} };
    throw error;
  }
  const manifest = JSON.parse(bytes);
  if (
    manifest?.schema !== 1 ||
    manifest.rootKey !== rootKey ||
    !manifest.entries ||
    typeof manifest.entries !== "object" ||
    Array.isArray(manifest.entries)
  )
    throw new Error("Invalid image cache manifest");
  for (const [target, entry] of Object.entries(manifest.entries)) {
    const t = entry?.transform;
    const o = entry?.output;
    if (
      !relativeFile(target) ||
      !relativeFile(entry?.source) ||
      !validHash(entry.sourceSha256) ||
      !t ||
      !["webp", "avif"].includes(t.format) ||
      !Number.isInteger(t.quality) ||
      !Number.isInteger(t.effort) ||
      !Number.isInteger(t.policyVersion) ||
      t.policyVersion < 0 ||
      !t.versions ||
      typeof t.versions !== "object" ||
      Array.isArray(t.versions) ||
      !Object.values(t.versions).every((v) => typeof v === "string") ||
      (entry.complete !== undefined && entry.complete !== false) ||
      !o ||
      !validHash(o.sha256) ||
      o.format !== t.format ||
      !Number.isInteger(o.width) ||
      o.width <= 0 ||
      !Number.isInteger(o.height) ||
      o.height <= 0
    ) {
      throw new Error(`Invalid image cache record: ${target}`);
    }
  }
  return manifest;
}

function identity(format) {
  const v = sharp.versions;
  return {
    format,
    quality: format === "webp" ? config.webpQuality : config.avifQuality,
    effort: format === "webp" ? config.webpEffort : config.avifEffort,
    versions:
      format === "webp"
        ? { sharp: v.sharp, vips: v.vips, webp: v.webp }
        : { sharp: v.sharp, vips: v.vips, heif: v.heif, aom: v.aom },
    // 2: pixels are rotated by EXIF orientation before the tag is stripped.
    policyVersion: 2,
  };
}

async function decoded(bytes, format) {
  const meta = await sharp(bytes).metadata();
  const matches =
    format === "webp"
      ? meta.format === "webp"
      : meta.format === "heif" && meta.compression === "av1";
  if (!matches || !meta.width || !meta.height)
    throw new Error(`Invalid ${format} output`);
  await sharp(bytes).raw().toBuffer();
  return {
    sha256: hash(bytes),
    format,
    width: meta.width,
    height: meta.height,
  };
}

async function hit(item, entry, sourceHash, transform) {
  if (
    !entry ||
    entry.complete === false ||
    entry.source !== item.source ||
    entry.sourceSha256 !== sourceHash ||
    JSON.stringify(entry.transform) !== JSON.stringify(transform)
  )
    return false;
  safePath(item.targetPath, "file");
  if (
    !fs.existsSync(item.targetPath) ||
    fs.statSync(item.targetPath).size === 0
  )
    return false;
  const bytes = fs.readFileSync(item.targetPath);
  if (hash(bytes) !== entry.output.sha256) return false;
  try {
    return (
      JSON.stringify(await decoded(bytes, item.format)) ===
      JSON.stringify(entry.output)
    );
  } catch {
    return false;
  }
}

function plan(publicPath, forbidden) {
  const items = [];
  const walk = (dir) => {
    safePath(dir, "directory");
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const sourcePath = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(sourcePath);
      if (!entry.isFile() || forbidden.has(sourcePath)) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!sources.has(ext)) continue;
      for (const format of config.preferredFormats) {
        if (ext === `.${format}`) continue;
        const targetPath = `${sourcePath.slice(0, -ext.length)}.${format}`;
        items.push({
          sourcePath,
          targetPath,
          format,
          source: path
            .relative(publicPath, sourcePath)
            .split(path.sep)
            .join("/"),
          target: path
            .relative(publicPath, targetPath)
            .split(path.sep)
            .join("/"),
        });
      }
    }
  };
  walk(publicPath);
  return items;
}

function saveManifest(file, manifest) {
  const stage = path.join(
    path.dirname(file),
    `manifest-${crypto.randomUUID()}.tmp`,
  );
  try {
    safePath(file, "file");
    fs.writeFileSync(stage, `${JSON.stringify(manifest, null, 2)}\n`, {
      flag: "wx",
    });
    safePath(file, "file");
    fs.renameSync(stage, file);
  } finally {
    if (fs.existsSync(stage)) fs.unlinkSync(stage);
  }
}

/** @param {{ publicRoot?: string, cacheRoot?: string, recoverFromRootKey?: string }} [options] */
export async function optimizePublicImages({
  publicRoot = publicDir,
  cacheRoot,
  recoverFromRootKey,
} = {}) {
  if (!config.enabled) {
    if (recoverFromRootKey !== undefined)
      throw new Error(
        "Image optimization is disabled; ownership recovery refused",
      );
    return;
  }
  if (
    config.preferredFormats.some((format) => !["webp", "avif"].includes(format))
  ) {
    throw new Error("Unsupported image target format");
  }
  const { publicPath, cachePath } = checkedRoots(
    publicRoot,
    cacheRoot ?? defaultCacheDir,
    cacheRoot !== undefined,
  );
  const rootKey = hash(path.normalize(publicPath));
  const manifestFile = path.join(cachePath, rootKey, "manifest.json");
  safePath(manifestFile, "file");
  const manifest = readManifest(manifestFile, rootKey);
  let previous;
  if (recoverFromRootKey !== undefined) {
    if (!validHash(recoverFromRootKey) || recoverFromRootKey === rootKey)
      throw new Error("Invalid recovery root key");
    const previousFile = path.join(
      cachePath,
      recoverFromRootKey,
      "manifest.json",
    );
    safePath(previousFile, "file");
    if (!fs.existsSync(previousFile))
      throw new Error("Missing recovery cache manifest");
    previous = readManifest(previousFile, recoverFromRootKey);
  }
  const recovered = {};
  const forbidden = new Set(
    retiredThumbnailPublicPaths().map((rel) => path.resolve(publicPath, rel)),
  );
  const items = plan(publicPath, forbidden);
  const targets = new Set();
  for (const item of items) {
    const key =
      process.platform === "win32" ? item.target.toLowerCase() : item.target;
    if (targets.has(key))
      throw new Error(`Image target collision: ${item.target}`);
    targets.add(key);
    safePath(item.sourcePath, "file");
    safePath(item.targetPath, "file");
    if (fs.existsSync(item.targetPath) && !manifest.entries[item.target]) {
      if (!previous) throw new Error(`Unowned image target: ${item.target}`);
      const entry = previous.entries[item.target];
      if (
        !(await hit(
          item,
          entry,
          hash(readSource(item.sourcePath)),
          identity(item.format),
        ))
      )
        throw new Error(`Recovery verification failed: ${item.target}`);
      recovered[item.target] = entry;
    }
    if (
      manifest.entries[item.target]?.source !== undefined &&
      manifest.entries[item.target].source !== item.source
    ) {
      throw new Error(`Image target ownership mismatch: ${item.target}`);
    }
  }
  if (previous) {
    if (Object.keys(recovered).length > 0) {
      fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
      Object.assign(manifest.entries, recovered);
      saveManifest(manifestFile, manifest);
    }
    // Explicit recovery changes private ownership only, never public bytes.
    return;
  }
  for (const item of items) {
    safePath(item.sourcePath, "file");
    safePath(item.targetPath, "file");
    safePath(manifestFile, "file");
    const bytes = readSource(item.sourcePath);
    const sourceHash = hash(bytes);
    const transform = identity(item.format);
    if (await hit(item, manifest.entries[item.target], sourceHash, transform))
      continue;
    if (manifest.entries[item.target]) {
      // Preserve ownership while making an older matching output ineligible as a hit.
      manifest.entries[item.target] = {
        ...manifest.entries[item.target],
        complete: false,
      };
      saveManifest(manifestFile, manifest);
    }
    console.log(`Optimizing: ${item.sourcePath} -> ${item.targetPath}`);
    const pipeline = sharp(bytes, { autoOrient: true });
    const encoded = await pipeline[item.format]({
      quality: transform.quality,
      effort: transform.effort,
    }).toBuffer();
    const output = await decoded(encoded, item.format);
    const stage = path.join(
      path.dirname(item.targetPath),
      `.${path.basename(item.targetPath)}-${crypto.randomUUID()}.tmp`,
    );
    try {
      safePath(item.sourcePath, "file");
      safePath(item.targetPath, "file");
      fs.writeFileSync(stage, encoded, { flag: "wx" });
      await decoded(fs.readFileSync(stage), item.format);
      fs.mkdirSync(path.dirname(manifestFile), { recursive: true });
      manifest.entries[item.target] = {
        source: item.source,
        sourceSha256: sourceHash,
        transform,
        output,
        complete: false,
      };
      saveManifest(manifestFile, manifest);
      safePath(item.targetPath, "file");
      fs.renameSync(stage, item.targetPath);
      safePath(manifestFile, "file");
      manifest.entries[item.target] = {
        source: item.source,
        sourceSha256: sourceHash,
        transform,
        output,
      };
      saveManifest(manifestFile, manifest);
    } finally {
      if (fs.existsSync(stage)) fs.unlinkSync(stage);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const recovering = args[0] === "--recover-from-root";
  console.log(
    recovering
      ? "Starting image ownership recovery..."
      : "Starting image optimization pipeline...",
  );
  try {
    if (args.length !== 0 && !(recovering && args.length === 2))
      throw new Error(
        "Usage: optimize-images.mjs [--recover-from-root <prior-root-key>]",
      );
    await optimizePublicImages({ recoverFromRootKey: args[1] });
    console.log(
      recovering
        ? "Image ownership recovery complete; public files unchanged."
        : "Image optimization complete.",
    );
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error))
      .replace(/[\r\n]+/gu, " ")
      .slice(0, 400);
    console.error(`Image optimization failed: ${message}`);
    process.exitCode = 1;
  }
}
