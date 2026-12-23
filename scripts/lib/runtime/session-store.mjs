// Session capture store: sessions.sqlite3 under the shared-memory contract
// layout (purpose session-capture). Events are rows; observations of local
// checks stay as JSONL under runtime/observations and share the ingest sequence.
// Policy: .agents/governance/agent-operation.md (Session Capture).
import fs from "node:fs";
import path from "node:path";
import { randomBytes, randomUUID, createHmac } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import { openContractStore } from "./contract-store.mjs";
import { workspaceLayout } from "./workspace-layout.mjs";

export const DAY_MS = 86_400_000;
export const SESSION_LIMITS = Object.freeze({
  content: 16_384,
  summary: 4096,
  bytes: 268_435_456,
});
export const SESSION_PURPOSE = "session-capture";
export const OBSERVATION_DIR = "observations";

/** `relative` under `base`, refusing an escape or a linked component on the way. */
export function assertSessionPath(root, relative = "") {
  const base = path.resolve(root),
    target = path.resolve(base, relative);
  const within = path.relative(base, target);
  if (
    path.isAbsolute(within) ||
    within === ".." ||
    within.startsWith(`..${path.sep}`)
  )
    throw new Error("Session path escapes its workspace store.");
  let current = fs.realpathSync.native(path.dirname(base));
  for (const part of [
    path.basename(base),
    ...within.split(path.sep).filter(Boolean),
  ]) {
    current = path.join(current, part);
    if (isLinkedComponent(current))
      throw new Error("Session path uses a symbolic link or junction.");
  }
  return target;
}

// On Windows a directory that another process is creating at this moment can
// briefly resolve to a different path or fail realpath (observed 2026-12-01:
// EPERM, EBADF, ENOENT, mismatch). A real link or junction is stable, so a
// mismatch or error is re-checked a few times before it counts.
function isLinkedComponent(current) {
  for (let attempt = 0; ; attempt += 1) {
    try {
      const stat = fs.lstatSync(current, { throwIfNoEntry: false });
      if (!stat) return false;
      if (stat.isSymbolicLink()) return true;
      if (!path.relative(current, fs.realpathSync.native(current)))
        return false;
      if (attempt >= 4) return true;
    } catch (error) {
      if (attempt >= 4) throw error;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2);
  }
}

/** A path under this workspace's runtime/ directory (coordination state, observations). */
export function runtimePath(root, relative = "") {
  return assertSessionPath(workspaceLayout(root).runtime, relative);
}

// WSL2 mounts a Windows drive as 9p. SQLite locks there do not exclude Windows
// writers (observed 2026-11-24), so a store shared with Windows processes is
// refused instead of risking a torn commit or a WSL-first binding.
const V9FS_MAGIC = 0x01021997;
export function crossOsFilesystem(
  dir,
  { platform = process.platform, statfs = fs.statfsSync } = {},
) {
  if (platform !== "linux") return false;
  let probe = path.resolve(dir);
  while (!fs.existsSync(probe) && path.dirname(probe) !== probe)
    probe = path.dirname(probe);
  return statfs(probe).type === V9FS_MAGIC;
}

/**
 * Contract core tables (shared-memory contract 2.0.0, stores[1]). `record` on
 * events and the ingest, capture_state and turn_summary tables are the
 * extensions.blog set named in the runtime profile.
 */
export const SESSIONS_SCHEMA = `
CREATE TABLE sessions (
  session_key TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_surface TEXT,
  session_id TEXT,
  origin_id TEXT,
  provider_version TEXT,
  parser_version TEXT,
  completeness TEXT NOT NULL,
  lineage_observations TEXT NOT NULL,
  terminal_event_id TEXT,
  field_observations TEXT NOT NULL,
  metadata_expires_at TEXT,
  withdrawn_at TEXT
);
CREATE TABLE ingest (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id TEXT NOT NULL UNIQUE,
  first_observed_at TEXT NOT NULL,
  occurred_at TEXT NOT NULL
);
CREATE TABLE events (
  event_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_surface TEXT,
  model_name TEXT,
  model_provider TEXT,
  session_key TEXT NOT NULL REFERENCES sessions (session_key),
  session_id TEXT,
  agent_id TEXT,
  task_id TEXT,
  request_revision TEXT,
  occurrence_id TEXT,
  native_kind TEXT,
  kind TEXT NOT NULL,
  provider_version TEXT,
  parser_version TEXT,
  occurred_at TEXT NOT NULL,
  observed_at TEXT NOT NULL,
  sequence INTEGER NOT NULL UNIQUE REFERENCES ingest (seq),
  source_cursor TEXT,
  outcome_subject_kind TEXT,
  outcome_subject_id TEXT,
  native_status TEXT,
  outcome TEXT,
  exit_code INTEGER,
  field_observations TEXT NOT NULL,
  selected_content TEXT,
  summary TEXT,
  content_expires_at TEXT,
  metadata_expires_at TEXT NOT NULL,
  record TEXT NOT NULL
);
CREATE INDEX events_by_session ON events (session_key, sequence);
CREATE TABLE capture_cursors (
  provider TEXT NOT NULL,
  session_key TEXT NOT NULL,
  session_id TEXT,
  source_identity TEXT NOT NULL,
  source_format TEXT NOT NULL,
  offset_or_revision TEXT,
  head_digest TEXT,
  observed_generation INTEGER NOT NULL,
  PRIMARY KEY (provider, session_key, source_identity)
);
CREATE TABLE session_relations (
  relation_id TEXT PRIMARY KEY,
  relation_kind TEXT NOT NULL,
  parent_provider TEXT NOT NULL,
  parent_session_key TEXT,
  parent_session_id TEXT,
  parent_agent_id TEXT,
  child_provider TEXT NOT NULL,
  child_session_key TEXT,
  child_session_id TEXT,
  child_agent_id TEXT,
  source_event_id TEXT,
  evidence_refs TEXT NOT NULL,
  observed_at TEXT NOT NULL,
  metadata_expires_at TEXT
);
CREATE TABLE capture_state (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE turn_summary (
  session TEXT NOT NULL,
  turn TEXT NOT NULL,
  bytes INTEGER NOT NULL,
  PRIMARY KEY (session, turn)
);
INSERT INTO capture_state (key, value) VALUES ('secret:identity-key', '"' || lower(hex(randomblob(32))) || '"');`;

// SQLite primary result codes for a lock held by another connection.
const LOCK_CODES = new Set([5, 6]); // SQLITE_BUSY, SQLITE_LOCKED

/**
 * A read-only probe before a read-write open: it neither rolls back a hot
 * journal nor checkpoints a WAL, so an unreadable file keeps its bytes. A lock
 * is not a verdict; anything else needs explicit recovery.
 */
export function probeSessionPurpose(
  file,
  open = (target) => new DatabaseSync(target, { readOnly: true }),
  { recover = false } = {},
) {
  if (!fs.existsSync(file)) return;
  let probe;
  try {
    probe = open(file);
    probe.prepare("SELECT count(*) FROM sqlite_master").get();
  } catch (error) {
    if (recover || LOCK_CODES.has(error?.errcode & 0xff)) return;
    throw new Error(
      `SESSION_RECOVERY_REQUIRED: ${path.basename(file)} cannot be read without recovery; nothing was changed. No command here recovers it: keep the file with its -journal or -wal file and ask the workspace owner to recover it.`,
      { cause: error },
    );
  } finally {
    probe?.close();
  }
}

function openSessions(root, mode, { recover = false } = {}) {
  const layout = workspaceLayout(root);
  if (crossOsFilesystem(layout.memory))
    throw new Error(
      "SESSION_CROSS_OS_FILESYSTEM: the store is on a Windows drive mount.",
    );
  if (mode === "write")
    probeSessionPurpose(layout.sessionsDb, undefined, { recover });
  return openContractStore(root, SESSION_PURPOSE, { mode });
}

/** One write transaction on sessions.sqlite3, with the contract's commit-time recheck. */
export function withSessionTransaction(
  root,
  operation,
  { recover = false } = {},
) {
  const store = openSessions(root, "write", { recover });
  try {
    store.db.exec("PRAGMA secure_delete=ON");
    return store.write((db) => {
      const result = operation(db);
      if (result && typeof result.then === "function")
        throw new Error("Session transaction must be synchronous.");
      if (
        db.prepare("PRAGMA page_count").get().page_count *
          db.prepare("PRAGMA page_size").get().page_size >
        SESSION_LIMITS.bytes
      )
        throw new Error("Session metadata quota exceeded.");
      return result;
    });
  } finally {
    store.close();
  }
}

/** A read-only look at sessions.sqlite3; null when the workspace has no store yet. */
export function withSessionReader(root, operation) {
  let store;
  try {
    store = openSessions(root, "read");
  } catch (error) {
    if (error.code === "MIGRATION_REQUIRED") return operation(null);
    throw error;
  }
  try {
    return operation(store.db);
  } finally {
    store.close();
  }
}

export const runtimeValue = (db, key, fallback = null) => {
  const row = db
    ?.prepare("SELECT value FROM capture_state WHERE key=?")
    .get(key);
  return row
    ? JSON.parse(row.value)
    : typeof fallback === "function"
      ? fallback()
      : fallback;
};
export const setRuntimeValue = (db, key, value) =>
  db
    .prepare(
      "INSERT INTO capture_state(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    )
    .run(key, JSON.stringify(value));

export function identityDigest(db, value) {
  let key = runtimeValue(db, "secret:identity-key");
  // Created with the store; written only if it is missing, not on every capture.
  if (!key) {
    key = randomBytes(32).toString("hex");
    setRuntimeValue(db, "secret:identity-key", key);
  }
  return createHmac("sha256", Buffer.from(key, "hex"))
    .update(value)
    .digest("hex");
}
export const sessionIdentity = (root, value) =>
  withSessionTransaction(root, (db) => identityDigest(db, value));

/** The keyed digest without a write: the key exists from the store's creation. */
export function sessionDigest(root, value) {
  return withSessionReader(root, (db) => {
    const key = runtimeValue(db, "secret:identity-key");
    if (!key) throw Error("Session identity key unavailable.");
    return createHmac("sha256", Buffer.from(key, "hex"))
      .update(value)
      .digest("hex");
  });
}

/** Workspace identity and checkout binding of the capture store. */
export function sessionBinding(root) {
  const store = openSessions(root, "read");
  try {
    return {
      workspace_id: store.identity.workspace_id,
      generation: store.identity.generation,
      binding_id:
        store.db
          .prepare("SELECT value FROM store_meta WHERE key='binding_root'")
          .get()?.value ?? null,
    };
  } finally {
    store.close();
  }
}

/** Public capture state (purge floor and generation); secrets and markers stay inside. */
export function readSessionRuntime(root) {
  return withSessionReader(root, (db) =>
    db
      ? Object.fromEntries(
          db
            .prepare(
              "SELECT key,value FROM capture_state WHERE key NOT LIKE 'secret:%' AND key NOT LIKE 'expired:%'",
            )
            .all()
            .map((r) => [r.key, JSON.parse(r.value)]),
        )
      : {},
  );
}

/** Observation JSONL files under runtime/observations. */
export function observationFiles(root) {
  const dir = runtimePath(root, OBSERVATION_DIR);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((name) => name.endsWith(".jsonl"))
    .map((name) => runtimePath(root, path.join(OBSERVATION_DIR, name)));
}

/** Bytes this workspace's capture and analysis data occupy, for the shared quota. */
export function sessionStorageBytes(root) {
  const layout = workspaceLayout(root);
  let bytes = 0;
  for (const base of [layout.sessionsDb, layout.analysisDb])
    for (const suffix of ["", "-wal", "-shm", "-journal"])
      bytes += fs.statSync(base + suffix, { throwIfNoEntry: false })?.size ?? 0;
  for (const file of observationFiles(root)) bytes += fs.statSync(file).size;
  return bytes;
}

/** Complete JSONL lines of a file; a torn last line and unparseable lines are counted. */
export function readSpoolFile(file) {
  if (fs.statSync(file).size > SESSION_LIMITS.bytes)
    throw new Error(
      "Session source exceeds workspace quota; backlog retained.",
    );
  const text = fs.readFileSync(file, "utf8");
  const lines = text
    .slice(0, text.lastIndexOf("\n") + 1)
    .split("\n")
    .filter(Boolean);
  const records = lines.flatMap((line) => {
    try {
      return [JSON.parse(line)];
    } catch {
      return [];
    }
  });
  Object.defineProperty(records, "incomplete", {
    value: !text.endsWith("\n") && Boolean(text.length),
  });
  Object.defineProperty(records, "invalid_lines", {
    value: lines.length - records.length,
  });
  return records;
}

/** Whether indexSessionRecord accepts a parsed observation line: its identity, and a time whose expiry is still a date. */
const indexable = (record) => {
  const id = record?.event_id ?? record?.observation_id;
  if (typeof id !== "string" || !id || id !== record.observation_id)
    return false;
  const stamp = Date.parse(
    record.first_observed_at ?? record.observed_at ?? record.captured_at,
  );
  return Number.isFinite(new Date(stamp + 90 * DAY_MS).getTime());
};

/**
 * The ingest position of a record: its first observation fixes its sequence and
 * times, so a redelivery never renews its clock. An expired ID is not revived.
 */
export function indexSessionRecord(db, record) {
  const id = record.event_id ?? record.observation_id;
  if (typeof id !== "string" || !id)
    throw new Error("Session event needs an identity.");
  if (runtimeValue(db, "expired:" + id, false))
    return { event_id: id, ingest_seq: 0, source_status: "content_expired" };
  const observed =
    record.first_observed_at ?? record.observed_at ?? record.captured_at;
  const stamp = Date.parse(observed),
    original = Date.parse(record.occurred_at);
  if (!Number.isFinite(stamp))
    throw new Error("Session event needs an observed time.");
  const occurred = new Date(
    Number.isFinite(original) && original <= stamp ? original : stamp,
  ).toISOString();
  if (!db.prepare("SELECT seq FROM ingest WHERE event_id=?").get(id))
    db.prepare(
      "INSERT INTO ingest(event_id,first_observed_at,occurred_at) VALUES(?,?,?)",
    ).run(id, new Date(stamp).toISOString(), occurred);
  const row = db.prepare("SELECT * FROM ingest WHERE event_id=?").get(id);
  return {
    ...record,
    ingest_seq: row.seq,
    first_observed_at: row.first_observed_at,
    observed_at: row.first_observed_at,
    occurred_at: row.occurred_at,
    metadata_expires_at: new Date(
      Date.parse(row.occurred_at) + 90 * DAY_MS,
    ).toISOString(),
  };
}

// Fields every event row reports an observation state for (contract 3A).
const EVENT_FIELDS = [
  "session_id",
  "agent_id",
  "task_id",
  "request_revision",
  "provider_surface",
  "provider_version",
  "model_name",
  "model_provider",
  "outcome_subject_kind",
  "outcome_subject_id",
  "native_status",
  "outcome",
  "exit_code",
];
const SESSION_FIELDS = [
  "session_id",
  "provider_surface",
  "provider_version",
  "terminal_event_id",
];
const CONTENT_KEYS = ["prompt", "response", "tool_result"];
/** Record fields that hold or derive from selected content; they expire together after 30 days. */
export const CONTENT_FIELDS = [...CONTENT_KEYS, "summary", "content_digest"];

function fieldObservations(values, fields) {
  return JSON.stringify(
    Object.fromEntries(
      fields.map((field) => [
        field,
        values[field] === null || values[field] === undefined
          ? {
              status: "unobserved",
              reason: "not_in_hook_payload",
              evidence_refs: [],
            }
          : {
              status: "observed",
              reason: null,
              evidence_refs: ["native-hook"],
            },
      ]),
    ),
  );
}

/** The core columns of one indexed record; values a hook does not send stay null. */
export function eventColumns(record) {
  let tool = null;
  if (record.kind === "tool-result" && typeof record.tool_result === "string")
    try {
      tool = JSON.parse(record.tool_result);
    } catch {
      // A malformed result keeps its outcome unobserved.
    }
  const values = {
    session_id: record.session_id ?? null,
    agent_id: record.agent_id ?? null,
    task_id: null,
    request_revision: record.request_revision ?? null,
    provider_surface: null,
    provider_version: null,
    model_name: null,
    model_provider: null,
    outcome_subject_kind: record.kind === "tool-result" ? "tool_call" : null,
    outcome_subject_id:
      record.kind === "tool-result" ? (record.call_id ?? null) : null,
    native_status: null,
    outcome: typeof tool?.outcome === "string" ? tool.outcome : null,
    exit_code: Number.isSafeInteger(tool?.exit_code) ? tool.exit_code : null,
  };
  const content = CONTENT_KEYS.map((key) => record[key]).find(
    (value) => typeof value === "string",
  );
  const occurred = Date.parse(record.occurred_at);
  return {
    ...values,
    event_id: record.event_id,
    provider: record.provider,
    session_key: `${record.provider}/${record.session_id}`,
    occurrence_id: record.delivery_id ?? null,
    native_kind: record.kind,
    kind: record.kind,
    parser_version: record.parser_version ?? null,
    occurred_at: record.occurred_at,
    observed_at: record.first_observed_at ?? record.observed_at,
    sequence: record.ingest_seq,
    source_cursor:
      record.transcript?.bytes != null ? String(record.transcript.bytes) : null,
    field_observations: fieldObservations(values, EVENT_FIELDS),
    selected_content: content ?? null,
    summary: record.summary ?? null,
    content_expires_at: content
      ? new Date(occurred + 30 * DAY_MS).toISOString()
      : null,
    metadata_expires_at: record.metadata_expires_at,
    record: JSON.stringify(record),
  };
}

const EVENT_COLUMNS = [
  "event_id",
  "provider",
  "provider_surface",
  "model_name",
  "model_provider",
  "session_key",
  "session_id",
  "agent_id",
  "task_id",
  "request_revision",
  "occurrence_id",
  "native_kind",
  "kind",
  "provider_version",
  "parser_version",
  "occurred_at",
  "observed_at",
  "sequence",
  "source_cursor",
  "outcome_subject_kind",
  "outcome_subject_id",
  "native_status",
  "outcome",
  "exit_code",
  "field_observations",
  "selected_content",
  "summary",
  "content_expires_at",
  "metadata_expires_at",
  "record",
];

/** Store one indexed event and its session row; a known event ID is left as it is. */
export function storeEvent(db, record, { generation } = {}) {
  const columns = eventColumns(record);
  db.prepare(
    `INSERT INTO sessions (session_key, provider, session_id, parser_version, completeness, lineage_observations, field_observations, metadata_expires_at)
     VALUES (?, ?, ?, ?, 'partial', ?, ?, ?)
     ON CONFLICT (session_key) DO UPDATE SET
       parser_version = excluded.parser_version,
       metadata_expires_at = max(coalesce(sessions.metadata_expires_at, ''), excluded.metadata_expires_at)`,
  ).run(
    columns.session_key,
    record.provider,
    record.session_id ?? null,
    columns.parser_version,
    JSON.stringify({
      parent: { status: "unobserved", reason: "no_native_relation_payload" },
      children: { status: "unobserved", reason: "no_native_relation_payload" },
    }),
    fieldObservations(
      { session_id: record.session_id ?? null },
      SESSION_FIELDS,
    ),
    columns.metadata_expires_at,
  );
  const inserted = db
    .prepare(
      `INSERT OR IGNORE INTO events (${EVENT_COLUMNS.join(", ")}) VALUES (${EVENT_COLUMNS.map(() => "?").join(", ")})`,
    )
    .run(...EVENT_COLUMNS.map((name) => columns[name])).changes;
  if (record.transcript?.path && generation !== undefined)
    db.prepare(
      `INSERT INTO capture_cursors (provider, session_key, session_id, source_identity, source_format, offset_or_revision, head_digest, observed_generation)
       VALUES (?, ?, ?, ?, 'native-transcript', ?, NULL, ?)
       ON CONFLICT (provider, session_key, source_identity) DO UPDATE SET
         offset_or_revision = CASE WHEN CAST(excluded.offset_or_revision AS INTEGER) > CAST(capture_cursors.offset_or_revision AS INTEGER)
           THEN excluded.offset_or_revision ELSE capture_cursors.offset_or_revision END,
         observed_generation = excluded.observed_generation`,
    ).run(
      record.provider,
      columns.session_key,
      record.session_id ?? null,
      record.transcript.path,
      record.transcript.bytes == null ? null : String(record.transcript.bytes),
      generation,
    );
  return inserted > 0;
}

/** The stored record of an event, or null. */
export function storedEvent(db, eventId) {
  const row = db
    .prepare("SELECT record FROM events WHERE event_id=?")
    .get(eventId);
  return row ? JSON.parse(row.record) : null;
}

/** Captured session records ordered by ingest, observations included, for analysis. */
export function sessionSnapshot(root) {
  return withSessionTransaction(root, (db) => {
    const records = db
      .prepare("SELECT record FROM events ORDER BY sequence")
      .all()
      .map(({ record }) => JSON.parse(record));
    const seen = new Set(records.map((record) => record.event_id));
    for (const file of observationFiles(root))
      for (const record of readSpoolFile(file)) {
        if (!indexable(record)) continue;
        const id = record.observation_id;
        if (seen.has(id)) continue;
        const indexed = indexSessionRecord(db, record);
        if (indexed.ingest_seq) {
          seen.add(id);
          records.push(indexed);
        }
      }
    return {
      records: records.sort((a, b) => a.ingest_seq - b.ingest_seq),
      high_watermark: db
        .prepare(
          "SELECT COALESCE((SELECT seq FROM sqlite_sequence WHERE name='ingest'),0) AS n",
        )
        .get().n,
      purge_generation: runtimeValue(db, "purge_generation", 0),
    };
  });
}
export const readSessionRecords = (root) => sessionSnapshot(root).records;

/** Atomic replacement of a file in the same directory. */
export function replaceSessionFile(file, value) {
  const temporary = `${file}.tmp-${randomUUID()}`;
  let fd;
  try {
    fd = fs.openSync(temporary, "wx", 0o600);
    fs.writeFileSync(fd, value);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    fs.renameSync(temporary, file);
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
    fs.rmSync(temporary, { force: true });
  }
}

/**
 * Expiry of captured data: content after 30 days, metadata after 90 days or
 * before an explicit purge floor. Expired IDs keep a marker so a redelivery is
 * not revived. Analysis data is expired by the analysis store's own purge.
 * `daily: false` leaves the once-a-day run due, for a caller that only makes room.
 */
export function purgeSessions(
  root,
  { now = Date.now(), before, daily = true } = {},
) {
  const at = Number(new Date(now));
  if (
    !Number.isFinite(at) ||
    (before !== undefined && !Number.isFinite(Date.parse(before)))
  )
    throw Error("Invalid session retention boundary.");
  const metadataCut = new Date(at - 90 * DAY_MS).toISOString();
  const contentCut = new Date(at - 30 * DAY_MS).toISOString();
  return withSessionTransaction(root, (db) => {
    const result = { content_expired: 0, metadata_deleted: 0 };
    const previousFloor = runtimeValue(db, "purge_before", 0);
    const floor = Math.max(previousFloor, before ? Date.parse(before) : 0);
    const floorIso = new Date(floor).toISOString();
    setRuntimeValue(db, "purge_before", floor);
    if (daily) setRuntimeValue(db, "purged_at", at);
    const stale = db
      .prepare(
        "SELECT event_id FROM ingest WHERE occurred_at < ? OR occurred_at <= ?",
      )
      .all(floorIso, metadataCut)
      .map(({ event_id: id }) => id);
    const contentRows = db
      .prepare(
        "SELECT event_id, record FROM events WHERE (selected_content IS NOT NULL OR summary IS NOT NULL) AND occurred_at <= ?",
      )
      .all(contentCut);
    if (floor > previousFloor || stale.length || contentRows.length)
      setRuntimeValue(
        db,
        "purge_generation",
        runtimeValue(db, "purge_generation", 0) + 1,
      );
    result.metadata_deleted = db
      .prepare("DELETE FROM events WHERE occurred_at < ? OR occurred_at <= ?")
      .run(floorIso, metadataCut).changes;
    // After the delete, so the markers reuse its pages: growing a full file
    // would fail the size check and roll the whole purge back.
    for (const id of stale) setRuntimeValue(db, "expired:" + id, true);
    const strip = db.prepare(
      "UPDATE events SET selected_content = NULL, summary = NULL, record = ? WHERE event_id = ?",
    );
    for (const row of contentRows) {
      const record = JSON.parse(row.record);
      for (const key of CONTENT_FIELDS) delete record[key];
      record.source_status = "content_expired";
      strip.run(JSON.stringify(record), row.event_id);
      result.content_expired++;
    }
    db.exec(
      "DELETE FROM turn_summary WHERE session NOT IN (SELECT DISTINCT session_key FROM events)",
    );
    db.exec(
      "DELETE FROM capture_cursors WHERE session_key NOT IN (SELECT session_key FROM events)",
    );
    db.exec(
      "DELETE FROM sessions WHERE session_key NOT IN (SELECT session_key FROM events)",
    );
    // The marker's key names a session, so it leaves with the other metadata.
    db.prepare(
      "DELETE FROM capture_state WHERE key LIKE 'pending-refused:%' AND (json_extract(value, '$.at') < ? OR json_extract(value, '$.at') <= ?)",
    ).run(floorIso, metadataCut);
    // Observation files: keep valid, unexpired lines and an explicit gap for unreadable ones.
    for (const file of observationFiles(root)) {
      const input = readSpoolFile(file);
      const records = input.filter(indexable);
      const gaps =
        input.invalid_lines +
        Number(input.incomplete) +
        (input.length - records.length);
      const kept = [];
      if (gaps) {
        const stamp = new Date(at).toISOString();
        const stat = fs.statSync(file);
        kept.push(
          indexSessionRecord(db, {
            observation_id: identityDigest(
              db,
              JSON.stringify([
                path.basename(file),
                stat.mtimeMs,
                stat.size,
                "parser-gap",
              ]),
            ),
            kind: "capture-gap",
            observed_at: stamp,
            occurred_at: stamp,
            gap_count: gaps,
            reason_category: "parser_error",
            content_mode: "metadata_only",
            leaves: [],
          }),
        );
      }
      for (const record of records) {
        const indexed = indexSessionRecord(db, record);
        const source = Date.parse(indexed.occurred_at);
        if (!indexed.ingest_seq || source < floor || source + 90 * DAY_MS <= at)
          result.metadata_deleted++;
        else kept.push(indexed);
      }
      const output = kept
        .map((record) => `${JSON.stringify(record)}\n`)
        .join("");
      if (output !== fs.readFileSync(file, "utf8"))
        replaceSessionFile(file, output);
    }
    db.prepare(
      "DELETE FROM ingest WHERE occurred_at < ? OR occurred_at <= ?",
    ).run(floorIso, metadataCut);
    result.purge_before = floor;
    return result;
  });
}
