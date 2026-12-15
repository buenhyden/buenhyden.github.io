import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { afterEach, it } from "node:test";
import { WEB_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import {
  scanImageBudget,
  runSelfTest,
} from "../../../scripts/validate/images/validate-image-budget.mjs";
const sharp = createRequire(path.join(WEB_ROOT, "package.json"))("sharp");
const roots = [];
async function fixture({ width = 120, height = 80, empty = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "current-budget-"));
  roots.push(root);
  fs.mkdirSync(path.join(root, "src/generated"), { recursive: true });
  fs.mkdirSync(path.join(root, "public/images/current"), {
    recursive: true,
  });
  fs.writeFileSync(
    path.join(root, "src/generated/thumbnail-registry.json"),
    JSON.stringify(
      empty
        ? {}
        : { fixture: { src: "/images/current/fixture.webp", width, height } },
    ),
  );
  const file = path.join(root, "public/images/current/fixture.webp");
  if (!empty)
    await sharp({ create: { width, height, channels: 3, background: "blue" } })
      .webp()
      .toFile(file);
  return { root, file };
}
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
it("accepts zero approved images and one non-square approved image", async () => {
  assert.deepEqual(
    (await scanImageBudget((await fixture({ empty: true })).root)).summary,
    { thumbnails: 0, total: 0, pass: 0, fail: 0 },
  );
  assert.equal(
    (await scanImageBudget((await fixture()).root)).failures.length,
    0,
  );
});
it("preserves the strict 192KB byte boundary without square-size assumptions", async () => {
  const { root, file } = await fixture();
  const bytes = fs.readFileSync(file);
  fs.writeFileSync(
    file,
    Buffer.concat([bytes, Buffer.alloc(192 * 1024 - 1 - bytes.length)]),
  );
  assert.equal((await scanImageBudget(root)).failures.length, 0);
  fs.appendFileSync(file, Buffer.alloc(1));
  assert.match((await scanImageBudget(root)).failures[0].message, /<192KB/u);
});
it("rejects wide, unreadable, missing and mismatched approved deliveries", async () => {
  assert.match(
    (await scanImageBudget((await fixture({ width: 1201 })).root)).failures[0]
      .message,
    /1200px/u,
  );
  const { root, file } = await fixture();
  fs.writeFileSync(file, "bad bytes");
  assert.equal((await scanImageBudget(root)).failures.length, 1);
  fs.unlinkSync(file);
  assert.equal((await scanImageBudget(root)).failures.length, 1);
});
it("exercises the canonical validator self-test", async () => {
  await runSelfTest();
});

async function exportedFixture() {
  const { root, file } = await fixture();
  const exportDir = path.join(root, "out");
  const delivered = path.join(exportDir, "images/current/fixture.webp");
  fs.mkdirSync(path.dirname(delivered), { recursive: true });
  fs.copyFileSync(file, delivered);
  return { root, file, exportDir, delivered };
}

it("validates a clean export after generated source-public images are removed", async () => {
  const { root, file, exportDir } = await exportedFixture();
  fs.unlinkSync(file);
  assert.equal((await scanImageBudget(root, { exportDir })).failures.length, 0);
});

it("rejects missing and corrupt export bytes even when source-public is valid", async () => {
  const { root, exportDir, delivered } = await exportedFixture();
  fs.writeFileSync(delivered, "bad exported bytes");
  assert.equal((await scanImageBudget(root, { exportDir })).failures.length, 1);
  fs.unlinkSync(delivered);
  assert.equal((await scanImageBudget(root, { exportDir })).failures.length, 1);
});

it("checks the export byte boundary and registered dimensions", async () => {
  const { root, exportDir, delivered } = await exportedFixture();
  const bytes = fs.readFileSync(delivered);
  fs.writeFileSync(
    delivered,
    Buffer.concat([bytes, Buffer.alloc(192 * 1024 - bytes.length)]),
  );
  assert.match(
    (await scanImageBudget(root, { exportDir })).failures[0].message,
    /<192KB/u,
  );
  await sharp({
    create: { width: 121, height: 80, channels: 3, background: "blue" },
  })
    .webp()
    .toFile(delivered);
  assert.match(
    (await scanImageBudget(root, { exportDir })).failures[0].message,
    /dimensions or format mismatch/u,
  );
});

it("rejects an export image reached through a symbolic link", async () => {
  const { root, file, exportDir, delivered } = await exportedFixture();
  fs.unlinkSync(delivered);
  fs.symlinkSync(file, delivered);
  await assert.rejects(
    scanImageBudget(root, { exportDir }),
    /Unsafe asset path/u,
  );
});

it("passes an explicit export directory through the CLI and rejects a missing argument", async () => {
  const { root, file, exportDir } = await exportedFixture();
  fs.unlinkSync(file);
  const script = fileURLToPath(
    new URL(
      "../../../scripts/validate/images/validate-image-budget.mjs",
      import.meta.url,
    ),
  );
  const result = spawnSync(
    process.execPath,
    [script, "--root", root, "--export-dir", exportDir, "--json"],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).summary.fail, 0);
  const invalid = spawnSync(process.execPath, [script, "--export-dir"], {
    encoding: "utf8",
  });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /requires a directory/u);
});
