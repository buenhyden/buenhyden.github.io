/**
 * 3-Runtime-Folder Crash Recovery & Merge-Queue Lock (`scripts/lib/runtime/session-recovery.mjs`).
 *
 * Implements Deep Item #20 (dead-PID lock reclamation, corrupt JSON quarantine,
 * orphan `.workspace-tmp/` cleanup on SessionStart) and Deep Item #16
 * (`merge-queue.lock` serialization lock under canonical `.workspace-sessions/locks/`).
 *
 * Matches the lock and checkpoint formats produced by `request-brief-store.mjs`
 * (`<resource>.lock` with `heartbeat_at` + `ttl_sec`, `checkpoint.json`) as well
 * as `*.lock.json` (`expires_at`) and `state.json`.
 */
import fs from "node:fs";
import path from "node:path";
import { cleanWorkspaceTmp } from "../../ops/clean-workspace-tmp.mjs";
import {
  acquireSessionLock,
  releaseSessionLock,
} from "./request-brief-store.mjs";
import {
  assertContainedPath,
  assertSafeRuntimeId,
  resolveRuntimeRoot,
} from "./workspace-layout.mjs";

const LOCK_FILE_PATTERN = /\.(?:lock|lock\.json)$/u;
const SESSION_JSON_FILES = Object.freeze(["checkpoint.json", "state.json"]);

export function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error?.code === "EPERM";
  }
}

function resolveLockExpiryMs(parsed) {
  if (typeof parsed?.expires_at === "string") {
    const parsedExpiry = Date.parse(parsed.expires_at);
    if (Number.isFinite(parsedExpiry)) return parsedExpiry;
  }
  const heartbeat = Date.parse(
    parsed?.heartbeat_at ?? parsed?.acquired_at ?? "",
  );
  const ttlSec = Number(parsed?.ttl_sec);
  if (Number.isFinite(heartbeat) && Number.isFinite(ttlSec) && ttlSec > 0) {
    return heartbeat + ttlSec * 1000;
  }
  return Number.NaN;
}

/**
 * Reclaims stale/dead-PID locks, quarantines unreadable JSON checkpoints, and
 * removes orphan `.workspace-tmp/<session-id>/` subtrees whose owning session
 * holds no live lock.
 */
export function recoverWorkspaceRuntime({
  repoRoot = process.cwd(),
  nowMs = Date.now(),
  pidAlive = isProcessAlive,
  dryRun = false,
} = {}) {
  const realRoot = resolveRuntimeRoot(repoRoot);
  const sessionsRoot = path.join(realRoot, ".workspace-sessions");
  const locksDir = path.join(sessionsRoot, "locks");
  const tmpRoot = path.join(realRoot, ".workspace-tmp");

  const reclaimedLocks = [];
  const quarantinedFiles = [];
  const reclaimedTmpSessions = [];
  const activeSessionIds = new Set();

  if (fs.existsSync(locksDir)) {
    for (const entry of fs.readdirSync(locksDir, { withFileTypes: true })) {
      if (!entry.isFile() || !LOCK_FILE_PATTERN.test(entry.name)) continue;
      const lockPath = path.join(locksDir, entry.name);
      assertContainedPath(realRoot, lockPath);
      let stale = false;
      let reason = "";
      try {
        const parsed = JSON.parse(fs.readFileSync(lockPath, "utf8"));
        const expiresAt = resolveLockExpiryMs(parsed);
        const pid = Number(parsed?.pid);
        if (!Number.isFinite(expiresAt) || expiresAt <= nowMs) {
          stale = true;
          reason = "ttl-expired";
        } else if (Number.isInteger(pid) && pid > 0 && !pidAlive(pid)) {
          stale = true;
          reason = "dead-pid";
        } else if (typeof parsed?.session_id === "string") {
          activeSessionIds.add(parsed.session_id);
        }
      } catch {
        stale = true;
        reason = "corrupt-json";
      }
      if (stale) {
        reclaimedLocks.push({ file: lockPath, reason });
        if (!dryRun) {
          fs.rmSync(lockPath, { force: true });
        }
      }
    }
  }

  if (fs.existsSync(sessionsRoot)) {
    for (const entry of fs.readdirSync(sessionsRoot, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === "locks") continue;
      for (const fileName of SESSION_JSON_FILES) {
        const stateFile = path.join(sessionsRoot, entry.name, fileName);
        if (!fs.existsSync(stateFile)) continue;
        assertContainedPath(realRoot, stateFile);
        try {
          JSON.parse(fs.readFileSync(stateFile, "utf8"));
        } catch {
          const quarantinePath = `${stateFile}.corrupt.${nowMs}`;
          quarantinedFiles.push({ file: stateFile, quarantinePath });
          if (!dryRun) {
            fs.renameSync(stateFile, quarantinePath);
          }
        }
      }
    }
  }

  if (fs.existsSync(tmpRoot)) {
    for (const entry of fs.readdirSync(tmpRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (activeSessionIds.has(entry.name)) continue;
      try {
        assertSafeRuntimeId("sessionId", entry.name);
      } catch {
        continue;
      }
      reclaimedTmpSessions.push(entry.name);
      if (!dryRun) {
        cleanWorkspaceTmp({ repoRoot: realRoot, sessionId: entry.name });
      }
    }
  }

  return Object.freeze({
    reclaimedLocks,
    quarantinedFiles,
    reclaimedTmpSessions,
    activeSessionIds: [...activeSessionIds],
  });
}

export function acquireMergeQueueLock({
  repoRoot = process.cwd(),
  sessionId,
  ttlSec = 300,
  nowMs = Date.now(),
}) {
  return acquireSessionLock({
    repoRoot,
    resource: "merge-queue",
    sessionId,
    ttlSec,
    nowMs,
  });
}

export function releaseMergeQueueLock({ repoRoot = process.cwd(), sessionId }) {
  return releaseSessionLock({
    repoRoot,
    resource: "merge-queue",
    sessionId,
  });
}
