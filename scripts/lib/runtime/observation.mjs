// Harness observations (W10-OBSERVE, D12). A check, worker run or review
// carry appends one record to the local spool, where the daily session analysis
// reads it. Recording is best effort: a failure here never fails the caller.
// Records hold names, outcomes and timings only, never prompt text, arguments
// or credentials.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { OBSERVATION_DIR, spoolRoot, redact } from "./session-capture.mjs";
import { readIdentity } from "./workspace-identity.mjs";
import { workspaceLayout } from "./workspace-layout.mjs";
import {
  indexSessionRecord,
  observationFiles,
  runtimePath,
  runtimeValue,
  readSpoolFile,
  readSessionRuntime,
  SESSION_LIMITS,
  sessionStorageBytes,
  withSessionTransaction,
} from "./session-store.mjs";

export { OBSERVATION_DIR };
export const OBSERVATION_EDITION = "observation-1";
// ponytail: keep failing leaves and the slowest few; raise when analysis needs more.
export const MAX_LEAVES = 20;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const OUTCOMES = new Set([
  "pass",
  "fail",
  "cancelled",
  "skipped",
  "incomplete",
]);

const session = (env) =>
  env.CLAUDE_CODE_SESSION_ID
    ? `claude:${env.CLAUDE_CODE_SESSION_ID}`
    : env.CODEX_THREAD_ID
      ? `codex:${env.CODEX_THREAD_ID}`
      : null;

/**
 * The CI run facts an observation keeps: identifiers, classes, reasons and
 * timings only. Strings are redacted and capped; free text never enters.
 */
export function boundedCi(ci) {
  // Only strings, finite numbers and known enums pass; anything else is null.
  const text = (value, max = 256) =>
    typeof value === "string" ? redact(value).text.slice(0, max) : null;
  const num = (value) => (Number.isFinite(value) ? value : null);
  const oneOf = (value, allowed) => (allowed.includes(value) ? value : null);
  const reasons = (object) =>
    Object.fromEntries(
      Object.entries(object && typeof object === "object" ? object : {})
        .slice(0, 16)
        .map(([key, value]) => [text(key, 64), text(value)]),
    );
  const selection =
    ci.selection && typeof ci.selection === "object" ? ci.selection : {};
  return {
    run_id: num(ci.run_id),
    run_attempt: num(ci.run_attempt),
    event: text(ci.event, 64),
    candidate_sha: text(ci.candidate_sha, 40),
    base_sha: text(ci.base_sha, 40),
    base_source: oneOf(ci.base_source, ["typed-plan", "run-payload"]),
    tool_sha: text(ci.tool_sha, 40),
    wall_ms: num(ci.wall_ms),
    runner_ms: num(ci.runner_ms),
    last_check_job: text(ci.last_check_job, 128),
    queue_reason: text(ci.queue_reason),
    earlier_attempt_jobs: num(ci.earlier_attempt_jobs),
    selection: {
      mode: oneOf(selection.mode, ["typed", "legacy"]) ?? "unknown",
      reason: text(selection.reason, 128),
      version: text(selection.version, 16),
      selected_checks: (Array.isArray(selection.selected_checks)
        ? selection.selected_checks
        : []
      )
        .slice(0, 16)
        .map((id) => text(id, 64)),
      reason_by_check: reasons(selection.reason_by_check),
      unselected: reasons(selection.unselected),
    },
    jobs: (Array.isArray(ci.jobs) ? ci.jobs : []).slice(0, 32).map((job) => ({
      name: text(job?.name, 128),
      outcome: OUTCOMES.has(job?.outcome) ? job.outcome : "incomplete",
      assigned: job?.assigned === true,
      runner_class: text(job?.runner_class, 64),
      created_to_started_ms: num(job?.created_to_started_ms),
      queue_ms: null,
      duration_ms: num(job?.duration_ms),
      phases_ms:
        job?.phases_ms && typeof job.phases_ms === "object"
          ? Object.fromEntries(
              ["setup", "checkout", "install", "check", "post"].map((key) => [
                key,
                num(job.phases_ms[key]),
              ]),
            )
          : null,
      cache: oneOf(job?.cache, ["hit", "miss", "mixed", "unknown"]),
    })),
  };
}

/** Failing leaves first, then the slowest, capped so labels stay few. */
export function boundedLeaves(leaves) {
  const failing = leaves.filter((leaf) => leaf.outcome !== "pass");
  const passing = leaves
    .filter((leaf) => leaf.outcome === "pass")
    .sort((a, b) => (b.duration_ms ?? -1) - (a.duration_ms ?? -1));
  return [...failing, ...passing].slice(0, MAX_LEAVES);
}

/**
 * Append one observation. Returns the record, or null when recording is off
 * (`HARNESS_OBSERVE=0`, or a hosted CI run) or failed.
 */
export function recordObservation(
  workspaceRoot,
  {
    kind,
    check,
    outcome,
    cause = null,
    startedAt,
    candidate = null,
    environment,
    surface = null,
    leaves = [],
    // A run observed after it finished (a CI run) passes its own duration and
    // its classified run facts; a local check measures itself.
    durationMs = null,
    ci = null,
  },
  { env = process.env, now = new Date(), onError = () => {} } = {},
) {
  if (env.HARNESS_OBSERVE === "0" || env.GITHUB_ACTIONS === "true") return null;
  try {
    if (!OUTCOMES.has(outcome)) throw new Error(`Unknown outcome ${outcome}`);
    const occurred = new Date(startedAt);
    const record = {
      schema_version: 1,
      edition: OBSERVATION_EDITION,
      observation_id: randomUUID(),
      kind,
      check,
      outcome,
      cause,
      occurred_at: occurred.toISOString(),
      observed_at: now.toISOString(),
      // A CI run observed later never takes the observation delay as its duration.
      duration_ms: Number.isFinite(durationMs)
        ? Math.max(0, durationMs)
        : ci
          ? null
          : Math.max(0, now - occurred),
      environment,
      surface,
      candidate,
      task: env.HARNESS_TASK ?? null,
      forecast: /^SPEC-\d{4}-PLAN-\d{4}-FC-\d+$/u.test(
        env.HARNESS_FORECAST ?? "",
      )
        ? env.HARNESS_FORECAST
        : null,
      session: session(env),
      // A new generation (after a reset or restore) starts with no samples.
      generation: readIdentity(workspaceLayout(workspaceRoot).identity)
        .generation,
      runtime: { node: process.version, platform: os.platform() },
      leaves: boundedLeaves(leaves),
      ...(ci ? { ci: boundedCi(ci) } : {}),
    };
    const root = spoolRoot(workspaceRoot);
    return withSessionTransaction(root, (db) => {
      for (const key of [
        "kind",
        "check",
        "cause",
        "environment",
        "surface",
        "task",
        "session",
      ])
        if (typeof record[key] === "string")
          record[key] = redact(record[key]).text.slice(0, 1024);
      record.leaves = record.leaves.map((leaf) => ({
        ...leaf,
        name: redact(String(leaf.name)).text.slice(0, 128),
      }));
      const indexed = indexSessionRecord(db, record);
      if (
        Date.parse(indexed.occurred_at) < runtimeValue(db, "purge_before", 0) ||
        Date.parse(indexed.occurred_at) + 90 * 86400000 <= now.getTime()
      )
        throw Error("Observation source expired or purged.");
      const dir = runtimePath(root, OBSERVATION_DIR);
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const day = new Date(now.getTime() + KST_OFFSET_MS)
        .toISOString()
        .slice(0, 10);
      const file = runtimePath(
        root,
        path.join(OBSERVATION_DIR, `${day}.jsonl`),
      );
      if (
        sessionStorageBytes(root) +
          Buffer.byteLength(JSON.stringify(indexed)) +
          1 >
        SESSION_LIMITS.bytes
      )
        throw Error("Observation quota exceeded.");
      const fd = fs.openSync(file, "a+", 0o600);
      try {
        const size = fs.fstatSync(fd).size,
          last = Buffer.alloc(1);
        if (size) fs.readSync(fd, last, 0, 1, size - 1);
        fs.writeSync(
          fd,
          `${size && last[0] !== 10 ? "\n" : ""}${JSON.stringify(indexed)}\n`,
        );
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      return indexed;
    });
  } catch (error) {
    try {
      onError(error);
    } catch {
      // A reporting failure is still never the caller's failure.
    }
    return null;
  }
}

/**
 * Observations in a spool recorded in [from, to). A window takes a record by
 * when it was recorded, as session events by capture time, so a check that
 * ends after its start day closed still lands in a window.
 */
export function readObservations(spool, from, to) {
  const files = observationFiles(spool);
  if (!files.length) return [];
  const floor = readSessionRuntime(spool).purge_before ?? 0;
  // Only the current generation counts: samples from before a reset or restore
  // are never folded into the new one. Records written before generations were
  // stamped belong to generation 1.
  let generation;
  try {
    generation = readIdentity(workspaceLayout(spool).identity).generation;
  } catch {
    return [];
  }
  return files
    .flatMap((file) => readSpoolFile(file))
    .filter((record) => {
      const at = Date.parse(record?.observed_at);
      return (
        (record?.generation ?? 1) === generation &&
        at >= from &&
        at < to &&
        (!floor || Date.parse(record?.occurred_at) >= floor)
      );
    });
}
