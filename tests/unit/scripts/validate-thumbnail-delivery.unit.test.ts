import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { checkDelivery } from "../../../scripts/validate/export/validate-thumbnail-delivery.mjs";
const roots: string[] = [];
function fixture(registry: unknown = {}) {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "current-delivery-")),
  );
  roots.push(root);
  fs.mkdirSync(path.join(root, "src/generated"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "src/generated/thumbnail-registry.json"),
    JSON.stringify(registry),
  );
  return root;
}
const record = { src: "/images/current/fixture.webp", width: 120, height: 80 };
async function deliver(root: string, width = 120) {
  const file = path.join(root, "public/images/current/fixture.webp");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await sharp({
    create: { width, height: 80, channels: 3, background: "blue" },
  })
    .webp()
    .toFile(file);
  return file;
}
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
describe("current approved media delivery", () => {
  it("accepts an empty approved registry without fallback art", async () => {
    expect((await checkDelivery(fixture())).failures).toEqual([]);
  });
  it("checks a real non-square WebP by decoding its registered dimensions", async () => {
    const root = fixture({ fixture: record });
    await deliver(root);
    expect((await checkDelivery(root)).failures).toEqual([]);
  });
  it("names missing and empty sources without blaming delivered neighbors", async () => {
    const root = fixture({
      present: record,
      missing: { ...record, src: "/images/current/missing.webp" },
      empty: { ...record, src: "/images/current/empty.webp" },
    });
    await deliver(root);
    fs.writeFileSync(path.join(root, "public/images/current/empty.webp"), "");
    const result = await checkDelivery(root);
    expect(result.failures).toHaveLength(2);
    expect(result.failures.join(" ")).toContain("missing.webp");
    expect(result.failures.join(" ")).toContain("empty.webp");
    expect(result.failures.join(" ")).not.toContain("fixture.webp");
  });
  it.each(["corrupt", "dimensions", "private-metadata"])(
    "rejects a %s artifact despite file existence",
    async (kind) => {
      const root = fixture({ fixture: record });
      const file = await deliver(root, kind === "dimensions" ? 121 : 120);
      if (kind === "corrupt") fs.writeFileSync(file, "not a WebP");
      if (kind === "private-metadata")
        await sharp({
          create: { width: 120, height: 80, channels: 3, background: "blue" },
        })
          .withExif({ IFD0: { Artist: "Private canary" } })
          .webp()
          .toFile(file);
      expect((await checkDelivery(root)).failures).toHaveLength(1);
    },
  );
  it.each([
    "/images/../private.webp",
    "/images/thumbnails/catalogue/global/default.webp",
    "//host/art.webp",
  ])("throws before following unsafe or retired path %s", async (src) => {
    await expect(
      checkDelivery(fixture({ bad: { ...record, src } })),
    ).rejects.toThrow();
  });
  it("returns nonzero CLI status for a missing delivery", () => {
    const root = fixture({ fixture: record });
    const result = spawnSync(
      process.execPath,
      [
        "scripts/validate/export/validate-thumbnail-delivery.mjs",
        "--root",
        root,
      ],
      { cwd: process.cwd(), encoding: "utf8" },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("fixture.webp");
  });
});
