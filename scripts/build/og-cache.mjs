/**
 * og-cache.mjs
 *
 * Content-addressed reuse of rendered Open Graph PNGs across the content
 * profiles one job builds. Each run owns a fresh workspace, so a second profile
 * would re-render images the first already produced. The key covers every input
 * of the render (generator source, fonts, text), so a hit is the same bytes.
 * Opt-in: nothing is read or written unless a cache directory is given.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { REPO_ROOT, WEB_ROOT } from "../lib/workspace/repository-layout.mjs";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";

const digest = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const within = (child, parent) => {
  const relative = path.relative(parent, child);
  return (
    relative === "" ||
    (!relative.startsWith(`..${path.sep}`) &&
      relative !== ".." &&
      !path.isAbsolute(relative))
  );
};
const privateCacheRoot = path.join(WEB_ROOT, ".image-optimization-cache");
function safePath(target, directory = false) {
  try {
    assertSafeAssetPath(target, directory);
  } catch (error) {
    throw new Error("Unsafe OG asset path", { cause: error });
  }
}

function paths({
  cacheDir,
  key,
  pngPath,
  outputRoot = path.dirname(pngPath),
  sourceRoots = [],
}) {
  if (!/^[a-f0-9]{64}$/u.test(key)) throw new TypeError("Invalid OG cache key");
  const root = path.resolve(cacheDir);
  safePath(root, true);
  safePath(pngPath);
  if (
    (within(root, REPO_ROOT) || within(REPO_ROOT, root)) &&
    !within(root, privateCacheRoot)
  )
    throw new Error("OG cache overlaps source, public or export root");
  for (const forbidden of [outputRoot, ...sourceRoots].map((value) =>
    path.resolve(value),
  )) {
    if (within(root, forbidden) || within(forbidden, root))
      throw new Error("OG cache overlaps source, public or export root");
  }
  const cached = path.join(root, `${key}.png`);
  const record = path.join(root, `${key}.json`);
  safePath(cached);
  safePath(record);
  return { root, cached, record };
}

function read(file) {
  try {
    return fs.readFileSync(file);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function validPng(bytes) {
  try {
    const metadata = await sharp(bytes, { failOn: "error" }).metadata();
    if (
      metadata.format !== "png" ||
      metadata.width !== 1200 ||
      metadata.height !== 630 ||
      (metadata.pages ?? 1) !== 1
    )
      return false;
    await sharp(bytes, { failOn: "error" }).raw().toBuffer();
    return true;
  } catch {
    return false;
  }
}

function publish(target, bytes) {
  safePath(target);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const stage = `${target}.${crypto.randomUUID()}.tmp`;
  let created = false;
  let descriptor;
  try {
    descriptor = fs.openSync(stage, "wx");
    created = true;
    fs.writeFileSync(descriptor, bytes);
    fs.closeSync(descriptor);
    descriptor = undefined;
    safePath(target);
    fs.renameSync(stage, target);
    created = false;
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor);
    if (created) fs.unlinkSync(stage);
  }
}

/** Publish only a completely decoded card, preserving an earlier output on failure. */
export async function publishOgPng(pngPath, bytes) {
  if (!(await validPng(bytes)))
    throw new Error("Invalid OG PNG dimensions or pixel data");
  publish(pngPath, bytes);
}

export function ogCacheKey({ generatorId, title, label, detail, siteTitle }) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify([generatorId, title, label, detail, siteTitle]))
    .digest("hex");
}

/** Copy a cached PNG into place. True when the render can be skipped. */
export async function reuseCachedPng({
  cacheDir,
  key,
  pngPath,
  ...boundaries
}) {
  if (!cacheDir) return false;
  const { cached, record } = paths({ cacheDir, key, pngPath, ...boundaries });
  const recordBytes = read(record);
  if (!recordBytes) return false;
  let entry;
  try {
    entry = JSON.parse(recordBytes);
  } catch {
    return false;
  }
  if (
    entry?.schema !== 1 ||
    entry.key !== key ||
    !/^[a-f0-9]{64}$/u.test(entry.sha256) ||
    entry.width !== 1200 ||
    entry.height !== 630
  )
    return false;
  const bytes = read(cached);
  if (!bytes || digest(bytes) !== entry.sha256 || !(await validPng(bytes)))
    return false;
  publish(pngPath, bytes);
  return true;
}

export async function storeCachedPng({
  cacheDir,
  key,
  pngPath,
  ...boundaries
}) {
  if (!cacheDir) return;
  const { cached, record } = paths({ cacheDir, key, pngPath, ...boundaries });
  const bytes = read(pngPath);
  if (!bytes || !(await validPng(bytes)))
    throw new Error("Invalid OG PNG dimensions or pixel data");
  publish(cached, bytes);
  publish(
    record,
    `${JSON.stringify({ schema: 1, key, sha256: digest(bytes), width: 1200, height: 630 })}\n`,
  );
}
