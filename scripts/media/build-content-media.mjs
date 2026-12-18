#!/usr/bin/env node
/**
 * Build-time media pipeline & manifest generator (`scripts/media/build-content-media.mjs`).
 *
 * Guarantees:
 * - Only lightweight `.avif` / `.webp` outputs live under
 *   `public/images/{parallax,thumbnails,content,external,og}/` (no raw masters, no Git LFS).
 * - Preserves curated parallax (`01..22`, `35..38`) and topic thumbnail (`23..34`) entries
 *   and verifies every referenced file in `src`, `fallbackSrc`, `webpSrcSet`, and `avifSrcSet`
 *   exists on disk.
 * - Converts any newly co-located content images (`.png`/`.jpg`/`.jpeg`) under `content/`
 *   into responsive `.webp` + `.avif` outputs under `public/images/content/` when `sharp` is available.
 * - Emits deterministic `src/generated/image-manifest.json`.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(__dirname, "../..");
export const PUBLIC_IMAGES_DIR = path.join(REPO_ROOT, "public", "images");
export const CONTENT_DIR = path.join(REPO_ROOT, "content");
export const MANIFEST_PATH = path.join(
  REPO_ROOT,
  "src",
  "generated",
  "image-manifest.json",
);

export const ALLOWED_BUCKETS = Object.freeze([
  "parallax",
  "thumbnails",
  "content",
  "external",
  "og",
]);

const ALLOWED_MEDIA_EXTENSIONS = new Set([".avif", ".webp"]);
const IGNORED_FILES = new Set([".gitkeep", ".DS_Store"]);
const RAW_IMAGE_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".tif",
  ".tiff",
  ".bmp",
  ".gif",
  ".psd",
  ".heic",
]);
const MAX_SINGLE_ASSET_BYTES = 1_500_000; // 1.5 MB ceiling for lightweight web assets
const CONTENT_RESPONSIVE_WIDTHS = [480, 960, 1440];

/**
 * Canonical 35mm film-graded parallax & thumbnail asset catalog (`01..38`).
 * Thumbnail `#29`/`#30` are the `tech` specialized light/dark fallbacks.
 */
export const SYSTEM_ASSET_CATALOG = Object.freeze([
  {
    id: "01",
    bucket: "parallax",
    base: "parallax/home/layer-0-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "02",
    bucket: "parallax",
    base: "parallax/home/layer-0-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "03",
    bucket: "parallax",
    base: "parallax/home/layer-1-light",
    aspect: "16:9",
    hasAlpha: true,
  },
  {
    id: "04",
    bucket: "parallax",
    base: "parallax/home/layer-1-dark",
    aspect: "16:9",
    hasAlpha: true,
  },
  {
    id: "05",
    bucket: "parallax",
    base: "parallax/home/layer-2-light",
    aspect: "16:9",
    hasAlpha: true,
  },
  {
    id: "06",
    bucket: "parallax",
    base: "parallax/home/layer-2-dark",
    aspect: "16:9",
    hasAlpha: true,
  },
  {
    id: "07",
    bucket: "parallax",
    base: "parallax/categories/daily-mug-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "08",
    bucket: "parallax",
    base: "parallax/categories/daily-mug-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "09",
    bucket: "parallax",
    base: "parallax/categories/travel-window-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "10",
    bucket: "parallax",
    base: "parallax/categories/travel-window-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "11",
    bucket: "parallax",
    base: "parallax/categories/learning-note-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "12",
    bucket: "parallax",
    base: "parallax/categories/learning-note-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "13",
    bucket: "parallax",
    base: "parallax/categories/tech-lamp-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "14",
    bucket: "parallax",
    base: "parallax/categories/tech-lamp-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "15",
    bucket: "parallax",
    base: "parallax/pages/about-chair-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "16",
    bucket: "parallax",
    base: "parallax/pages/about-chair-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "17",
    bucket: "parallax",
    base: "parallax/pages/projects-desk-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "18",
    bucket: "parallax",
    base: "parallax/pages/projects-desk-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "19",
    bucket: "parallax",
    base: "parallax/pages/skills-keycaps-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "20",
    bucket: "parallax",
    base: "parallax/pages/skills-keycaps-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "21",
    bucket: "parallax",
    base: "parallax/pages/404-mist-window-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "22",
    bucket: "parallax",
    base: "parallax/pages/404-mist-window-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "23",
    bucket: "thumbnails",
    base: "thumbnails/daily-eucalyptus-light",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "24",
    bucket: "thumbnails",
    base: "thumbnails/daily-eucalyptus-dark",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "25",
    bucket: "thumbnails",
    base: "thumbnails/travel-film-light",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "26",
    bucket: "thumbnails",
    base: "thumbnails/travel-film-dark",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "27",
    bucket: "thumbnails",
    base: "thumbnails/learning-books-light",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "28",
    bucket: "thumbnails",
    base: "thumbnails/learning-books-dark",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "29",
    bucket: "thumbnails",
    base: "thumbnails/tech-dial-light",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "30",
    bucket: "thumbnails",
    base: "thumbnails/tech-dial-dark",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "31",
    bucket: "thumbnails",
    base: "thumbnails/making-swatch-light",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "32",
    bucket: "thumbnails",
    base: "thumbnails/making-swatch-dark",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "33",
    bucket: "thumbnails",
    base: "thumbnails/culture-vinyl-light",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "34",
    bucket: "thumbnails",
    base: "thumbnails/culture-vinyl-dark",
    aspect: "4:3",
    hasAlpha: false,
  },
  {
    id: "35",
    bucket: "parallax",
    base: "parallax/categories/making-desk-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "36",
    bucket: "parallax",
    base: "parallax/categories/making-desk-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "37",
    bucket: "parallax",
    base: "parallax/categories/culture-shelf-light",
    aspect: "16:9",
    hasAlpha: false,
  },
  {
    id: "38",
    bucket: "parallax",
    base: "parallax/categories/culture-shelf-dark",
    aspect: "16:9",
    hasAlpha: false,
  },
]);

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results.sort((a, b) => a.localeCompare(b, "en"));
}

function isGitLfsPointer(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    const buf = Buffer.alloc(64);
    const bytesRead = fs.readSync(fd, buf, 0, 64, 0);
    return buf
      .subarray(0, bytesRead)
      .toString("utf8")
      .startsWith("version https://git-lfs.github.com/spec/v1");
  } finally {
    fs.closeSync(fd);
  }
}

export function auditPublicImagesDir(publicImagesDir = PUBLIC_IMAGES_DIR) {
  const errors = [];
  if (!fs.existsSync(publicImagesDir)) {
    return [`Missing public/images directory: ${publicImagesDir}`];
  }

  for (const entry of fs.readdirSync(publicImagesDir, {
    withFileTypes: true,
  })) {
    if (IGNORED_FILES.has(entry.name)) continue;
    if (!entry.isDirectory() || !ALLOWED_BUCKETS.includes(entry.name)) {
      errors.push(
        `Unexpected entry in public/images/: "${entry.name}" (allowed buckets: ${ALLOWED_BUCKETS.join(", ")})`,
      );
    }
  }

  for (const bucket of ALLOWED_BUCKETS) {
    const bucketDir = path.join(publicImagesDir, bucket);
    if (!fs.existsSync(bucketDir)) continue;
    for (const filePath of walkFiles(bucketDir)) {
      const name = path.basename(filePath);
      if (IGNORED_FILES.has(name)) continue;
      const ext = path.extname(name).toLowerCase();
      const rel = path
        .relative(publicImagesDir, filePath)
        .replaceAll("\\", "/");
      if (!ALLOWED_MEDIA_EXTENSIONS.has(ext)) {
        errors.push(
          `Disallowed media format in public/images/${rel}: only .avif/.webp are permitted`,
        );
        continue;
      }
      const stat = fs.statSync(filePath);
      if (stat.size === 0) {
        errors.push(`Empty media file: public/images/${rel}`);
      } else if (stat.size > MAX_SINGLE_ASSET_BYTES) {
        errors.push(
          `Media file exceeds lightweight budget (${stat.size} > ${MAX_SINGLE_ASSET_BYTES} bytes): public/images/${rel}`,
        );
      }
      if (isGitLfsPointer(filePath)) {
        errors.push(`Git LFS pointer detected in public/images/${rel}`);
      }
    }
  }

  return errors;
}

function collectResponsiveVariants(publicImagesDir, baseRel) {
  const absBaseDir = path.join(publicImagesDir, path.dirname(baseRel));
  const stem = path.basename(baseRel);
  if (!fs.existsSync(absBaseDir)) {
    return { webpVariants: [], avifVariants: [], fallbackWebp: null };
  }

  const webpVariants = [];
  const avifVariants = [];
  let fallbackWebp = null;
  const variantRe = new RegExp(
    `^${stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-(\\d+)w\\.(webp|avif)$`,
  );

  for (const fileName of fs.readdirSync(absBaseDir)) {
    if (fileName === `${stem}.webp`) {
      fallbackWebp = `/images/${baseRel}.webp`;
      continue;
    }
    const match = fileName.match(variantRe);
    if (!match) continue;
    const width = Number.parseInt(match[1], 10);
    const fmt = match[2];
    const url = `/images/${path.posix.dirname(baseRel)}/${fileName}`;
    if (fmt === "webp") webpVariants.push({ width, url });
    if (fmt === "avif") avifVariants.push({ width, url });
  }

  webpVariants.sort((a, b) => a.width - b.width);
  avifVariants.sort((a, b) => a.width - b.width);
  return { webpVariants, avifVariants, fallbackWebp };
}

async function tryLoadSharp() {
  try {
    const mod = await import("sharp");
    return mod.default ?? mod;
  } catch {
    return null;
  }
}

async function generateBlurDataUrl(sharp, filePath) {
  if (!sharp || !fs.existsSync(filePath)) return null;
  const buf = await sharp(filePath)
    .resize(24, null, { withoutEnlargement: true })
    .webp({ quality: 45 })
    .toBuffer();
  return `data:image/webp;base64,${buf.toString("base64")}`;
}

/**
 * Converts any co-located raw content images (`.png`/`.jpg`/`.jpeg`) under `content/`
 * into responsive `.webp`/`.avif` outputs in `public/images/content/<bundle>/`.
 */
async function convertColocatedContentImages({
  contentDir = CONTENT_DIR,
  publicImagesDir = PUBLIC_IMAGES_DIR,
  sharp,
  dryRun = false,
}) {
  const discovered = [];
  if (!fs.existsSync(contentDir)) return discovered;

  for (const filePath of walkFiles(contentDir)) {
    const ext = path.extname(filePath).toLowerCase();
    if (!RAW_IMAGE_EXTENSIONS.has(ext)) continue;

    const relFromContent = path
      .relative(contentDir, filePath)
      .replaceAll("\\", "/");
    const relNoExt = relFromContent.slice(0, -ext.length);
    const baseRel = `content/${relNoExt}`;
    const outDir = path.join(publicImagesDir, path.dirname(baseRel));
    const stem = path.basename(baseRel);

    if (!dryRun) {
      if (!sharp) {
        throw new Error(
          `sharp is required to convert raw content image: content/${relFromContent}`,
        );
      }
      fs.mkdirSync(outDir, { recursive: true });
      const meta = await sharp(filePath).metadata();
      const origWidth = meta.width || 1440;
      const origHeight = meta.height || 900;
      const widths = CONTENT_RESPONSIVE_WIDTHS.filter((w) => w < origWidth);
      if (!widths.includes(Math.min(origWidth, 1440))) {
        widths.push(Math.min(origWidth, 1440));
      }

      for (const w of widths) {
        await sharp(filePath)
          .rotate()
          .resize(w, null, { withoutEnlargement: true })
          .webp({ quality: 82, effort: 5 })
          .toFile(path.join(outDir, `${stem}-${w}w.webp`));
        await sharp(filePath)
          .rotate()
          .resize(w, null, { withoutEnlargement: true })
          .avif({ quality: 62, effort: 4 })
          .toFile(path.join(outDir, `${stem}-${w}w.avif`));
      }
      await sharp(filePath)
        .rotate()
        .resize(Math.min(origWidth, 1440), null, { withoutEnlargement: true })
        .webp({ quality: 82, effort: 5 })
        .toFile(path.join(outDir, `${stem}.webp`));

      const blurDataURL = await generateBlurDataUrl(
        sharp,
        path.join(outDir, `${stem}.webp`),
      );
      discovered.push({
        id: baseRel,
        bucket: "content",
        base: baseRel,
        aspect: `${origWidth}:${origHeight}`,
        width: origWidth,
        height: origHeight,
        hasAlpha: Boolean(meta.hasAlpha),
        blurDataURL,
      });
    }
  }

  return discovered;
}

function collectBucketEntries(publicImagesDir, bucket, existingManifest) {
  const bucketDir = path.join(publicImagesDir, bucket);
  if (!fs.existsSync(bucketDir)) return [];

  const bases = new Set();
  for (const filePath of walkFiles(bucketDir)) {
    const name = path.basename(filePath);
    if (IGNORED_FILES.has(name)) continue;
    const ext = path.extname(name).toLowerCase();
    if (!ALLOWED_MEDIA_EXTENSIONS.has(ext)) continue;
    const rel = path.relative(publicImagesDir, filePath).replaceAll("\\", "/");
    const stemRel = rel.replace(/(?:-\d+w)?\.(?:webp|avif)$/u, "");
    bases.add(stemRel);
  }

  const entries = [];
  for (const baseRel of [...bases].sort((a, b) => a.localeCompare(b, "en"))) {
    const { webpVariants, avifVariants, fallbackWebp } =
      collectResponsiveVariants(publicImagesDir, baseRel);
    const defaultVariant =
      webpVariants[Math.floor(webpVariants.length / 2)] ??
      webpVariants[0] ??
      null;
    const src =
      defaultVariant?.url ?? fallbackWebp ?? `/images/${baseRel}.webp`;
    const prev = existingManifest[baseRel];
    entries.push({
      id: baseRel,
      bucket,
      base: baseRel,
      aspect: prev?.aspect ?? "16:10",
      src,
      fallbackSrc: fallbackWebp ?? src,
      webpSrcSet: webpVariants.map((v) => `${v.url} ${v.width}w`).join(", "),
      avifSrcSet: avifVariants.map((v) => `${v.url} ${v.width}w`).join(", "),
      blurDataURL: prev?.blurDataURL ?? null,
      hasAlpha: Boolean(prev?.hasAlpha),
    });
  }
  return entries;
}

function verifyManifestFilesExist(manifest, publicRoot) {
  const missing = [];
  const checkUrl = (id, url) => {
    if (!url || typeof url !== "string" || !url.startsWith("/images/")) return;
    const abs = path.join(publicRoot, url.slice(1));
    if (!fs.existsSync(abs)) missing.push(`${id}: missing ${url}`);
  };

  for (const [id, entry] of Object.entries(manifest)) {
    checkUrl(id, entry.src);
    checkUrl(id, entry.fallbackSrc);
    for (const srcSet of [entry.webpSrcSet, entry.avifSrcSet]) {
      if (typeof srcSet !== "string" || !srcSet.trim()) continue;
      for (const part of srcSet.split(",")) {
        const url = part.trim().split(/\s+/)[0];
        checkUrl(id, url);
      }
    }
  }
  return missing;
}

export async function buildContentMedia({
  repoRoot = REPO_ROOT,
  checkOnly = false,
} = {}) {
  const publicDir = path.join(repoRoot, "public");
  const publicImagesDir = path.join(publicDir, "images");
  const contentDir = path.join(repoRoot, "content");
  const manifestPath = path.join(
    repoRoot,
    "src",
    "generated",
    "image-manifest.json",
  );

  for (const bucket of ALLOWED_BUCKETS) {
    const dir = path.join(publicImagesDir, bucket);
    if (!checkOnly) fs.mkdirSync(dir, { recursive: true });
  }

  const sharp = await tryLoadSharp();
  await convertColocatedContentImages({
    contentDir,
    publicImagesDir,
    sharp,
    dryRun: checkOnly,
  });

  const auditErrors = auditPublicImagesDir(publicImagesDir);
  if (auditErrors.length > 0) {
    throw new Error(
      `Public images audit failed:\n- ${auditErrors.join("\n- ")}`,
    );
  }

  const existingManifest = fs.existsSync(manifestPath)
    ? JSON.parse(fs.readFileSync(manifestPath, "utf8"))
    : {};

  const nextManifest = {};

  for (const spec of SYSTEM_ASSET_CATALOG) {
    const { webpVariants, avifVariants, fallbackWebp } =
      collectResponsiveVariants(publicImagesDir, spec.base);
    const prev = existingManifest[spec.id];
    const preferredSrc =
      webpVariants.find(
        (v) => v.width === 1600 || v.width === 1440 || v.width === 800,
      )?.url ??
      webpVariants[Math.floor(webpVariants.length / 2)]?.url ??
      fallbackWebp;

    if (!preferredSrc) {
      throw new Error(
        `Missing system asset variants for #${spec.id} (${spec.base})`,
      );
    }

    let blurDataURL = prev?.blurDataURL ?? null;
    if (!spec.hasAlpha && !blurDataURL && sharp && fallbackWebp) {
      blurDataURL = await generateBlurDataUrl(
        sharp,
        path.join(publicDir, fallbackWebp.slice(1)),
      );
    }

    nextManifest[spec.id] = {
      id: spec.id,
      bucket: spec.bucket,
      base: spec.base,
      aspect: spec.aspect,
      src: preferredSrc,
      fallbackSrc: fallbackWebp ?? preferredSrc,
      webpSrcSet: webpVariants.map((v) => `${v.url} ${v.width}w`).join(", "),
      avifSrcSet: avifVariants.map((v) => `${v.url} ${v.width}w`).join(", "),
      blurDataURL: spec.hasAlpha ? null : blurDataURL,
      hasAlpha: spec.hasAlpha,
    };
  }

  for (const bucket of ["content", "external", "og"]) {
    for (const entry of collectBucketEntries(
      publicImagesDir,
      bucket,
      existingManifest,
    )) {
      nextManifest[entry.id] = entry;
    }
  }

  const missingFiles = verifyManifestFilesExist(nextManifest, publicDir);
  if (missingFiles.length > 0) {
    throw new Error(
      `Image manifest references missing files:\n- ${missingFiles.join("\n- ")}`,
    );
  }

  const serialized = `${JSON.stringify(nextManifest, null, 2)}\n`;
  if (checkOnly) {
    const current = fs.existsSync(manifestPath)
      ? fs.readFileSync(manifestPath, "utf8")
      : "";
    if (current !== serialized) {
      throw new Error(
        "src/generated/image-manifest.json is stale. Run `node scripts/media/build-content-media.mjs`.",
      );
    }
    return { manifest: nextManifest, changed: false };
  }

  fs.mkdirSync(path.dirname(manifestPath), { recursive: true });
  const prevRaw = fs.existsSync(manifestPath)
    ? fs.readFileSync(manifestPath, "utf8")
    : "";
  const changed = prevRaw !== serialized;
  if (changed) {
    fs.writeFileSync(manifestPath, serialized, "utf8");
  }
  return { manifest: nextManifest, changed };
}

async function main() {
  const checkOnly = process.argv.includes("--check");
  const { manifest, changed } = await buildContentMedia({ checkOnly });
  const count = Object.keys(manifest).length;
  console.log(
    `[media] ${checkOnly ? "Verified" : "Built"} src/generated/image-manifest.json (${count} assets${changed ? ", updated" : ", up-to-date"}).`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((err) => {
    console.error(`[media] ${err.message}`);
    process.exitCode = 1;
  });
}
