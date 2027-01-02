#!/usr/bin/env node
/**
 * Ephemeral `.workspace-tmp/` cleanup utility (`scripts/ops/clean-workspace-tmp.mjs`).
 *
 * Removes a session's temporary subtree (`.workspace-tmp/<session-id>/`) or the
 * entire `.workspace-tmp/` folder on Stop / task completion so zero ephemeral
 * files or empty temp folders remain after a run. Enforces symlink/junction
 * rejection and atomic `rmdirSync` root removal to prevent concurrent sibling
 * deletion under multi-agent runs.
 */
import fs from "node:fs";
import path from "node:path";
import {
  assertSafeRuntimeId,
  resolveRuntimeRoot,
} from "../lib/runtime/workspace-layout.mjs";

function assertRealTmpRoot(realRepo, tmpRoot) {
  const rootStat = fs.lstatSync(tmpRoot, { throwIfNoEntry: false });
  if (!rootStat) return null;
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new Error(
      `Refusing to clean non-directory or symbolic link tmpRoot: ${tmpRoot}`,
    );
  }
  const realTmp = fs.realpathSync(tmpRoot);
  if (path.relative(realRepo, realTmp) !== ".workspace-tmp") {
    throw new Error(`Temporary root escapes repository root: ${tmpRoot}`);
  }
  return rootStat;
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
  const realRepo = resolveRuntimeRoot(repoRoot);
  const tmpRoot = path.join(realRepo, ".workspace-tmp");
  let sessionTarget = null;
  if (!removeAll && sessionId !== undefined) {
    assertSafeRuntimeId("session identifier", sessionId);
    sessionTarget = path.resolve(tmpRoot, sessionId);
    const rel = path.relative(tmpRoot, sessionTarget);
    if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
      throw new Error(`Session path escapes temporary root: ${sessionId}`);
    }
  }

  const removedPaths = [];
  let rootRemoved = false;
  const rootStat = assertRealTmpRoot(realRepo, tmpRoot);
  if (!rootStat) {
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
    const targetStat = fs.lstatSync(sessionTarget, { throwIfNoEntry: false });
    if (targetStat) {
      removedPaths.push(sessionTarget);
      if (!dryRun) {
        if (targetStat.isSymbolicLink()) {
          // Never traverse a symlink or NTFS junction inside `.workspace-tmp/`.
          fs.unlinkSync(sessionTarget);
        } else {
          const realTarget = fs.realpathSync(sessionTarget);
          const relTarget = path.relative(tmpRoot, realTarget);
          if (
            !relTarget ||
            relTarget.startsWith("..") ||
            path.isAbsolute(relTarget)
          ) {
            throw new Error(
              `Session target realpath escapes temporary root: ${sessionId}`,
            );
          }
          fs.rmSync(sessionTarget, { recursive: true, force: true });
        }
      }
    }
  }

  const entriesNow = fs.existsSync(tmpRoot) ? fs.readdirSync(tmpRoot) : [];
  const remainingEntries =
    dryRun && sessionId !== undefined
      ? entriesNow.filter((entry) => entry !== sessionId)
      : entriesNow;

  if (removeRootIfEmpty && remainingEntries.length === 0) {
    if (dryRun) {
      removedPaths.push(tmpRoot);
    } else {
      try {
        // Atomic rmdirSync prevents deleting sibling session directories created concurrently.
        fs.rmdirSync(tmpRoot);
        removedPaths.push(tmpRoot);
        rootRemoved = true;
      } catch (error) {
        if (error?.code !== "ENOTEMPTY" && error?.code !== "ENOENT") {
          throw error;
        }
      }
    }
  }

  return {
    tmpRoot,
    removedPaths,
    rootRemoved,
    remainingEntries: fs.existsSync(tmpRoot)
      ? dryRun
        ? remainingEntries
        : fs.readdirSync(tmpRoot)
      : [],
  };
}

function requireFlagValue(argv, index, flag) {
  const value = argv[index + 1];
  if (
    typeof value !== "string" ||
    value.trim() === "" ||
    value.startsWith("-")
  ) {
    throw new Error(`Missing or invalid value for ${flag}.`);
  }
  return value;
}

export function parseCleanArgs(argv) {
  let sessionId;
  let removeAll = false;
  let dryRun = false;
  let repoRoot = process.cwd();
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--session") {
      sessionId = requireFlagValue(argv, i, flag);
      i += 1;
    } else if (flag === "--all") {
      removeAll = true;
    } else if (flag === "--dry-run") {
      dryRun = true;
    } else if (flag === "--root") {
      repoRoot = requireFlagValue(argv, i, flag);
      i += 1;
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
