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
import {
  assertContainedPath,
  assertSafeRuntimeId,
  resolveRuntimeRoot,
} from "../workspace-layout.mjs";

export const MAX_STOP_SELF_HEAL_RETRIES = 2;
export const STOP_SELF_HEAL_TIMEOUT_MS = 15_000;
const MIN_STOP_SELF_HEAL_TIMEOUT_MS = 100;

function stateFilePath(realRoot, sessionId) {
  assertSafeRuntimeId("sessionId", sessionId);
  const file = path.join(
    realRoot,
    ".workspace-sessions",
    sessionId,
    "stop-self-heal.json",
  );
  assertContainedPath(realRoot, file);
  return file;
}

function readState(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return { retries: 0, lastHash: null };
  }
}

function writeState(realRoot, file, state) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  assertContainedPath(realRoot, file);
  fs.writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`, "utf8");
}

function clearState(realRoot, file) {
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return;
  assertContainedPath(realRoot, file);
  if (!stat.isSymbolicLink()) fs.unlinkSync(file);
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

  assertSafeRuntimeId("sessionId", sessionId);
  const realRoot = resolveRuntimeRoot(workspaceRoot);
  const rawTimeout = Number(timeoutMs);
  const boundedTimeout = Math.max(
    MIN_STOP_SELF_HEAL_TIMEOUT_MS,
    Math.min(
      Number.isFinite(rawTimeout) && rawTimeout > 0
        ? rawTimeout
        : STOP_SELF_HEAL_TIMEOUT_MS,
      STOP_SELF_HEAL_TIMEOUT_MS,
    ),
  );
  const rawRetries = Number(maxRetries);
  const boundedRetries = Math.max(
    1,
    Math.min(
      Number.isInteger(rawRetries) && rawRetries > 0
        ? rawRetries
        : MAX_STOP_SELF_HEAL_RETRIES,
      MAX_STOP_SELF_HEAL_RETRIES,
    ),
  );
  const file = stateFilePath(realRoot, sessionId);

  if (changedFiles.length === 0) {
    if (cleanTmpOnPass) {
      cleanWorkspaceTmp({ repoRoot: realRoot, sessionId });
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
    clearState(realRoot, file);
    if (cleanTmpOnPass) {
      cleanWorkspaceTmp({ repoRoot: realRoot, sessionId });
    }
    return Object.freeze({
      action: "allow",
      code: "STOP_VERIFIED_PASS",
      retries: state.retries,
      escalate: false,
      message: "Changed-scope fast check passed; Stop allowed.",
    });
  }

  const hash = failureFingerprint(
    result.timedOut ? "STOP_CHECK_TIMEOUT" : result.output,
  );
  const nextRetries = state.retries + 1;

  if (state.lastHash !== null && state.lastHash === hash) {
    clearState(realRoot, file);
    return Object.freeze({
      action: "halt",
      code: "STOP_SAME_FAILURE_HASH_HALT",
      retries: nextRetries,
      failureHash: hash,
      escalate: true,
      message: `Identical failure hash (${hash}) repeated; halting self-heal loop and escalating.`,
    });
  }

  if (nextRetries > boundedRetries) {
    clearState(realRoot, file);
    return Object.freeze({
      action: "halt",
      code: "STOP_RETRY_LIMIT_REACHED",
      retries: nextRetries,
      failureHash: hash,
      escalate: true,
      message: `Self-heal retry cap (${boundedRetries}) reached; halting and escalating.`,
    });
  }

  writeState(realRoot, file, { retries: nextRetries, lastHash: hash });
  return Object.freeze({
    action: "retry",
    code: "STOP_SELF_HEAL_RETRY",
    retries: nextRetries,
    failureHash: hash,
    escalate: false,
    message: `Self-heal attempt ${nextRetries}/${boundedRetries} queued (hash ${hash}).`,
  });
}
