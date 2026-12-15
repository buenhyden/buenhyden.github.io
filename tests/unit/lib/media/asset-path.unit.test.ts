// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  readContainedAsset,
  resolveContainedAsset,
  resolveContainedAssetDirectory,
} from "../../../../src/lib/media/asset-path";

let base: string;
let root: string;

beforeEach(() => {
  base = path.resolve(fs.mkdtempSync(path.join(os.tmpdir(), "asset-path-")));
  root = path.join(base, "content");
  fs.mkdirSync(root);
});

afterEach(() => {
  vi.restoreAllMocks();
  fs.rmSync(base, { recursive: true, force: true });
});

function file(relative: string): string {
  const candidate = path.join(root, relative);
  fs.mkdirSync(path.dirname(candidate), { recursive: true });
  fs.writeFileSync(candidate, "synthetic asset");
  return candidate;
}

function expectUnsafe(candidate: string): void {
  try {
    resolveContainedAsset(root, candidate);
    throw new Error("expected unsafe asset rejection");
  } catch (error) {
    expect(error).toMatchObject({ code: "ERR_UNSAFE_ASSET_REFERENCE" });
    expect(String(error)).not.toContain(candidate);
    expect(String(error)).not.toContain("synthetic asset");
  }
}

describe("resolveContainedAsset", () => {
  it("rejects replacement between validation and open before reading replacement bytes", async () => {
    const candidate = file("image.png");
    const outside = path.join(base, "outside.png");
    fs.writeFileSync(outside, "outside secret marker");
    const open = fs.openSync.bind(fs);
    let readCalled = false;
    const read = fs.readFileSync.bind(fs);
    vi.spyOn(fs, "readFileSync").mockImplementation((...args) => {
      if (typeof args[0] === "number") readCalled = true;
      return read(...args);
    });
    vi.spyOn(fs, "openSync").mockImplementationOnce((...args) => {
      fs.renameSync(candidate, path.join(root, "original.png"));
      fs.copyFileSync(outside, candidate);
      return open(...args);
    });
    expect(() => readContainedAsset(root, candidate)).toThrowError(
      expect.objectContaining({ code: "ERR_UNSAFE_ASSET_REFERENCE" }),
    );
    expect(readCalled).toBe(false);
  });
  it("rejects a hard link to an outside file without exposing its bytes or path", () => {
    const outside = path.join(base, "outside.png");
    fs.writeFileSync(outside, "outside synthetic marker");
    const linked = path.join(root, "linked.png");
    fs.linkSync(outside, linked);
    expect(fs.statSync(linked).nlink).toBeGreaterThan(1);
    expectUnsafe(linked);
    expect(fs.readFileSync(outside, "utf8")).toBe("outside synthetic marker");
  });

  it("keeps ordinary in-root directory resolution", () => {
    const asset = file("entries/probe/x.png");
    expect(resolveContainedAssetDirectory(root, root)).toBe(root);
    expect(resolveContainedAssetDirectory(root, path.dirname(asset))).toBe(
      path.dirname(asset),
    );
  });
  it("keeps a regular lexical path, including a child named ..safe", () => {
    const safe = file("entries/probe/x.png");
    const dotted = file("..safe/x.png");
    expect(resolveContainedAsset(root, safe)).toBe(safe);
    expect(resolveContainedAsset(root, dotted)).toBe(dotted);
  });

  it("rejects root, sibling-prefix and parent escapes before filesystem inspection", () => {
    const sibling = path.join(base, "content-shadow", "x.png");
    const parent = path.join(base, "outside.png");
    const lstat = vi.spyOn(fs, "lstatSync");
    const realpath = vi.spyOn(fs, "realpathSync");
    for (const candidate of [root, sibling, parent]) {
      expect(resolveContainedAsset(root, candidate)).toBeNull();
    }
    expect(lstat).not.toHaveBeenCalled();
    expect(realpath).not.toHaveBeenCalled();
  });

  it("returns null for missing, non-directory ancestor and directory candidates", () => {
    const regular = file("entries/probe/x.png");
    expect(
      resolveContainedAsset(root, path.join(root, "absent.png")),
    ).toBeNull();
    expect(
      resolveContainedAsset(root, path.join(regular, "child.png")),
    ).toBeNull();
    expect(resolveContainedAsset(root, path.dirname(regular))).toBeNull();
  });

  it.each(["EACCES", "EIO"])(
    "propagates %s as a bounded unsafe error",
    (code) => {
      const candidate = file("secret-marker.png");
      vi.spyOn(fs, "lstatSync").mockImplementation(() => {
        throw Object.assign(new Error("private-content-marker"), { code });
      });
      expectUnsafe(candidate);
      try {
        resolveContainedAsset(root, candidate);
      } catch (error) {
        expect(String(error)).not.toContain("private-content-marker");
      }
    },
  );

  it.each(["ENOENT", "ENOTDIR"])("treats %s inspection as missing", (code) => {
    const candidate = file("probe.png");
    vi.spyOn(fs, "lstatSync").mockImplementation(() => {
      throw Object.assign(new Error("missing"), { code });
    });
    expect(resolveContainedAsset(root, candidate)).toBeNull();
  });

  it("rejects dangling, in-root and outside file links plus a directory link", () => {
    const inside = file("real.png");
    const outside = path.join(base, "outside.png");
    fs.writeFileSync(outside, "outside marker");
    const linkedDir = path.join(root, "alias");
    fs.mkdirSync(path.join(root, "real-dir"));
    fs.symlinkSync(path.join(root, "real-dir"), linkedDir, "dir");
    const links = [
      ["dangling.png", path.join(root, "absent.png")],
      ["inside.png", inside],
      ["outside.png", outside],
    ];
    for (const [name, target] of links) {
      const link = path.join(root, name);
      fs.symlinkSync(target, link);
      expectUnsafe(link);
    }
    const throughDir = path.join(linkedDir, "x.png");
    expectUnsafe(throughDir);
  });

  it("rejects a link even when the caller supplies it as the trusted root", () => {
    const asset = file("probe.png");
    const link = path.join(base, "content-link");
    fs.symlinkSync(root, link, "dir");
    expect(() =>
      resolveContainedAsset(link, path.join(link, "probe.png")),
    ).toThrowError(
      expect.objectContaining({ code: "ERR_UNSAFE_ASSET_REFERENCE" }),
    );
    expect(fs.readFileSync(asset, "utf8")).toBe("synthetic asset");
  });

  it("handles native and foreign platform separators without probing an outside path", () => {
    const lstat = vi.spyOn(fs, "lstatSync");
    if (process.platform === "win32") {
      for (const candidate of [
        String.raw`Z:\outside\asset.png`,
        String.raw`\\server\share\asset.png`,
      ]) {
        expect(resolveContainedAsset(root, candidate)).toBeNull();
      }
      expect(lstat).not.toHaveBeenCalled();
      const native = file("entries/probe.png");
      expect(
        resolveContainedAsset(
          root,
          path.join(root, String.raw`entries\probe.png`),
        ),
      ).toBe(native);
    } else {
      const foreign = path.join(root, String.raw`entries\probe.png`);
      expect(resolveContainedAsset(root, foreign)).toBeNull();
      expect(lstat).toHaveBeenCalledWith(foreign);
    }
  });

  it("does not probe synthetic POSIX or Windows paths outside the native root", () => {
    const lstat = vi.spyOn(fs, "lstatSync");
    const posixOutside = path.posix.join("/outside", "asset.png");
    const windowsOutside = path.win32.join("Z:\\outside", "asset.png");
    for (const candidate of [posixOutside, windowsOutside]) {
      expect(resolveContainedAsset(root, candidate)).toBeNull();
    }
    expect(lstat).not.toHaveBeenCalled();
  });

  it("applies the actual helper with synthetic POSIX paths and file metadata", async () => {
    const regular = {
      isSymbolicLink: () => false,
      isFile: () => true,
      isDirectory: () => false,
      nlink: 1,
    };
    const directory = {
      isSymbolicLink: () => false,
      isFile: () => false,
      isDirectory: () => true,
    };
    const lstatSync = vi.fn((candidate: string) => {
      if (["/", "/content", "/content/..safe"].includes(candidate))
        return directory;
      if (["/content/a.png", "/content/..safe/a.png"].includes(candidate))
        return regular;
      throw Object.assign(new Error("missing"), { code: "ENOENT" });
    });
    const fakeFs = {
      lstatSync,
      statSync: () => regular,
      realpathSync: (candidate: string) => candidate,
    };
    vi.doMock("node:path", () => ({ default: path.posix }));
    vi.doMock("node:fs", () => ({ default: fakeFs }));
    try {
      vi.resetModules();
      const { resolveContainedAsset: posixResolve } =
        await import("../../../../src/lib/media/asset-path");
      expect(posixResolve("/content", "/content/a.png")).toBe("/content/a.png");
      expect(posixResolve("/content", "/content/..safe/a.png")).toBe(
        "/content/..safe/a.png",
      );
      lstatSync.mockClear();
      expect(posixResolve("/content", "/content-shadow/a.png")).toBeNull();
      expect(lstatSync).not.toHaveBeenCalled();
      expect(
        posixResolve("/content", String.raw`/content/folder\asset.png`),
      ).toBeNull();
      expect(lstatSync).toHaveBeenCalledWith(
        String.raw`/content/folder\asset.png`,
      );
    } finally {
      vi.doUnmock("node:path");
      vi.doUnmock("node:fs");
      vi.resetModules();
    }
  });
});
