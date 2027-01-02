/**
 * Bounded Stop Self-Healing Loop (`scripts/lib/runtime/agent-hook-runtime/stop-self-heal.mjs`).
 *
 * Enforces D1-A / Phase 2B bounds on Stop-hook verification:
 * - Immediate reentry halt when `stop_hook_active` or `continuationActive` is true
 * - Maximum `<= 2` self-heal retries per session turn
 * - Immediate halt + escalation signal on identical failure hash (2-strike)
 * - Fast changed-scope check bounded to `<= 15s`
 * - Automatic `.workspace-tmp/` cleanup on clean completion
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { cleanWorkspaceTmp } from "../../../ops/clean-workspace-tmp.mjs";
import { failureFingerprint } from "../loop-escalation.mjs";

export const MAX_STOP_SELF_HEAL_RETRIES = 2;
export const STOP_SELF_HEAL_TIMEOUT_MS = 15_000;

const SAFE_SESSION_ID = /^[A-Za-z0-9._-]{1,128}$/u;

function stateFilePath(workspaceRoot, sessionId) {
  const safe = SAFE_SESSION_ID.test(String(sessionId ?? ""))
    ? sessionId
    : "default";
  return path.join(
    path.resolve(workspaceRoot),
    ".workspace-sessions",
    safe,
    "stop-self-heal.json",
  );
}

function readState(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return { retries: 0, lastHash: null };
  }
}

function writeState(file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

function defaultFastCheck(workspaceRoot, timeoutMs) {
  const child = spawnSync(
    process.execPath,
    [
      path.join(
        workspaceRoot,
        "scripts",
        "validation",
        "validate-repository-boundary.mjs",
      ),
    ],
    {
      cwd: workspaceRoot,
      encoding: "utf8",
      timeout: timeoutMs,
    },
  );
  return {
    ok: !child.error && child.status === 0,
    output: `${child.stdout ?? ""}\n${child.stderr ?? ""}`.trim(),
    timedOut: child.error?.code === "ETIMEDOUT",
  };
}

/**
 * @param {{
 *   workspaceRoot?: string,
 *   sessionId?: string,
 *   stopHookActive?: boolean,
 *   continuationActive?: boolean,
 *   changedFiles?: string[],
 *   maxRetries?: number,
 *   timeoutMs?: number,
 *   runFastCheck?: (workspaceRoot: string, timeoutMs: number, changedFiles: string[]) => { ok: boolean, output: string, timedOut: boolean },
 *   cleanTmpOnPass?: boolean,
 * }} [options]
 */
export function evaluateStopSelfHeal({
  workspaceRoot = process.cwd(),
  sessionId = "default",
  stopHookActive = false,
  continuationActive = false,
  changedFiles = [],
  maxRetries = MAX_STOP_SELF_HEAL_RETRIES,
  timeoutMs = STOP_SELF_HEAL_TIMEOUT_MS,
  runFastCheck = defaultFastCheck,
  cleanTmpOnPass = true,
} = {}) {
  if (stopHookActive === true || continuationActive === true) {
    return Object.freeze({
      action: "allow",
      code: "STOP_REENTRY_GUARD",
      retries: 0,
      escalate: false,
      message: "Stop hook reentry detected; allowing termination immediately.",
    });
  }

  const boundedTimeout = Math.min(
    Number(timeoutMs) || STOP_SELF_HEAL_TIMEOUT_MS,
    STOP_SELF_HEAL_TIMEOUT_MS,
  );
  const boundedRetries = Math.min(
    Number(maxRetries) || MAX_STOP_SELF_HEAL_RETRIES,
    MAX_STOP_SELF_HEAL_RETRIES,
  );
  const file = stateFilePath(workspaceRoot, sessionId);

  if (changedFiles.length === 0) {
    if (cleanTmpOnPass && SAFE_SESSION_ID.test(String(sessionId))) {
      cleanWorkspaceTmp({ repoRoot: workspaceRoot, sessionId });
    }
    return Object.freeze({
      action: "allow",
      code: "STOP_NO_CHANGED_FILES",
      retries: 0,
      escalate: false,
      message: "No changed files require Stop verification.",
    });
  }

  const state = readState(file);
  const result = runFastCheck(workspaceRoot, boundedTimeout, changedFiles);

  if (result.ok) {
    if (fs.existsSync(file)) fs.unlinkSync(file);
    if (cleanTmpOnPass && SAFE_SESSION_ID.test(String(sessionId))) {
      cleanWorkspaceTmp({ repoRoot: workspaceRoot, sessionId });
    }
    return Object.freeze({
      action: "allow",
      code: "STOP_VERIFIED_PASS",
      retries: state.retries,
      escalate: false,
      message: "Changed-scope fast check passed on Stop.",
    });
  }

  const hash = failureFingerprint(result.output || "fast-check-failed");
  if (state.lastHash !== null && state.lastHash === hash) {
    return Object.freeze({
      action: "halt",
      code: "STOP_SAME_FAILURE_HASH_HALT",
      retries: state.retries,
      failureHash: hash,
      escalate: true,
      message:
        "Identical Stop failure fingerprint repeated; halting self-heal loop and escalating.",
    });
  }

  const nextRetries = state.retries + 1;
  writeState(file, { retries: nextRetries, lastHash: hash });

  if (nextRetries > boundedRetries) {
    return Object.freeze({
      action: "halt",
      code: "STOP_RETRY_LIMIT_REACHED",
      retries: nextRetries,
      failureHash: hash,
      escalate: true,
      message: `Bounded Stop retry limit (${boundedRetries}) reached; halting self-heal loop.`,
    });
  }

  return Object.freeze({
    action: "retry",
    code: "STOP_SELF_HEAL_RETRY",
    retries: nextRetries,
    failureHash: hash,
    escalate: false,
    message: `Stop fast check failed (attempt ${nextRetries}/${boundedRetries}); repair and re-verify.`,
  });
}
