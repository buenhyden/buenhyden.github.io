#!/usr/bin/env node
/**
 * Ephemeral `.workspace-tmp/` cleanup utility (`scripts/ops/clean-workspace-tmp.mjs`).
 *
 * Removes a session's temporary subtree (`.workspace-tmp/<session-id>/`) or the
 * entire `.workspace-tmp/` folder on Stop / task completion so zero ephemeral
 * files or empty temp folders remain after a run.
 */
import fs from "node:fs";
import path from "node:path";

const SAFE_SESSION_ID = /^[A-Za-z0-9._-]{1,128}$/u;

function resolveWithin(parentDir, childName) {
  if (
    typeof childName !== "string" ||
    !SAFE_SESSION_ID.test(childName) ||
    childName === "." ||
    childName === ".."
  ) {
    throw new Error(`Invalid session identifier: ${String(childName)}`);
  }
  const target = path.resolve(parentDir, childName);
  const rel = path.relative(parentDir, target);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Session path escapes temporary root: ${childName}`);
  }
  return target;
}

/**
 * @param {{
 *   repoRoot?: string,
 *   sessionId?: string,
 *   removeAll?: boolean,
 *   removeRootIfEmpty?: boolean,
 *   dryRun?: boolean,
 * }} [options]
 */
export function cleanWorkspaceTmp({
  repoRoot = process.cwd(),
  sessionId = undefined,
  removeAll = false,
  removeRootIfEmpty = true,
  dryRun = false,
} = {}) {
  const tmpRoot = path.join(path.resolve(repoRoot), ".workspace-tmp");
  const sessionTarget =
    !removeAll && sessionId !== undefined
      ? resolveWithin(tmpRoot, sessionId)
      : null;
  const removedPaths = [];
  let rootRemoved = false;

  if (!fs.existsSync(tmpRoot)) {
    return {
      tmpRoot,
      removedPaths,
      rootRemoved: false,
      remainingEntries: [],
    };
  }

  if (removeAll) {
    removedPaths.push(tmpRoot);
    if (!dryRun) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
    return {
      tmpRoot,
      removedPaths,
      rootRemoved: !dryRun,
      remainingEntries: dryRun ? fs.readdirSync(tmpRoot) : [],
    };
  }

  if (sessionTarget !== null) {
    if (fs.existsSync(sessionTarget)) {
      removedPaths.push(sessionTarget);
      if (!dryRun) {
        fs.rmSync(sessionTarget, { recursive: true, force: true });
      }
    }
  }

  const remainingEntries = fs.existsSync(tmpRoot)
    ? fs.readdirSync(tmpRoot)
    : [];
  if (
    removeRootIfEmpty &&
    remainingEntries.length === 0 &&
    fs.existsSync(tmpRoot)
  ) {
    removedPaths.push(tmpRoot);
    if (!dryRun) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
      rootRemoved = true;
    }
  }

  return {
    tmpRoot,
    removedPaths,
    rootRemoved,
    remainingEntries,
  };
}

export function parseCleanArgs(argv) {
  let sessionId;
  let removeAll = false;
  let dryRun = false;
  let repoRoot = process.cwd();
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--session") {
      sessionId = argv[++i];
    } else if (flag === "--all") {
      removeAll = true;
    } else if (flag === "--dry-run") {
      dryRun = true;
    } else if (flag === "--root") {
      repoRoot = argv[++i];
    } else {
      throw new Error(`Unknown argument: ${flag}`);
    }
  }
  return { sessionId, removeAll, dryRun, repoRoot };
}

if (import.meta.main) {
  try {
    const args = parseCleanArgs(process.argv.slice(2));
    const result = cleanWorkspaceTmp(args);
    console.log(JSON.stringify(result));
  } catch (error) {
    console.error(`CLEAN_WORKSPACE_TMP_ERROR: ${error.message}`);
    process.exitCode = 2;
  }
}
