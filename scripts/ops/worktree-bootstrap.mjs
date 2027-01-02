#!/usr/bin/env node
/**
 * Isolated Worktree Cold-Start Bootstrap (`scripts/ops/worktree-bootstrap.mjs`).
 *
 * Implements Deep Items #11 (cold-start worktree bootstrap + isolated dev port)
 * and #13 (verifies `git rev-parse --git-common-dir` binds `.worktrees/<id>` to
 * the primary repository's single `.workspace-memory` and `.workspace-sessions`).
 */
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";
import {
  assertContainedPath,
  assertSafeRuntimeId,
  canonicalWorkspaceRoot,
  workspaceLayout,
} from "../lib/runtime/workspace-layout.mjs";

const SAFE_GIT_REF = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,199}$/u;

export function assertSafeGitRef(label, value) {
  if (
    typeof value !== "string" ||
    !SAFE_GIT_REF.test(value) ||
    value.includes("..") ||
    value.includes("@{") ||
    value.endsWith("/") ||
    value.endsWith(".lock")
  ) {
    throw new Error(`Invalid ${label}: ${String(value)}`);
  }
  return value;
}

export function deriveIsolatedDevPort(worktreeId) {
  assertSafeRuntimeId("worktreeId", worktreeId);
  const digest = createHash("sha256").update(worktreeId).digest();
  const offset = digest.readUInt16BE(0) % 800;
  return 3100 + offset;
}

export function inspectWorktreeBinding(worktreePath) {
  const resolved = path.resolve(worktreePath);
  const canonicalRoot = canonicalWorkspaceRoot(resolved);
  const layout = workspaceLayout(resolved);
  return Object.freeze({
    worktreePath: resolved,
    canonicalRoot,
    memoryRoot: layout.memory,
    sessionsRoot: layout.sessions,
    temporaryRoot: layout.temporary,
    worktreesDir: layout.worktrees,
    sharesPrimaryRoot:
      path.resolve(layout.memory) ===
        path.resolve(canonicalRoot, ".workspace-memory") &&
      path.resolve(layout.sessions) ===
        path.resolve(canonicalRoot, ".workspace-sessions"),
  });
}

export function bootstrapWorktree({
  repoRoot = process.cwd(),
  worktreeId,
  branchName = undefined,
  baseRef = "dev",
  linkNodeModules = true,
  dryRun = false,
}) {
  assertSafeRuntimeId("worktreeId", worktreeId);
  const branch = assertSafeGitRef(
    "branchName",
    branchName || `feat/${worktreeId}`,
  );
  const safeBase = assertSafeGitRef("baseRef", baseRef);
  const primaryRoot = canonicalWorkspaceRoot(repoRoot);
  const worktreesDir = path.join(primaryRoot, ".worktrees");
  const worktreePath = path.join(worktreesDir, worktreeId);
  assertContainedPath(primaryRoot, worktreesDir);
  assertContainedPath(primaryRoot, worktreePath);
  const devPort = deriveIsolatedDevPort(worktreeId);

  if (!dryRun) {
    fs.mkdirSync(worktreesDir, { recursive: true });
    assertContainedPath(primaryRoot, worktreePath);
    if (!fs.existsSync(worktreePath)) {
      execFileSync(
        "git",
        [
          "-C",
          primaryRoot,
          "worktree",
          "add",
          "-b",
          branch,
          "--",
          worktreePath,
          safeBase,
        ],
        {
          encoding: "utf8",
          env: sanitizedGitEnv(),
        },
      );
    }
    const primaryModules = path.join(primaryRoot, "node_modules");
    const targetModules = path.join(worktreePath, "node_modules");
    const existingTarget = fs.lstatSync(targetModules, {
      throwIfNoEntry: false,
    });
    if (linkNodeModules && fs.existsSync(primaryModules) && !existingTarget) {
      fs.symlinkSync(
        primaryModules,
        targetModules,
        process.platform === "win32" ? "junction" : "dir",
      );
    }
  }

  return Object.freeze({
    worktreeId,
    branch,
    baseRef: safeBase,
    worktreePath,
    primaryRoot,
    devPort,
    dryRun,
  });
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args[0] === "--check") {
    const target = args[1] ?? process.cwd();
    const binding = inspectWorktreeBinding(target);
    console.log(JSON.stringify(binding, null, 2));
    process.exitCode = binding.sharesPrimaryRoot ? 0 : 2;
  } else {
    const idIndex = args.indexOf("--id");
    const branchIndex = args.indexOf("--branch");
    const baseIndex = args.indexOf("--base");
    const dryRun = args.includes("--dry-run");
    const worktreeId = idIndex >= 0 ? args[idIndex + 1] : undefined;
    if (!worktreeId) {
      console.error(
        "Usage: node scripts/ops/worktree-bootstrap.mjs --id <id> [--branch <name>] [--base <ref>] [--dry-run] | --check [path]",
      );
      process.exitCode = 2;
    } else {
      const result = bootstrapWorktree({
        worktreeId,
        branchName: branchIndex >= 0 ? args[branchIndex + 1] : undefined,
        baseRef: baseIndex >= 0 ? args[baseIndex + 1] : "dev",
        dryRun,
      });
      console.log(JSON.stringify(result, null, 2));
    }
  }
}
