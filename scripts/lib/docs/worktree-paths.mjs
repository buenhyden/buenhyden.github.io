import { lstatSync } from "node:fs";
import { join } from "node:path";

/** Skip unstaged deletions while keeping dangling links for readers to reject. */
export function existingWorktreePaths(repoRoot, paths) {
  return paths.filter(
    (filePath) =>
      lstatSync(join(repoRoot, filePath), { throwIfNoEntry: false }) !==
      undefined,
  );
}
