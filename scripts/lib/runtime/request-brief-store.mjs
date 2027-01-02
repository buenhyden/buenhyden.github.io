/**
 * Session-scoped Request Brief, Session RBAC, Lock, Checkpoint, and Compaction
 * helpers (`scripts/lib/runtime/request-brief-store.mjs`).
 *
 * Implements the 6 session pillars under `.workspace-sessions/<session-id>/`:
 * 1. Physical separation of runtime session state from tracked workspace files
 * 2. Session-role RBAC (explorer/evaluator/auditor vs implementer vs curator)
 * 3. CWD & worktree path boundary validation
 * 4. Structured 80% context compaction summary (no blind truncation)
 * 5. Heartbeat/TTL resource lock with atomic rename-aside stale-lock eviction
 * 6. Disk checkpoint save/resume + per-request `RB-YYYYMMDD-SEQ.md` briefs
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_HARNESS_BUDGET } from "./harness-budget.mjs";
import {
  assertContainedPath,
  assertSafeRuntimeId,
  resolveRuntimeRoot,
} from "./workspace-layout.mjs";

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
  if (!Object.hasOwn(SESSION_RBAC, roleType)) return false;
  const policy = SESSION_RBAC[roleType];
  return Object.hasOwn(policy, permission) && policy[permission] === true;
}

export function sessionRoot(repoRoot, sessionId) {
  assertSafeRuntimeId("sessionId", sessionId);
  const realRepo = resolveRuntimeRoot(repoRoot);
  const dir = path.join(realRepo, ".workspace-sessions", sessionId);
  assertContainedPath(realRepo, dir);
  return dir;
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

function yamlQuote(value) {
  return JSON.stringify(String(value ?? "").replace(/[\r\n]+/gu, " "));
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
  assertSafeRuntimeId("sessionId", sessionId);
  if (!RISK_TIERS.has(riskTier)) {
    throw new Error(`Unsupported riskTier: ${riskTier}`);
  }
  if (!BRIEF_STATUSES.has(status)) {
    throw new Error(`Unsupported brief status: ${status}`);
  }
  if (typeof goal !== "string" || goal.trim() === "") {
    throw new Error("Request brief requires a non-empty goal.");
  }

  const realRepo = resolveRuntimeRoot(repoRoot);
  const dateStamp = now.toISOString().slice(0, 10).replaceAll("-", "");
  const seq = nextBriefSequence(realRepo, sessionId, dateStamp);
  const briefId = `RB-${dateStamp}-${String(seq).padStart(3, "0")}`;
  const briefsDir = path.join(sessionRoot(realRepo, sessionId), "briefs");
  fs.mkdirSync(briefsDir, { recursive: true });
  const filePath = path.join(briefsDir, `${briefId}.md`);
  assertContainedPath(realRepo, filePath);
  const mergedBudget = { ...DEFAULT_HARNESS_BUDGET, ...budget };

  const bullets = (items) =>
    items.length > 0 ? items.map((item) => `- ${item}`).join("\n") : "- none";

  const content = [
    "---",
    `brief_id: ${yamlQuote(briefId)}`,
    `session_id: ${yamlQuote(sessionId)}`,
    `request_sequence_in_session: ${seq}`,
    `provider: ${yamlQuote(provider)}`,
    `native_stack: { language: "TypeScript / Node 26 ESM", framework: "Next.js 16 Static Export", runner: "npm run verify:fast" }`,
    `worktree_path: ${yamlQuote(String(worktreePath).replaceAll("\\", "/"))}`,
    `risk_tier: ${yamlQuote(riskTier)}`,
    `status: ${yamlQuote(status)}`,
    `budget: { max_steps: ${mergedBudget.max_steps}, max_wall_time_sec: ${mergedBudget.max_wall_time_sec}, max_tokens: ${mergedBudget.max_tokens}, max_cost_usd: ${mergedBudget.max_cost_usd} }`,
    "---",
    "",
    `# Request Brief ${briefId}`,
    "",
    "## 1. Goal & Non-Goals",
    `- Goal: ${goal.trim()}`,
    "- Non-Goals:",
    bullets(nonGoals),
    "",
    "## 2. Context Links",
    bullets(contextLinks),
    "",
    "## 3. Clarification Q&A & Confirmed Features",
    bullets(clarificationQa),
    "",
    "## 4. Scope Boundaries (Allowed / Forbidden Paths)",
    "- Allowed:",
    bullets(allowedPaths),
    "- Forbidden:",
    bullets(forbiddenPaths),
    "",
    "## 5. Deliverables & Done Criteria",
    "- Deliverables:",
    bullets(deliverables),
    "- Done Criteria:",
    bullets(doneCriteria),
    "",
    "## 6. Verification & Rollback Plan",
    "- Verify via `npm run verify:fast` and targeted tests; rollback by reverting the isolated worktree branch.",
    "",
    "## 7. Continuous Harness Codification Review",
    `- Candidate: ${codificationCandidate}`,
    "",
  ].join("\n");

  fs.writeFileSync(filePath, content, "utf8");
  return { briefId, sequence: seq, filePath };
}

function isLockStale(lockFile, defaultTtlSec, nowMs) {
  let existing = null;
  let corrupt = false;
  try {
    existing = JSON.parse(fs.readFileSync(lockFile, "utf8"));
  } catch {
    corrupt = true;
  }
  if (!corrupt && existing && typeof existing === "object") {
    const heartbeatMs = Date.parse(existing.heartbeat_at ?? "");
    const ttlNumber = Number(existing.ttl_sec);
    const effectiveTtlMs =
      (Number.isFinite(ttlNumber) && ttlNumber > 0
        ? ttlNumber
        : defaultTtlSec) * 1000;
    if (Number.isFinite(heartbeatMs)) {
      return {
        stale: nowMs - heartbeatMs > effectiveTtlMs,
        holder: existing,
      };
    }
  }
  const stat = fs.lstatSync(lockFile, { throwIfNoEntry: false });
  const mtimeMs = stat ? stat.mtimeMs : 0;
  return {
    stale: nowMs - mtimeMs > defaultTtlSec * 1000,
    holder: existing,
  };
}

export function acquireSessionLock({
  repoRoot = process.cwd(),
  resource,
  sessionId,
  ttlSec = 300,
  nowMs = Date.now(),
}) {
  assertSafeRuntimeId("resource", resource);
  assertSafeRuntimeId("sessionId", sessionId);
  const realRepo = resolveRuntimeRoot(repoRoot);
  const locksDir = path.join(realRepo, ".workspace-sessions", "locks");
  fs.mkdirSync(locksDir, { recursive: true });
  const lockFile = path.join(locksDir, `${resource}.lock`);
  assertContainedPath(realRepo, lockFile);

  const payload = {
    resource,
    session_id: sessionId,
    pid: process.pid,
    host: os.hostname(),
    acquired_at: new Date(nowMs).toISOString(),
    heartbeat_at: new Date(nowMs).toISOString(),
    ttl_sec: ttlSec,
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      fs.writeFileSync(lockFile, `${JSON.stringify(payload, null, 2)}\n`, {
        encoding: "utf8",
        flag: "wx",
      });
      return { acquired: true, lockFile, holder: payload };
    } catch (error) {
      if (error?.code !== "EEXIST") throw error;
      const { stale, holder } = isLockStale(lockFile, ttlSec, nowMs);
      if (!stale) {
        return { acquired: false, lockFile, holder };
      }
      // Atomic rename-aside prevents two racing sessions from unlinking a fresh lock.
      const evicted = path.join(
        locksDir,
        `${resource}.evicted-${process.pid}-${randomBytes(4).toString("hex")}.lock`,
      );
      try {
        fs.renameSync(lockFile, evicted);
        fs.unlinkSync(evicted);
      } catch {
        // Another contender already evicted or replaced the lock; retry once.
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
  assertSafeRuntimeId("resource", resource);
  assertSafeRuntimeId("sessionId", sessionId);
  const realRepo = resolveRuntimeRoot(repoRoot);
  const lockFile = path.join(
    realRepo,
    ".workspace-sessions",
    "locks",
    `${resource}.lock`,
  );
  if (!fs.existsSync(lockFile)) return false;
  assertContainedPath(realRepo, lockFile);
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
  const realRepo = resolveRuntimeRoot(repoRoot);
  const dir = sessionRoot(realRepo, sessionId);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "checkpoint.json");
  const tempFile = path.join(
    dir,
    `checkpoint.${process.pid}.${randomBytes(4).toString("hex")}.tmp`,
  );
  assertContainedPath(realRepo, file);
  assertContainedPath(realRepo, tempFile);
  const record = {
    ...(checkpoint && typeof checkpoint === "object" ? checkpoint : {}),
    schema_version: "1.0.0",
    saved_at: new Date().toISOString(),
    session_id: sessionId,
  };
  fs.writeFileSync(tempFile, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  fs.renameSync(tempFile, file);
  return { file, record };
}

export function loadSessionCheckpoint({ repoRoot = process.cwd(), sessionId }) {
  const realRepo = resolveRuntimeRoot(repoRoot);
  const file = path.join(sessionRoot(realRepo, sessionId), "checkpoint.json");
  if (!fs.existsSync(file)) return null;
  assertContainedPath(realRepo, file);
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
