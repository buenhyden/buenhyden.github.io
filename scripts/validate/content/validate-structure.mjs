import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { REPO_ROOT } from "../../lib/workspace/repository-layout.mjs";

const CONTENT_ROOT = path.join(REPO_ROOT, "content");

// Content lives only in the canonical storage roots (entries, topics, series, pages).
// Legacy folders (posts, About, Blog, TIL, collections) are retired and must not reappear.
const GUARDED_FOLDERS = { posts: [], About: [], Blog: [], TIL: [], collections: [] };

export function validateStructure({ contentRoot = CONTENT_ROOT } = {}) {
  const leftover = [];
  for (const [folder, allowed] of Object.entries(GUARDED_FOLDERS)) {
    const root = path.join(contentRoot, folder);
    if (!fs.existsSync(root)) continue;
    if (!fs.lstatSync(root).isDirectory()) {
      leftover.push(folder);
      continue;
    }
    for (const entry of fs.readdirSync(root, { recursive: true, withFileTypes: true })) {
      // A symlink is reported too: it would smuggle content in without being a file here.
      if (!entry.isFile() && !entry.isSymbolicLink()) continue;
      const rel = path
        .relative(contentRoot, path.join(entry.parentPath, entry.name))
        .replace(/\\/g, "/");
      if (rel !== `${folder}/${entry.name}` || !allowed.includes(entry.name)) leftover.push(rel);
    }
  }
  if (leftover.length) {
    console.error(`[STRUCTURE] ${leftover.length} file(s) outside the storage roots:`);
    leftover.sort().forEach((file) => console.error(`  ${file}`));
    process.exit(1);
  }
  console.log(
    "Content structure validation PASSED: posts, About, Blog, TIL and collections hold no content file.",
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  validateStructure(process.argv[2] ? { contentRoot: path.resolve(process.argv[2]) } : {});
}
