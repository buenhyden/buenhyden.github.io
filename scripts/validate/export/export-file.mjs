import fs from "node:fs/promises";
import { constants } from "node:fs";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";

export async function readExportFile(filePath) {
  assertSafeAssetPath(filePath);
  const before = await fs.lstat(filePath);
  if (!before.isFile() || before.nlink !== 1)
    throw new TypeError("Invalid export file.");
  const handle = await fs.open(
    filePath,
    constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
  );
  try {
    const opened = await handle.stat();
    if (
      !opened.isFile() ||
      opened.nlink !== 1 ||
      opened.dev !== before.dev ||
      opened.ino !== before.ino
    )
      throw new TypeError("Invalid export file.");
    const bytes = await handle.readFile();
    const after = await fs.lstat(filePath);
    if (
      !after.isFile() ||
      after.nlink !== 1 ||
      opened.dev !== after.dev ||
      opened.ino !== after.ino ||
      opened.size !== after.size ||
      opened.mtimeMs !== after.mtimeMs
    )
      throw new TypeError("Export changed during validation.");
    return bytes;
  } finally {
    await handle.close();
  }
}
