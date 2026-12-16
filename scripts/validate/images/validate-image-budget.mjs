import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { SITE_ROOT, WEB_ROOT } from "../../lib/workspace/repository-layout.mjs";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";
const require = createRequire(path.join(WEB_ROOT, "package.json"));
const sharp = require("sharp");
const MAX_BYTES = 192 * 1024;
const MAX_WIDTH = 1200;

/** Budget only approved public representatives, preserving each decoded ratio. */
export async function scanImageBudget(rootDir = SITE_ROOT, { exportDir } = {}) {
  const manifest = path.join(rootDir, "src/generated/thumbnail-registry.json");
  assertSafeAssetPath(manifest);
  const rows = [];
  let registry = {};
  if (!fs.existsSync(manifest))
    rows.push({
      kind: "registered",
      path: "src/generated/thumbnail-registry.json",
      bytes: null,
      width: null,
      height: null,
      status: "FAIL",
      message: "Missing current media registry",
    });
  else registry = JSON.parse(fs.readFileSync(manifest, "utf8"));
  if (!registry || typeof registry !== "object" || Array.isArray(registry))
    throw new TypeError("Invalid current media registry.");
  for (const [key, record] of Object.entries(registry)) {
    if (
      typeof record.src !== "string" ||
      !/^\/images\/[a-zA-Z0-9/_-]+\.webp$/u.test(record.src) ||
      record.src.includes("/thumbnails/")
    )
      throw new TypeError("Unsafe current media budget path.");
    const file = path.join(
      exportDir ?? path.join(rootDir, "public"),
      record.src.slice(1),
    );
    assertSafeAssetPath(file);
    const row = {
      kind: "registered",
      path: record.src,
      bytes: null,
      width: null,
      height: null,
      status: "PASS",
      message: "OK",
    };
    const messages = [];
    try {
      row.bytes = fs.statSync(file).size;
      const bytes = fs.readFileSync(file);
      const metadata = await sharp(bytes).metadata();
      await sharp(bytes).raw().toBuffer();
      row.width = metadata.width;
      row.height = metadata.height;
      if (row.bytes >= MAX_BYTES)
        messages.push("registered image must be <192KB");
      if (!row.width || row.width > MAX_WIDTH)
        messages.push("image width must be <=1200px");
      if (
        metadata.format !== "webp" ||
        row.width !== record.width ||
        row.height !== record.height
      )
        messages.push("registered decoded dimensions or format mismatch");
    } catch (error) {
      messages.push(`image metadata read failed: ${error.message}`);
    }
    if (messages.length) {
      row.status = "FAIL";
      row.message = messages.join("; ");
    }
    rows.push({ key, ...row });
  }
  const failures = rows.filter(({ status }) => status === "FAIL");
  return {
    root: rootDir,
    summary: {
      thumbnails: Object.keys(registry).length,
      total: rows.length,
      pass: rows.length - failures.length,
      fail: failures.length,
    },
    rows,
    failures,
  };
}

export async function runSelfTest() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "registered-budget-"));
  try {
    fs.mkdirSync(path.join(root, "src/generated"), { recursive: true });
    fs.mkdirSync(path.join(root, "public/images/current"), {
      recursive: true,
    });
    const file = path.join(root, "public/images/current/fixture.webp");
    await sharp({
      create: { width: 120, height: 80, channels: 3, background: "blue" },
    })
      .webp()
      .toFile(file);
    fs.writeFileSync(
      path.join(root, "src/generated/thumbnail-registry.json"),
      JSON.stringify({
        fixture: {
          src: "/images/current/fixture.webp",
          width: 120,
          height: 80,
        },
      }),
    );
    assert.equal((await scanImageBudget(root)).failures.length, 0);
    fs.appendFileSync(file, Buffer.alloc(MAX_BYTES));
    assert.equal((await scanImageBudget(root)).failures.length, 1);
    console.log("Image budget validator self-test passed.");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

export async function runCli(args) {
  if (args.includes("--self-test")) return runSelfTest();
  const index = args.indexOf("--root");
  const exportIndex = args.indexOf("--export-dir");
  const exportDir = exportIndex < 0 ? undefined : args[exportIndex + 1];
  if (exportIndex >= 0 && (!exportDir || exportDir.startsWith("--")))
    throw new TypeError("--export-dir requires a directory.");
  const result = await scanImageBudget(
    index < 0 ? SITE_ROOT : path.resolve(args[index + 1]),
    {
      exportDir: exportDir === undefined ? undefined : path.resolve(exportDir),
    },
  );
  if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
  else {
    console.log(
      `Approved image budget: ${result.summary.thumbnails} image(s), ${result.summary.fail} failure(s).`,
    );
    for (const row of result.failures)
      console.error(`FAIL ${row.path}: ${row.message}`);
  }
  if (result.failures.length) process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  await runCli(process.argv.slice(2));
