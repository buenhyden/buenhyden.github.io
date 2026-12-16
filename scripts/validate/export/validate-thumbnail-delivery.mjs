import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";
const webDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

/** Validate actual decoded approved deliveries; no approval means no required image. */
export async function checkDelivery(rootDir = webDir) {
  const registryPath = path.join(
    rootDir,
    "src/generated/thumbnail-registry.json",
  );
  assertSafeAssetPath(registryPath);
  if (!fs.existsSync(registryPath))
    return { registryPath, rows: [], failures: ["missing registry"] };
  const registry = JSON.parse(fs.readFileSync(registryPath, "utf8"));
  if (!registry || typeof registry !== "object" || Array.isArray(registry))
    throw new TypeError("Invalid media registry.");
  const publicRoot = path.resolve(rootDir, "public");
  const rows = [];
  const failures = [];
  for (const [key, record] of Object.entries(registry)) {
    const src = record?.src;
    if (
      typeof src !== "string" ||
      !/^\/images\/[a-zA-Z0-9/_-]+\.webp$/u.test(src) ||
      src.includes("/thumbnails/")
    )
      throw new TypeError("Unsafe current media delivery path.");
    const deliveredPath = path.resolve(publicRoot, src.slice(1));
    if (!deliveredPath.startsWith(`${publicRoot}${path.sep}`))
      throw new TypeError("Media delivery escapes public boundary.");
    assertSafeAssetPath(deliveredPath);
    const bytes = fs.existsSync(deliveredPath)
      ? fs.statSync(deliveredPath).size
      : null;
    const row = { key, src, deliveredPath, bytes };
    rows.push(row);
    if (!bytes) {
      failures.push(
        `${key} -> ${src} (${bytes === null ? "not delivered" : "empty"})`,
      );
      continue;
    }
    try {
      const buffer = fs.readFileSync(deliveredPath);
      const metadata = await sharp(buffer).metadata();
      await sharp(buffer).raw().toBuffer();
      if (
        metadata.format !== "webp" ||
        metadata.width !== record.width ||
        metadata.height !== record.height ||
        metadata.exif ||
        metadata.xmp ||
        metadata.iptc
      ) {
        throw new TypeError(
          "decoded format, dimensions or private metadata mismatch",
        );
      }
    } catch (error) {
      failures.push(`${key} -> ${src} (${error.message})`);
    }
  }
  return { registryPath, rows, failures };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const index = process.argv.indexOf("--root");
  const result = await checkDelivery(
    index < 0 ? webDir : path.resolve(process.argv[index + 1]),
  );
  console.log(
    `Thumbnail delivery: ${result.rows.length} approved source(s) checked.`,
  );
  for (const failure of result.failures) console.error(`FAIL ${failure}`);
  console.log(`Failing rows: ${result.failures.length}`);
  if (result.failures.length) process.exitCode = 1;
}
