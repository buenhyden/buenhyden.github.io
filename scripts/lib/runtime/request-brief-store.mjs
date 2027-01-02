/**
 * Session-scoped Request Brief, Session RBAC, Lock, Checkpoint, and Compaction
 * helpers (`scripts/lib/runtime/request-brief-store.mjs`).
 *
 * Implements the 6 session pillars under `.workspace-sessions/<session-id>/`:
 * 1. Physical separation of runtime session state from tracked workspace files
 * 2. Session-role RBAC (explorer/evaluator/auditor vs implementer vs curator)
 * 3. CWD & worktree path boundary validation
 * 4. Structured 80% context compaction summary (no blind truncation)
 * 5. Heartbeat/TTL resource lock with stale-lock eviction
 * 6. Disk checkpoint save/resume + per-request `RB-YYYYMMDD-SEQ.md` briefs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_HARNESS_BUDGET } from "./harness-budget.mjs";

const SAFE_ID = /^[A-Za-z0-9._-]{1,128}$/u;
const RISK_TIERS = new Set(["Tier 0", "Tier 1", "Tier 2", "Tier 3"]);
const BRIEF_STATUSES = new Set([
  "clarifying",
  "approved",
  "in_progress",
  "verifying",
  "completed",
  "rolled_back",
]);

export const SESSION_RBAC = Object.freeze({
  explorer: Object.freeze({
    readWorkspace: true,
    writeWorktree: false,
    writeHandoffs: false,
    writeSharedMemory: false,
  }),
  evaluator: Object.freeze({
    readWorkspace: true,
    writeWorktree: false,
    writeHandoffs: false,
    writeSharedMemory: false,
  }),
  auditor: Object.freeze({
    readWorkspace: true,
    writeWorktree: false,
    writeHandoffs: false,
    writeSharedMemory: false,
  }),
  implementer: Object.freeze({
    readWorkspace: true,
    writeWorktree: true,
    writeHandoffs: true,
    writeSharedMemory: false,
  }),
  curator: Object.freeze({
    readWorkspace: true,
    writeWorktree: true,
    writeHandoffs: true,
    writeSharedMemory: true,
  }),
});

export function checkSessionPermission(roleType, permission) {
  const policy = SESSION_RBAC[roleType];
  if (!policy) return false;
  return policy[permission] === true;
}

function assertSafeId(label, value) {
  if (
    typeof value !== "string" ||
    !SAFE_ID.test(value) ||
    value === "." ||
    value === ".."
  ) {
    throw new Error(`Invalid ${label}: ${String(value)}`);
  }
}

export function sessionRoot(repoRoot, sessionId) {
  assertSafeId("sessionId", sessionId);
  return path.join(path.resolve(repoRoot), ".workspace-sessions", sessionId);
}

export function nextBriefSequence(repoRoot, sessionId, dateStamp) {
  const briefsDir = path.join(sessionRoot(repoRoot, sessionId), "briefs");
  if (!fs.existsSync(briefsDir)) return 1;
  const prefix = `RB-${dateStamp}-`;
  let maxSeq = 0;
  for (const name of fs.readdirSync(briefsDir)) {
    if (!name.startsWith(prefix) || !name.endsWith(".md")) continue;
    const num = Number.parseInt(name.slice(prefix.length, -3), 10);
    if (Number.isInteger(num) && num > maxSeq) maxSeq = num;
  }
  return maxSeq + 1;
}

/**
 * @param {{
 *   repoRoot?: string,
 *   sessionId: string,
 *   provider?: string,
 *   worktreePath?: string,
 *   riskTier?: string,
 *   status?: string,
 *   budget?: Record<string, number>,
 *   goal: string,
 *   nonGoals?: string[],
 *   contextLinks?: string[],
 *   clarificationQa?: string[],
 *   allowedPaths?: string[],
 *   forbiddenPaths?: string[],
 *   deliverables?: string[],
 *   doneCriteria?: string[],
 *   codificationCandidate?: string,
 *   now?: Date,
 * }} options
 */
export function writeRequestBrief({
  repoRoot = process.cwd(),
  sessionId,
  provider = "antigravity",
  worktreePath = ".",
  riskTier = "Tier 1",
  status = "approved",
  budget = DEFAULT_HARNESS_BUDGET,
  goal,
  nonGoals = [],
  contextLinks = [],
  clarificationQa = [],
  allowedPaths = [],
  forbiddenPaths = [],
  deliverables = [],
  doneCriteria = [],
  codificationCandidate = "none",
  now = new Date(),
}) {
  assertSafeId("sessionId", sessionId);
  if (!RISK_TIERS.has(riskTier)) {
    throw new Error(`Unsupported riskTier: ${riskTier}`);
  }
  if (!BRIEF_STATUSES.has(status)) {
    throw new Error(`Unsupported brief status: ${status}`);
  }
  if (typeof goal !== "string" || goal.trim() === "") {
    throw new Error("Request brief requires a non-empty goal.");
  }

  const dateStamp = now.toISOString().slice(0, 10).replaceAll("-", "");
  const seq = nextBriefSequence(repoRoot, sessionId, dateStamp);
  const briefId = `RB-${dateStamp}-${String(seq).padStart(3, "0")}`;
  const briefsDir = path.join(sessionRoot(repoRoot, sessionId), "briefs");
  fs.mkdirSync(briefsDir, { recursive: true });
  const filePath = path.join(briefsDir, `${briefId}.md`);
  const mergedBudget = { ...DEFAULT_HARNESS_BUDGET, ...budget };

  const bullets = (items) =>
    items.length > 0 ? items.map((item) => `- ${item}`).join("\n") : "- none";

  const content = [
    "---",
    `brief_id: "${briefId}"`,
    `session_id: "${sessionId}"`,
    `request_sequence_in_session: ${seq}`,
    `provider: "${provider}"`,
    `native_stack: { language: "TypeScript / Node 26 ESM", framework: "Next.js 16 Static Export", runner: "npm run verify:fast" }`,
    `worktree_path: "${String(worktreePath).replaceAll("\\", "/")}"`,
    `risk_tier: "${riskTier}"`,
    `status: "${status}"`,
    `budget: { max_steps: ${mergedBudget.max_steps}, max_wall_time_sec: ${mergedBudget.max_wall_time_sec}, max_tokens: ${mergedBudget.max_tokens}, max_cost_usd: ${mergedBudget.max_cost_usd} }`,
    "---",
    "",
    `# Request Brief ${briefId}`,
    "",
    "## 1. Goal & Non-Goals",
    `- Goal: ${goal.trim()}`,
    ...nonGoals.map((item) => `- Non-Goal: ${item}`),
    "",
    "## 2. Context & Evidence Links",
    bullets(contextLinks),
    "",
    "## 3. Clarification Q&A & Confirmed Features",
    bullets(clarificationQa),
    "",
    "## 4. Scope & Constraints",
    `- Allowed Paths: ${allowedPaths.length > 0 ? allowedPaths.join(", ") : "scoped worktree"}`,
    `- Forbidden Paths: ${forbiddenPaths.length > 0 ? forbiddenPaths.join(", ") : "secrets, protected branches, retired agent surfaces"}`,
    "",
    "## 5. Deliverables",
    bullets(deliverables),
    "",
    "## 6. Done Criteria & Acceptance Criteria",
    bullets(doneCriteria),
    "",
    "## 7. Continuous Harness Codification Review",
    `- Candidate: ${codificationCandidate}`,
    "",
  ].join("\n");

  fs.writeFileSync(filePath, content, "utf8");
  return { briefId, sequence: seq, filePath };
}

export function acquireSessionLock({
  repoRoot = process.cwd(),
  resource,
  sessionId,
  provider = "antigravity",
  ttlSec = 300,
  nowMs = Date.now(),
}) {
  assertSafeId("resource", resource);
  assertSafeId("sessionId", sessionId);
  const locksDir = path.join(
    path.resolve(repoRoot),
    ".workspace-sessions",
    "locks",
  );
  fs.mkdirSync(locksDir, { recursive: true });
  const lockFile = path.join(locksDir, `${resource}.lock`);

  const payload = {
    resource,
    session_id: sessionId,
    provider,
    host: os.hostname(),
    pid: process.pid,
    heartbeat_ts: new Date(nowMs).toISOString(),
    ttl_sec: ttlSec,
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      fs.writeFileSync(lockFile, `${JSON.stringify(payload, null, 2)}\n`, {
        flag: "wx",
      });
      return { acquired: true, lockFile, lock: payload };
    } catch (error) {
      if (error?.code !== "EEXIST") throw error;
      try {
        const existing = JSON.parse(fs.readFileSync(lockFile, "utf8"));
        const heartbeatMs = Date.parse(existing.heartbeat_ts ?? "");
        const existingTtlMs = Number(existing.ttl_sec ?? ttlSec) * 1000;
        const stale =
          !Number.isFinite(heartbeatMs) || nowMs - heartbeatMs > existingTtlMs;
        if (stale) {
          fs.unlinkSync(lockFile);
          continue;
        }
        return { acquired: false, lockFile, holder: existing };
      } catch {
        return { acquired: false, lockFile, holder: null };
      }
    }
  }
  return { acquired: false, lockFile, holder: null };
}

export function releaseSessionLock({
  repoRoot = process.cwd(),
  resource,
  sessionId,
}) {
  assertSafeId("resource", resource);
  assertSafeId("sessionId", sessionId);
  const lockFile = path.join(
    path.resolve(repoRoot),
    ".workspace-sessions",
    "locks",
    `${resource}.lock`,
  );
  if (!fs.existsSync(lockFile)) return false;
  try {
    const existing = JSON.parse(fs.readFileSync(lockFile, "utf8"));
    if (existing.session_id !== sessionId) return false;
    fs.unlinkSync(lockFile);
    return true;
  } catch {
    return false;
  }
}

export function saveSessionCheckpoint({
  repoRoot = process.cwd(),
  sessionId,
  checkpoint,
}) {
  const dir = sessionRoot(repoRoot, sessionId);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "checkpoint.json");
  const record = {
    schema_version: "1.0.0",
    saved_at: new Date().toISOString(),
    session_id: sessionId,
    ...checkpoint,
  };
  fs.writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  return { file, record };
}

export function loadSessionCheckpoint({ repoRoot = process.cwd(), sessionId }) {
  const file = path.join(sessionRoot(repoRoot, sessionId), "checkpoint.json");
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

/**
 * Structured context compaction payload triggered when context utilization
 * reaches >= 80%, preserving constraints, decisions, open bugs, and brief ID.
 *
 * @param {{
 *   contextUtilization?: number,
 *   threshold?: number,
 *   activeBriefId?: string | null,
 *   initialConstraints?: string[],
 *   confirmedDecisions?: string[],
 *   openBugs?: string[],
 *   nextStep?: string,
 * }} options
 */
export function buildCompactionSummary({
  contextUtilization = 0,
  threshold = 0.8,
  activeBriefId = null,
  initialConstraints = [],
  confirmedDecisions = [],
  openBugs = [],
  nextStep = "",
}) {
  return Object.freeze({
    shouldCompact: contextUtilization >= threshold,
    threshold,
    contextUtilization,
    active_brief_id: activeBriefId,
    initial_constraints: [...initialConstraints],
    confirmed_decisions: [...confirmedDecisions],
    open_bugs: [...openBugs],
    next_step: nextStep,
  });
}
