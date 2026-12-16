import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { it } from "node:test";
import {
  IMAGES_ROOT,
  REPO_ROOT,
  WEB_ROOT,
} from "../../../scripts/lib/workspace/repository-layout.mjs";
import { LEGACY_THUMBNAIL_SOURCES } from "../../../scripts/lib/media/thumbnail-source-layout.mjs";
import { deriveThumbnailTaxonomy } from "../../../scripts/lib/media/thumbnail-catalogue.mjs";
const sharp = createRequire(path.join(WEB_ROOT, "package.json"))("sharp");
const list = (root) =>
  fs
    .readdirSync(root, { withFileTypes: true })
    .flatMap((entry) =>
      entry.isDirectory()
        ? list(path.join(root, entry.name))
        : [path.join(root, entry.name)],
    );
it("preserves all 37 original images including the 29 held catalogue sources", () => {
  const originals = list(IMAGES_ROOT).filter((file) =>
    /\.(?:png|ico)$/u.test(file),
  );
  assert.equal(originals.length, 37);
  assert.deepEqual(
    list(path.join(IMAGES_ROOT, "thumbnails"))
      .map((file) =>
        path
          .relative(path.join(IMAGES_ROOT, "thumbnails"), file)
          .split(path.sep)
          .join("/"),
      )
      .sort(),
    [...LEGACY_THUMBNAIL_SOURCES].sort(),
  );
});
it("keeps the held PNG inventory decoded and unique without treating it as current public art", async () => {
  const hashes = new Set();
  for (const relative of LEGACY_THUMBNAIL_SOURCES) {
    const bytes = fs.readFileSync(
      path.join(IMAGES_ROOT, "thumbnails", relative),
    );
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.format, "png");
    assert.equal(metadata.width, 512); // frozen source inventory, not a current media size contract
    assert.equal(metadata.height, 512);
    assert.ok(bytes.length < 192 * 1024);
    hashes.add(crypto.createHash("sha256").update(bytes).digest("hex"));
  }
  assert.equal(hashes.size, LEGACY_THUMBNAIL_SOURCES.length);
});
it("retains the rendering profile taxonomy without default thumbnail references", () => {
  const profile = JSON.parse(
    fs.readFileSync(
      path.join(REPO_ROOT, "config/content/content-rendering-profile.json"),
      "utf8",
    ),
  );
  assert.deepEqual(
    Object.keys(profile.kind_defaults),
    deriveThumbnailTaxonomy().forms,
  );
  for (const value of Object.values(profile.kind_defaults)) {
    assert.equal("thumbnail" in value, false);
    assert.equal("asset" in value, false);
  }
  assert.equal(fs.existsSync(path.join(IMAGES_ROOT, "tech-logo.png")), false);
});
