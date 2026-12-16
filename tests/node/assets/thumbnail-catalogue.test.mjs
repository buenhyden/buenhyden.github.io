import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, it } from "node:test";
import { deriveThumbnailTaxonomy } from "../../../scripts/lib/media/thumbnail-catalogue.mjs";
import { inspectCurrentMediaRegistrations } from "../../../scripts/build/current-media-registrations.mjs";
import { currentMediaFixture } from "./fixtures/thumbnail-catalogue.mjs";
import registrations from "../../../scripts/build/current-media-registrations.json" with { type: "json" };
const roots = [];
const tmp = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "current-source-"));
  roots.push(root);
  return root;
};
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
it("derives taxonomy from its dictionary without manufacturing image records", () => {
  assert.deepEqual(
    deriveThumbnailTaxonomy({
      content_kinds: { note: {} },
      knowledge_areas: [{ slug: "security" }],
    }),
    { forms: ["note"], areas: ["security"] },
  );
  assert.throws(() =>
    deriveThumbnailTaxonomy({ content_kinds: {}, knowledge_areas: [] }),
  );
});
it("authenticates the actual approved source bytes and explicit Search scopes", async () => {
  const inspected = await inspectCurrentMediaRegistrations();
  assert.equal(
    inspected.length,
    registrations.filter(({ status }) => status === "approved").length,
  );
  assert.ok(inspected.length > 0);
  for (const { record } of inspected) {
    assert.equal(record.registration.scope.surface, "search");
    assert.deepEqual(record.registration.scope.locales, ["en", "ko"]);
    assert.equal(record.alt, "");
  }
});
it("rejects a missing approved source and conflicting current destinations", async () => {
  const imagesRoot = tmp();
  const entry = await currentMediaFixture(imagesRoot);
  await assert.rejects(
    inspectCurrentMediaRegistrations({
      imagesRoot,
      entries: [
        entry,
        { ...entry, identity: { ...entry.identity, locale: "ko" } },
      ],
    }),
    /Duplicate/u,
  );
  fs.unlinkSync(path.join(imagesRoot, entry.source));
  await assert.rejects(
    inspectCurrentMediaRegistrations({ imagesRoot, entries: [entry] }),
  );
});
for (const kind of ["file", "root", "ancestor"])
  it(`rejects a ${kind} symlink boundary before source inspection`, async () => {
    const root = tmp();
    const images = path.join(root, "real/images");
    const entry = await currentMediaFixture(images);
    let imagesRoot = images;
    if (kind === "file") {
      const source = path.join(images, entry.source);
      const outside = path.join(root, "outside.png");
      fs.renameSync(source, outside);
      fs.symlinkSync(outside, source);
    } else if (kind === "root") {
      imagesRoot = path.join(root, "linked");
      fs.symlinkSync(images, imagesRoot, "dir");
    } else {
      fs.symlinkSync(
        path.join(root, "real"),
        path.join(root, "ancestor"),
        "dir",
      );
      imagesRoot = path.join(root, "ancestor/images");
    }
    await assert.rejects(
      inspectCurrentMediaRegistrations({ imagesRoot, entries: [entry] }),
      /Unsafe asset path/u,
    );
  });
