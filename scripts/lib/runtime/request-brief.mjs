import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import process from "node:process";
import { runtimePath } from "./session-store.mjs";
import { readIdentity } from "./workspace-identity.mjs";
import { workspaceLayout } from "./workspace-layout.mjs";
import { inspectRepository } from "../../../.agents/skills/context-handoff-validation/scripts/repository-snapshot.mjs";

const digest = (value) => createHash("sha256").update(value).digest("hex");
const nativeId = (value) =>
  typeof value === "string" && /^[A-Za-z0-9._:-]{1,128}$/u.test(value);

/** A request observation, not an interpreted BriefRecord, approval or display receipt. */
export function createRequestIntake({
  provider,
  workspaceRoot,
  sessionId,
  turnId,
  prompt,
}) {
  if (
    !["codex", "claude"].includes(provider) ||
    !nativeId(sessionId) ||
    (turnId !== undefined && !nativeId(turnId)) ||
    typeof prompt !== "string"
  )
    throw new Error("REQUEST_INTAKE_INPUT");
  // Inside a hook: each of the snapshot's Git calls gets 2 s, so its total stays
  // inside the 10 s transport bound instead of the 30 s general default.
  const current = inspectRepository({
    repoRoot: workspaceRoot,
    paths: [],
    timeoutMs: 2000,
  });
  const requestDigest = digest(prompt);
  return {
    contract_version: "1.0.0",
    provider,
    surface: "unobserved",
    workspace_id: current.worktree_id,
    baseline_id: current.head,
    request_ref: `native-request:${digest(JSON.stringify([current.worktree_id, provider, sessionId, turnId ?? randomUUID()]))}`,
    request_revision: requestDigest,
    request_digest: requestDigest,
    identity_basis: turnId === undefined ? "invocation" : "native-turn",
    state: "discovered",
    display_status: "unobserved",
  };
}

export function requestIntakeContext(intake) {
  return [
    "Current request intake (payload observation only):",
    JSON.stringify(intake),
    "Compare the actual current request with the active Task, source and material inputs using read-only inspection first.",
    "Before the first change, show the user a short understanding brief: goal, scope, keep/change items, actual inputs, authority, chosen checks and material questions.",
    "Continue clear work within existing valid authorization; ask only about affected ambiguous actions, and continue independent work. A new turn is not a new approval requirement.",
    "Use the existing BriefRecord contract and .agents/skills/context-handoff-validation/scripts/validate-handoff.mjs with separately selected receipt, context, brief and request; use --request-source for authoritative bytes when available. scripts/ops/admit-brief.mjs runs the same check and, on PASS, binds this session's writes to that brief until a newer request or changed input.",
    "Reuse this request identity and digest without treating matching documents, ready status or this context as approval, accurate interpretation or user-visible display proof.",
    "Bind the actual baseline/material inputs; revalidate affected changes and resume context. Do not copy raw prompt text into additional logs.",
    "Without a native turn key, this identity is invocation-scoped; native retry deduplication and delivery are unobserved. UI display remains unobserved until the actual assistant response is observed.",
  ].join("\n");
}

// Brief admission: the session's current request, and the brief validated for it.
// It lives in the ignored session spool, holds identities and hashes only, and is
// never an approval. A session that never admitted a brief is not gated.
// Each file has one writer: the prompt hook writes `<session>.current.json` and
// admit-brief writes `<session>.admitted.json`, so neither can undo the other.
const ADMISSION_DIR = "admission";
// Coordination state under the workspace runtime/ directory (shared-memory contract).
const admissionDir = (root) => runtimePath(root, ADMISSION_DIR);
const sessionKey = (provider, sessionId) => digest(`${provider}\0${sessionId}`);
const currentFile = (spool, key) =>
  path.join(admissionDir(spool), `${key}.current.json`);
const admittedFile = (spool, key) =>
  path.join(admissionDir(spool), `${key}.admitted.json`);

function writeRecord(file, record) {
  mkdirSync(path.dirname(file), { recursive: true });
  const temp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  writeFileSync(temp, `${JSON.stringify(record)}\n`);
  renameSync(temp, file);
}

function readRecord(file) {
  let bytes;
  try {
    bytes = readFileSync(file, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return undefined;
    throw error;
  }
  const record = JSON.parse(bytes);
  if (
    record === null ||
    typeof record !== "object" ||
    typeof record.request_ref !== "string"
  )
    throw new Error("BRIEF_ADMISSION_RECORD");
  return record;
}

/**
 * First step of every prompt: an earlier admission is stale from here on, even
 * when the rest of request intake later fails.
 */
export function supersedeCurrentRequest({ spool, provider, sessionId }) {
  if (!nativeId(sessionId)) return;
  writeRecord(currentFile(spool, sessionKey(provider, sessionId)), {
    request_ref: `superseded:${randomUUID()}`,
    request_revision: null,
    workspace_id: null,
  });
}

export function recordCurrentRequest({ spool, provider, sessionId, intake }) {
  writeRecord(currentFile(spool, sessionKey(provider, sessionId)), {
    request_ref: intake.request_ref,
    request_revision: intake.request_revision,
    workspace_id: intake.workspace_id,
  });
}

/** Called only after a PASS of the brief validator for exactly this request. */
export function admitBrief({ spool, brief, mutationPaths, handoff = false }) {
  const dir = admissionDir(spool);
  let names = [];
  try {
    names = readdirSync(dir).filter((name) =>
      /^[a-f0-9]{64}\.current\.json$/u.test(name),
    );
  } catch {
    // no current request recorded yet
  }
  for (const name of names) {
    let record;
    try {
      record = readRecord(path.join(dir, name));
    } catch {
      continue;
    }
    if (record?.request_ref !== brief.request_ref) continue;
    if (record.request_revision !== brief.request_revision)
      throw new Error("BRIEF_REQUEST_REVISION");
    // The spool is shared by every worktree of one repository, so a recorded request
    // with another workspace is the same repository. Only an explicit same-request
    // handoff may admit the brief there; by default the worktree must match.
    if (record.workspace_id !== brief.workspace_id && !handoff)
      throw new Error("BRIEF_WORKSPACE");
    // The task binding outlives this request: later prompts of the session keep
    // spending the task's question budget until another task is admitted. A
    // brief without a task leaves an existing binding in place.
    if (brief.task_id !== undefined)
      writeRecord(taskBindingFile(spool, name.slice(0, 64)), {
        task_id: brief.task_id,
      });
    writeRecord(admittedFile(spool, name.slice(0, 64)), {
      request_ref: brief.request_ref,
      request_revision: brief.request_revision,
      brief_id: brief.brief_id,
      revision: brief.revision,
      ...(record.workspace_id === brief.workspace_id
        ? {}
        : { handoff_from: record.workspace_id }),
      workspace_id: brief.workspace_id,
      task_id: brief.task_id ?? null,
      material_inputs: Object.fromEntries(
        Object.entries(brief.material_inputs).filter(
          ([file]) => !mutationPaths.includes(file),
        ),
      ),
    });
    return;
  }
  throw new Error("BRIEF_REQUEST_UNKNOWN");
}

const questionsFile = (spool, key) =>
  path.join(admissionDir(spool), `${key}.questions.json`);

/**
 * Count one native question against the session's current request. The ledger
 * resets when the prompt hook records a different request, so one request and
 * the child agents sharing its session use one budget. Returns "allow" and
 * records the question, "exhausted" without recording it, or "unscoped" when
 * the session has no native id to key on.
 */
export function countQuestion({
  spool,
  provider,
  sessionId,
  max,
  amount = 1,
  questions,
}) {
  if (!nativeId(sessionId)) return { outcome: "unscoped", count: 0 };
  if (questions !== undefined) amount = questions.length;
  if (!Number.isSafeInteger(amount) || amount < 1)
    throw new Error("QUESTION_LEDGER_AMOUNT");
  // A checkout with no workspace store has nowhere to count; like a session with
  // no id, the call is unscoped rather than refused or counted from zero later.
  if (!existsSync(workspaceLayout(spool).memory))
    return { outcome: "unscoped", count: 0 };
  const key = sessionKey(provider, sessionId);
  mkdirSync(admissionDir(spool), { recursive: true });
  // The per-session count is read and written under its own lock: on Windows a
  // rename onto a file another process holds open fails, and two questions
  // racing in one session must not both pass at max-1. The task lock nests inside.
  return withLock(`${questionsFile(spool, key)}.lock`, () =>
    countSessionQuestion({ spool, key, max, amount, questions }),
  );
}

function countSessionQuestion({ spool, key, max, amount, questions }) {
  // Every question also counts against the session's current request. That
  // count is a floor: re-binding to another task within one request never
  // restores budget, because both counts must stay within the limit.
  let requestRef;
  let ledger;
  try {
    requestRef =
      readRecord(currentFile(spool, key))?.request_ref ?? "unrecorded";
    ledger = readRecord(questionsFile(spool, key));
  } catch (error) {
    // A damaged record may hide spent questions: the budget is unknown, not empty.
    throw new Error("QUESTION_LEDGER_RECORD", { cause: error });
  }
  if (
    ledger !== undefined &&
    (!Number.isSafeInteger(ledger.count) ||
      ledger.count < 0 ||
      (ledger.ids !== undefined && !Array.isArray(ledger.ids)))
  )
    throw new Error("QUESTION_LEDGER_RECORD");
  const sameRequest = ledger?.request_ref === requestRef;
  const used = sameRequest ? ledger.count : 0;
  // The request keeps the ids it counted, so a retried call is counted once
  // here even if an earlier attempt reserved it in the task ledger but failed
  // before this record was saved.
  const seen = new Set(sameRequest ? (ledger.ids ?? []) : []);
  const ids = questions
    ?.map((question) => question.id)
    .filter((id) => nativeId(id));
  const spent =
    ids && ids.length === questions.length
      ? ids.filter((id) => !seen.has(id)).length
      : amount;
  // A call carrying several questions spends one unit per question, all or none.
  if (used + spent > max) return { outcome: "exhausted", count: used };
  // A session bound to a task spends that task's budget from then on, across new
  // prompts, until a brief naming another task replaces the binding.
  const taskId = readTaskBinding(spool, key);
  const result =
    taskId === undefined
      ? { outcome: "allow", count: used + spent }
      : countTaskQuestion({ spool, taskId, max, amount, questions });
  if (result.outcome === "allow" && spent > 0) {
    const file = questionsFile(spool, key);
    const temp = `${file}.${process.pid}.${randomUUID()}.tmp`;
    const record = { request_ref: requestRef, count: used + spent };
    if (ids) record.ids = [...seen, ...ids.filter((id) => !seen.has(id))];
    writeFileSync(temp, `${JSON.stringify(record)}\n`);
    replaceFile(temp, file);
  }
  delete result.spent;
  return result;
}

const taskBindingFile = (spool, key) =>
  path.join(admissionDir(spool), `${key}.task.json`);

/** The task this session is bound to, or undefined; an unreadable binding throws. */
function readTaskBinding(spool, key) {
  let text;
  try {
    text = readFileSync(taskBindingFile(spool, key), "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") return undefined;
    throw new Error("QUESTION_LEDGER_BINDING", { cause: error });
  }
  let taskId;
  try {
    taskId = JSON.parse(text)?.task_id;
  } catch (error) {
    throw new Error("QUESTION_LEDGER_BINDING", { cause: error });
  }
  if (!nativeId(taskId)) throw new Error("QUESTION_LEDGER_BINDING");
  return taskId;
}

const LOCK_WAIT_MS = 2000;
const LOCK_STALE_MS = 10000;
const pause = (ms) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// Rename onto an existing file can fail briefly on Windows while a scanner or
// indexer holds it; retry those codes only.
function replaceFile(temp, file) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      renameSync(temp, file);
      return;
    } catch (error) {
      if (!["EPERM", "EBUSY", "EACCES"].includes(error?.code) || attempt >= 20)
        throw error;
      pause(25);
    }
  }
}

// An exclusive lock file holding a random token. A lock older than LOCK_STALE_MS
// was left by a crashed writer: it is first renamed aside (only one waiter can
// win that rename), re-checked and then removed, so a live lock is never
// deleted. Release removes the lock only while it still holds this token.
function withLock(file, operation) {
  const token = randomUUID();
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      writeFileSync(file, token, { flag: "wx" });
      break;
    } catch (error) {
      if (!["EEXIST", "EPERM", "EBUSY"].includes(error?.code)) throw error;
      try {
        if (Date.now() - statSync(file).mtimeMs > LOCK_STALE_MS) {
          const aside = `${file}.${randomUUID()}.stale`;
          renameSync(file, aside);
          if (Date.now() - statSync(aside).mtimeMs > LOCK_STALE_MS)
            unlinkSync(aside);
          else renameSync(aside, file); // a fresh lock moved in meanwhile: put it back
        }
      } catch {
        // another waiter took it over or the holder released it
      }
      if (Date.now() > deadline)
        throw new Error("QUESTION_LEDGER_BUSY", { cause: error });
      pause(20);
    }
  }
  try {
    return operation();
  } finally {
    try {
      if (readFileSync(file, "utf8") === token) unlinkSync(file);
    } catch {
      // already released or taken over
    }
  }
}

/**
 * The task-wide question ledger, keyed by the shared workspace identity, its
 * generation and the task. A new generation (after a reset or restore) starts a
 * new ledger. Every failure is reported as QUESTION_LEDGER_*, so the caller
 * treats the budget as unknown, never as unspent.
 */
export function countTaskQuestion({
  spool,
  taskId,
  max,
  amount = 1,
  questions,
}) {
  try {
    return countTaskQuestionUnchecked({
      spool,
      taskId,
      max,
      amount,
      questions,
    });
  } catch (error) {
    if (String(error?.message).startsWith("QUESTION_LEDGER")) throw error;
    throw new Error("QUESTION_LEDGER_IO", { cause: error });
  }
}

function taskLedgerFile(spool, taskId) {
  const { workspace_id: workspaceId, generation } = readIdentity(
    workspaceLayout(spool).identity,
  );
  const file = path.join(
    admissionDir(spool),
    `task-${digest(`${workspaceId}\0${generation}\0${taskId}`)}.questions.json`,
  );
  return { file, workspaceId, generation };
}

const QUESTION_STATES = new Set(["reserved", "answered", "unknown"]);
const questionText = (value) =>
  digest(
    String(value ?? "")
      .normalize("NFKC")
      .replace(/\s+/gu, " ")
      .trim()
      .toLowerCase(),
  );

// Each question is reserved under its id before it is shown. A retry with the
// same id spends nothing; a reservation never answered stays spent (D03: an
// unknown outcome is not refunded). Asking again a question this task already
// had answered is refused, so the operator is not asked twice.
function countTaskQuestionUnchecked({ spool, taskId, max, amount, questions }) {
  const { file, workspaceId, generation } = taskLedgerFile(spool, taskId);
  mkdirSync(path.dirname(file), { recursive: true });
  return withLock(`${file}.lock`, () => {
    let ledger;
    try {
      ledger = JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      if (error instanceof SyntaxError)
        throw new Error("QUESTION_LEDGER_RECORD", { cause: error });
      if (error?.code !== "ENOENT") throw error;
    }
    if (
      ledger !== undefined &&
      (ledger?.task_id !== taskId ||
        !Number.isSafeInteger(ledger.count) ||
        ledger.count < 0)
    )
      throw new Error("QUESTION_LEDGER_RECORD");
    const entries = ledger?.questions ?? {};
    if (
      typeof entries !== "object" ||
      Array.isArray(entries) ||
      Object.values(entries).some(
        (entry) => !QUESTION_STATES.has(entry?.status),
      )
    )
      throw new Error("QUESTION_LEDGER_RECORD");
    const used = ledger?.count ?? 0;
    const asked = (questions ?? Array.from({ length: amount }, () => ({}))).map(
      (question) => ({
        id: nativeId(question.id) ? question.id : randomUUID(),
        text: questionText(question.text),
      }),
    );
    const fresh = asked.filter(({ id }) => !Object.hasOwn(entries, id));
    if (fresh.length === 0)
      return { outcome: "allow", count: used, scope: "task", repeated: true };
    const answered = new Set(
      Object.values(entries)
        .filter((entry) => entry.status === "answered")
        .map((entry) => entry.text),
    );
    if (questions !== undefined && fresh.some(({ text }) => answered.has(text)))
      return { outcome: "answered", count: used, scope: "task" };
    if (used + fresh.length > max)
      return { outcome: "exhausted", count: used, scope: "task" };
    for (const { id, text } of fresh)
      entries[id] = { status: "reserved", text };
    writeTaskLedger(file, {
      task_id: taskId,
      workspace_id: workspaceId,
      generation,
      count: used + fresh.length,
      questions: entries,
    });
    return {
      outcome: "allow",
      count: used + fresh.length,
      scope: "task",
      spent: fresh.length,
    };
  });
}

function writeTaskLedger(file, ledger) {
  const temp = `${file}.${process.pid}.${randomUUID()}.tmp`;
  writeFileSync(temp, `${JSON.stringify(ledger)}\n`);
  replaceFile(temp, file);
}

/**
 * Records the outcome of questions already reserved in the session's task
 * ledger: "answered" when the native tool returned a result, "unknown"
 * otherwise. Ids that were never reserved are ignored; nothing is refunded.
 */
export function settleQuestions({ spool, provider, sessionId, ids, status }) {
  if (
    !nativeId(sessionId) ||
    !QUESTION_STATES.has(status) ||
    status === "reserved"
  )
    return 0;
  if (!existsSync(workspaceLayout(spool).memory)) return 0;
  const taskId = readTaskBinding(spool, sessionKey(provider, sessionId));
  if (taskId === undefined) return 0;
  const { file } = taskLedgerFile(spool, taskId);
  return withLock(`${file}.lock`, () => {
    let ledger;
    try {
      ledger = JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      if (error?.code === "ENOENT") return 0;
      throw error;
    }
    if (ledger?.task_id !== taskId || typeof ledger.questions !== "object")
      return 0;
    let changed = 0;
    for (const id of ids) {
      const entry = ledger?.questions?.[id];
      if (entry?.status === "reserved") {
        entry.status = status;
        changed += 1;
      }
    }
    if (changed) writeTaskLedger(file, ledger);
    return changed;
  });
}

/**
 * The ledger id of question `index` in a native call. A call id that the id
 * pattern does not accept (too long or unusual characters) is replaced by its
 * digest, so the hook and the result event always derive the same id.
 */
export function questionId(callId, index) {
  const plain = `${callId}:${index}`;
  return nativeId(plain)
    ? plain
    : `q${digest(String(callId)).slice(0, 32)}:${index}`;
}

/** undefined when the session is not gated; otherwise a deny reason code or "current". */
export function briefAdmissionState({
  spool,
  provider,
  sessionId,
  workspaceRoot,
}) {
  if (!nativeId(sessionId)) return undefined;
  const key = sessionKey(provider, sessionId);
  let admitted;
  let current;
  try {
    admitted = readRecord(admittedFile(spool, key));
    if (!admitted) return undefined;
    current = readRecord(currentFile(spool, key));
  } catch (error) {
    // No workspace store at all (a fresh checkout before any session wrote one)
    // means no brief was ever admitted here, so the session is not gated.
    if (error?.code === "ENOENT" && !existsSync(workspaceLayout(spool).memory))
      return undefined;
    return "BRIEF_ADMISSION_UNREADABLE";
  }
  if (
    !current ||
    admitted.request_ref !== current.request_ref ||
    admitted.request_revision !== current.request_revision
  )
    return "BRIEF_STALE_REQUEST";
  for (const [file, expected] of Object.entries(
    admitted.material_inputs ?? {},
  )) {
    let actual;
    try {
      actual = createHash("sha256")
        .update(readFileSync(path.join(workspaceRoot, file)))
        .digest("hex");
    } catch {
      return "BRIEF_INPUT_CHANGED";
    }
    if (actual !== expected) return "BRIEF_INPUT_CHANGED";
  }
  return "current";
}
