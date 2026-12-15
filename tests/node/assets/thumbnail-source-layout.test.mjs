import assert from "node:assert/strict";
import { it } from "node:test";
import {
  LEGACY_THUMBNAIL_SOURCES,
  retiredThumbnailPublicPaths,
} from "../../../scripts/lib/media/thumbnail-source-layout.mjs";
it("keeps old addresses only as unique finite cleanup targets", () => {
  const targets = retiredThumbnailPublicPaths();
  assert.equal(targets.length, LEGACY_THUMBNAIL_SOURCES.length * 12);
  assert.equal(new Set(targets).size, targets.length);
  assert.ok(targets.includes("thumbnails/catalogue/global/default.png"));
  assert.ok(
    targets.includes("images/thumbnails/catalogue/global/default.webp"),
  );
  assert.ok(targets.includes("images/thumbnails/global/default.avif"));
  assert.ok(
    targets.every(
      (target) => !target.includes("..") && !target.startsWith("/"),
    ),
  );
  assert.ok(!targets.includes("images/thumbnails/unrelated.webp"));
});
