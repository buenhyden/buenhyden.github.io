// Scheduled deterministic analysis of captured sessions. Each completed
// Asia/Seoul day is one window; a run analyses every completed window after the
// last one it finished (catch-up), under a fenced lease, and commits one result
// per window to analysis.sqlite3 (purpose session-analysis). Proposals are
// review candidates, never policy or evidence.
// Policy: .agents/governance/agent-operation.md (Session Analysis).
import { readObservations } from "./observation.mjs";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";

import { openContractStore } from "./contract-store.mjs";
import {
  ingestAllPending,
  sessionKeys,
  sessionStatus,
} from "./session-capture.mjs";
import {
  probeSessionPurpose,
  purgeSessions,
  readSessionRuntime,
  runtimePath,
  runtimeValue,
  sessionDigest,
  sessionSnapshot,
  sessionStorageBytes,
  SESSION_LIMITS,
  withSessionReader,
} from "./session-store.mjs";
import { workspaceLayout } from "./workspace-layout.mjs";

export const POLICY_EDITION = "analysis-3";
// A leaf this slow in two or more runs of one window is a slow-leaf proposal.
export const SLOW_LEAF_MS = 60 * 1000;
export const MAX_WINDOWS_PER_RUN = 31;
export const LEASE_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000; // Asia/Seoul has no daylight saving time.
// Notice when the last success is older than this, so a dead schedule is visible.
const STALE_SUCCESS_MS = 2 * DAY_MS;
export const ANALYSIS_PURPOSE = "session-analysis";

const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const kstDay = (ms) => new Date(ms + KST_OFFSET_MS).toISOString().slice(0, 10);
const dayStart = (day) => Date.parse(`${day}T00:00:00Z`) - KST_OFFSET_MS;

/**
 * Contract core tables (shared-memory contract 2.0.0, stores[2]). Columns past
 * the core fields, analysis_windows, analysis_lease and expired_candidates are
 * the extensions.blog set named in the runtime profile.
 */
export const ANALYSIS_SCHEMA = `
CREATE TABLE analysis_runs (
  id TEXT PRIMARY KEY,
  input_high_watermark INTEGER,
  window_start TEXT,
  window_end TEXT,
  policy_version TEXT NOT NULL,
  state TEXT NOT NULL,
  started_at TEXT NOT NULL,
  finished_at TEXT,
  unobserved_reason TEXT,
  trigger TEXT NOT NULL,
  windows TEXT NOT NULL,
  input_status TEXT
);
CREATE TABLE analysis_cursors (
  source TEXT PRIMARY KEY,
  high_watermark INTEGER NOT NULL,
  observed_generation INTEGER NOT NULL,
  last_success_at TEXT,
  last_completed_window TEXT,
  batch TEXT,
  fencing_token INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE analysis_windows (
  window TEXT PRIMARY KEY,
  analysis_key TEXT NOT NULL,
  result TEXT NOT NULL
);
CREATE TABLE candidates (
  id TEXT PRIMARY KEY,
  revision TEXT NOT NULL,
  source_refs TEXT NOT NULL,
  problem TEXT NOT NULL,
  proposal TEXT,
  risk TEXT,
  acceptance TEXT,
  created_at TEXT NOT NULL,
  decided_at TEXT,
  expires_at TEXT,
  window TEXT NOT NULL REFERENCES analysis_windows (window),
  position INTEGER NOT NULL,
  pattern TEXT NOT NULL,
  record TEXT NOT NULL
);
CREATE TABLE candidate_reviews (
  candidate_id TEXT PRIMARY KEY,
  revision TEXT,
  source_digest TEXT,
  decision TEXT NOT NULL,
  reviewer TEXT,
  decided_at TEXT,
  state TEXT,
  record TEXT NOT NULL
);
CREATE TABLE promotion_outbox (
  candidate_id TEXT PRIMARY KEY,
  generation INTEGER NOT NULL,
  reviewed_revision TEXT NOT NULL,
  source_digest TEXT,
  target_revision INTEGER,
  idempotency_key TEXT NOT NULL UNIQUE,
  state TEXT NOT NULL CHECK (state IN ('pending', 'done')),
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT
);
CREATE TABLE analysis_lease (id INTEGER PRIMARY KEY CHECK (id = 1), lease TEXT);
CREATE TABLE expired_candidates (candidate_id TEXT PRIMARY KEY);`;

function openAnalysis(root, mode, { recover = false } = {}) {
  if (mode === "write")
    probeSessionPurpose(workspaceLayout(root).analysisDb, undefined, {
      recover,
    });
  return openContractStore(root, ANALYSIS_PURPOSE, { mode });
}

/** One write transaction on analysis.sqlite3 with the contract's commit-time recheck. */
export function withAnalysisTransaction(
  root,
  operation,
  { recover = false } = {},
) {
  const store = openAnalysis(root, "write", { recover });
  try {
    store.db.exec("PRAGMA secure_delete=ON");
    return store.write((db) => operation(db, store.identity));
  } finally {
    store.close();
  }
}

/** A read-only look at analysis.sqlite3; null when the workspace has no store yet. */
export function withAnalysisReader(root, operation) {
  let store;
  try {
    store = openAnalysis(root, "read");
  } catch (error) {
    if (error.code === "MIGRATION_REQUIRED") return operation(null);
    throw error;
  }
  try {
    return operation(store.db, store.identity);
  } finally {
    store.close();
  }
}

/** Authenticate each existing component before accessing a workspace runtime path. */
export const assertAnalysisPath = (root, relative = "") =>
  runtimePath(root, relative);
const cancelFile = (root) => runtimePath(root, "analysis-cancel-request");

const json = (value) =>
  value === null || value === undefined ? null : JSON.parse(value);

/** The state the CLI and runs read, composed from the cursor and the latest run. */
function readState(db) {
  if (!db) return {};
  const cursor = db
    .prepare("SELECT * FROM analysis_cursors WHERE source = 'sessions'")
    .get();
  const run = db
    .prepare(
      "SELECT * FROM analysis_runs ORDER BY started_at DESC, rowid DESC LIMIT 1",
    )
    .get();
  return {
    ...(cursor && {
      cursor_seq: cursor.high_watermark,
      last_completed_window: cursor.last_completed_window,
      batch: json(cursor.batch),
      fencing_token: cursor.fencing_token,
      ...(cursor.last_success_at && {
        last_success_at: cursor.last_success_at,
      }),
    }),
    ...(run && {
      last_run: {
        trigger: run.trigger,
        started_at: run.started_at,
        finished_at: run.finished_at,
        status: run.state,
        error: run.unobserved_reason,
        windows: JSON.parse(run.windows),
        input_status: run.input_status,
      },
    }),
  };
}

function writeCursor(db, identity, state) {
  db.prepare(
    `INSERT INTO analysis_cursors (source, high_watermark, observed_generation, last_success_at, last_completed_window, batch, fencing_token)
     VALUES ('sessions', ?, ?, ?, ?, ?, ?)
     ON CONFLICT (source) DO UPDATE SET high_watermark = excluded.high_watermark,
       observed_generation = excluded.observed_generation, last_success_at = excluded.last_success_at,
       last_completed_window = excluded.last_completed_window, batch = excluded.batch,
       fencing_token = excluded.fencing_token`,
  ).run(
    state.cursor_seq ?? 0,
    identity.generation,
    state.last_success_at ?? null,
    state.last_completed_window ?? null,
    state.batch ? JSON.stringify(state.batch) : null,
    state.fencing_token ?? 0,
  );
}

const readLease = (db) =>
  json(
    db?.prepare("SELECT lease FROM analysis_lease WHERE id = 1").get()?.lease,
  );
const writeLease = (db, lease) =>
  db
    .prepare(
      "INSERT INTO analysis_lease (id, lease) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET lease = excluded.lease",
    )
    .run(lease ? JSON.stringify(lease) : null);

/** Store one window result: the result row and one candidate row per proposal. */
function writeWindow(root, db, day, output) {
  const { proposals, ...result } = output;
  db.prepare(
    "INSERT INTO analysis_windows (window, analysis_key, result) VALUES (?, ?, ?) ON CONFLICT (window) DO UPDATE SET analysis_key = excluded.analysis_key, result = excluded.result",
  ).run(day, output.analysis_key, JSON.stringify(result));
  db.prepare("DELETE FROM candidates WHERE window = ?").run(day);
  const insert = db.prepare(
    "INSERT INTO candidates (id, revision, source_refs, problem, proposal, risk, acceptance, created_at, decided_at, expires_at, window, position, pattern, record) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?)",
  );
  proposals.forEach((proposal, position) =>
    insert.run(
      proposal.proposal_id,
      sessionDigest(root, JSON.stringify({ window: day, ...proposal })),
      JSON.stringify(proposal.source_event_ids ?? []),
      proposal.problem,
      proposal.proposed_change ?? null,
      proposal.risk ?? null,
      proposal.acceptance_test ?? null,
      proposal.created_at ?? new Date(dayStart(day) + DAY_MS).toISOString(),
      proposal.metadata_expires_at ?? null,
      day,
      position,
      proposal.pattern,
      JSON.stringify(proposal),
    ),
  );
}

function group(map, key, record, leaf) {
  const entry = map.get(key) ?? { records: [], durations: [] };
  entry.records.push(record);
  if (leaf) entry.durations.push(leaf.duration_ms);
  map.set(key, entry);
}

const describe = (records) =>
  [
    ...new Set(
      records.map(
        (record) =>
          `${record.check} (${record.environment}) at ${record.candidate?.slice(0, 10) ?? "unknown"}`,
      ),
    ),
  ].join("; ");

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
};

const normalize = (text) =>
  text.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim();

/**
 * Deterministic patterns for one window. Prompt text is untrusted data: it is
 * counted and quoted briefly, never followed.
 * ponytail: repeats are exact matches after normalisation; near-duplicates need
 * a similarity rule chosen from real misses.
 */
export function analyseWindow(root, day, { records, highWatermark } = {}) {
  if (!records) {
    const snapshot = sessionSnapshot(root);
    records = snapshot.records;
    highWatermark = snapshot.high_watermark;
  }
  records = records.filter(
    (record) => record.ingest_seq <= (highWatermark ?? Infinity),
  );
  const from = dayStart(day);
  const to = from + DAY_MS;
  const inWindow = (event) => {
    const at = Date.parse(event.observed_at ?? event.captured_at);
    return at >= from && at < to;
  };
  const sessions = sessionKeys(root);
  const prompts = new Map();
  const gaps = [];
  let eventCount = 0;
  let watermark = "";
  for (const session of sessions) {
    const windowEvents = records
      .filter(
        (event) =>
          !event.observation_id &&
          event.provider === session.provider &&
          event.session_id === session.session_id,
      )
      .filter(inWindow);
    if (!windowEvents.length) continue;
    eventCount += windowEvents.length;
    for (const event of windowEvents) {
      if (event.captured_at > watermark) watermark = event.captured_at;
      if (event.kind !== "prompt" || !event.prompt) continue;
      const key = sessionDigest(root, normalize(event.prompt));
      const entry = prompts.get(key) ?? {
        excerpt: event.prompt.slice(0, 120),
        events: [],
        sessions: new Set(),
      };
      entry.events.push(event.event_id);
      entry.sessions.add(`${event.provider}:${event.session_id}`);
      prompts.set(key, entry);
    }
    const status = sessionStatus(root, session);
    if (status.missing_prompts.length || status.partial_lines)
      gaps.push({
        session: `${status.provider}:${status.session_id}`,
        missing_prompts: status.missing_prompts,
        partial_lines: status.partial_lines,
        source_event_ids: windowEvents.map((event) => event.event_id),
      });
  }
  const observations = records.filter(
    (record) => record.observation_id && inWindow(record),
  );
  for (const record of observations)
    if (record.observed_at > watermark) watermark = record.observed_at;
  const failures = new Map();
  const slow = new Map();
  for (const record of observations) {
    // Only a failure counts: a cancelled, skipped or incomplete run is not a defect.
    const failing = record.leaves.filter((leaf) => leaf.outcome === "fail");
    const keys =
      record.outcome !== "fail"
        ? []
        : failing.length
          ? failing.map((leaf) => `${record.kind}:${leaf.name}`)
          : [`${record.kind}:${record.check}`];
    for (const key of keys) group(failures, key, record);
    for (const leaf of record.leaves)
      if (leaf.duration_ms >= SLOW_LEAF_MS)
        group(slow, `${record.kind}:${leaf.name}`, record, leaf);
  }
  const analysisKey = sha256(
    JSON.stringify([
      day,
      watermark,
      eventCount,
      observations.length,
      POLICY_EDITION,
    ]),
  );
  const proposal = (pattern, fields) => ({
    proposal_id: sha256(
      `${day}:${pattern}:${fields.pattern_key ?? fields.source_event_ids.join(",")}`,
    ).slice(0, 16),
    pattern,
    created_at: new Date(to).toISOString(),
    metadata_expires_at: new Date(
      Math.min(
        ...records
          .filter((record) =>
            fields.source_event_ids.includes(
              record.event_id ?? record.observation_id,
            ),
          )
          .map((record) =>
            Date.parse(
              record.metadata_expires_at ??
                new Date(
                  Date.parse(
                    record.occurred_at ??
                      record.observed_at ??
                      record.captured_at,
                  ) +
                    90 * DAY_MS,
                ).toISOString(),
            ),
          ),
      ),
    ).toISOString(),
    ...fields,
    decision: "pending-review",
  });
  const owners = (records) =>
    [...new Set(records.map((record) => record.task).filter(Boolean))].join(
      ", ",
    ) || "unassigned: review --decision task:<id> names the owning Task";
  const proposals = [
    ...[
      ...Map.groupBy(
        records.filter(
          (record) =>
            inWindow(record) &&
            record.kind === "tool-result" &&
            typeof record.tool_result === "string",
        ),
        (record) => record.tool_name ?? "unknown-tool",
      ),
    ].flatMap(([tool, items]) => {
      const failures = items.filter((item) => {
        // A malformed result line counts as no failure rather than failing the window.
        let result;
        try {
          result = JSON.parse(item.tool_result);
        } catch {
          return false;
        }
        return (
          !["expected_negative", "cancelled"].includes(
            result.reason_category,
          ) &&
          result.outcome !== "expected_failure" &&
          ((typeof result.exit_code === "number" && result.exit_code !== 0) ||
            result.outcome === "fail")
        );
      });
      if (failures.length < 2) return [];
      return [
        proposal("tool-problem", {
          pattern_key: tool,
          problem: `${tool} returned failure status in ${failures.length} observed calls.`,
          source_event_ids: failures.map((item) => item.event_id),
          frequency: failures.length,
          conditions: `Observed tool ${tool}; call IDs are source correlations, not proof of cause.`,
          owner: "Review in the owning Task before a Skill or harness change.",
          hypothesis:
            "Hypothesis: tool usage, permissions or environment may need correction; unclassified causes remain unknown.",
          proposed_change:
            "Compare the linked call outcomes and test a narrowly scoped tool or Skill improvement.",
          risk: "Expected negative tests and unrelated causes must not become a false defect.",
          acceptance_test:
            "The same tool operation succeeds on equivalent inputs without suppressing expected negative checks.",
        }),
      ];
    }),
    ...[...prompts]
      .filter(([, entry]) => entry.sessions.size >= 2)
      .map(([key, entry]) =>
        proposal("repeated-instruction", {
          pattern_key: key,
          problem: `The same instruction was given in ${entry.sessions.size} sessions on ${day}.`,
          source_event_ids: entry.events,
          frequency: entry.events.length,
          conditions: `Sessions ${[...entry.sessions].join(", ")}`,
          excerpt: entry.excerpt,
          hypothesis:
            "Hypothesis: a shared rule, memory or Skill could carry this instruction.",
          proposed_change:
            "Review whether a memory or a Task should hold this instruction.",
          risk: "A repeated instruction may be deliberate; promoting it may freeze a one-off choice.",
          acceptance_test:
            "After the change, the instruction no longer needs repeating in new sessions.",
        }),
      ),
    ...gaps.map((gap) =>
      proposal("capture-gap", {
        pattern_key: gap.session,
        problem: `Session ${gap.session} has ${gap.missing_prompts.length} uncaptured prompt(s) and ${gap.partial_lines} partial line(s).`,
        source_event_ids: gap.source_event_ids,
        frequency: gap.missing_prompts.length + gap.partial_lines,
        conditions: gap.session,
        hypothesis:
          "Hypothesis: a hook did not run or a writer stopped mid-line.",
        proposed_change:
          "Check the hook trust, settings and capture diagnostics for this session.",
        risk: "Low; diagnosis only.",
        acceptance_test:
          "New sessions report no missing prompts or partial lines.",
      }),
    ),
    ...[...failures]
      .filter(([, entry]) => entry.records.length >= 2)
      .map(([key, entry]) =>
        proposal("repeated-failure", {
          pattern_key: key,
          problem: `${key} failed in ${entry.records.length} runs on ${day}.`,
          source_event_ids: entry.records.map(
            (record) => record.observation_id,
          ),
          frequency: entry.records.length,
          conditions: describe(entry.records),
          owner: owners(entry.records),
          hypothesis:
            "Hypothesis: a defect, a flaky test or an environment fault repeats; the candidates and causes show which.",
          proposed_change:
            "Reproduce on the recorded candidate and fix the cause in the owning Task.",
          risk: "A repeated failure on different candidates may be different causes.",
          acceptance_test: `${key} passes on the next runs of the same check.`,
        }),
      ),
    ...[...slow]
      .filter(([, entry]) => entry.records.length >= 2)
      .map(([key, entry]) =>
        proposal("slow-leaf", {
          pattern_key: key,
          problem: `${key} took at least ${SLOW_LEAF_MS / 1000} s in ${entry.records.length} runs on ${day} (longest ${Math.round(Math.max(...entry.durations) / 1000)} s).`,
          durations: {
            samples: entry.durations.length,
            median_ms: median(entry.durations),
            max_ms: Math.max(...entry.durations),
            basis:
              "wall time of slow runs only, possibly under concurrent load; not calibrated",
          },
          source_event_ids: entry.records.map(
            (record) => record.observation_id,
          ),
          frequency: entry.records.length,
          conditions: describe(entry.records),
          owner: owners(entry.records),
          hypothesis:
            "Hypothesis: the leaf does serial work, such as a full-tree scan or process start, that a narrower input or a fixture could avoid.",
          proposed_change:
            "Profile the leaf alone, then narrow its input without dropping a guarantee.",
          risk: "A faster leaf that checks less is a regression, not a gain.",
          acceptance_test:
            "The leaf's duration falls on the same check and candidate class while its assertions are unchanged.",
        }),
      ),
  ];
  return {
    window: day,
    analysis_key: analysisKey,
    policy_edition: POLICY_EDITION,
    input: {
      sessions: sessions.length,
      events: eventCount,
      observations: observations.length,
      watermark: watermark || null,
      high_watermark: highWatermark,
      metadata_expires_at: new Date(
        Math.min(
          to + 90 * DAY_MS,
          ...records
            .filter(inWindow)
            .map((record) =>
              Date.parse(
                record.metadata_expires_at ??
                  new Date(
                    Date.parse(
                      record.occurred_at ??
                        record.observed_at ??
                        record.captured_at,
                    ) +
                      90 * DAY_MS,
                  ).toISOString(),
              ),
            ),
        ),
      ).toISOString(),
    },
    proposals,
  };
}

/** Lease acquisition, takeover and every commit share one analysis transaction. */
export function acquireAnalysisLease(root, now = Date.now()) {
  return withAnalysisTransaction(root, (db) => {
    const prior = readLease(db);
    if (prior && Date.parse(prior.expires_at) > now) return null;
    const state = readState(db);
    const token = Math.max(state.fencing_token ?? 0, prior?.token ?? 0) + 1;
    const lease = {
      token,
      holder: randomUUID(),
      pid: process.pid,
      process_started_at: new Date(
        Date.now() - process.uptime() * 1000,
      ).toISOString(),
      workspace: root,
      expires_at: new Date(now + LEASE_MS).toISOString(),
    };
    const identity = {
      generation: db
        .prepare("SELECT value FROM store_meta WHERE key = 'generation'")
        .get().value,
    };
    writeCursor(db, identity, { ...state, fencing_token: token });
    writeLease(db, lease);
    return lease;
  });
}

const ownsLease = (db, lease, now) => {
  const held = readLease(db);
  return (
    held?.token === lease.token &&
    held?.holder === lease.holder &&
    Date.parse(held.expires_at) > now
  );
};

export function releaseAnalysisLease(root, lease) {
  return withAnalysisTransaction(root, (db) => {
    const held = readLease(db);
    if (held?.token !== lease.token || held?.holder !== lease.holder)
      return false;
    writeLease(db, null);
    return true;
  });
}

/**
 * Expiry of analysis data from its sources: a window and its candidates end at
 * 90 days or with their sources; a decided candidate 30 days after its review.
 * Removed candidates keep a marker, so a later run does not bring them back.
 */
export function purgeAnalysis(root, { now = Date.now() } = {}) {
  const at = Number(new Date(now));
  // Read once and close: occurrence times and expiry markers of the sources.
  const { floor, occurred, expired } = withSessionReader(root, (sessions) => ({
    floor: runtimeValue(sessions, "purge_before", 0),
    occurred: new Map(
      (sessions
        ? sessions.prepare("SELECT event_id, occurred_at FROM ingest").all()
        : []
      ).map(({ event_id: id, occurred_at: at }) => [id, Date.parse(at)]),
    ),
    expired: new Set(
      (sessions
        ? sessions
            .prepare("SELECT key FROM capture_state WHERE key LIKE 'expired:%'")
            .all()
        : []
      ).map(({ key }) => key.slice("expired:".length)),
    ),
  }));
  const sourceCeiling = (ids) =>
    Math.min(
      Infinity,
      ...ids
        .map((id) => (expired.has(id) ? 0 : occurred.get(id) + 90 * DAY_MS))
        .filter(Number.isFinite),
    );
  return withAnalysisTransaction(root, (db) => {
    const result = {
      windows_deleted: 0,
      candidates_deleted: 0,
      reviews_deleted: 0,
    };
    const reviews = new Map(
      db
        .prepare(
          "SELECT candidate_id, state, decided_at, record FROM candidate_reviews",
        )
        .all()
        .map((row) => [row.candidate_id, row]),
    );
    const expire = db.prepare(
      "INSERT OR IGNORE INTO expired_candidates (candidate_id) VALUES (?)",
    );
    for (const { window: day, result: text } of db
      .prepare("SELECT window, result FROM analysis_windows")
      .all()) {
      const value = JSON.parse(text);
      const created = Date.parse(`${day}T00:00:00+09:00`);
      const sourceExpiry = Date.parse(
        value.input?.metadata_expires_at ?? value.metadata_expires_at,
      );
      const candidates = db
        .prepare(
          "SELECT id, created_at, expires_at, source_refs FROM candidates WHERE window = ?",
        )
        .all(day);
      const expires = Math.min(
        created + 90 * DAY_MS,
        Number.isFinite(sourceExpiry) ? sourceExpiry : Infinity,
        ...candidates.map((candidate) =>
          sourceCeiling(JSON.parse(candidate.source_refs)),
        ),
      );
      const remove = created < floor || expires <= at;
      for (const candidate of candidates) {
        const review = reviews.get(candidate.id);
        const closed =
          review?.state === "completed"
            ? Date.parse(review.decided_at)
            : Infinity;
        const candidateCreated = Date.parse(candidate.created_at);
        const sourceLimit = Date.parse(candidate.expires_at);
        const candidateExpires = Math.min(
          candidateCreated + 90 * DAY_MS,
          Number.isFinite(sourceLimit) ? sourceLimit : expires,
          sourceCeiling(JSON.parse(candidate.source_refs)),
          closed + 30 * DAY_MS,
        );
        if (remove || candidateExpires <= at || candidateCreated < floor) {
          expire.run(candidate.id);
          db.prepare("DELETE FROM candidates WHERE id = ?").run(candidate.id);
          result.candidates_deleted++;
          if (review) {
            db.prepare(
              "DELETE FROM candidate_reviews WHERE candidate_id = ?",
            ).run(candidate.id);
            db.prepare(
              "DELETE FROM promotion_outbox WHERE candidate_id = ?",
            ).run(candidate.id);
            result.reviews_deleted++;
          }
        }
      }
      if (remove) {
        db.prepare("DELETE FROM analysis_windows WHERE window = ?").run(day);
        result.windows_deleted++;
      }
    }
    // Reviews whose candidate is gone follow their own recorded lifetime.
    for (const [id, review] of reviews) {
      if (db.prepare("SELECT 1 FROM candidates WHERE id = ?").get(id)) continue;
      const record = JSON.parse(review.record);
      const created = Date.parse(
        record.candidate_created_at ?? record.reviewed_at,
      );
      const ceiling = Date.parse(record.candidate_expires_at);
      const closed =
        review.state === "completed"
          ? Date.parse(record.reviewed_at)
          : Infinity;
      const expires = Math.min(
        Number.isFinite(ceiling) ? ceiling : Infinity,
        created + 90 * DAY_MS,
        closed + 30 * DAY_MS,
      );
      if (!Number.isFinite(created) || created < floor || expires <= at) {
        db.prepare("DELETE FROM candidate_reviews WHERE candidate_id = ?").run(
          id,
        );
        db.prepare("DELETE FROM promotion_outbox WHERE candidate_id = ?").run(
          id,
        );
        result.reviews_deleted++;
      }
    }
    db.prepare("DELETE FROM analysis_runs WHERE started_at <= ?").run(
      new Date(at - 90 * DAY_MS).toISOString(),
    );
    return result;
  });
}

export async function runAnalysis(
  root,
  { now = Date.now(), attempts = 3, backoffMs = 500, trigger = "manual" } = {},
) {
  if (!Number.isInteger(attempts) || attempts < 1 || attempts > 3)
    throw Error("Analysis retry limit must be 1..3.");
  const lease = acquireAnalysisLease(root, now);
  if (!lease)
    return { status: "skipped", reason: "another run holds the lease" };
  const wall = Date.now(),
    logicalNow = () => now + Date.now() - wall;
  const startedAt = new Date(now).toISOString(),
    runId = randomUUID(),
    done = [];
  let status = "succeeded",
    error = null,
    pending = 0;
  let inputCount = 0;
  let highWatermark = null;
  const cancelled = () => fs.existsSync(cancelFile(root));
  try {
    // Pending events of sessions that never captured again enter before the snapshot.
    ingestAllPending(root, { now: new Date(now) });
    purgeSessions(root, { now });
    purgeAnalysis(root, { now });
    const snapshot = sessionSnapshot(root),
      today = kstDay(now);
    let state = withAnalysisReader(root, readState);
    let batch =
      state.batch?.purge_generation === snapshot.purge_generation
        ? state.batch
        : null;
    if (!batch) {
      const additions = snapshot.records
        .filter((r) => r.ingest_seq > (state.cursor_seq ?? 0))
        .slice(0, 10_000);
      const high = additions.at(-1)?.ingest_seq ?? snapshot.high_watermark;
      const days = new Set(
        additions
          .filter((r) => r.ingest_seq <= high)
          .map((r) => kstDay(Date.parse(r.observed_at ?? r.captured_at)))
          .filter((d) => d < today),
      );
      const first = state.last_completed_window
        ? kstDay(dayStart(state.last_completed_window) + DAY_MS)
        : (firstCapturedDay(root, snapshot.records) ?? today);
      // Retained sources span at most 90 days; process only 31 windows in this invocation.
      for (
        let day =
          first < kstDay(now - 90 * DAY_MS) ? kstDay(now - 90 * DAY_MS) : first;
        day < today;
        day = kstDay(dayStart(day) + DAY_MS)
      )
        days.add(day);
      batch = {
        high_watermark: high,
        purge_generation: snapshot.purge_generation,
        remaining: [...days].sort(),
      };
    }
    highWatermark = batch.high_watermark;
    const records = snapshot.records.filter(
      (r) => r.ingest_seq <= batch.high_watermark,
    );
    inputCount = records.filter(
      (r) => kstDay(Date.parse(r.observed_at ?? r.captured_at)) < today,
    ).length;
    for (const day of batch.remaining.slice(0, MAX_WINDOWS_PER_RUN)) {
      if (cancelled()) {
        status = "cancelled";
        break;
      }
      let result;
      for (let attempt = 1; ; attempt++)
        try {
          result = analyseWindow(root, day, {
            records,
            highWatermark: batch.high_watermark,
          });
          break;
        } catch (failure) {
          if (attempt >= attempts) throw failure;
          await new Promise((resolve) =>
            setTimeout(resolve, backoffMs * attempt),
          );
        }
      const purgeGeneration = readSessionRuntime(root).purge_generation ?? 0;
      const committed = withAnalysisTransaction(root, (db, identity) => {
        if (
          !ownsLease(db, lease, logicalNow()) ||
          cancelled() ||
          purgeGeneration !== batch.purge_generation
        )
          return false;
        const previous = readState(db);
        const nextBatch = {
          ...batch,
          remaining: batch.remaining.filter((d) => d !== day),
        };
        const output = { ...result, run: { trigger, started_at: startedAt } };
        output.proposals = output.proposals.filter(
          (proposal) =>
            !db
              .prepare(
                "SELECT 1 FROM expired_candidates WHERE candidate_id = ?",
              )
              .get(proposal.proposal_id),
        );
        if (
          sessionStorageBytes(root) +
            2 * Buffer.byteLength(JSON.stringify(output)) >
          SESSION_LIMITS.bytes
        )
          throw Error("Analysis storage quota exceeded.");
        const next = {
          ...previous,
          fencing_token: lease.token,
          batch: nextBatch.remaining.length ? nextBatch : null,
          last_completed_window: [previous.last_completed_window, day]
            .filter(Boolean)
            .sort()
            .at(-1),
          cursor_seq: nextBatch.remaining.length
            ? (previous.cursor_seq ?? 0)
            : batch.high_watermark,
        };
        // The result and the cursor commit together.
        writeWindow(root, db, day, output);
        writeCursor(db, identity, next);
        return next;
      });
      if (!committed) {
        status = cancelled() ? "cancelled" : "fenced";
        break;
      }
      state = committed;
      batch = { ...batch, remaining: batch.remaining.filter((d) => d !== day) };
      done.push(day);
    }
    pending =
      batch.remaining.length +
      snapshot.records.filter((r) => r.ingest_seq > batch.high_watermark)
        .length;
  } catch (failure) {
    status = "failed";
    error = /^[A-Z][A-Z0-9_]{1,63}$/u.test(failure?.code ?? "")
      ? failure.code
      : "ANALYSIS_INPUT_OR_STORAGE_FAILURE";
  }
  withAnalysisTransaction(root, (db, identity) => {
    if (!ownsLease(db, lease, logicalNow())) {
      status = "fenced";
      return;
    }
    const latest = readState(db);
    db.prepare(
      "INSERT INTO analysis_runs (id, input_high_watermark, window_start, window_end, policy_version, state, started_at, finished_at, unobserved_reason, trigger, windows, input_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(
      runId,
      highWatermark,
      done[0] ?? null,
      done.at(-1) ?? null,
      POLICY_EDITION,
      status,
      startedAt,
      new Date().toISOString(),
      error,
      trigger,
      JSON.stringify(done),
      inputCount ? "analysed" : "no-input",
    );
    writeCursor(db, identity, {
      ...latest,
      ...(status === "succeeded" &&
        inputCount > 0 && { last_success_at: startedAt }),
    });
    writeLease(db, null);
  });
  fs.rmSync(cancelFile(root), { force: true });
  return {
    status,
    input_status: inputCount ? "analysed" : "no-input",
    windows: done,
    pending,
    error,
  };
}

function firstCapturedDay(root, records) {
  let earliest = null;
  for (const event of records)
    if (!event.observation_id && (!earliest || event.captured_at < earliest))
      earliest = event.captured_at;
  for (const record of readObservations(root, 0, Infinity))
    if (!earliest || record.observed_at < earliest)
      earliest = record.observed_at;
  return earliest ? kstDay(Date.parse(earliest)) : null;
}

export function requestCancel(root) {
  const file = cancelFile(root);
  fs.mkdirSync(workspaceLayout(root).runtime, { recursive: true, mode: 0o700 });
  fs.writeFileSync(file, new Date().toISOString());
}

export function analysisState(root) {
  return withAnalysisReader(root, (db) => ({
    state: readState(db),
    lease: readLease(db),
    windows: db
      ? db
          .prepare("SELECT window FROM analysis_windows ORDER BY window")
          .all()
          .map(({ window }) => `${window}.json`)
      : [],
  }));
}

/** Recorded proposal decisions, keyed by proposal ID. */
export function readReviews(root) {
  return withAnalysisReader(root, (db) =>
    Object.fromEntries(
      (db
        ? db.prepare("SELECT candidate_id, record FROM candidate_reviews").all()
        : []
      ).map(({ candidate_id: id, record }) => [id, JSON.parse(record)]),
    ),
  );
}

export function reviewCoversProposal(record, proposal) {
  return (
    record?.state === "completed" &&
    record.reviewed_revision === proposal.revision
  );
}

/**
 * One line for session start: the last run did not succeed, no run succeeded
 * recently, or proposals are waiting for a decision.
 */
export function analysisNotice(root, now = Date.now()) {
  const { state } = analysisState(root);
  const run = state.last_run;
  if (!run) return null;
  if (run.status !== "succeeded" && run.status !== "skipped")
    return `Session analysis: last run ${run.status} at ${run.finished_at}. Check node scripts/ops/session-analysis.mjs status.`;
  if (
    !state.last_success_at ||
    now - Date.parse(state.last_success_at) > STALE_SUCCESS_MS
  )
    return `Session analysis: no successful run since ${state.last_success_at ?? "setup"}. Check the scheduled task.`;
  const reviews = readReviews(root);
  const waiting = pendingProposals(root).filter(
    (item) => !reviewCoversProposal(reviews[item.proposal_id], item),
  ).length;
  if (waiting)
    return `Session analysis: ${waiting} proposal(s) wait for a decision. Run node scripts/ops/session-analysis.mjs status.`;
  return null;
}

/** Committed window results as [window, result] pairs, proposals from candidate rows. */
function windowResults(root) {
  return withAnalysisReader(root, (db) =>
    db
      ? db
          .prepare(
            "SELECT window, result FROM analysis_windows ORDER BY window",
          )
          .all()
          .map(({ window, result }) => [
            window,
            {
              ...JSON.parse(result),
              proposals: db
                .prepare(
                  "SELECT record FROM candidates WHERE window = ? ORDER BY position",
                )
                .all(window)
                .map(({ record }) => JSON.parse(record)),
            },
          ])
      : [],
  );
}

/** Proposals across all windows with their current revision. */
export function pendingProposals(root) {
  const results = windowResults(root);
  const reviews = readReviews(root);
  return results.flatMap(([window, result]) =>
    result.proposals.map((proposal) => {
      const snapshot = { window, ...proposal };
      const prior = reviews[snapshot.proposal_id]?.reviewed_revision;
      // Existing reviewed SHA revisions remain valid only for the identical legacy snapshot.
      const legacy = prior && prior === sha256(JSON.stringify(snapshot));
      return {
        ...snapshot,
        revision: legacy
          ? prior
          : sessionDigest(root, JSON.stringify(snapshot)),
      };
    }),
  );
}

const OBSERVED_PATTERNS = new Set(["repeated-failure", "slow-leaf"]);
// ponytail: two later samples are the floor for "not-recurred"; raise with real variance data.
const MIN_EFFECT_SAMPLES = 2;

/**
 * After a memory or Task decision, did the pattern come back? Only samples
 * after the decision count. Too few samples stay "unobserved", never a success,
 * and "not-recurred" is an observation, not proof that the change caused it.
 */
export function proposalEffects(root) {
  const reviews = readReviews(root);
  const proposals = pendingProposals(root);
  const effects = {};
  for (const review of Object.values(reviews)) {
    if (review.state !== "completed" || review.decision === "reject") continue;
    const proposal = proposals.find(
      (item) => item.proposal_id === review.proposal_id,
    );
    if (!proposal) continue;
    const since = Date.parse(review.reviewed_at);
    let samples = 0;
    let recurrences = 0;
    const after = [];
    // A decision without a readable time has no "after"; it stays unobserved.
    const known = Number.isFinite(since);
    if (known && OBSERVED_PATTERNS.has(proposal.pattern)) {
      for (const record of readObservations(root, since, Infinity)) {
        const leaf = (record.leaves ?? []).find(
          (item) => `${record.kind}:${item.name}` === proposal.pattern_key,
        );
        if (!leaf && `${record.kind}:${record.check}` !== proposal.pattern_key)
          continue;
        // A cancelled, blocked or unmeasured run says nothing either way.
        const outcome = leaf ? leaf.outcome : record.outcome;
        if (outcome !== "pass" && outcome !== "fail") continue;
        if (proposal.pattern === "slow-leaf") {
          // A run that failed early never did the slow work, so only a pass compares.
          if (outcome !== "pass" || !Number.isFinite(leaf?.duration_ms))
            continue;
          after.push(leaf.duration_ms);
          if (leaf.duration_ms >= SLOW_LEAF_MS) recurrences += 1;
        } else if (outcome === "fail") recurrences += 1;
        samples += 1;
      }
    } else if (known) {
      // Session patterns are judged per later window that had session input.
      for (const [window, result] of windowResults(root)) {
        if (window <= kstDay(since) || !result.input?.sessions) continue;
        samples += 1;
        if (
          result.proposals.some(
            (item) =>
              item.pattern === proposal.pattern &&
              // A capture gap is keyed by one session, which never comes back;
              // any later gap is a recurrence of the pattern.
              (proposal.pattern === "capture-gap" ||
                item.pattern_key === proposal.pattern_key),
          )
        )
          recurrences += 1;
      }
    }
    effects[review.proposal_id] = {
      pattern: proposal.pattern,
      pattern_key: proposal.pattern_key,
      decision: review.decision,
      since: review.reviewed_at,
      samples,
      recurrences,
      ...(after.length && { median_ms_after: median(after) }),
      status: recurrences
        ? "recurred"
        : samples >= MIN_EFFECT_SAMPLES
          ? "not-recurred"
          : "unobserved",
    };
  }
  return effects;
}

// These are source-validity ceilings, not automatic deletion of reviewed memory.
const CONTENT_AGE_MS = 30 * DAY_MS;
const METADATA_AGE_MS = 90 * DAY_MS;

/** Bind a review to the existing proposal and the original source times, never review time. */
export function proposalSource(root, proposal) {
  const ids = new Set(proposal.source_event_ids);
  const found = new Map();
  const collect = (record, content) => {
    const id = record.event_id ?? record.observation_id;
    if (!ids.has(id)) return;
    const observed = Date.parse(
      record.first_observed_at ?? record.captured_at ?? record.observed_at,
    );
    const occurred = Date.parse(record.occurred_at);
    const at =
      Number.isFinite(occurred) && occurred <= observed ? occurred : observed;
    if (!Number.isFinite(at)) return;
    if (!found.has(id) || at < found.get(id).at) found.set(id, { at, content });
  };
  withSessionReader(root, (db) => {
    const row = db?.prepare("SELECT record FROM events WHERE event_id = ?");
    for (const id of ids) {
      const stored = row?.get(id);
      if (!stored) continue;
      const record = JSON.parse(stored.record);
      collect(
        record,
        ["prompt", "response", "tool_result"].some(
          (k) => typeof record[k] === "string",
        ) || record.source_status === "content_expired",
      );
    }
  });
  for (const record of readObservations(root, 0, Infinity))
    collect(record, false);
  if (!ids.size || found.size !== ids.size)
    throw new Error("Proposal source events are unavailable.");
  return {
    kind: "analysis",
    proposal_id: proposal.proposal_id,
    window: proposal.window,
    revision: proposal.revision,
    source_expires_at: new Date(
      Math.min(
        ...[...found.values()].map(
          ({ at, content }) =>
            at + (content ? CONTENT_AGE_MS : METADATA_AGE_MS),
        ),
      ),
    ).toISOString(),
  };
}

/** No session body is copied into memory. Missing or expired evidence never becomes current. */
export function proposalSourceStatus(root, ref) {
  if (
    !ref ||
    !/^\d{4}-\d{2}-\d{2}$/u.test(ref.window ?? "") ||
    !/^[a-f0-9]{64}$/u.test(ref.revision ?? "") ||
    typeof ref.proposal_id !== "string"
  )
    return "unavailable";
  if (
    Number.isFinite(Date.parse(ref.source_expires_at)) &&
    Date.parse(ref.source_expires_at) <= Date.now()
  )
    return "content_expired";
  try {
    const proposal = pendingProposals(root).find(
      (item) =>
        item.window === ref.window && item.proposal_id === ref.proposal_id,
    );
    if (!proposal) return "unavailable";
    const { revision: _revision, ...snapshot } = proposal;
    if (
      proposal.revision !== ref.revision &&
      sha256(JSON.stringify(snapshot)) !== ref.revision
    )
      return "changed";
    const current = proposalSource(root, proposal);
    if (Date.parse(current.source_expires_at) <= Date.now())
      return "content_expired";
    return current.source_expires_at === ref.source_expires_at
      ? "current"
      : "changed";
  } catch {
    return "unavailable";
  }
}
