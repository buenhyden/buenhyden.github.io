// @vitest-environment node
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ogCacheKey,
  reuseCachedPng,
  storeCachedPng,
} from "../../../scripts/build/og-cache.mjs";
const roots: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
const inputs = {
  generatorId: "g1",
  title: "Hello",
  label: "posts",
  detail: "2026-10-01",
  siteTitle: "example.test",
};
const sha = (bytes: Buffer) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
async function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "og-cache-"));
  roots.push(root);
  const pngPath = path.join(root, "public/og/a.png");
  fs.mkdirSync(path.dirname(pngPath), { recursive: true });
  const bytes = await sharp({
    create: { width: 1200, height: 630, channels: 3, background: "red" },
  })
    .png()
    .toBuffer();
  fs.writeFileSync(pngPath, bytes);
  const cacheDir = path.join(root, "cache");
  const key = ogCacheKey(inputs);
  return {
    root,
    pngPath,
    cacheDir,
    key,
    bytes,
    cached: path.join(cacheDir, `${key}.png`),
    record: path.join(cacheDir, `${key}.json`),
  };
}
describe("og cache", () => {
  it("keys on every render input", () => {
    expect(ogCacheKey({ ...inputs })).toBe(ogCacheKey(inputs));
    for (const field of Object.keys(inputs))
      expect(ogCacheKey({ ...inputs, [field]: "changed" })).not.toBe(
        ogCacheKey(inputs),
      );
  });
  it("does nothing without an opt-in cache", async () => {
    const f = await fixture();
    expect(
      await reuseCachedPng({ cacheDir: null, key: "k", pngPath: f.pngPath }),
    ).toBe(false);
    await storeCachedPng({ cacheDir: null, key: "k", pngPath: f.pngPath });
    expect(fs.existsSync(f.cacheDir)).toBe(false);
  });
  it("stores a decoded digest-bound card and reuses exact bytes", async () => {
    const f = await fixture();
    expect(await reuseCachedPng(f)).toBe(false);
    await storeCachedPng(f);
    expect(JSON.parse(fs.readFileSync(f.record, "utf8"))).toEqual({
      schema: 1,
      key: f.key,
      sha256: sha(f.bytes),
      width: 1200,
      height: 630,
    });
    const target = path.join(f.root, "second/og/a.png");
    expect(await reuseCachedPng({ ...f, pngPath: target })).toBe(true);
    expect(fs.readFileSync(target)).toEqual(f.bytes);
  });
  it.each(["legacy", "record", "key", "digest", "dimensions", "bytes"])(
    "misses an invalid %s entry",
    async (kind) => {
      const f = await fixture();
      await storeCachedPng(f);
      if (kind === "legacy") fs.unlinkSync(f.record);
      else if (kind === "record") fs.writeFileSync(f.record, "{");
      else if (kind === "bytes") fs.writeFileSync(f.cached, "not a png");
      else {
        const record = JSON.parse(fs.readFileSync(f.record, "utf8"));
        if (kind === "key") record.key = "0".repeat(64);
        if (kind === "digest") record.sha256 = "0".repeat(64);
        if (kind === "dimensions") record.width = 12;
        fs.writeFileSync(f.record, JSON.stringify(record));
      }
      const target = path.join(f.root, "second/a.png");
      expect(await reuseCachedPng({ ...f, pngPath: target })).toBe(false);
      expect(fs.existsSync(target)).toBe(false);
    },
  );
  it("rejects a matching-digest PNG whose header parses but pixels cannot decode", async () => {
    const f = await fixture();
    await storeCachedPng(f);
    const bytes = Buffer.from(f.bytes);
    let offset = 8;
    while (bytes.toString("ascii", offset + 4, offset + 8) !== "IDAT")
      offset += bytes.readUInt32BE(offset) + 12;
    bytes[offset + 8] ^= 255;
    expect((await sharp(bytes).metadata()).width).toBe(1200);
    fs.writeFileSync(f.cached, bytes);
    const record = JSON.parse(fs.readFileSync(f.record, "utf8"));
    record.sha256 = sha(bytes);
    fs.writeFileSync(f.record, JSON.stringify(record));
    expect(
      await reuseCachedPng({
        ...f,
        pngPath: path.join(f.root, "second/a.png"),
      }),
    ).toBe(false);
  });
  it("never stores invalid or wrong-sized PNG", async () => {
    const f = await fixture();
    fs.writeFileSync(
      f.pngPath,
      await sharp({
        create: { width: 2, height: 3, channels: 3, background: "red" },
      })
        .png()
        .toBuffer(),
    );
    await expect(storeCachedPng(f)).rejects.toThrow(/PNG|dimensions/i);
    expect(fs.existsSync(f.record)).toBe(false);
  });
  it.each(["../escape", "a/b", "a\\b", "0".repeat(63)])(
    "rejects unsafe cache key %s",
    async (key) => {
      const f = await fixture();
      await expect(storeCachedPng({ ...f, key })).rejects.toThrow(/key/i);
    },
  );
  it("rejects cache/output overlap before mutation", async () => {
    const f = await fixture();
    const cacheDir = path.dirname(f.pngPath);
    await expect(storeCachedPng({ ...f, cacheDir })).rejects.toThrow(
      /overlap/i,
    );
    expect(fs.readdirSync(cacheDir)).toEqual(["a.png"]);
  });
  it("propagates actual read denial", async () => {
    const f = await fixture();
    await storeCachedPng(f);
    const original = fs.readFileSync;
    vi.spyOn(fs, "readFileSync").mockImplementation((file, ...args) => {
      if (String(file) === f.cached)
        throw Object.assign(new Error("denied"), { code: "EACCES" });
      return (
        original as (...args: unknown[]) => ReturnType<typeof fs.readFileSync>
      )(file, ...args);
    });
    await expect(reuseCachedPng(f)).rejects.toThrow("denied");
  });
  it("does not publish a complete record when record staging fails", async () => {
    const f = await fixture();
    const original = fs.openSync;
    vi.spyOn(fs, "openSync").mockImplementation((file, ...args) => {
      if (String(file).includes(".json.") && String(file).endsWith(".tmp"))
        throw Object.assign(new Error("record denied"), { code: "EACCES" });
      return (original as (...args: unknown[]) => number)(file, ...args);
    });
    await expect(storeCachedPng(f)).rejects.toThrow("record denied");
    expect(fs.existsSync(f.record)).toBe(false);
    expect(
      await reuseCachedPng({
        ...f,
        pngPath: path.join(f.root, "second/a.png"),
      }),
    ).toBe(false);
  });
  it("removes a partially written owned stage without publishing cache data", async () => {
    const f = await fixture();
    const descriptors = new Map<number, string>();
    const open = fs.openSync;
    const write = fs.writeFileSync;
    vi.spyOn(fs, "openSync").mockImplementation((file, ...args) => {
      const descriptor = (open as (...args: unknown[]) => number)(
        file,
        ...args,
      );
      descriptors.set(descriptor, String(file));
      return descriptor;
    });
    vi.spyOn(fs, "writeFileSync").mockImplementation((file, data, ...args) => {
      const target =
        typeof file === "number" ? descriptors.get(file) : String(file);
      if (target?.includes(".png.") && target.endsWith(".tmp")) {
        write(file, Buffer.from(data as Uint8Array).subarray(0, 8));
        throw new Error("partial write");
      }
      return (write as (...args: unknown[]) => void)(file, data, ...args);
    });
    await expect(storeCachedPng(f)).rejects.toThrow("partial write");
    expect(fs.readdirSync(f.cacheDir)).toEqual([]);
    expect(fs.readFileSync(f.pngPath)).toEqual(f.bytes);
  });
  it.each(["root", "PNG", "record"])(
    "rejects a symbolic %s cache path before mutation",
    async (kind) => {
      const f = await fixture();
      const original = fs.lstatSync;
      const unsafe =
        kind === "root" ? f.cacheDir : kind === "PNG" ? f.cached : f.record;
      vi.spyOn(fs, "lstatSync").mockImplementation((file, ...args) => {
        if (String(file) === unsafe)
          return {
            isSymbolicLink: () => true,
            isDirectory: () => false,
            isFile: () => false,
          } as fs.Stats;
        return (original as (...args: unknown[]) => fs.Stats)(file, ...args);
      });
      await expect(storeCachedPng(f)).rejects.toThrow(/Unsafe OG asset path/);
      expect(fs.existsSync(f.cacheDir)).toBe(false);
    },
  );
  it("allows the existing ignored private cache without creating files on a miss", async () => {
    const f = await fixture();
    const cacheDir = path.resolve(
      ".image-optimization-cache",
      `og-unit-${crypto.randomUUID()}`,
    );
    expect(await reuseCachedPng({ ...f, cacheDir })).toBe(false);
    expect(fs.existsSync(cacheDir)).toBe(false);
  });
  it.each(["content", "images", "public", "out", "src"])(
    "rejects repository source/public/export cache %s",
    async (cacheDir) => {
      const f = await fixture();
      await expect(
        storeCachedPng({ ...f, cacheDir: path.resolve(cacheDir) }),
      ).rejects.toThrow(/overlap/);
    },
  );
});
