import fs from "node:fs";
import path from "node:path";

function isChild(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return (
    relative !== "" &&
    relative !== ".." &&
    !relative.startsWith(`..${path.sep}`) &&
    !path.isAbsolute(relative)
  );
}

function inspect<T>(operation: () => T): T | null {
  try {
    return operation();
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error.code === "ENOENT" || error.code === "ENOTDIR")
    ) {
      return null;
    }
    throw Object.assign(new Error("Unsafe asset reference"), {
      code: "ERR_UNSAFE_ASSET_REFERENCE",
    });
  }
}

function resolveContainedPath(
  root: string,
  candidate: string,
  directory: boolean,
): string | null {
  const rootDirectory = directory && candidate === root;
  if (!rootDirectory && !isChild(root, candidate)) return null;

  // The supplied root can itself be reached through a link. Inspect from the
  // filesystem root so narrowing a caller's root cannot bypass this boundary.
  let current = path.parse(path.resolve(root)).root;
  const segments = path
    .relative(current, candidate)
    .split(path.sep)
    .filter(Boolean);
  for (const segment of ["", ...segments]) {
    current = path.join(current, segment);
    const stat = inspect(() => fs.lstatSync(current));
    if (!stat) return null;
    if (stat.isSymbolicLink()) {
      throw Object.assign(new Error("Asset reference contains a symlink"), {
        code: "ERR_UNSAFE_ASSET_REFERENCE",
      });
    }
  }

  const stat = inspect(() => fs.statSync(candidate));
  if (!stat || !(directory ? stat.isDirectory() : stat.isFile())) return null;
  if (!directory && stat.nlink !== 1) {
    throw Object.assign(new Error("Asset reference contains a hard link"), {
      code: "ERR_UNSAFE_ASSET_REFERENCE",
    });
  }
  const realRoot = inspect(() => fs.realpathSync(root));
  const realCandidate = inspect(() => fs.realpathSync(candidate));
  if (
    !realRoot ||
    !realCandidate ||
    (!isChild(realRoot, realCandidate) &&
      !(directory && realRoot === realCandidate))
  )
    return null;
  return candidate;
}

export function resolveContainedAsset(
  root: string,
  candidate: string,
): string | null {
  return resolveContainedPath(root, candidate, false);
}

/** Read the inspected regular file through one descriptor, without following a final link. */
export function readContainedAsset(root: string, candidate: string): Buffer {
  let descriptor: number | undefined;
  const unsafe = () =>
    Object.assign(new Error("Unsafe asset reference"), {
      code: "ERR_UNSAFE_ASSET_REFERENCE",
    });
  const sameFile = (a: fs.Stats, b: fs.Stats) =>
    a.isFile() &&
    b.isFile() &&
    a.nlink === 1 &&
    b.nlink === 1 &&
    a.dev === b.dev &&
    a.ino === b.ino &&
    a.size === b.size &&
    a.mtimeMs === b.mtimeMs;
  try {
    if (!resolveContainedAsset(root, candidate)) throw unsafe();
    const before = fs.lstatSync(candidate);
    if (!before.isFile() || before.nlink !== 1) throw unsafe();
    descriptor = fs.openSync(
      candidate,
      fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
    );
    const opened = fs.fstatSync(descriptor);
    if (
      !sameFile(before, opened) ||
      !resolveContainedAsset(root, candidate) ||
      !sameFile(opened, fs.lstatSync(candidate))
    )
      throw unsafe();
    const bytes = fs.readFileSync(descriptor);
    if (
      !sameFile(opened, fs.fstatSync(descriptor)) ||
      !resolveContainedAsset(root, candidate) ||
      !sameFile(opened, fs.lstatSync(candidate))
    )
      throw unsafe();
    return bytes;
  } catch {
    throw unsafe();
  } finally {
    if (descriptor !== undefined) fs.closeSync(descriptor);
  }
}

export function resolveContainedAssetDirectory(
  root: string,
  candidate: string,
): string | null {
  return resolveContainedPath(root, candidate, true);
}
