#!/usr/bin/env node
/**
 * Root Folder README Coverage & Untracked Directory Whitelist Validator
 * (`scripts/validation/validate-root-layout.mjs`).
 *
 * Enforces Deep Items #5 (every permanent non-exempt root folder holds a
 * Stage 99 README.md) and #20 (root untracked directory & symlink whitelist audit).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");

// `content/` is restricted to published post subtrees by validate-config-contracts.mjs;
// `public/` is build-generated output of `scripts/content/` except `favicon.svg`.
export const ROOT_README_EXEMPT_DIRS = Object.freeze(
  new Set(["content", "public"]),
);

export const ALLOWED_UNTRACKED_ROOT_DIRS = Object.freeze(
  new Set([
    ".git",
    "node_modules",
    ".next",
    "out",
    "coverage",
    "playwright-report",
    "test-results",
    ".worktrees",
    ".workspace-tmp",
    ".workspace-memory",
    ".workspace-sessions",
    ".impeccable",
  ]),
);

// Legacy untracked folders tolerated locally with a warning unless `--strict-untracked` is set.
const LEGACY_LOCAL_WARN_DIRS = new Set([".workspace", ".ruff_cache"]);

export function validateRootLayout({
  repoRoot = REPO_ROOT,
  strictUntracked = false,
} = {}) {
  const findings = [];
  const warnings = [];

  const trackedRaw = execFileSync("git", ["-C", repoRoot, "ls-files", "-z"], {
    encoding: "utf8",
    env: sanitizedGitEnv(),
    maxBuffer: 32 * 1024 * 1024,
  });
  const trackedRootDirs = new Set();
  for (const rel of trackedRaw.split("\0")) {
    if (!rel || !rel.includes("/")) continue;
    trackedRootDirs.add(rel.split("/")[0]);
  }

  for (const dir of [...trackedRootDirs].sort()) {
    if (ROOT_README_EXEMPT_DIRS.has(dir)) continue;
    const readmePath = path.join(repoRoot, dir, "README.md");
    const stat = fs.lstatSync(readmePath, { throwIfNoEntry: false });
    if (!stat || !stat.isFile() || stat.isSymbolicLink()) {
      findings.push({
        code: "ROOT_DIR_README_MISSING",
        path: `${dir}/README.md`,
        message: `Permanent root directory "${dir}/" must contain a regular README.md.`,
      });
    }
  }

  for (const entry of fs.readdirSync(repoRoot, { withFileTypes: true })) {
    const isLink = entry.isSymbolicLink();
    if (!entry.isDirectory() && !isLink) continue;
    if (trackedRootDirs.has(entry.name)) continue;
    if (ALLOWED_UNTRACKED_ROOT_DIRS.has(entry.name)) continue;
    if (isLink) {
      findings.push({
        code: "UNWHITELISTED_ROOT_SYMLINK",
        path: entry.name,
        message: `Untracked root symbolic link or junction "${entry.name}" is forbidden.`,
      });
      continue;
    }
    if (!strictUntracked && LEGACY_LOCAL_WARN_DIRS.has(entry.name)) {
      warnings.push({
        code: "LEGACY_UNTRACKED_ROOT_DIR",
        path: entry.name,
        message: `Legacy local directory "${entry.name}/" should be migrated and removed.`,
      });
      continue;
    }
    findings.push({
      code: "UNWHITELISTED_ROOT_DIR",
      path: entry.name,
      message: `Undocumented untracked root directory "${entry.name}/" is not in ALLOWED_UNTRACKED_ROOT_DIRS.`,
    });
  }

  return {
    ok: findings.length === 0,
    trackedRootDirs: [...trackedRootDirs].sort(),
    findings,
    warnings,
  };
}

if (import.meta.main) {
  const strictUntracked = process.argv.includes("--strict-untracked");
  const result = validateRootLayout({ strictUntracked });
  for (const warn of result.warnings) {
    console.warn(
      `ROOT_LAYOUT_WARN\t${warn.code}\t${warn.path}\t${warn.message}`,
    );
  }
  for (const item of result.findings) {
    console.error(`ROOT_LAYOUT\t${item.code}\t${item.path}\t${item.message}`);
  }
  console.log(
    `Root layout: tracked_dirs=${result.trackedRootDirs.length} findings=${result.findings.length} warnings=${result.warnings.length}`,
  );
  process.exitCode = result.ok ? 0 : 2;
}
