import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

const observed = vi.hoisted(() => ({
  webp: 0,
  avif: 0,
  versions: null as Record<string, string> | null,
  failEncode: false,
  didFailEncode: false,
}));
vi.mock("sharp", async (importOriginal) => {
  const actual = await importOriginal<typeof import("sharp")>();
  const wrapped = Object.assign(
    (...args: Parameters<typeof actual.default>) => {
      const pipeline = actual.default(...args);
      for (const format of ["webp", "avif"] as const) {
        const original = pipeline[format].bind(pipeline);
        pipeline[format] = ((...options: Parameters<typeof original>) => {
          observed[format] += 1;
          if (observed.failEncode) {
            observed.didFailEncode = true;
            throw new Error("synthetic encoder failure");
          }
          return original(...options);
        }) as (typeof pipeline)[typeof format];
      }
      return pipeline;
    },
    actual.default,
  );
  Object.defineProperty(wrapped, "versions", {
    get: () => observed.versions ?? actual.default.versions,
  });
  return { ...actual, default: wrapped };
});

const realSharp = (await vi.importActual<typeof import("sharp")>("sharp"))
  .default;
const roots: string[] = [];
const hash = (bytes: Buffer) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
const source = "album/photo.png";
const output = "album/photo.webp";

function fixture() {
  const root = path.resolve(
    fs.mkdtempSync(path.join(os.tmpdir(), "image-contract-")),
  );
  roots.push(root);
  const publicRoot = path.join(root, "public");
  const cacheRoot = path.join(root, "private-cache");
  fs.mkdirSync(path.join(publicRoot, "album"), { recursive: true });
  return {
    root,
    publicRoot,
    cacheRoot,
    input: path.join(publicRoot, source),
    output: path.join(publicRoot, output),
  };
}

async function png(color: { r: number; g: number; b: number }) {
  return realSharp({
    create: { width: 16, height: 16, channels: 3, background: color },
  })
    .png()
    .toBuffer();
}

async function optimizer(config?: Record<string, unknown>) {
  vi.resetModules();
  vi.doMock(
    "../../../src/lib/config/site-config-loader.ts",
    async (importOriginal) => {
      const actual =
        await importOriginal<
          typeof import("../../../src/lib/config/site-config-loader.ts")
        >();
      if (!config) return actual;
      return {
        ...actual,
        loadSiteConfig: () => ({ params: { imageOptimization: config } }),
      };
    },
  );
  return import("../../../scripts/build/optimize-images.mjs");
}

async function manifest(
  cacheRoot: string,
): Promise<{ entries: Record<string, any> }> {
  const children = fs.readdirSync(cacheRoot);
  const files = children.flatMap((name) => {
    const candidate = path.join(cacheRoot, name, "manifest.json");
    return fs.existsSync(candidate) ? [candidate] : [];
  });
  expect(files).toHaveLength(1);
  return JSON.parse(fs.readFileSync(files[0], "utf8"));
}

afterEach(() => {
  vi.doUnmock("../../../src/lib/config/site-config-loader.ts");
  vi.restoreAllMocks();
  observed.webp = 0;
  observed.avif = 0;
  observed.versions = null;
  observed.failEncode = false;
  observed.didFailEncode = false;
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

describe("checked public image transformation", () => {
  it("rejects a source hard-linked to a file outside the public root", async () => {
    const f = fixture();
    const outside = path.join(f.root, "outside.png");
    fs.writeFileSync(outside, await png({ r: 255, g: 0, b: 0 }));
    fs.linkSync(outside, f.input);
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it("encodes changed bytes even when the source mtime is preserved", async () => {
    const f = fixture();
    const red = await png({ r: 255, g: 0, b: 0 });
    const blue = await png({ r: 0, g: 0, b: 255 });
    fs.writeFileSync(f.input, red);
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    const oldTime = fs.statSync(f.input).mtime;
    fs.writeFileSync(f.input, blue);
    fs.utimesSync(f.input, oldTime, oldTime);
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    const expected = await realSharp(blue)
      .webp({ quality: 80, effort: 6 })
      .toBuffer();
    expect(fs.readFileSync(f.output)).toEqual(expected);
  });

  it("rejects corrupt required input and leaves no derived output", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, Buffer.from("corrupt PNG"));
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it("hits on unchanged bytes and on a source timestamp touch without encoding", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    observed.webp = 0;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(observed.webp).toBe(0);
    const later = new Date(Date.now() + 60_000);
    fs.utimesSync(f.input, later, later);
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(observed.webp).toBe(0);
    expect(await realSharp(fs.readFileSync(f.output)).toBuffer()).toBeTruthy();
  });

  it.each(["absent", "zero", "truncated", "edited"])(
    "regenerates a cache-owned %s target and fully decodes it",
    async (damage) => {
      const f = fixture();
      const red = await png({ r: 255, g: 0, b: 0 });
      fs.writeFileSync(f.input, red);
      const optimize = (await optimizer()).optimizePublicImages;
      await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
      const expected = await realSharp(red)
        .webp({ quality: 80, effort: 6 })
        .toBuffer();
      if (damage === "absent") fs.unlinkSync(f.output);
      if (damage === "zero") fs.writeFileSync(f.output, Buffer.alloc(0));
      if (damage === "truncated") {
        // Keep RIFF's declared length and readable header while losing the encoded payload.
        const truncated = Buffer.alloc(expected.length, 0xff);
        expected.subarray(0, 30).copy(truncated);
        fs.writeFileSync(f.output, truncated);
        await expect(realSharp(truncated).metadata()).resolves.toMatchObject({
          format: "webp",
          width: 16,
          height: 16,
        });
        await expect(realSharp(truncated).raw().toBuffer()).rejects.toThrow();
        const key = fs.readdirSync(f.cacheRoot)[0];
        const file = path.join(f.cacheRoot, key, "manifest.json");
        const record = JSON.parse(fs.readFileSync(file, "utf8"));
        record.entries[output].output.sha256 = hash(truncated);
        fs.writeFileSync(file, JSON.stringify(record));
      }
      if (damage === "edited")
        fs.writeFileSync(
          f.output,
          await realSharp(await png({ r: 0, g: 0, b: 255 }))
            .webp()
            .toBuffer(),
        );
      observed.webp = 0;
      await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
      expect(observed.webp).toBe(1);
      expect(fs.readFileSync(f.output)).toEqual(expected);
      await expect(
        realSharp(fs.readFileSync(f.output)).toBuffer(),
      ).resolves.toBeTruthy();
    },
  );

  it("creates a missing output with no prior record", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(fs.existsSync(f.output)).toBe(true);
    expect((await manifest(f.cacheRoot)).entries[output]).toBeTruthy();
  });

  it.each(["webp", "avif"] as const)(
    "strips EXIF GPS metadata from a JPEG source in the %s output (R1)",
    async (format) => {
      const f = fixture();
      const jpeg = path.join(f.publicRoot, "album/photo.jpg");
      const withGps = await realSharp({
        create: { width: 16, height: 16, channels: 3, background: "#f00" },
      })
        .withExif({
          IFD0: { Make: "ProbeCam" },
          IFD3: {
            GPSLatitudeRef: "N",
            GPSLatitude: "37/1 33/1 59/1",
            GPSLongitudeRef: "E",
            GPSLongitude: "126/1 58/1 41/1",
          },
        })
        .jpeg()
        .toBuffer();
      // Fixture guard: the source really carries an EXIF GPS IFD pointer (tag 0x8825).
      const sourceExif = (await realSharp(withGps).metadata()).exif;
      expect(
        sourceExif?.includes(Buffer.from([0x88, 0x25])) ||
          sourceExif?.includes(Buffer.from([0x25, 0x88])),
      ).toBe(true);
      fs.writeFileSync(jpeg, withGps);
      await (
        await optimizer({
          enabled: true,
          sourceExtensions: ["jpg"],
          preferredFormats: [format],
        })
      ).optimizePublicImages({
        publicRoot: f.publicRoot,
        cacheRoot: f.cacheRoot,
      });
      const derived = fs.readFileSync(
        path.join(f.publicRoot, `album/photo.${format}`),
      );
      const meta = await realSharp(derived).metadata();
      expect(meta.exif).toBeUndefined();
      expect(meta.xmp).toBeUndefined();
      expect(derived.includes("ProbeCam")).toBe(false);
    },
  );

  it.each(["webp", "avif"] as const)(
    "rotates pixels by EXIF orientation before stripping the tag in the %s output",
    async (format) => {
      const f = fixture();
      const jpeg = path.join(f.publicRoot, "album/portrait.jpg");
      // A 40x20 sensor frame tagged orientation 6 displays as a 20x40 portrait.
      fs.writeFileSync(
        jpeg,
        await realSharp({
          create: { width: 40, height: 20, channels: 3, background: "#f00" },
        })
          .jpeg()
          .withMetadata({ orientation: 6 })
          .toBuffer(),
      );
      await (
        await optimizer({
          enabled: true,
          sourceExtensions: ["jpg"],
          preferredFormats: [format],
        })
      ).optimizePublicImages({
        publicRoot: f.publicRoot,
        cacheRoot: f.cacheRoot,
      });
      const meta = await realSharp(
        fs.readFileSync(path.join(f.publicRoot, `album/portrait.${format}`)),
      ).metadata();
      expect([meta.width, meta.height]).toEqual([20, 40]);
      expect(meta.orientation ?? 1).toBe(1);
    },
  );

  it("preserves an unowned authored WebP before any conversion", async () => {
    const f = fixture();
    const authored = Buffer.from("authored target");
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    fs.writeFileSync(f.output, authored);
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.readFileSync(f.output)).toEqual(authored);
  });

  it("rejects same-directory PNG and JPG target collision before mutation", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    fs.writeFileSync(
      path.join(f.publicRoot, "album/photo.jpg"),
      await realSharp(await png({ r: 0, g: 0, b: 255 }))
        .jpeg()
        .toBuffer(),
    );
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it("keeps matching names independent across directories and public roots", async () => {
    const a = fixture();
    const b = fixture();
    const red = await png({ r: 255, g: 0, b: 0 });
    const blue = await png({ r: 0, g: 0, b: 255 });
    const cacheRoot = a.cacheRoot;
    fs.writeFileSync(a.input, red);
    fs.mkdirSync(path.join(a.publicRoot, "second"));
    fs.writeFileSync(path.join(a.publicRoot, "second/photo.png"), red);
    fs.writeFileSync(b.input, blue);
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: a.publicRoot, cacheRoot });
    await optimize({ publicRoot: b.publicRoot, cacheRoot });
    const records = fs
      .readdirSync(cacheRoot)
      .map((name) =>
        JSON.parse(
          fs.readFileSync(path.join(cacheRoot, name, "manifest.json"), "utf8"),
        ),
      );
    expect(records).toHaveLength(2);
    expect(new Set(records.map((record) => record.rootKey)).size).toBe(2);
    expect(
      records.map((record) => Object.keys(record.entries).length).sort(),
    ).toEqual([1, 2]);
    expect(fs.readFileSync(a.output)).not.toEqual(fs.readFileSync(b.output));
    for (const target of [
      a.output,
      path.join(a.publicRoot, "second/photo.webp"),
      b.output,
    ]) {
      await expect(
        realSharp(fs.readFileSync(target)).toBuffer(),
      ).resolves.toBeTruthy();
    }
  });

  it("rejects a corrupt manifest without changing the public output", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    const before = fs.readFileSync(f.output);
    const key = fs.readdirSync(f.cacheRoot)[0];
    fs.writeFileSync(path.join(f.cacheRoot, key, "manifest.json"), "{");
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.readFileSync(f.output)).toEqual(before);
  });

  it("invalidates changed quality and preferred AVIF format", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    await (
      await optimizer()
    ).optimizePublicImages({
      publicRoot: f.publicRoot,
      cacheRoot: f.cacheRoot,
    });
    observed.webp = 0;
    await (
      await optimizer({
        enabled: true,
        sourceExtensions: ["png"],
        preferredFormats: ["webp"],
        webpQuality: 79,
        webpEffort: 6,
      })
    ).optimizePublicImages({
      publicRoot: f.publicRoot,
      cacheRoot: f.cacheRoot,
    });
    expect(observed.webp).toBe(1);
    observed.avif = 0;
    await (
      await optimizer({
        enabled: true,
        sourceExtensions: ["png"],
        preferredFormats: ["avif"],
        avifQuality: 65,
        avifEffort: 4,
      })
    ).optimizePublicImages({
      publicRoot: f.publicRoot,
      cacheRoot: f.cacheRoot,
    });
    expect(observed.avif).toBe(1);
    expect(fs.existsSync(path.join(f.publicRoot, "album/photo.avif"))).toBe(
      true,
    );
  });

  it("invalidates encoder version and policy version identity", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    observed.versions = { ...realSharp.versions, webp: "0.0-test" };
    observed.webp = 0;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(observed.webp).toBe(1);
    observed.versions = null;
    const key = fs.readdirSync(f.cacheRoot)[0];
    const file = path.join(f.cacheRoot, key, "manifest.json");
    const record = JSON.parse(fs.readFileSync(file, "utf8"));
    record.entries[output].transform.policyVersion = 0;
    fs.writeFileSync(file, JSON.stringify(record));
    observed.webp = 0;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(observed.webp).toBe(1);
  });

  it("does nothing when disabled, including no cache creation", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    await (
      await optimizer({ enabled: false })
    ).optimizePublicImages({
      publicRoot: f.publicRoot,
      cacheRoot: f.cacheRoot,
    });
    expect(fs.existsSync(f.output)).toBe(false);
    expect(fs.existsSync(f.cacheRoot)).toBe(false);
  });

  it("rejects unsupported JPEG preferred format before mutation", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (
      await optimizer({ enabled: true, preferredFormats: ["jpeg"] })
    ).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.existsSync(path.join(f.publicRoot, "album/photo.jpeg"))).toBe(
      false,
    );
  });

  it("rejects a cache inside the copied assets subtree", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({
        publicRoot: f.publicRoot,
        cacheRoot: path.resolve("assets/cache"),
      }),
    ).rejects.toThrow();
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it.each(["public", "out"])(
    "rejects cache overlap with %s before mutation",
    async (area) => {
      const f = fixture();
      fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
      const cacheRoot =
        area === "public"
          ? path.join(f.publicRoot, "cache")
          : path.resolve("out/cache");
      const optimize = (await optimizer()).optimizePublicImages;
      await expect(
        optimize({ publicRoot: f.publicRoot, cacheRoot }),
      ).rejects.toThrow();
      expect(fs.existsSync(f.output)).toBe(false);
    },
  );

  it("rejects a cache path that links into public before mutation", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    fs.symlinkSync(
      f.publicRoot,
      f.cacheRoot,
      process.platform === "win32" ? "junction" : "dir",
    );
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it("does not walk a source ancestor link outside public", async () => {
    const f = fixture();
    const external = path.join(f.root, "external");
    fs.mkdirSync(external);
    fs.writeFileSync(
      path.join(external, "outside.png"),
      await png({ r: 255, g: 0, b: 0 }),
    );
    fs.symlinkSync(
      external,
      path.join(f.publicRoot, "linked"),
      process.platform === "win32" ? "junction" : "dir",
    );
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(fs.existsSync(path.join(external, "outside.webp"))).toBe(false);
    expect(fs.existsSync(path.join(f.publicRoot, "linked/outside.webp"))).toBe(
      false,
    );
  });

  it("rejects Windows case-equivalent source targets before writes", async () => {
    if (process.platform !== "win32") return;
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    fs.writeFileSync(
      path.join(f.publicRoot, "album/PHOTO.jpg"),
      await realSharp(await png({ r: 0, g: 0, b: 255 }))
        .jpeg()
        .toBuffer(),
    );
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it.each(["write", "rename"])(
    "reserves cold ownership before publication and retries after manifest %s failure",
    async (failure) => {
      const f = fixture();
      fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
      const optimize = (await optimizer()).optimizePublicImages;
      let injected = false;
      if (failure === "write") {
        const original = fs.writeFileSync.bind(fs);
        vi.spyOn(fs, "writeFileSync").mockImplementation(((
          file: fs.PathOrFileDescriptor,
          ...args: unknown[]
        ) => {
          if (
            !injected &&
            String(file).includes("manifest") &&
            String(file) !== f.input
          ) {
            injected = true;
            throw new Error("synthetic manifest stage write failure");
          }
          return Reflect.apply(original, fs, [file, ...args]);
        }) as typeof fs.writeFileSync);
      } else {
        const original = fs.renameSync.bind(fs);
        vi.spyOn(fs, "renameSync").mockImplementation(((
          from: fs.PathLike,
          to: fs.PathLike,
        ) => {
          if (!injected && String(to).endsWith("manifest.json")) {
            injected = true;
            throw new Error("synthetic manifest rename failure");
          }
          return original(from, to);
        }) as typeof fs.renameSync);
      }
      await expect(
        optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
      ).rejects.toThrow();
      expect(injected).toBe(true);
      vi.restoreAllMocks();
      expect(fs.existsSync(f.output)).toBe(false);
      await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
      expect(fs.existsSync(f.output)).toBe(true);
    },
  );

  it("retains incomplete ownership when cold completion fails after publication", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    const original = fs.renameSync.bind(fs);
    let injected = false;
    vi.spyOn(fs, "renameSync").mockImplementation((from, to) => {
      if (
        !injected &&
        String(to).endsWith("manifest.json") &&
        fs.existsSync(f.output)
      ) {
        injected = true;
        throw new Error("synthetic cold completion failure");
      }
      return original(from, to);
    });
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    vi.restoreAllMocks();
    expect(injected).toBe(true);
    expect((await manifest(f.cacheRoot)).entries[output].complete).toBe(false);
    observed.webp = 0;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(observed.webp).toBe(1);
    expect((await manifest(f.cacheRoot)).entries[output].complete).not.toBe(
      false,
    );
  });

  it("explicitly restores verified relocated ownership without changing public bytes", async () => {
    const a = fixture();
    const b = fixture();
    fs.writeFileSync(a.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: a.publicRoot, cacheRoot: a.cacheRoot });
    const priorKey = fs.readdirSync(a.cacheRoot)[0]!;
    const priorFile = path.join(a.cacheRoot, priorKey, "manifest.json");
    const priorBytes = fs.readFileSync(priorFile);
    fs.copyFileSync(a.input, b.input);
    fs.copyFileSync(a.output, b.output);
    const before = fs.readFileSync(b.output);
    const extraSource = path.join(b.publicRoot, "new.png");
    const extraTarget = path.join(b.publicRoot, "new.webp");
    fs.copyFileSync(a.input, extraSource);
    await expect(
      optimize({ publicRoot: b.publicRoot, cacheRoot: a.cacheRoot }),
    ).rejects.toThrow(/Unowned/);
    observed.webp = 0;
    await optimize({
      publicRoot: b.publicRoot,
      cacheRoot: a.cacheRoot,
      recoverFromRootKey: priorKey,
    });
    expect(observed.webp).toBe(0);
    expect(fs.readFileSync(b.output)).toEqual(before);
    expect(fs.existsSync(extraTarget)).toBe(false);
    expect(fs.readFileSync(priorFile)).toEqual(priorBytes);
    await optimize({ publicRoot: b.publicRoot, cacheRoot: a.cacheRoot });
    expect(observed.webp).toBe(1); // Only the previously missing extra target.
    fs.writeFileSync(b.input, await png({ r: 0, g: 0, b: 255 }));
    await optimize({ publicRoot: b.publicRoot, cacheRoot: a.cacheRoot });
    expect(observed.webp).toBe(2);
    expect(fs.readFileSync(b.output)).not.toEqual(before);
  });

  it.each(["source", "target", "transform", "missing", "incomplete"])(
    "refuses explicit recovery with %s mismatch without recording ownership",
    async (damage) => {
      const a = fixture();
      const b = fixture();
      fs.writeFileSync(a.input, await png({ r: 255, g: 0, b: 0 }));
      const optimize = (await optimizer()).optimizePublicImages;
      await optimize({ publicRoot: a.publicRoot, cacheRoot: a.cacheRoot });
      const key = fs.readdirSync(a.cacheRoot)[0]!;
      const file = path.join(a.cacheRoot, key, "manifest.json");
      fs.copyFileSync(a.input, b.input);
      fs.copyFileSync(a.output, b.output);
      const prior = JSON.parse(fs.readFileSync(file, "utf8"));
      if (damage === "source")
        fs.writeFileSync(b.input, await png({ r: 0, g: 0, b: 255 }));
      if (damage === "target")
        fs.writeFileSync(
          b.output,
          await realSharp(await png({ r: 0, g: 0, b: 255 }))
            .webp()
            .toBuffer(),
        );
      if (damage === "transform") prior.entries[output].transform.quality += 1;
      if (damage === "missing") delete prior.entries[output];
      if (damage === "incomplete") prior.entries[output].complete = false;
      fs.writeFileSync(file, JSON.stringify(prior));
      const before = fs.readFileSync(b.output);
      observed.webp = 0;
      await expect(
        optimize({
          publicRoot: b.publicRoot,
          cacheRoot: a.cacheRoot,
          recoverFromRootKey: key,
        }),
      ).rejects.toThrow();
      expect(fs.readdirSync(a.cacheRoot)).toEqual([key]);
      expect(fs.readFileSync(b.output)).toEqual(before);
      expect(observed.webp).toBe(0);
    },
  );

  it("does not partially recover when a later target has no prior record", async () => {
    const a = fixture();
    const b = fixture();
    fs.writeFileSync(a.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: a.publicRoot, cacheRoot: a.cacheRoot });
    const key = fs.readdirSync(a.cacheRoot)[0]!;
    fs.copyFileSync(a.input, b.input);
    fs.copyFileSync(a.output, b.output);
    fs.copyFileSync(a.input, path.join(b.publicRoot, "second.png"));
    fs.copyFileSync(a.output, path.join(b.publicRoot, "second.webp"));
    const before = fs.readFileSync(b.output);
    observed.webp = 0;
    await expect(
      optimize({
        publicRoot: b.publicRoot,
        cacheRoot: a.cacheRoot,
        recoverFromRootKey: key,
      }),
    ).rejects.toThrow(/Recovery/);
    expect(fs.readdirSync(a.cacheRoot)).toEqual([key]);
    expect(fs.readFileSync(b.output)).toEqual(before);
    expect(observed.webp).toBe(0);
  });

  it.each(["", "../outside", "F".repeat(64), "current"])(
    "rejects unsafe or current recovery key %s without creating a cache",
    async (key) => {
      const f = fixture();
      fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
      fs.writeFileSync(f.output, "authored target");
      const optimize = (await optimizer()).optimizePublicImages;
      const recoveryKey =
        key === "current"
          ? hash(Buffer.from(path.normalize(f.publicRoot)))
          : key;
      await expect(
        optimize({
          publicRoot: f.publicRoot,
          cacheRoot: f.cacheRoot,
          recoverFromRootKey: recoveryKey,
        }),
      ).rejects.toThrow(/recovery root key/i);
      expect(fs.existsSync(f.cacheRoot)).toBe(false);
      expect(fs.readFileSync(f.output, "utf8")).toBe("authored target");
    },
  );

  it("refuses a linked prior manifest before restoring any ownership", async () => {
    const a = fixture();
    const b = fixture();
    fs.writeFileSync(a.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: a.publicRoot, cacheRoot: a.cacheRoot });
    const key = fs.readdirSync(a.cacheRoot)[0]!;
    const file = path.join(a.cacheRoot, key, "manifest.json");
    const external = path.join(a.root, "outside.json");
    fs.renameSync(file, external);
    fs.symlinkSync(external, file, "file");
    fs.copyFileSync(a.input, b.input);
    fs.copyFileSync(a.output, b.output);
    await expect(
      optimize({
        publicRoot: b.publicRoot,
        cacheRoot: a.cacheRoot,
        recoverFromRootKey: key,
      }),
    ).rejects.toThrow(/Unsafe image path/);
    expect(fs.readdirSync(a.cacheRoot)).toEqual([key]);
  });

  it("does not treat a restored owned target as a hit after manifest persistence fails", async () => {
    const f = fixture();
    const red = await png({ r: 255, g: 0, b: 0 });
    fs.writeFileSync(f.input, red);
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    const expected = await realSharp(red)
      .webp({ quality: 80, effort: 6 })
      .toBuffer();
    expect(fs.readFileSync(f.output)).toEqual(expected);
    expect((await manifest(f.cacheRoot)).entries[output]).toBeTruthy();
    fs.writeFileSync(f.output, Buffer.alloc(0));

    let published = false;
    let injected = false;
    const original = fs.renameSync.bind(fs);
    vi.spyOn(fs, "renameSync").mockImplementation(((
      from: fs.PathLike,
      to: fs.PathLike,
    ) => {
      const target = path.resolve(String(to));
      if (target === path.resolve(f.output)) {
        const result = original(from, to);
        published = true;
        return result;
      }
      if (
        published &&
        !injected &&
        target.endsWith(`${path.sep}manifest.json`)
      ) {
        injected = true;
        throw new Error("synthetic owned refresh manifest rename failure");
      }
      return original(from, to);
    }) as typeof fs.renameSync);
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(published).toBe(true);
    expect(injected).toBe(true);
    vi.restoreAllMocks();
    expect(fs.readFileSync(f.output)).toEqual(expected);
    expect((await manifest(f.cacheRoot)).entries[output].complete).toBe(false);

    observed.webp = 0;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).resolves.toBeUndefined();
    expect(observed.webp).toBe(1);
    expect(fs.readFileSync(f.output)).toEqual(expected);
    await expect(
      realSharp(fs.readFileSync(f.output)).raw().toBuffer(),
    ).resolves.toBeTruthy();
    const completed = (await manifest(f.cacheRoot)).entries[output];
    expect(completed.complete).not.toBe(false);
    expect(completed.output.sha256).toBe(hash(expected));
    observed.webp = 0;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(observed.webp).toBe(0);
  });

  it("rejects an injected target-stage write failure without changing other files", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const unrelated = path.join(f.publicRoot, "unrelated.txt");
    fs.writeFileSync(unrelated, "keep");
    const optimize = (await optimizer()).optimizePublicImages;
    let injected = false;
    const original = fs.writeFileSync.bind(fs);
    vi.spyOn(fs, "writeFileSync").mockImplementation(((
      file: fs.PathOrFileDescriptor,
      ...args: unknown[]
    ) => {
      const target = path.resolve(String(file));
      if (
        !injected &&
        path.dirname(target) === path.resolve(path.dirname(f.output)) &&
        target !== path.resolve(f.input) &&
        target !== path.resolve(f.output)
      ) {
        injected = true;
        throw new Error("synthetic target stage write failure");
      }
      return Reflect.apply(original, fs, [file, ...args]);
    }) as typeof fs.writeFileSync);
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(injected).toBe(true);
    expect(fs.existsSync(f.output)).toBe(false);
    expect(fs.readFileSync(unrelated, "utf8")).toBe("keep");
  });

  it("rejects an injected target rename failure without recording completion", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    const optimize = (await optimizer()).optimizePublicImages;
    let injected = false;
    const original = fs.renameSync.bind(fs);
    vi.spyOn(fs, "renameSync").mockImplementation(((
      from: fs.PathLike,
      to: fs.PathLike,
    ) => {
      if (!injected && path.resolve(String(to)) === path.resolve(f.output)) {
        injected = true;
        throw new Error("synthetic target rename failure");
      }
      return original(from, to);
    }) as typeof fs.renameSync);
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(injected).toBe(true);
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it("rejects an injected encoder failure without publishing a completed target", async () => {
    const f = fixture();
    fs.writeFileSync(f.input, await png({ r: 255, g: 0, b: 0 }));
    observed.failEncode = true;
    const optimize = (await optimizer()).optimizePublicImages;
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(observed.didFailEncode).toBe(true);
    expect(fs.existsSync(f.output)).toBe(false);
  });

  it("never follows source links or writes through a destination link", async () => {
    const f = fixture();
    const outside = path.join(f.root, "outside.png");
    fs.writeFileSync(outside, await png({ r: 255, g: 0, b: 0 }));
    fs.symlinkSync(outside, f.input, "file");
    const optimize = (await optimizer()).optimizePublicImages;
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(fs.existsSync(f.output)).toBe(false);
    fs.unlinkSync(f.input);
    fs.writeFileSync(f.input, await png({ r: 0, g: 0, b: 255 }));
    const outsideTarget = path.join(f.root, "outside.webp");
    fs.writeFileSync(outsideTarget, "sentinel");
    fs.symlinkSync(outsideTarget, f.output, "file");
    await expect(
      optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot }),
    ).rejects.toThrow();
    expect(fs.readFileSync(outsideTarget, "utf8")).toBe("sentinel");
  });

  it("hashes and encodes one coherent source snapshot across a read-time change", async () => {
    const f = fixture();
    const red = await png({ r: 255, g: 0, b: 0 });
    const blue = await png({ r: 0, g: 0, b: 255 });
    fs.writeFileSync(f.input, red);
    const optimize = (await optimizer()).optimizePublicImages;
    const original = fs.readFileSync.bind(fs);
    let intercepted = false;
    vi.spyOn(fs, "readFileSync").mockImplementation(((
      file: fs.PathOrFileDescriptor,
      ...args: unknown[]
    ) => {
      if (
        !intercepted &&
        typeof file === "number" &&
        fs.fstatSync(file).ino === fs.statSync(f.input).ino
      ) {
        intercepted = true;
        const snapshot = original(file);
        fs.writeFileSync(f.input, blue);
        return snapshot;
      }
      return original(file, ...(args as []));
    }) as typeof fs.readFileSync);
    let rejected = false;
    try {
      await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    } catch {
      rejected = true;
    }
    expect(intercepted).toBe(true);
    vi.restoreAllMocks();
    if (!rejected) {
      const record = (await manifest(f.cacheRoot)).entries[output];
      expect(record.sourceSha256).toBe(hash(red));
      expect(fs.readFileSync(f.output)).toEqual(
        await realSharp(red).webp({ quality: 80, effort: 6 }).toBuffer(),
      );
    }
    await optimize({ publicRoot: f.publicRoot, cacheRoot: f.cacheRoot });
    expect(fs.readFileSync(f.output)).toEqual(
      await realSharp(blue).webp({ quality: 80, effort: 6 }).toBuffer(),
    );
  });
});
