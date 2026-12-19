#!/usr/bin/env node
/**
 * Cross-platform Husky installer (`scripts/ops/install-husky.mjs`).
 * Replaces POSIX-only shell syntax in `package.json#scripts.prepare` so
 * Windows PowerShell, macOS, and Linux all configure `core.hooksPath=.husky/_`
 * reliably when `HUSKY !== "0"`.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

if (process.env.HUSKY === "0") {
  process.exit(0);
}

const topLevel = spawnSync("git", ["rev-parse", "--show-toplevel"], {
  encoding: "utf8",
});
if (topLevel.status !== 0) {
  process.exit(0);
}

const repoRoot = topLevel.stdout.trim();
const huskyBin = path.join(repoRoot, "node_modules", "husky", "bin.js");
if (!fs.existsSync(huskyBin)) {
  console.error("husky - dependencies are not installed. Run 'npm ci' first.");
  process.exit(1);
}

const install = spawnSync(process.execPath, [huskyBin, ".husky"], {
  cwd: repoRoot,
  stdio: "inherit",
});
if (install.status !== 0) {
  process.exit(install.status ?? 1);
}

const check = spawnSync(
  "git",
  ["config", "--local", "--get", "core.hooksPath"],
  {
    cwd: repoRoot,
    encoding: "utf8",
  },
);
const configured = (check.stdout ?? "").trim();
if (check.status !== 0 || configured !== ".husky/_") {
  console.error(
    `husky - expected local core.hooksPath=".husky/_", got "${configured || "(unset)"}"`,
  );
  process.exit(1);
}
