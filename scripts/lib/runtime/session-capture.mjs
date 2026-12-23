// Session capture: provider hooks store one redacted event per prompt, tool
// result and turn end in sessions.sqlite3 (shared-memory contract layout).
// Nothing promotes it to memory, Task evidence or policy.
// Policy: .agents/governance/agent-operation.md (Session Capture).
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

import { readIdentity, WorkspaceIdentityError } from "./workspace-identity.mjs";
import {
  canonicalWorkspaceRoot,
  workspaceLayout,
} from "./workspace-layout.mjs";
import {
  assertSessionPath,
  identityDigest,
  indexSessionRecord,
  OBSERVATION_DIR,
  purgeSessions,
  readSpoolFile,
  runtimeValue,
  CONTENT_FIELDS,
  SESSION_LIMITS,
  sessionStorageBytes,
  setRuntimeValue,
  storedEvent,
  storeEvent,
  withSessionReader,
  withSessionTransaction,
} from "./session-store.mjs";

export { OBSERVATION_DIR };
// A prompt above this is kept truncated and marked; the event is never dropped.
export const PROMPT_LIMIT_BYTES = SESSION_LIMITS.content;

// Secret and personal-data shapes, replaced before anything is written. Heuristic,
// not a DLP guarantee; common secret and credential families.
const SECRET_PATTERNS = [
  // Credentials in any scheme's URL, such as postgres:// or redis://.
  /([a-z][a-z0-9+.-]*:\/\/)[^\s/@:]+:[^\s/@]+@/giu,
  // A scheme word before the token runs first, so the key=value rule cannot stop at it.
  /(\b(?:Bearer|Basic)\s+)[^\s"']+/gu,
  /(--(?:password|token|secret|api-key)\s+)[^\s]+/giu,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/gu,
  /(\b(?:[a-z0-9]+[_-])*(?:password|passwd|api[_-]?key|token|secret|authorization|credentials?)\s*["']?\s*[:=]\s*)(?:(?:Bearer|Basic|Token)\s+)?(?:"[^"]*"|'[^']*'|[^\s"']+)/giu,
  /\b(?:sk-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9_]{12,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]+|AKIA[A-Z0-9]{16})\b/gu,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu,
  /\b\d{6}-[1-4]\d{6}\b/gu,
  /\b01[016789][- ]?\d{3,4}[- ]?\d{4}\b/gu,
];

export function redact(text) {
  let count = 0;
  let result = text;
  for (const pattern of SECRET_PATTERNS)
    result = result.replace(pattern, (match, prefix) => {
      count += 1;
      return `${typeof prefix === "string" ? prefix : ""}[REDACTED]`;
    });
  return { text: result, count };
}

/**
 * The canonical workspace root whose stores every worktree of one clone shares.
 * Capture, analysis, admission and observation functions take this root and
 * derive their paths from the shared-memory layout.
 */
export function spoolRoot(workspaceRoot) {
  return canonicalWorkspaceRoot(workspaceRoot);
}

const SAFE_ID = /^[A-Za-z0-9._:-]{1,128}$/u;
// A provider or session ID becomes a file name: no ":" (an NTFS stream the store
// would never list or expire) and no leading "." (no "." or "..").
const FILE_ID = /^[A-Za-z0-9_-][A-Za-z0-9._-]{0,127}$/u;

function boundedText(text, limit) {
  const bytes = Buffer.from(text);
  let end = Math.min(limit, bytes.length);
  while (end > 0 && (bytes[end] & 0xc0) === 0x80) end--;
  return bytes.subarray(0, end).toString("utf8");
}

function selectedSummary(text) {
  const lines = text
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
  const salient = lines.filter((line) =>
    /목표|제약|결과|미완료|불확실|실패|\b(?:goal|constraint|result|pending|uncertain|fail)/iu.test(
      line,
    ),
  );
  const selected = [
    ...new Set(
      [
        lines[0],
        ...salient.slice(0, 2),
        ...salient.slice(-2),
        lines.at(-1),
      ].filter(Boolean),
    ),
  ];
  return redact(selected.map((line) => boundedText(line, 512)).join("\n")).text;
}

function transcriptState(transcriptPath) {
  if (typeof transcriptPath !== "string" || !transcriptPath) return null;
  if (redact(transcriptPath).text !== transcriptPath) return null;
  const stat = fs.statSync(transcriptPath, { throwIfNoEntry: false });
  return { path: transcriptPath, bytes: stat?.isFile() ? stat.size : null };
}

/**
 * Durably store one event in one transaction. When the store is fenced or busy
 * the event waits in a bounded pending envelope bound to the admitted
 * workspace and generation; the next capture of that session ingests it.
 */
export function captureEvent({
  root,
  provider,
  kind,
  sessionId,
  turnId,
  prompt,
  transcriptPath,
  agentId,
  agentType,
  response,
  toolResult,
  callId,
  eventId,
  occurredAt,
  requestRevision,
  sourceRef,
  toolName,
  now = new Date(),
}) {
  if (!FILE_ID.test(provider ?? "") || !FILE_ID.test(sessionId ?? ""))
    throw new Error("Capture needs a provider and a session ID.");
  if (
    !["claude", "codex", "antigravity"].includes(provider) ||
    !["prompt", "stop", "response", "tool-result"].includes(kind)
  )
    throw Error("Unsupported session event.");
  for (const value of [
    provider,
    sessionId,
    turnId,
    agentId,
    agentType,
    callId,
    eventId,
    requestRevision,
  ])
    if (
      value !== undefined &&
      value !== null &&
      (typeof value !== "string" ||
        !SAFE_ID.test(value) ||
        redact(value).text !== value)
    )
      throw new Error("Capture identity is unsafe.");
  const selectedTool =
    toolResult && typeof toolResult === "object"
      ? {
          ...(Number.isSafeInteger(toolResult.exit_code)
            ? { exit_code: toolResult.exit_code }
            : {}),
          outcome: [
            "pass",
            "fail",
            "cancelled",
            "expected_failure",
            "unknown",
          ].includes(toolResult.outcome)
            ? toolResult.outcome
            : "unknown",
          reason_category: [
            "permission",
            "permission_denied",
            "hook_denied",
            "tool_failure",
            "expected_negative",
            "cancelled",
            "environment_unready",
            "parser_error",
            "unknown",
          ].includes(toolResult.reason_category)
            ? toolResult.reason_category
            : "unknown",
        }
      : null;
  const content =
    typeof prompt === "string"
      ? prompt
      : typeof response === "string"
        ? response
        : selectedTool
          ? JSON.stringify(selectedTool)
          : undefined;
  const redacted =
    content !== undefined && Buffer.byteLength(content) <= 1024 * 1024
      ? redact(content)
      : null;
  let text = redacted?.text;
  let truncated = false;
  if (text !== undefined && Buffer.byteLength(text) > PROMPT_LIMIT_BYTES) {
    // Cut on a UTF-8 character boundary: never inside a multi-byte character.
    text = boundedText(text, PROMPT_LIMIT_BYTES);
    truncated = true;
  }
  const turn = typeof turnId === "string" && turnId ? turnId : null;
  const record = {
    schema_version: 1,
    contract_version: "1.1.0",
    parser_version: "1.1.0",
    workspace_id: null,
    binding_id: null,
    surface: "native-hook",
    redaction_version: "1.1.0",
    // Filled inside the capture transaction (binding and keyed identity).
    event_id: null,
    provider,
    session_id: sessionId,
    turn_id: turn,
    kind,
    captured_at: now.toISOString(),
    observed_at: now.toISOString(),
    occurred_at: Number.isFinite(Number(new Date(occurredAt)))
      ? new Date(occurredAt).toISOString()
      : now.toISOString(),
    delivery_id: randomUUID(),
    call_id: typeof callId === "string" && SAFE_ID.test(callId) ? callId : null,
    tool_name:
      typeof toolName === "string" &&
      SAFE_ID.test(toolName) &&
      redact(toolName).text === toolName
        ? toolName
        : null,
    request_revision:
      typeof requestRevision === "string" && SAFE_ID.test(requestRevision)
        ? requestRevision
        : null,
    source_refs:
      typeof sourceRef === "string" &&
      SAFE_ID.test(sourceRef) &&
      redact(sourceRef).text === sourceRef
        ? [sourceRef]
        : [],
    content_mode: redacted ? "redacted_selected_content" : "metadata_only",
    completeness: {
      status: "partial",
      reason: !turn
        ? "native_turn_unavailable"
        : content !== undefined && !redacted
          ? "content_input_limit"
          : "hook_observation_only",
    },
    ...(agentId
      ? { agent_id: String(agentId), agent_type: agentType ?? null }
      : {}),
    transcript: transcriptState(transcriptPath),
    ...(redacted && {
      [typeof prompt === "string"
        ? "prompt"
        : typeof response === "string"
          ? "response"
          : "tool_result"]: redact(text).text,
      summary: selectedSummary(redacted.text),
      prompt_redactions: redacted.count,
      prompt_truncated: truncated,
    }),
  };
  // The same session, turn, kind and redacted text is the same event on a retry.
  const identityInput = JSON.stringify([
    provider,
    sessionId,
    eventId ?? null,
    turn,
    callId ?? null,
    kind,
    agentId ?? null,
    eventId ? null : (redacted?.text ?? null),
  ]);
  // The generation this event is admitted under; a pending envelope keeps it.
  let admitted;
  try {
    admitted = readIdentity(workspaceLayout(root).identity);
  } catch {
    // No identity: the store open below reports why.
  }
  let indexed;
  let purgeDue = false;
  let failure;
  try {
    // Near the size limit, make room first; a closed store spools the event.
    // ponytail: file size never shrinks, so a store that was once full purges on
    // every event; subtract the free pages here too if that becomes slow.
    if (
      sessionStorageBytes(root) >=
      SESSION_LIMITS.bytes - SESSION_LIMITS.content
    )
      purgeSessions(root, { now, daily: false });
    const done = [];
    indexed = withSessionTransaction(root, (db) => {
      const meta = storeMeta(db);
      purgeDue =
        Math.abs(now.getTime() - runtimeValue(db, "purged_at", 0)) >= DAY_MS;
      done.push(...ingestPending(db, root, provider, sessionId, meta, now));
      return captureRecord(
        db,
        root,
        record,
        { identityInput, transcriptPath, now },
        meta,
      );
    });
    for (const consumed of done) fs.rmSync(consumed, { force: true });
  } catch (error) {
    if (PENDABLE.has(error?.code))
      return spoolPending(root, record, identityInput, error.code, admitted);
    if (!purgeDue) throw error;
    failure = error;
  }
  // Retention runs once a day, after the event is stored or a full store refused
  // it; a failure here is reported as degraded capture. The purge comes first, so
  // no pending event can stop it; ingesting applies the same expiry to the events
  // that sessions which ended left pending.
  if (purgeDue) {
    purgeSessions(root, { now });
    ingestAllPending(root, { now });
  }
  if (failure) throw failure;
  return indexed;
}

// A store that is temporarily closed to writers keeps the event pending.
const PENDABLE = new Set([
  "WRITE_FENCED",
  "BUSY",
  "STATE_DISALLOWED",
  "VERIFY_TOKEN_INVALID",
]);
const PENDING_LIMIT_BYTES = 1024 * 1024;
const DAY_MS = 86_400_000;

const storeMeta = (db) =>
  Object.fromEntries(
    db
      .prepare(
        "SELECT key, value FROM store_meta WHERE key IN ('workspace_id', 'generation', 'binding_root')",
      )
      .all()
      .map(({ key, value }) => [
        key,
        key === "generation" ? Number(value) : value,
      ]),
  );

const pendingFile = (root, provider, sessionId) =>
  assertSessionPath(
    workspaceLayout(root).spoolCapture,
    path.join(provider, `${sessionId}.jsonl`),
  );

/** Keep one event bound to the admitted workspace and generation until the store opens. */
function spoolPending(root, record, identityInput, code, identity) {
  if (!identity)
    throw new WorkspaceIdentityError(
      code,
      "The store is closed and no identity admits a pending event.",
    );
  const file = pendingFile(root, record.provider, record.session_id);
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const line = `${JSON.stringify({
    envelope_version: 1,
    workspace_id: identity.workspace_id,
    generation: identity.generation,
    identity_input: identityInput,
    record,
  })}\n`;
  const size = fs.statSync(file, { throwIfNoEntry: false })?.size ?? 0;
  if (size + Buffer.byteLength(line) > PENDING_LIMIT_BYTES)
    throw new WorkspaceIdentityError(
      code,
      "Pending capture spool is full; capture gap.",
    );
  const { O_APPEND, O_CREAT, O_WRONLY, O_NOFOLLOW = 0 } = fs.constants;
  const fd = fs.openSync(
    file,
    O_APPEND | O_CREAT | O_WRONLY | O_NOFOLLOW,
    0o600,
  );
  try {
    fs.writeSync(fd, line);
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  return { ...record, pending: true, pending_reason: code };
}

/**
 * Pending envelopes of this session enter the store when their workspace and
 * generation are still current; others are refused, counted, never rewrapped.
 * A file with an event that a full store cannot take is kept for a later try.
 * Returns the files to remove once the transaction commits.
 */
function ingestPending(db, root, provider, sessionId, meta, now) {
  const file = pendingFile(root, provider, sessionId);
  const dir = path.dirname(file);
  if (!fs.existsSync(dir)) return [];
  // Claim the current file by renaming it, so a writer appending meanwhile
  // starts a new file instead of losing its line; a claim left by a rolled-back
  // transaction is picked up again here.
  const claims = [];
  try {
    const claimed = `${file}.claim-${randomUUID()}`;
    fs.renameSync(file, claimed);
    claims.push(claimed);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const stem = path.basename(file);
  for (const name of fs.readdirSync(dir))
    if (
      name.startsWith(`${stem}.claim-`) &&
      !claims.includes(path.join(dir, name))
    )
      claims.push(path.join(dir, name));
  let refused = 0;
  const consumed = [];
  for (const claim of claims) {
    const input = readSpoolFile(claim);
    let bad = input.invalid_lines + Number(input.incomplete);
    let full = false;
    for (const envelope of input) {
      if (
        envelope?.workspace_id !== meta.workspace_id ||
        envelope?.generation !== meta.generation
      ) {
        bad += 1;
        continue;
      }
      // One bad envelope is refused and counted; it never blocks the session.
      db.exec("SAVEPOINT pending_event");
      try {
        captureRecord(
          db,
          root,
          envelope.record,
          { identityInput: envelope.identity_input, now, pending: true },
          meta,
        );
        db.exec("RELEASE pending_event");
      } catch (error) {
        db.exec("ROLLBACK TO pending_event; RELEASE pending_event");
        // A full store is not the envelope's fault. The events of a kept file
        // that did fit are known by their identity on the next try.
        if (error?.code === "QUOTA_EXCEEDED") full = true;
        else bad += 1;
      }
    }
    if (full) continue;
    refused += bad;
    consumed.push(claim);
  }
  if (refused) {
    const key = `pending-refused:${provider}/${sessionId}`;
    setRuntimeValue(db, key, {
      count: (runtimeValue(db, key)?.count ?? 0) + refused,
      at: new Date(now).toISOString(),
    });
  }
  return consumed;
}

/**
 * Ingest every pending envelope, for sessions that never capture again. Runs
 * before an analysis snapshot; a closed store leaves the envelopes in place.
 */
export function ingestAllPending(root, { now = new Date() } = {}) {
  const base = workspaceLayout(root).spoolCapture;
  if (!fs.existsSync(base)) return 0;
  const sessions = new Map();
  for (const provider of fs.readdirSync(base, { withFileTypes: true }))
    if (provider.isDirectory())
      for (const name of fs.readdirSync(path.join(base, provider.name))) {
        const match = /^(.+)\.jsonl(?:\.claim-[0-9a-f-]{36})?$/u.exec(name);
        if (match)
          sessions.set(`${provider.name}/${match[1]}`, [
            provider.name,
            match[1],
          ]);
      }
  let ingested = 0;
  const failures = [];
  for (const [provider, sessionId] of sessions.values()) {
    // One session that fails must not keep the others from expiring.
    try {
      const done = withSessionTransaction(root, (db) =>
        ingestPending(db, root, provider, sessionId, storeMeta(db), now),
      );
      for (const consumed of done) fs.rmSync(consumed, { force: true });
      ingested += done.length;
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length) throw failures[0];
  return ingested;
}

function captureRecord(
  db,
  root,
  record,
  { identityInput, transcriptPath, now, pending },
  meta,
) {
  record.workspace_id = meta.workspace_id;
  record.binding_id = meta.binding_root;
  record.event_id = identityDigest(db, identityInput);
  // Measured under the lock: background captures can commit out of native
  // order, and the size must belong to the moment the event is stored. A
  // pending event keeps the size it saw.
  if (!pending) record.transcript = transcriptState(transcriptPath);
  const turn = record.turn_id;
  const sessionKey = `${record.provider}/${record.session_id}`;
  // A redelivery is found by its indexed identity; its first observation is
  // kept, so a retry neither copies content nor renews its clock.
  const known = db
    .prepare("SELECT first_observed_at FROM ingest WHERE event_id=?")
    .get(record.event_id);
  const existing =
    known &&
    (storedEvent(db, record.event_id) ??
      Object.fromEntries(
        Object.entries({
          ...record,
          captured_at: known.first_observed_at,
          observed_at: known.first_observed_at,
        }).filter(([key]) => !CONTENT_FIELDS.includes(key)),
      ));
  if (!existing && record.summary) {
    const used =
      db
        .prepare("SELECT bytes FROM turn_summary WHERE session=? AND turn=?")
        .get(sessionKey, turn ?? "")?.bytes ?? 0;
    const remaining = Math.max(0, SESSION_LIMITS.summary - used);
    record.summary = boundedText(
      redact(boundedText(record.summary, remaining)).text,
      remaining,
    );
    if (!record.summary) {
      delete record.summary;
      record.completeness.reason = "summary_budget_gap";
    }
  }
  const indexed = indexSessionRecord(db, existing ?? record);
  if (!indexed.ingest_seq) return indexed;
  const origin = Date.parse(indexed.occurred_at);
  if (
    indexed.content_mode === "redacted_selected_content" &&
    origin + 30 * 86400000 <= now.getTime()
  ) {
    for (const key of CONTENT_FIELDS) delete indexed[key];
    indexed.source_status = "content_expired";
  }
  if (
    origin < runtimeValue(db, "purge_before", 0) ||
    origin + 90 * 86400000 <= now.getTime()
  ) {
    // Never stored, so its ingest row must not wait for the next purge; the
    // marker a purge would leave keeps a redelivery from being revived.
    if (!existing) {
      db.prepare("DELETE FROM ingest WHERE event_id = ?").run(record.event_id);
      setRuntimeValue(db, `expired:${record.event_id}`, true);
    }
    return {
      ...indexed,
      source_status: "content_expired",
      completeness: { status: "gap", reason: "expired_or_purged" },
    };
  }
  if (existing) return indexed;
  // A purge frees pages inside the file without shrinking it; they are reusable.
  const reusable =
    db.prepare("PRAGMA freelist_count").get().freelist_count *
    db.prepare("PRAGMA page_size").get().page_size;
  if (
    sessionStorageBytes(root) -
      reusable +
      Buffer.byteLength(JSON.stringify(indexed)) >
    SESSION_LIMITS.bytes
  )
    throw Object.assign(
      new Error("Session body quota exceeded; capture gap, no raw spill."),
      // Only an event whose content is still kept is worth waiting for.
      indexed.source_status !== "content_expired" && { code: "QUOTA_EXCEEDED" },
    );
  storeEvent(db, indexed, { generation: meta.generation });
  if (indexed.summary) addTurnSummary(db, sessionKey, turn, indexed.summary);
  return indexed;
}

function addTurnSummary(db, sessionKey, turn, summary) {
  db.prepare(
    "INSERT INTO turn_summary(session,turn,bytes) VALUES(?,?,?) ON CONFLICT(session,turn) DO UPDATE SET bytes=bytes+excluded.bytes",
  ).run(sessionKey, turn ?? "", Buffer.byteLength(summary));
}

/** Every captured session as { provider, session_id }. */
export function sessionKeys(root) {
  return withSessionReader(root, (db) =>
    db
      ? db
          .prepare(
            "SELECT provider, session_id FROM sessions ORDER BY session_key",
          )
          .all()
          .map((row) => ({ ...row }))
      : [],
  );
}

// Records a provider writes after its Stop hook has run. Codex appends its
// task_complete (and a final token_count) once the turn has ended; that is
// bookkeeping for a turn the hooks already saw, not unseen activity.
const TURN_END_BOOKKEEPING = new Set(["task_complete", "token_count"]);
const TAIL_LIMIT = 65536;

function onlyTurnEndBookkeeping(transcriptPath, fromBytes) {
  try {
    const size = fs.statSync(transcriptPath).size;
    if (size - fromBytes > TAIL_LIMIT) return false;
    const fd = fs.openSync(transcriptPath, "r");
    try {
      const buffer = Buffer.alloc(size - fromBytes);
      fs.readSync(fd, buffer, 0, buffer.length, fromBytes);
      const lines = buffer
        .toString("utf8")
        .split("\n")
        .filter((line) => line.trim());
      return (
        lines.length > 0 &&
        lines.every((line) => {
          const record = JSON.parse(line);
          return (
            record?.type === "event_msg" &&
            TURN_END_BOOKKEEPING.has(record.payload?.type)
          );
        })
      );
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return false;
  }
}

/**
 * Reconcile one session: a turn end without its prompt is a capture gap, a gap
 * record or a refused pending envelope counts as a partial write, and a
 * transcript that grew after the last capture means activity the hooks did not
 * see. "complete" covers only hook-observed turns, never the transcript.
 */
export function sessionStatus(root, { provider, session_id: sessionId }) {
  const { all, refused } = withSessionReader(root, (db) => ({
    all: db
      ? db
          .prepare(
            "SELECT record FROM events WHERE session_key = ? ORDER BY sequence",
          )
          .all(`${provider}/${sessionId}`)
          .map(({ record }) => JSON.parse(record))
      : [],
    refused:
      runtimeValue(db, `pending-refused:${provider}/${sessionId}`)?.count ?? 0,
  }));
  const partialLines =
    refused + all.reduce((count, event) => count + (event.gap_count ?? 0), 0);
  const turns = new Map();
  for (const event of all.filter((item) => item.turn_id && !item.agent_id)) {
    const turn = turns.get(event.turn_id) ?? {};
    turn[event.kind] = true;
    turns.set(event.turn_id, turn);
  }
  const missingPrompts = [...turns]
    .filter(([, turn]) => turn.stop && !turn.prompt)
    .map(([id]) => id);
  const openTurns = [...turns]
    .filter(([, turn]) => turn.prompt && !turn.stop)
    .map(([id]) => id);
  const last = all.at(-1);
  // Background captures commit out of native order, so the last event need not
  // carry the latest size; the largest size any capture recorded does.
  const latest = all
    .filter((item) => item.transcript?.bytes != null)
    .reduce(
      (best, item) =>
        best && best.transcript.bytes >= item.transcript.bytes ? best : item,
      null,
    );
  const seen = latest ?? last;
  const transcript = seen?.transcript
    ? transcriptState(seen.transcript.path)
    : null;
  const grew =
    transcript && seen.transcript.bytes !== null && transcript.bytes !== null
      ? transcript.bytes > seen.transcript.bytes &&
        !onlyTurnEndBookkeeping(transcript.path, seen.transcript.bytes)
      : null;
  const unturned = all.filter((item) => !item.turn_id).length;
  const completeness = !all.length
    ? "unavailable"
    : partialLines ||
        missingPrompts.length ||
        openTurns.length ||
        unturned ||
        grew !== false
      ? "partial"
      : "complete";
  return {
    provider,
    session_id: sessionId,
    events: all.length,
    duplicates: 0,
    partial_lines: partialLines,
    prompts: all.filter((item) => item.kind === "prompt").length,
    missing_prompts: missingPrompts,
    open_turns: openTurns,
    events_without_turn: unturned,
    transcript: transcript && { ...transcript, grew_after_last_capture: grew },
    completeness,
  };
}
