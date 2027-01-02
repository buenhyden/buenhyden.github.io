#!/usr/bin/env node

import * as fs from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import {
  GOVERNANCE_SKILL_ROOT,
  collectSkillDirectoryFiles,
  renderClaudeSkillMirrorTree,
  validateGovernanceSkillLayout,
} from "../lib/runtime/governance-skill-contract.mjs";

const REPO_ROOT = resolve(import.meta.dirname, "../..");
const MIRROR_ROOT = ".claude/skills";

const reject = (code, path = MIRROR_ROOT, exitCode = 1) => {
  const error = new Error(code);
  Object.assign(error, { code, path, exitCode });
  throw error;
};

export function parseSkillLinkArgs(argv) {
  if (
    argv.length !== 1 ||
    !["--check", "--write", "--help"].includes(argv[0])
  ) {
    reject("ARGUMENTS", MIRROR_ROOT, 2);
  }
  return argv[0].slice(2);
}

async function statIfPresent(io, targetPath) {
  try {
    return await io.lstat(targetPath);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function ensureRealDirectories(io, root, relativePaths) {
  const rootReal = await io.realpath(root);
  for (const relativePath of relativePaths) {
    const absolute = join(root, relativePath);
    const stat = await statIfPresent(io, absolute);
    if (!stat?.isDirectory() || stat.isSymbolicLink()) {
      reject("UNSAFE_PARENT", relativePath);
    }
    const actual = await io.realpath(absolute);
    if (actual !== resolve(rootReal, relativePath)) {
      reject("UNSAFE_PARENT", relativePath);
    }
  }
}

function sameFileTree(left, right) {
  if (left.issues.length > 0 || right.issues.length > 0) return false;
  const leftDirs = left.directories ?? [];
  const rightDirs = right.directories ?? [];
  if (
    leftDirs.length !== rightDirs.length ||
    !leftDirs.every((dir, index) => dir === rightDirs[index])
  ) {
    return false;
  }
  const leftKeys = [...left.files.keys()];
  const rightKeys = [...right.files.keys()];
  if (leftKeys.length !== rightKeys.length) return false;
  return leftKeys.every(
    (key, index) =>
      key === rightKeys[index] &&
      left.files.get(key).equals(right.files.get(key)),
  );
}

export async function materializeSkillProviderLinks({
  repoRoot = REPO_ROOT,
  write = false,
  io = fs,
} = {}) {
  const rows = [];
  try {
    await ensureRealDirectories(io, repoRoot, [
      ".agents",
      GOVERNANCE_SKILL_ROOT,
      ".claude",
    ]);
    const mirrorRootAbs = join(repoRoot, MIRROR_ROOT);
    const mirrorRootStat = await statIfPresent(io, mirrorRootAbs);
    if (!mirrorRootStat) {
      if (!write) reject("MISSING_MIRROR_ROOT", MIRROR_ROOT);
      await io.mkdir(mirrorRootAbs, { recursive: false });
    } else if (
      mirrorRootStat.isSymbolicLink() ||
      !mirrorRootStat.isDirectory()
    ) {
      reject("UNSAFE_PARENT", MIRROR_ROOT);
    }
    await ensureRealDirectories(io, repoRoot, [MIRROR_ROOT]);

    const layout = await validateGovernanceSkillLayout({ repoRoot });
    const canonicalError = layout.findings.find(
      ({ code }) => code !== "SKILL_PROVIDER_LINK",
    );
    if (canonicalError) reject(canonicalError.code, canonicalError.path);

    const expectedNames = [...layout.skillNames].sort();
    const existingEntries = (await io.readdir(mirrorRootAbs)).sort();
    const extraNames = existingEntries.filter(
      (name) => !expectedNames.includes(name),
    );

    const plans = [];
    for (const name of expectedNames) {
      const mirrorPath = `${MIRROR_ROOT}/${name}`;
      const sourceDir = join(repoRoot, GOVERNANCE_SKILL_ROOT, name);
      const mirrorDir = join(repoRoot, mirrorPath);
      const canonicalTree = await collectSkillDirectoryFiles(sourceDir);
      const expectedTree = renderClaudeSkillMirrorTree({
        skillName: name,
        canonicalTree,
      });
      const mirrorTree = await collectSkillDirectoryFiles(mirrorDir);
      const current = sameFileTree(expectedTree, mirrorTree);
      rows.push({
        path: mirrorPath,
        result: current ? "CURRENT" : "DRIFT",
        restored: false,
      });
      if (!current) {
        plans.push({ name, mirrorPath, mirrorDir, expectedTree });
      }
    }
    for (const extra of extraNames) {
      rows.push({
        path: `${MIRROR_ROOT}/${extra}`,
        result: "EXTRA",
        restored: false,
      });
    }

    const hasDrift = plans.length > 0 || extraNames.length > 0;
    if (!write || !hasDrift) {
      return { exitCode: hasDrift ? 1 : 0, rows };
    }

    for (const extra of extraNames) {
      const target = join(mirrorRootAbs, extra);
      await io.rm(target, { recursive: true, force: true });
      const row = rows.find(({ path }) => path === `${MIRROR_ROOT}/${extra}`);
      if (row) {
        row.result = "REMOVED";
        row.restored = true;
      }
    }

    for (const plan of plans) {
      const existing = await statIfPresent(io, plan.mirrorDir);
      if (existing) {
        await io.rm(plan.mirrorDir, { recursive: true, force: true });
      }
      await io.mkdir(plan.mirrorDir, { recursive: true });
      for (const relativeDir of plan.expectedTree.directories ?? []) {
        await io.mkdir(join(plan.mirrorDir, relativeDir), { recursive: true });
      }
      for (const [relativeFile, bytes] of plan.expectedTree.files.entries()) {
        const destination = join(plan.mirrorDir, relativeFile);
        await io.mkdir(dirname(destination), { recursive: true });
        await io.writeFile(destination, bytes);
      }
      const row = rows.find(({ path }) => path === plan.mirrorPath);
      if (row) {
        row.result = "CURRENT";
        row.restored = true;
      }
    }

    const post = await validateGovernanceSkillLayout({ repoRoot });
    if (post.findings.length > 0) {
      reject("POST_CHECK", post.findings[0].path);
    }
    return { exitCode: 0, rows };
  } catch (error) {
    rows.push({
      path: error.exitCode ? error.path : MIRROR_ROOT,
      result: error.exitCode ? error.code : "IO_ERROR",
      restored: false,
    });
    return { exitCode: error.exitCode ?? 2, rows };
  }
}

async function main() {
  let mode;
  try {
    mode = parseSkillLinkArgs(process.argv.slice(2));
  } catch {
    console.error(
      "Usage: node scripts/setup/materialize-skill-provider-links.mjs --check|--write|--help",
    );
    process.exitCode = 2;
    return;
  }
  if (mode === "help") {
    console.log(
      "Usage: node scripts/setup/materialize-skill-provider-links.mjs --check|--write|--help",
    );
    return;
  }
  const result = await materializeSkillProviderLinks({
    write: mode === "write",
  });
  console.log(JSON.stringify(result.rows));
  process.exitCode = result.exitCode;
}

if (import.meta.main) {
  main().catch(() => {
    console.error(
      JSON.stringify([
        { path: MIRROR_ROOT, result: "IO_ERROR", restored: false },
      ]),
    );
    process.exitCode = 2;
  });
}
