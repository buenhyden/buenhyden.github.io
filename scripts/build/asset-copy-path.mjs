import fs from "node:fs";
import path from "node:path";

// lstat every existing component, including ancestors above a not-yet-created
// public root. Never follow a symlink or unlink a directory as a stale alias.
export function assertSafeAssetPath(target, directory = false) {
  const absolute = path.resolve(target);
  const segments = absolute
    .slice(path.parse(absolute).root.length)
    .split(path.sep);
  let current = path.parse(absolute).root;
  for (const [index, segment] of segments.entries()) {
    current = path.join(current, segment);
    let stat;
    try {
      stat = fs.lstatSync(current);
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    const expectsDirectory = index < segments.length - 1 || directory;
    if (
      stat.isSymbolicLink() ||
      (expectsDirectory ? !stat.isDirectory() : !stat.isFile())
    ) {
      throw new Error(
        `Unsafe asset path (symbolic link or non-regular entry): ${current}`,
      );
    }
  }
}
