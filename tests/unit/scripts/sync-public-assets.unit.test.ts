import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { crc32, deflateSync } from "node:zlib";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readSyncRouteMap,
  syncPublicAssets,
} from "../../../scripts/build/sync-public-assets.mjs";
import { readContentImageRouteMap } from "../../../scripts/build/process-content-images.mjs";
import { readMediaDictionary } from "../../../scripts/build/current-media-registrations.mjs";
import { retiredThumbnailPublicPaths } from "../../../scripts/lib/media/thumbnail-source-layout.mjs";
import { currentMediaFixture } from "../../node/assets/fixtures/thumbnail-catalogue.mjs";
import type { RouteMap } from "../../../src/lib/indexer";
const roots: string[] = [];
function fixture() {
  const root = fs.realpathSync(
    fs.mkdtempSync(path.join(os.tmpdir(), "selected-public-")),
  );
  roots.push(root);
  const options = {
    imagesRoot: path.join(root, "images"),
    staticRoot: path.join(root, "root-files"),
    contentRoot: path.join(root, "content"),
    publicRoot: path.join(root, "public"),
    routeMap: {} as RouteMap,
    profile: "production",
    registrations: [] as unknown[],
  };
  fs.cpSync(path.resolve("images"), options.imagesRoot, { recursive: true });
  fs.mkdirSync(options.contentRoot);
  fs.mkdirSync(options.staticRoot);
  return options;
}
function write(file: string, bytes: string | Buffer = "preserve me") {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
}
function pngChunk(type: string, data: Buffer): Buffer {
  const typedData = Buffer.concat([Buffer.from(type), data]);
  const chunk = Buffer.alloc(data.length + 12);
  chunk.writeUInt32BE(data.length, 0);
  typedData.copy(chunk, 4);
  chunk.writeUInt32BE(crc32(typedData), chunk.length - 4);
  return chunk;
}
function reference(options: ReturnType<typeof fixture>, body: string) {
  write(
    path.join(options.contentRoot, "entries/selected/index.md"),
    `---\ntitle: Selected\ndraft: false\n---\n${body}\n`,
  );
  options.routeMap = {
    "/blog/selected/": {
      kind: "page",
      routePath: "/blog/selected/",
      segments: ["blog", "selected"],
      bundleDir: "entries/selected",
      sourcePath: "entries/selected/index.md",
      lang: "ko",
      meta: { title: "Selected", date: "2026-10-25", draft: false },
      isIndex: true,
      isBranch: false,
      mediaBasePath: "/entries/selected/",
    },
  };
}
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

describe("media JSON input boundaries", () => {
  it.each([
    ["dictionary", readMediaDictionary, "ERR_MEDIA_DICTIONARY_READ"],
    ["sync route map", readSyncRouteMap, "ERR_MEDIA_ROUTE_MAP_READ"],
    ["content route map", readContentImageRouteMap, "ERR_MEDIA_ROUTE_MAP_READ"],
  ])(
    "reads %s safely and rejects linked and malformed inputs",
    (_name, read, code) => {
      const options = fixture();
      const root = options.contentRoot;
      const source = path.join(root, "input.json");
      const external = path.join(path.dirname(root), "outside.json");
      write(source, '{"valid":true}');
      expect(read(root, source)).toEqual({ valid: true });
      fs.unlinkSync(source);
      write(external, '{"secret":"private sentinel"}');
      for (const makeLink of [fs.linkSync, fs.symlinkSync]) {
        makeLink(external, source);
        expect(() => read(root, source)).toThrow(code);
        fs.unlinkSync(source);
      }
      write(source, '{"secret":"private sentinel"');
      try {
        read(root, source);
        throw new Error("expected failure");
      } catch (error) {
        expect(String(error)).toContain(code);
        expect(String(error)).not.toContain("private sentinel");
        expect(String(error)).not.toContain(source);
      }
    },
  );
});

describe("selected public projection", () => {
  it("keeps unapproved catalogue art and internal README files out of public", async () => {
    const options = fixture();
    await syncPublicAssets(options);
    expect(
      fs.existsSync(
        path.join(options.imagesRoot, "thumbnails/global/default.png"),
      ),
    ).toBe(true);
    for (const relative of [
      "README.md",
      "images/README.md",
      ...retiredThumbnailPublicPaths(),
    ])
      expect(
        fs.existsSync(path.join(options.publicRoot, relative)),
        relative,
      ).toBe(false);
  });
  it("retains the eight actual runtime/authored source images without adding an image-root mirror", async () => {
    const options = fixture();
    reference(options, "![Project](/images/editorial/projects-editorial.png)");
    await syncPublicAssets(options);
    const files = fs
      .readdirSync(options.publicRoot, { recursive: true })
      .filter((value) => /\.(?:png|ico)$/u.test(String(value)))
      .map(String)
      .sort();
    expect(files).toHaveLength(8);
    expect(files).toContain(path.join("avatar", "editorial-avatar.png"));
    expect(files).toContain(
      path.join("images", "editorial", "projects-editorial.png"),
    );
    expect(files.some((value) => value.includes("thumbnails"))).toBe(false);
    expect(
      fs.existsSync(
        path.join(options.publicRoot, "images/avatar/editorial-avatar.png"),
      ),
    ).toBe(false);
  });
  it.each(["production", "development"])(
    "removes seeded opposite mirrors of the actual eight selected images in %s",
    async (profile) => {
      const options = fixture();
      options.profile = profile;
      reference(
        options,
        "![Project](/images/editorial/projects-editorial.png)",
      );
      const active = [
        "favicons/favicon.ico",
        "favicons/favicon-16x16.png",
        "favicons/favicon-32x32.png",
        "favicons/apple-touch-icon.png",
        "favicons/android-chrome-192x192.png",
        "favicons/android-chrome-512x512.png",
        "avatar/editorial-avatar.png",
        "images/editorial/projects-editorial.png",
      ];
      const originals = new Map(
        fs
          .readdirSync(options.imagesRoot, { recursive: true })
          .map(String)
          .filter((name) => /\.(?:png|ico)$/u.test(name))
          .map((name) => [
            name,
            createHash("sha256")
              .update(fs.readFileSync(path.join(options.imagesRoot, name)))
              .digest("hex"),
          ]),
      );
      expect(originals.size).toBe(37);
      const retired: string[] = [];
      const derivatives = new Map<string, string>();
      for (const selected of active) {
        const relative = selected.replace(/^images\//u, "");
        const opposite = selected.startsWith("images/")
          ? relative
          : `images/${relative}`;
        write(
          path.join(options.publicRoot, opposite),
          fs.readFileSync(path.join(options.imagesRoot, relative)),
        );
        retired.push(opposite);
        if (selected.endsWith(".ico")) continue;
        for (const extension of ["webp", "avif"]) {
          const selectedDerived = selected.replace(/\.png$/u, `.${extension}`);
          const oppositeDerived = opposite.replace(/\.png$/u, `.${extension}`);
          const bytes = `current derivative ${selectedDerived}`;
          write(path.join(options.publicRoot, selectedDerived), bytes);
          derivatives.set(selectedDerived, bytes);
          write(path.join(options.publicRoot, oppositeDerived), "old mirror");
          retired.push(oppositeDerived);
        }
      }
      const unrelated = [
        "keep.txt",
        "images/favicons/favicon.webp",
        "images/favicons/favicon.avif",
      ];
      for (const name of unrelated)
        write(path.join(options.publicRoot, name), "unrelated sentinel");
      await syncPublicAssets(options);
      for (const name of retired)
        expect(fs.existsSync(path.join(options.publicRoot, name)), name).toBe(
          false,
        );
      for (const name of active)
        expect(
          fs
            .readFileSync(path.join(options.publicRoot, name))
            .equals(
              fs.readFileSync(
                path.join(options.imagesRoot, name.replace(/^images\//u, "")),
              ),
            ),
        ).toBe(true);
      for (const [name, bytes] of derivatives)
        expect(
          fs.readFileSync(path.join(options.publicRoot, name), "utf8"),
        ).toBe(bytes);
      for (const name of unrelated)
        expect(
          fs.readFileSync(path.join(options.publicRoot, name), "utf8"),
        ).toBe("unrelated sentinel");
      for (const [name, hash] of originals)
        expect(
          createHash("sha256")
            .update(fs.readFileSync(path.join(options.imagesRoot, name)))
            .digest("hex"),
        ).toBe(hash);
    },
  );

  it("preserves both address stems when both are actually selected", async () => {
    const options = fixture();
    reference(
      options,
      "![Root avatar](/avatar/editorial-avatar.png)\n![Image avatar](/images/avatar/editorial-avatar.png)",
    );
    const original = fs.readFileSync(
      path.join(options.imagesRoot, "avatar/editorial-avatar.png"),
    );
    for (const prefix of ["avatar", "images/avatar"]) {
      write(
        path.join(options.publicRoot, prefix, "editorial-avatar.png"),
        original,
      );
      for (const extension of ["webp", "avif"])
        write(
          path.join(
            options.publicRoot,
            prefix,
            `editorial-avatar.${extension}`,
          ),
          `current ${prefix} ${extension}`,
        );
    }
    await syncPublicAssets(options);
    for (const prefix of ["avatar", "images/avatar"]) {
      expect(
        fs
          .readFileSync(
            path.join(options.publicRoot, prefix, "editorial-avatar.png"),
          )
          .equals(original),
      ).toBe(true);
      for (const extension of ["webp", "avif"])
        expect(
          fs.readFileSync(
            path.join(
              options.publicRoot,
              prefix,
              `editorial-avatar.${extension}`,
            ),
            "utf8",
          ),
        ).toBe(`current ${prefix} ${extension}`);
    }
  });

  it("guards a newly retired mirror before deleting any stale target", async () => {
    const options = fixture();
    const sentinel = path.join(
      options.publicRoot,
      retiredThumbnailPublicPaths()[0],
    );
    write(sentinel);
    const outside = path.join(path.dirname(options.publicRoot), "outside.png");
    write(outside, "outside sentinel");
    const mirror = path.join(
      options.publicRoot,
      "images/avatar/editorial-avatar.webp",
    );
    fs.mkdirSync(path.dirname(mirror), { recursive: true });
    fs.symlinkSync(outside, mirror);
    await expect(syncPublicAssets(options)).rejects.toThrow(
      /Unsafe asset path/u,
    );
    expect(fs.readFileSync(sentinel, "utf8")).toBe("preserve me");
    expect(fs.readFileSync(outside, "utf8")).toBe("outside sentinel");
  });

  it.each(["png", "jpg"])(
    "fails a registered %s source colliding with a retired mirror stem before cleanup",
    async (extension) => {
      const options = fixture();
      const entry = await currentMediaFixture(options.imagesRoot);
      if (extension === "jpg") {
        const bytes = await sharp(path.join(options.imagesRoot, entry.source))
          .jpeg()
          .toBuffer();
        entry.source = "editorial/fixture.jpg";
        write(path.join(options.imagesRoot, entry.source), bytes);
        entry.sourceSha256 = createHash("sha256").update(bytes).digest("hex");
      }
      entry.src = "/images/avatar/editorial-avatar.webp";
      const sentinel = path.join(
        options.publicRoot,
        "images/avatar/editorial-avatar.webp",
      );
      write(sentinel);
      await expect(
        syncPublicAssets({ ...options, registrations: [entry] }),
      ).rejects.toThrow(/retired/u);
      expect(fs.readFileSync(sentinel, "utf8")).toBe("preserve me");
    },
  );

  it("ships no blog static consumers or content media for the business site", async () => {
    const options = fixture();
    write(path.join(options.staticRoot, "ads.txt"), "ads");
    write(
      path.join(options.staticRoot, "googlee06938ebbfcbac49.html"),
      "verification",
    );
    await syncPublicAssets({
      ...options,
      routeMap: {
        "/posts/a/": { sourcePath: "missing.md" },
      } as unknown as RouteMap,
      site: "business",
    });
    expect(fs.existsSync(path.join(options.publicRoot, "ads.txt"))).toBe(false);
    expect(
      fs.existsSync(
        path.join(options.publicRoot, "googlee06938ebbfcbac49.html"),
      ),
    ).toBe(false);
    expect(fs.existsSync(path.join(options.publicRoot, "media"))).toBe(false);
    expect(
      fs.existsSync(
        path.join(options.publicRoot, "favicons/android-chrome-192x192.png"),
      ),
    ).toBe(true);
  });

  it("publishes only the two actual static consumers", async () => {
    const options = fixture();
    write(path.join(options.staticRoot, "ads.txt"), "ads");
    write(
      path.join(options.staticRoot, "googlee06938ebbfcbac49.html"),
      "verification",
    );
    write(path.join(options.staticRoot, "README.md"), "private static canary");
    await syncPublicAssets(options);
    expect(
      fs.readFileSync(path.join(options.publicRoot, "ads.txt"), "utf8"),
    ).toBe("ads");
    expect(
      fs.readFileSync(
        path.join(options.publicRoot, "googlee06938ebbfcbac49.html"),
        "utf8",
      ),
    ).toBe("verification");
    expect(fs.existsSync(path.join(options.publicRoot, "README.md"))).toBe(
      false,
    );
  });
  it("sanitizes an actually referenced public JPEG without changing its original", async () => {
    const options = fixture();
    const bytes = await sharp({
      create: { width: 24, height: 16, channels: 3, background: "blue" },
    })
      .jpeg()
      .withExif({
        IFD0: { Artist: "Synthetic" },
        IFD3: {
          GPSLatitudeRef: "N",
          GPSLatitude: "37/1 33/1 59/1",
          GPSLongitudeRef: "E",
          GPSLongitude: "126/1 58/1 41/1",
        },
      })
      .toBuffer();
    expect((await sharp(bytes).metadata()).exif).toBeDefined();
    const source = path.join(options.imagesRoot, "gps-fixture.jpg");
    write(source, bytes);
    reference(options, "![Photo](/images/gps-fixture.jpg)");
    await syncPublicAssets(options);
    expect(fs.readFileSync(source)).toEqual(bytes);
    const metadata = await sharp(
      path.join(options.publicRoot, "images/gps-fixture.jpg"),
    ).metadata();
    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
    expect([metadata.width, metadata.height]).toEqual([24, 16]);
    expect(
      fs.existsSync(path.join(options.publicRoot, "gps-fixture.jpg")),
    ).toBe(false);
  });
  it.each(["before", "after"])(
    "strips private PNG text chunks %s IDAT without changing their sources",
    async (position) => {
      const options = fixture();
      const privateComment = "synthetic-private-location-comment";
      const png = await sharp({
        create: { width: 24, height: 16, channels: 3, background: "blue" },
      })
        .png()
        .toBuffer();
      const payloads = {
        tEXt: Buffer.from(`Comment\0${privateComment}`),
        iTXt: Buffer.from(`Comment\0\0\0\0\0${privateComment}`),
        zTXt: Buffer.concat([
          Buffer.from("Comment\0\0"),
          deflateSync(Buffer.from(privateComment)),
        ]),
      };
      for (const [type, data] of Object.entries(payloads)) {
        const chunk = pngChunk(type, data);
        const offset = position === "before" ? 33 : png.length - 12;
        const bytes = Buffer.concat([
          png.subarray(0, offset),
          chunk,
          png.subarray(offset),
        ]);
        const originalHash = createHash("sha256").update(bytes).digest("hex");
        expect((await sharp(bytes).metadata()).comments).toEqual(
          position === "before"
            ? [{ keyword: "Comment", text: privateComment }]
            : undefined,
        );
        const name = `comment-${type}.png`;
        const source = path.join(options.imagesRoot, name);
        write(source, bytes);
        reference(options, `![Sketch](/images/${name})`);
        await syncPublicAssets(options);
        const publicBytes = fs.readFileSync(
          path.join(options.publicRoot, "images", name),
        );
        expect((await sharp(publicBytes).metadata()).comments ?? []).toEqual(
          [],
        );
        expect(publicBytes.includes(Buffer.from(privateComment))).toBe(false);
        expect(
          (await sharp(publicBytes).raw().toBuffer({ resolveWithObject: true }))
            .info,
        ).toMatchObject({ width: 24, height: 16 });
        expect(
          createHash("sha256").update(fs.readFileSync(source)).digest("hex"),
        ).toBe(originalHash);
      }
    },
  );

  it("removes an after-IDAT EXIF chunk and trailing private bytes while preserving clean PNG bytes", async () => {
    const options = fixture();
    const canary = "synthetic-private-png-artist";
    const png = await sharp({
      create: { width: 24, height: 16, channels: 3, background: "blue" },
    })
      .png()
      .toBuffer();
    const withExif = await sharp(png)
      .withExif({ IFD0: { Artist: canary } })
      .png()
      .toBuffer();
    const exif = (await sharp(withExif).metadata()).exif!;
    expect(exif.includes(Buffer.from(canary))).toBe(true);
    const lateExif = Buffer.concat([
      png.subarray(0, -12),
      pngChunk("eXIf", exif),
      png.subarray(-12),
    ]);
    for (const [name, bytes] of [
      ["clean.png", png],
      ["late-exif.png", lateExif],
      ["trailing.png", Buffer.concat([png, Buffer.from(canary)])],
    ] as const) {
      const source = path.join(options.imagesRoot, name);
      write(source, bytes);
      reference(options, `![Sketch](/images/${name})`);
      await syncPublicAssets(options);
      const delivered = fs.readFileSync(
        path.join(options.publicRoot, "images", name),
      );
      expect(fs.readFileSync(source)).toEqual(bytes);
      expect(delivered.includes(Buffer.from(canary))).toBe(false);
      expect((await sharp(delivered).metadata()).exif).toBeUndefined();
      if (name === "clean.png") expect(delivered).toEqual(png);
      expect(
        (await sharp(delivered).raw().toBuffer({ resolveWithObject: true }))
          .info,
      ).toMatchObject({ width: 24, height: 16 });
    }
  });

  it.each([1, 0xffffffff])(
    "rejects a truncated PNG chunk length %s before public copying",
    async (length) => {
      const options = fixture();
      const bytes = await sharp({
        create: { width: 24, height: 16, channels: 3, background: "blue" },
      })
        .png()
        .toBuffer();
      bytes.writeUInt32BE(length, bytes.length - 12);
      const source = path.join(options.imagesRoot, "truncated.png");
      write(source, bytes);
      reference(options, "![Sketch](/images/truncated.png)");
      await expect(syncPublicAssets(options)).rejects.toThrow();
      expect(
        fs.existsSync(path.join(options.publicRoot, "images/truncated.png")),
      ).toBe(false);
      expect(fs.readFileSync(source)).toEqual(bytes);
    },
  );

  it("preserves clean JPEG bytes and inspects before any stale-target cleanup", async () => {
    const options = fixture();
    const bytes = await sharp({
      create: { width: 16, height: 24, channels: 3, background: "blue" },
    })
      .jpeg()
      .toBuffer();
    const source = path.join(options.imagesRoot, "plain.jpg");
    write(source, bytes);
    reference(options, "![Photo](/images/plain.jpg)");
    await syncPublicAssets(options);
    const target = path.join(options.publicRoot, "images/plain.jpg");
    expect(fs.readFileSync(target)).toEqual(bytes);
    const sentinel = path.join(
      options.publicRoot,
      retiredThumbnailPublicPaths()[0],
    );
    write(sentinel);
    write(source, "invalid JPEG");
    await expect(syncPublicAssets(options)).rejects.toThrow();
    expect(fs.readFileSync(sentinel, "utf8")).toBe("preserve me");
    expect(fs.readFileSync(target)).toEqual(bytes);
  });
  it.each([false, true])(
    "cleans exactly the retired finite targets in-place (seeded=%s)",
    async (seeded) => {
      const options = fixture();
      if (seeded) {
        for (const relative of retiredThumbnailPublicPaths())
          write(path.join(options.publicRoot, relative));
        write(path.join(options.publicRoot, "unrelated.txt"));
        write(
          path.join(options.publicRoot, "images/thumbnails/unrelated.webp"),
        );
      }
      await syncPublicAssets(options);
      await syncPublicAssets(options);
      for (const relative of retiredThumbnailPublicPaths())
        expect(
          fs.existsSync(path.join(options.publicRoot, relative)),
          relative,
        ).toBe(false);
      if (seeded) {
        expect(
          fs.readFileSync(
            path.join(options.publicRoot, "unrelated.txt"),
            "utf8",
          ),
        ).toBe("preserve me");
        expect(
          fs.readFileSync(
            path.join(options.publicRoot, "images/thumbnails/unrelated.webp"),
            "utf8",
          ),
        ).toBe("preserve me");
      }
    },
  );
  it("rejects two actual selected sources for one public destination before cleanup", async () => {
    const options = fixture();
    const entry = await currentMediaFixture(options.imagesRoot);
    write(
      path.join(options.imagesRoot, "current/fixture.png"),
      await sharp({
        create: { width: 4, height: 4, channels: 3, background: "red" },
      })
        .png()
        .toBuffer(),
    );
    reference(options, "![Other](/images/current/fixture.png)");
    const sentinel = path.join(
      options.publicRoot,
      retiredThumbnailPublicPaths()[0],
    );
    write(sentinel);
    await expect(
      syncPublicAssets({ ...options, registrations: [entry] }),
    ).rejects.toThrow(/collision/iu);
    expect(fs.readFileSync(sentinel, "utf8")).toBe("preserve me");
  });
  it.each(["leaf", "ancestor", "directory", "dangling", "source"])(
    "rejects unsafe selected or cleanup %s before mutation",
    async (kind) => {
      const options = fixture();
      const sentinel = path.join(
        options.publicRoot,
        "thumbnails/form/essay.avif",
      );
      write(sentinel);
      const outside = path.join(path.dirname(options.publicRoot), "outside");
      fs.mkdirSync(outside);
      const target = path.join(
        options.publicRoot,
        kind === "ancestor"
          ? "images"
          : "images/thumbnails/global/default.webp",
      );
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (kind === "source") {
        const source = path.join(
          options.imagesRoot,
          "avatar/editorial-avatar.png",
        );
        fs.unlinkSync(source);
        fs.symlinkSync(outside, source);
      } else if (kind === "directory") fs.mkdirSync(target);
      else
        fs.symlinkSync(
          kind === "dangling" ? path.join(outside, "missing.png") : outside,
          target,
        );
      await expect(syncPublicAssets(options)).rejects.toThrow(
        /symbolic|unsafe|regular|directory|symlink/iu,
      );
      expect(fs.readFileSync(sentinel, "utf8")).toBe("preserve me");
      expect(fs.readdirSync(outside)).toEqual([]);
    },
  );
});

describe("explicit selected content assets", () => {
  it.each(["hardlink", "symlink"])(
    "rejects an existing destination %s without changing its external file",
    async (kind) => {
      const options = fixture();
      reference(options, "[Read paper](./paper.pdf)");
      write(
        path.join(options.contentRoot, "entries/selected/paper.pdf"),
        "approved",
      );
      const target = path.join(
        options.publicRoot,
        "media/entries/selected/paper.pdf",
      );
      const outside = path.join(
        path.dirname(options.publicRoot),
        "sentinel.pdf",
      );
      write(outside, "sentinel");
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (kind === "hardlink") fs.linkSync(outside, target);
      else fs.symlinkSync(outside, target);
      await expect(syncPublicAssets(options)).rejects.toThrow();
      expect(fs.readFileSync(outside, "utf8")).toBe("sentinel");
    },
  );
  it.each(["hardlink", "symlink"])(
    "rejects a destination swapped for a %s while staging",
    async (kind) => {
      const options = fixture();
      reference(options, "[Read paper](./paper.pdf)");
      write(
        path.join(options.contentRoot, "entries/selected/paper.pdf"),
        "approved",
      );
      const target = path.join(
        options.publicRoot,
        "media/entries/selected/paper.pdf",
      );
      const outside = path.join(
        path.dirname(options.publicRoot),
        "sentinel.pdf",
      );
      write(outside, "sentinel");
      const open = fs.openSync;
      let swapped = false;
      const spy = vi.spyOn(fs, "openSync").mockImplementation((...args) => {
        const fd = open(...args);
        if (String(args[0]).includes(`${path.sep}selected${path.sep}.asset-`)) {
          swapped = true;
          if (kind === "hardlink") fs.linkSync(outside, target);
          else fs.symlinkSync(outside, target);
        }
        return fd;
      });
      try {
        await expect(syncPublicAssets(options)).rejects.toThrow();
        expect(swapped).toBe(true);
        expect(fs.readFileSync(outside, "utf8")).toBe("sentinel");
        expect(fs.readdirSync(path.dirname(target))).toEqual(["paper.pdf"]);
      } finally {
        spy.mockRestore();
      }
    },
  );
  it("propagates a publication rename failure without overwriting the existing file", async () => {
    const options = fixture();
    reference(options, "[Read paper](./paper.pdf)");
    write(
      path.join(options.contentRoot, "entries/selected/paper.pdf"),
      "approved",
    );
    const target = path.join(
      options.publicRoot,
      "media/entries/selected/paper.pdf",
    );
    write(target, "previous");
    const rename = fs.renameSync;
    const spy = vi.spyOn(fs, "renameSync").mockImplementation((from, to) => {
      if (String(to) === target) throw new Error("injected rename failure");
      return rename(from, to);
    });
    try {
      await expect(syncPublicAssets(options)).rejects.toThrow(
        "injected rename failure",
      );
      expect(fs.readFileSync(target, "utf8")).toBe("previous");
      expect(fs.readdirSync(path.dirname(target))).toEqual(["paper.pdf"]);
    } finally {
      spy.mockRestore();
    }
  });
  it("does not publish a source replaced while opening it", async () => {
    const options = fixture();
    reference(options, "[Read paper](./paper.pdf)");
    const source = path.join(options.contentRoot, "entries/selected/paper.pdf");
    const target = path.join(
      options.publicRoot,
      "media/entries/selected/paper.pdf",
    );
    write(source, "approved");
    const open = fs.openSync;
    let replaced = false;
    const spy = vi.spyOn(fs, "openSync").mockImplementation((...args) => {
      if (!replaced && String(args[0]) === source) {
        replaced = true;
        fs.renameSync(source, `${source}.original`);
        fs.writeFileSync(source, "private replacement");
      }
      return open(...args);
    });
    try {
      await expect(syncPublicAssets(options)).rejects.toThrow();
      expect(replaced).toBe(true);
      expect(fs.existsSync(target)).toBe(false);
    } finally {
      spy.mockRestore();
    }
  });
  it("copies a referenced PDF and keeps adjacent unreferenced assets private", async () => {
    const options = fixture();
    reference(options, "[Read paper](./paper.pdf)");
    write(
      path.join(options.contentRoot, "entries/selected/paper.pdf"),
      "PDF fixture",
    );
    write(
      path.join(options.contentRoot, "entries/selected/private.png"),
      "private canary",
    );
    await syncPublicAssets(options);
    expect(
      fs.readFileSync(
        path.join(options.publicRoot, "media/entries/selected/paper.pdf"),
        "utf8",
      ),
    ).toBe("PDF fixture");
    expect(
      fs.existsSync(
        path.join(options.publicRoot, "media/entries/selected/private.png"),
      ),
    ).toBe(false);
    expect(
      fs.existsSync(
        path.join(options.publicRoot, "entries/selected/paper.pdf"),
      ),
    ).toBe(false);
  });
  it("throws for a missing selected asset and a missing routeMap", async () => {
    const options = fixture();
    reference(options, "![Missing](./nope.png)");
    await expect(syncPublicAssets(options)).rejects.toThrow(/nope.png/);
    await expect(
      syncPublicAssets({ ...options, routeMap: undefined }),
    ).rejects.toThrow(/routeMap/);
  });
  it("rejects a referenced in-root file symlink without relocating its destination", async () => {
    const options = fixture();
    reference(options, "![Alias](./alias.png)");
    write(path.join(options.contentRoot, "entries/real.png"));
    fs.symlinkSync(
      path.join(options.contentRoot, "entries/real.png"),
      path.join(options.contentRoot, "entries/selected/alias.png"),
    );
    await expect(syncPublicAssets(options)).rejects.toThrow(/symlink/);
    expect(
      fs.existsSync(
        path.join(options.publicRoot, "media/entries/selected/alias.png"),
      ),
    ).toBe(false);
  });
  it("rejects JavaScript frontmatter without executing its payload", async () => {
    const options = fixture();
    reference(options, "");
    const canary = path.join(options.contentRoot, "executed-canary");
    write(
      path.join(options.contentRoot, "entries/selected/index.md"),
      `---js\nrequire('fs').writeFileSync(${JSON.stringify(canary)}, 'bad')\n---\n`,
    );
    await expect(syncPublicAssets(options)).rejects.toThrow(/YAML/);
    expect(fs.existsSync(canary)).toBe(false);
  });
});
