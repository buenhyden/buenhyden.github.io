#!/usr/bin/env node
/**
 * Shared workspace memory: one SQLite store per clone, read and written through
 * this CLI by every provider and worktree. Memory is decision context; it is never
 * Task evidence, approval or a status source. Policy: .agents/governance/agent-operation.md.
 *
 *   node scripts/ops/workspace-memory.mjs <command> [options]
 *
 * init | where | add | update | get | query | set-eligibility | revalidate | usage | backup
 */
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { backup as sqliteBackup, DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";
import { proposalSourceStatus } from "../lib/runtime/session-analysis.mjs";
import {
  createContractStore,
  openContractStore,
} from "../lib/runtime/contract-store.mjs";
import {
  readIdentity,
  readStoreMeta,
  WorkspaceIdentityError,
} from "../lib/runtime/workspace-identity.mjs";
import {
  WorkspaceLayoutError,
  workspaceLayout,
} from "../lib/runtime/workspace-layout.mjs";

const MiB = 1024 * 1024;
export const MEMORY_CONTRACT_VERSION = "2.0.0";
export const LIMITS = Object.freeze({
  "short-term": 64 * MiB,
  "long-term": 128 * MiB,
  domain: 256 * MiB,
  perDomain: 64 * MiB,
  revision: 256 * 1024,
  databaseBytes: 1024 * MiB,
});
export const QUERY_LIMITS = Object.freeze({
  results: 50,
  bytes: 256 * 1024,
  ms: 5000,
});
const TIERS = ["short-term", "long-term", "domain"];
const ELIGIBILITY = [
  "candidate",
  "current",
  "needs-review",
  "superseded",
  "withdrawn",
];
// Ordered: a reader sees a memory only at or below its ceiling.
const SENSITIVITY = ["public", "internal", "restricted"];
// Bounds for the store directory: the database, its WAL and shared-memory files, one
// backup and one in-flight backup with its own sidecars.
export const FILE_BOUNDS = Object.freeze({
  count: 8,
  walBytes: 64 * MiB,
  backupBytes: LIMITS.databaseBytes,
  directoryBytes: 4096 * MiB,
});
// The body keys each tier must carry; status and verdict copies belong to Tasks.
const BODY_REQUIRED = {
  "short-term": ["context"],
  "long-term": ["claim", "applies_when"],
  domain: ["symptom", "resolution"],
};
const BODY_FORBIDDEN = ["status", "result", "acceptance", "approved", "pass"];
const NOTICE =
  "Memory is decision context, never Task evidence, approval or status.";

export class MemoryError extends Error {
  constructor(code, message, exitCode, details = {}) {
    super(message);
    Object.assign(this, { code, exitCode, details });
  }
}
const fail = (code, message, exitCode = 1, details) => {
  throw new MemoryError(code, message, exitCode, details);
};

const git = (cwd, args) =>
  execFileSync("git", ["-C", cwd, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: sanitizedGitEnv(),
  }).trim();

/** Every worktree of one clone resolves to the canonical workspace root's store. */
export function resolveStore(cwd = process.cwd()) {
  let layout;
  try {
    layout = workspaceLayout(cwd);
  } catch (error) {
    if (error instanceof WorkspaceLayoutError)
      fail("MEMORY_UNAVAILABLE", error.message, 5);
    throw error;
  }
  return {
    root: layout.root,
    dir: layout.memory,
    db: layout.memoryDb,
    backup: path.join(layout.memory, "backup.sqlite3"),
  };
}

// Linux statfs magic numbers for NFS, CIFS, SMB2 and SMB, and 9p: WSL2 mounts a
// Windows drive (/mnt/d) as 9p, where a Windows writer ignores a WSL SQLite lock
// and the WSL commit then fails with a disk I/O error (observed 2026-11-24).
const NETWORK_FILESYSTEMS = new Set([
  0x6969, 0xff534d42, 0xfe534d42, 0x517b, 0x01021997,
]);

/**
 * SQLite WAL needs shared memory on one host, so a network filesystem is refused.
 * ponytail: Windows statfs reports type 0, so a mapped network drive letter passes;
 * only UNC paths are caught there.
 */
export function networkFilesystem(dir, statfs = fs.statfsSync) {
  if (/^(?:[\\/]{2}(?![?.][\\/])|\\\\\?\\UNC\\)/iu.test(dir))
    return "a UNC network path";
  let probe = path.resolve(dir);
  while (!fs.existsSync(probe) && path.dirname(probe) !== probe)
    probe = path.dirname(probe);
  const { type } = statfs(probe);
  return NETWORK_FILESYSTEMS.has(type)
    ? `filesystem type 0x${type.toString(16)}`
    : null;
}

// The WAL-reset race is fixed in 3.51.3 and backported to 3.44.6 and 3.50.7
// (https://www.sqlite.org/wal.html). Writers refuse an engine without the fix.
const LINKED_SQLITE = new DatabaseSync(":memory:")
  .prepare("SELECT sqlite_version() AS v")
  .get().v;
export function walResetFixed(version) {
  const [major, minor, patch] = version.split(".").map(Number);
  if (major !== 3) return major > 3;
  if (minor !== 51)
    return (
      minor > 51 || (minor === 44 && patch >= 6) || (minor === 50 && patch >= 7)
    );
  return patch >= 3;
}

function assertEngine(store) {
  const engine = store.sqliteVersion ?? LINKED_SQLITE;
  if (!walResetFixed(engine))
    fail(
      "MEMORY_UNSUPPORTED_ENGINE",
      `SQLite ${engine} lacks the WAL-reset fix (3.51.3+, or 3.44.6/3.50.7); writes are refused, reads still work.`,
      5,
    );
}

function assertLocalStore(store) {
  const network = networkFilesystem(store.dir);
  if (network)
    fail(
      "MEMORY_UNSUPPORTED_FILESYSTEM",
      `The store at ${store.dir} is on ${network}; SQLite WAL needs a local filesystem on one host.`,
      5,
    );
}

// The store serves workspace memory only; another purpose (a Wiki knowledge DB, say)
// gets its own file. store_meta carries the purpose; a store without it needs migration.
export const STORE_PURPOSE = "workspace-memory";

/**
 * A second name for the store would give SQLite a second WAL and lock set for one
 * database, so a linked directory or a hard-linked database file is refused.
 */
function assertNotAliased(store) {
  const directory = fs.lstatSync(store.dir, { throwIfNoEntry: false });
  if (!directory) return;
  const expected = path.join(
    fs.realpathSync.native(store.root),
    path.basename(store.dir),
  );
  // A directory another process is creating can briefly resolve elsewhere on
  // Windows (see the session store's re-check); a real link stays a link.
  let resolved;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      resolved = fs.realpathSync.native(store.dir);
      if (resolved === expected) break;
    } catch {
      resolved = undefined;
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2);
  }
  if (directory.isSymbolicLink() || resolved !== expected)
    fail(
      "MEMORY_STORE_ALIAS",
      "The memory directory is a symbolic link or junction.",
      5,
    );
  const file = fs.lstatSync(store.db, { throwIfNoEntry: false });
  if (file && (file.isSymbolicLink() || fs.statSync(store.db).nlink > 1))
    fail(
      "MEMORY_STORE_ALIAS",
      "The memory database has another name (symlink or hard link).",
      5,
    );
}

const LOCK_CODES = new Set([5, 6]); // SQLITE_BUSY, SQLITE_LOCKED

// The contract handle behind each open connection, for its commit-time recheck.
const handles = new WeakMap();

/**
 * Open through the shared-memory contract: identity, store_meta purpose,
 * workspace and generation are checked, and a write is refused unless the
 * workspace is active. A legacy file without store_meta is MIGRATION_REQUIRED;
 * it is never upgraded in place.
 */
function open(store, { readOnly = false, recover = false } = {}) {
  assertLocalStore(store);
  assertNotAliased(store);
  if (!readOnly) assertEngine(store);
  if (!fs.existsSync(store.db))
    fail(
      "MIGRATION_REQUIRED",
      `No memory store at ${store.db}; the workspace needs init or migration.`,
      5,
    );
  // The read-only probe neither rolls back a hot journal nor checkpoints the WAL,
  // so an unreadable file keeps its bytes. A lock is not a verdict: the
  // read-write open waits and checks again. Anything else needs explicit recovery.
  if (!readOnly) {
    let probe;
    try {
      probe = new DatabaseSync(store.db, { readOnly: true });
      probe.prepare("SELECT 1 FROM sqlite_master LIMIT 1").get();
    } catch (error) {
      if (!recover && !LOCK_CODES.has(error?.errcode & 0xff))
        fail(
          "MEMORY_RECOVERY_REQUIRED",
          "The store cannot be read without recovery; nothing was changed. Confirm it is this workspace's store, then run the recover command.",
          5,
        );
    } finally {
      probe?.close();
    }
  }
  let handle;
  try {
    handle = openContractStore(store.root, STORE_PURPOSE, {
      mode: readOnly ? "read" : "write",
    });
  } catch (error) {
    if (error instanceof WorkspaceIdentityError)
      fail(error.code, error.message, 5);
    throw error;
  }
  const { db } = handle;
  handles.set(db, handle);
  if (!readOnly) {
    // A store restored from its DELETE-mode backup returns to WAL on its first
    // write open, after identity, purpose and binding were checked above.
    if (db.prepare("PRAGMA journal_mode").get().journal_mode !== "wal")
      db.exec("PRAGMA journal_mode = WAL");
    // A checkpoint truncates the WAL back to this size instead of leaving it at its peak.
    db.exec(`PRAGMA journal_size_limit = ${FILE_BOUNDS.walBytes}`);
    const pageSize = db.prepare("PRAGMA page_size").get().page_size;
    db.exec(
      `PRAGMA max_page_count = ${Math.floor((store.maxDatabaseBytes ?? LIMITS.databaseBytes) / pageSize)}`,
    );
  }
  return db;
}

/**
 * Contract core tables (shared-memory contract 2.0.0, stores[0]). Columns past
 * the core fields are the extensions.blog set named in the runtime profile.
 * The queries below alias rows back to the CLI's output shape (memory_id,
 * revision, eligibility), so callers and output do not change.
 */
export const MEMORY_SCHEMA = `
CREATE TABLE memory_records (
  id TEXT PRIMARY KEY,
  tier TEXT NOT NULL CHECK (tier IN ('short-term', 'long-term', 'domain')),
  kind TEXT NOT NULL,
  domain_id TEXT,
  current_revision INTEGER NOT NULL,
  lifecycle TEXT NOT NULL,
  source_refs TEXT NOT NULL,
  valid_from TEXT NOT NULL,
  expires_at TEXT,
  owner TEXT NOT NULL,
  sensitivity TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CHECK ((tier = 'domain') = (domain_id IS NOT NULL))
);
CREATE TABLE memory_revisions (
  memory_id TEXT NOT NULL REFERENCES memory_records (id),
  revision INTEGER NOT NULL,
  envelope TEXT NOT NULL,
  payload_bytes INTEGER NOT NULL,
  idempotency_key TEXT UNIQUE,
  created_at TEXT NOT NULL,
  author TEXT NOT NULL,
  request_hash TEXT,
  PRIMARY KEY (memory_id, revision)
);
CREATE TABLE memory_conflicts (
  id INTEGER PRIMARY KEY,
  memory_id TEXT NOT NULL REFERENCES memory_records (id),
  expected_revision INTEGER NOT NULL,
  actual_revision INTEGER NOT NULL,
  candidate_envelope TEXT NOT NULL,
  created_at TEXT NOT NULL,
  author TEXT NOT NULL,
  payload_bytes INTEGER NOT NULL,
  idempotency_key TEXT,
  request_hash TEXT
);
CREATE TABLE memory_sources (
  memory_id TEXT NOT NULL,
  revision INTEGER NOT NULL,
  owner_path TEXT NOT NULL,
  content_digest TEXT,
  source_kind TEXT NOT NULL CHECK (source_kind IN ('file', 'analysis')),
  unresolved_reason TEXT,
  PRIMARY KEY (memory_id, revision, source_kind, owner_path),
  FOREIGN KEY (memory_id, revision) REFERENCES memory_revisions (memory_id, revision)
);
CREATE VIEW memory_usage AS
  WITH sized AS (
    SELECT memory_id, payload_bytes FROM memory_revisions
    UNION ALL SELECT memory_id, payload_bytes FROM memory_conflicts
  )
  SELECT 'tier:' || m.tier AS scope, SUM(x.payload_bytes) AS bytes
    FROM memory_records m JOIN sized x ON x.memory_id = m.id GROUP BY m.tier
  UNION ALL
  SELECT 'domain:' || m.domain_id AS scope, SUM(x.payload_bytes) AS bytes
    FROM memory_records m JOIN sized x ON x.memory_id = m.id
    WHERE m.domain_id IS NOT NULL GROUP BY m.domain_id;`;

// Row shapes the rest of this module reads.
const MEMORY_COLUMNS =
  "id AS memory_id, tier, domain_id, owner, created_at, current_revision AS revision, lifecycle AS eligibility, sensitivity";
const REVISION_COLUMNS =
  "memory_id, revision, created_at, author, json_extract(envelope, '$.source_refs') AS source_refs, json_extract(envelope, '$.body') AS body, payload_bytes AS bytes, idempotency_key, request_hash";
const envelopeOf = (refs, body) => JSON.stringify({ source_refs: refs, body });

const workspaceId = (db) =>
  db.prepare("SELECT value FROM store_meta WHERE key = 'workspace_id'").get()
    ?.value;

/** One memory_sources row per source reference of a revision. */
function recordSources(db, memoryId, revision, refs) {
  const insert = db.prepare(
    "INSERT INTO memory_sources (memory_id, revision, owner_path, content_digest, source_kind, unresolved_reason) VALUES (?, ?, ?, ?, ?, ?)",
  );
  for (const ref of refs)
    if (ref?.kind === "analysis")
      insert.run(
        memoryId,
        revision,
        `analysis/${ref.window}/${ref.proposal_id}`,
        `sha256:${ref.revision}`,
        "analysis",
        null,
      );
    else
      insert.run(
        memoryId,
        revision,
        ref.path,
        ref.digest ?? null,
        "file",
        ref.unresolved ?? null,
      );
}

/**
 * The blob of a source at the worktree's current HEAD: a committed regular,
 * readable file inside the worktree without links. Only the current commit is
 * read, never an older object.
 */
function committedSource(top, relative) {
  if (
    !relative ||
    path.isAbsolute(relative) ||
    relative === ".." ||
    relative.startsWith("../")
  )
    fail(
      "MEMORY_SOURCE_INVALID",
      "Source is outside the caller's worktree.",
      2,
    );
  let current = top;
  try {
    for (const part of relative.split("/")) {
      current = path.join(current, part);
      if (fs.lstatSync(current).isSymbolicLink())
        fail(
          "MEMORY_SOURCE_INVALID",
          "Source uses a symbolic link or junction.",
          2,
        );
    }
    if (!fs.statSync(current).isFile())
      fail("MEMORY_SOURCE_INVALID", "Source is not a regular file.", 2);
    fs.accessSync(current, fs.constants.R_OK);
    const physical = path.relative(
      fs.realpathSync.native(top),
      fs.realpathSync.native(current),
    );
    if (
      !physical ||
      physical === ".." ||
      physical.startsWith(`..${path.sep}`) ||
      path.isAbsolute(physical)
    )
      fail(
        "MEMORY_SOURCE_INVALID",
        "Source resolves outside the caller's worktree.",
        2,
      );
    const entry = git(top, [
      "--literal-pathspecs",
      "ls-tree",
      "-z",
      "HEAD",
      "--",
      relative,
    ]);
    const match = /^100(?:644|755) blob ([0-9a-f]{40,64})\t([\s\S]+)\0$/u.exec(
      entry,
    );
    if (match?.[2] !== relative)
      fail(
        "MEMORY_SOURCE_INVALID",
        "Source is not a committed regular file.",
        2,
      );
    return match[1];
  } catch (error) {
    if (error instanceof MemoryError) throw error;
    fail(
      "MEMORY_SOURCE_INVALID",
      "Source is inaccessible or not a committed regular file.",
      2,
    );
  }
}

/**
 * The content digest of a committed blob. Memory keeps this instead of the blob
 * ID, so a source stays checkable after history is rewritten (P17).
 */
function blobDigest(top, blob) {
  const bytes = execFileSync("git", ["-C", top, "cat-file", "blob", blob], {
    stdio: ["ignore", "pipe", "pipe"],
    env: sanitizedGitEnv(),
    maxBuffer: LIMITS.revision * 64,
  });
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}
const committedDigest = (top, relative) =>
  blobDigest(top, committedSource(top, relative));

const safeRelative = (value) =>
  typeof value === "string" &&
  !value.includes("\\") &&
  !value.split("/").some((part) => !part || part === "." || part === "..");

/** Read-time validity is independent of write admission and never changes stored eligibility. */
function currentSources(store) {
  let top;
  try {
    top = git(store.cwd ?? store.root, ["rev-parse", "--show-toplevel"]);
  } catch {
    // Source-free records still follow their ordinary eligibility/access rules.
  }
  const states = new Map();
  return (sources) => {
    try {
      const refs = JSON.parse(sources);
      if (!Array.isArray(refs)) return "unavailable";
      const each = refs.map((ref) => {
        const key = JSON.stringify(ref);
        if (states.has(key)) return states.get(key);
        let state = "unavailable";
        if (ref?.kind === "analysis")
          state = proposalSourceStatus(store.root, ref);
        else if (
          top &&
          safeRelative(ref?.path) &&
          typeof ref.digest === "string" &&
          /^sha256:[0-9a-f]{64}$/u.test(ref.digest)
        ) {
          try {
            state =
              committedDigest(top, ref.path) === ref.digest
                ? "current"
                : "changed";
          } catch {
            // A source that cannot be checked is never admitted for default reuse.
          }
        }
        states.set(key, state);
        return state;
      });
      return (
        ["content_expired", "unavailable", "changed"].find((state) =>
          each.includes(state),
        ) ?? "current"
      );
    } catch {
      return "unavailable";
    }
  };
}

/** The committed digest of each source in the caller's worktree, so a later change makes it stale. */
function sourceRefs(cwd, sources) {
  if (!sources.length) return [];
  const top = git(cwd, ["rev-parse", "--show-toplevel"]);
  return sources.map((source) => {
    const relative = path
      .relative(path.resolve(top), path.resolve(cwd, source))
      .split(path.sep)
      .join("/");
    return {
      kind: "file",
      path: relative,
      digest: committedDigest(top, relative),
    };
  });
}

const forbiddenKeys = (value) =>
  value && typeof value === "object"
    ? Object.entries(value).flatMap(([key, child]) => [
        ...(BODY_FORBIDDEN.includes(key.toLowerCase()) ? [key] : []),
        ...forbiddenKeys(child),
      ])
    : [];

function validateBody(tier, body) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    fail("MEMORY_BODY_INVALID", "Body must be a JSON object.", 2);
  const missing = BODY_REQUIRED[tier].filter(
    (key) => typeof body[key] !== "string" || !body[key].trim(),
  );
  if (missing.length)
    fail("MEMORY_BODY_INVALID", `${tier} body needs ${missing.join(", ")}.`, 2);
  const copied = forbiddenKeys(body);
  if (copied.length)
    fail(
      "MEMORY_BODY_INVALID",
      `Body cannot copy Task status or verdicts: ${copied.join(", ")}.`,
      2,
    );
}

// Logical size counts every revision and conflict; promotion or dedupe never shrinks it.
const envelopeBytes = (envelope) =>
  Buffer.byteLength(JSON.stringify(envelope), "utf8");
const ordered = (value) =>
  Array.isArray(value)
    ? value.map(ordered)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.keys(value)
            .sort()
            .map((key) => [key, ordered(value[key])]),
        )
      : value;
const requestHash = (request) =>
  createHash("sha256")
    .update(JSON.stringify(ordered(request)))
    .digest("hex");
function keyedRequest(db, key, hash) {
  if (!key) return null;
  const matches = [
    ["memory_revisions", "revision", "revision"],
    ["memory_conflicts", "conflict", "actual_revision"],
  ].flatMap(([table, kind, revision]) =>
    db
      .prepare(
        `SELECT '${kind}' AS kind, memory_id, ${revision} AS revision, request_hash FROM ${table} WHERE idempotency_key = ?`,
      )
      .all(key),
  );
  if (
    matches.some((row) => row.request_hash !== hash) ||
    (matches.length !== 1 && matches.length !== 0)
  )
    fail(
      "MEMORY_IDEMPOTENCY_CONFLICT",
      `Idempotency key ${key} belongs to another request.`,
      2,
    );
  return matches[0] ?? null;
}
function usageOf(db) {
  const usage = { "short-term": 0, "long-term": 0, domain: 0, domains: {} };
  for (const { scope, bytes } of db
    .prepare("SELECT scope, bytes FROM memory_usage")
    .all()) {
    const [kind, name] = [
      scope.slice(0, scope.indexOf(":")),
      scope.slice(scope.indexOf(":") + 1),
    ];
    if (kind === "tier") usage[name] += bytes;
    else usage.domains[name] = bytes;
  }
  return usage;
}
function assertCapacity(db, tier, domain, bytes) {
  if (bytes > LIMITS.revision)
    fail(
      "MEMORY_CAPACITY_EXCEEDED",
      `A revision is ${bytes} bytes; the limit is ${LIMITS.revision}.`,
      3,
    );
  const usage = usageOf(db);
  if (usage[tier] + bytes > LIMITS[tier])
    fail(
      "MEMORY_CAPACITY_EXCEEDED",
      `${tier} would exceed ${LIMITS[tier]} bytes; nothing was written.`,
      3,
    );
  if (domain && (usage.domains[domain] ?? 0) + bytes > LIMITS.perDomain)
    fail(
      "MEMORY_CAPACITY_EXCEEDED",
      `Domain ${domain} would exceed ${LIMITS.perDomain} bytes.`,
      3,
    );
}

function write(db, action) {
  try {
    return handles.get(db).write(() => action());
  } catch (error) {
    if (error instanceof WorkspaceIdentityError)
      fail(error.code, error.message, 5);
    if (/SQLITE_FULL|database or disk is full/u.test(String(error?.message)))
      fail(
        "MEMORY_CAPACITY_EXCEEDED",
        "The store reached its physical limit; nothing was written.",
        3,
      );
    throw error;
  }
}

const now = () => new Date().toISOString();
const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    return fail(
      "MEMORY_BODY_INVALID",
      `Cannot read body JSON ${file}: ${error.message}`,
      2,
    );
  }
};

/**
 * Explicit creation of an empty memory store for this workspace's identity.
 * An existing file is never reused or overwritten (TARGET_COLLISION); a legacy
 * store is converted by the layout migration, not here.
 */
export function init(store) {
  assertLocalStore(store);
  assertNotAliased(store);
  assertEngine(store);
  assertStorageCapacity(store);
  let identity;
  try {
    identity = readIdentity(workspaceLayout(store.root).identity);
    const db = createContractStore(store.db, {
      purpose: STORE_PURPOSE,
      workspaceId: identity.workspace_id,
      generation: identity.generation,
      schema: MEMORY_SCHEMA,
      bindingRoot: fs.realpathSync(store.root),
    });
    db.close();
  } catch (error) {
    if (error instanceof WorkspaceIdentityError)
      fail(error.code, error.message, 5);
    throw error;
  }
  return { created: true, workspace_id: identity.workspace_id, db: store.db };
}

export function add(store, options) {
  const {
    tier,
    owner,
    domain = null,
    sources = [],
    sensitivity = "internal",
  } = options;
  if (!TIERS.includes(tier))
    fail("MEMORY_USAGE", `--tier must be one of ${TIERS.join(", ")}.`, 2);
  if (!owner) fail("MEMORY_USAGE", "--owner is required.", 2);
  if (!SENSITIVITY.includes(sensitivity))
    fail(
      "MEMORY_USAGE",
      `--sensitivity must be one of ${SENSITIVITY.join(", ")}.`,
      2,
    );
  if ((tier === "domain") !== Boolean(domain))
    fail(
      "MEMORY_USAGE",
      "--domain is required for, and only for, the domain tier.",
      2,
    );
  const eligibility = options.eligibility ?? "candidate";
  if (!ELIGIBILITY.includes(eligibility))
    fail("MEMORY_USAGE", `Invalid eligibility ${eligibility}.`, 2);
  // Promotion moves upward only through review (operator decision 2026-11-28): a new
  // memory is never current; set-eligibility promotes it after that review.
  if (eligibility === "current")
    fail(
      "MEMORY_REVIEW_REQUIRED",
      "A new memory cannot start as current; add it as a candidate and promote it with set-eligibility after review.",
      2,
    );
  validateBody(tier, options.body);
  const db = open(store);
  try {
    const refs = sourceRefs(store.cwd ?? store.root, sources);
    let analysisStatus;
    if (options.analysisSource !== undefined) {
      if (options.analysisSource?.kind !== "analysis")
        fail("MEMORY_SOURCE_INVALID", "Analysis source kind is invalid.", 2);
      analysisStatus = proposalSourceStatus(store.root, options.analysisSource);
      refs.push(options.analysisSource);
    }
    const memoryId = options.memoryId ?? `mem-${randomUUID()}`;
    const envelope = {
      schema_version: 1,
      workspace_id: workspaceId(db),
      memory_id: memoryId,
      tier,
      domain_id: domain,
      revision: 1,
      owner,
      source_refs: refs,
      sensitivity,
      body: options.body,
    };
    const bytes = envelopeBytes(envelope);
    const hash = requestHash({
      action: "add",
      tier,
      owner,
      domain,
      memoryId: options.memoryId ?? null,
      refs,
      sensitivity,
      eligibility,
      body: options.body,
    });
    return write(db, () => {
      const replay = keyedRequest(db, options.idempotencyKey, hash);
      if (replay) {
        if (replay.kind !== "revision" || replay.revision !== 1)
          fail(
            "MEMORY_IDEMPOTENCY_CONFLICT",
            "Idempotency key belongs to another operation.",
            2,
          );
        return {
          memory_id: replay.memory_id,
          revision: replay.revision,
          replayed: true,
        };
      }
      if (analysisStatus && analysisStatus !== "current")
        fail(
          "MEMORY_SOURCE_INVALID",
          "Analysis source is unavailable, changed or expired.",
          2,
        );
      if (db.prepare("SELECT 1 FROM memory_records WHERE id = ?").get(memoryId))
        fail(
          "MEMORY_USAGE",
          `Memory ${memoryId} already exists; use update.`,
          2,
        );
      assertCapacity(db, tier, domain, bytes);
      assertStorageCapacity(store);
      const at = now();
      db.prepare(
        "INSERT INTO memory_records (id, tier, kind, domain_id, current_revision, lifecycle, source_refs, valid_from, expires_at, owner, sensitivity, created_at) VALUES (?, ?, 'memory', ?, 1, ?, ?, ?, NULL, ?, ?, ?)",
      ).run(
        memoryId,
        tier,
        domain,
        eligibility,
        JSON.stringify(refs),
        at,
        owner,
        sensitivity,
        at,
      );
      db.prepare(
        "INSERT INTO memory_revisions (memory_id, revision, envelope, payload_bytes, idempotency_key, created_at, author, request_hash) VALUES (?, 1, ?, ?, ?, ?, ?, ?)",
      ).run(
        memoryId,
        envelopeOf(refs, options.body),
        bytes,
        options.idempotencyKey ?? null,
        at,
        owner,
        hash,
      );
      recordSources(db, memoryId, 1, refs);
      return { memory_id: memoryId, revision: 1, bytes };
    });
  } finally {
    db.close();
  }
}

export function update(store, options) {
  const { memoryId, expectedRevision, author, sources = [] } = options;
  if (!memoryId || !Number.isInteger(expectedRevision) || !author)
    fail(
      "MEMORY_USAGE",
      "--id, --expected-revision and --author are required.",
      2,
    );
  const db = open(store);
  try {
    const memory = db
      .prepare(`SELECT ${MEMORY_COLUMNS} FROM memory_records WHERE id = ?`)
      .get(memoryId);
    if (!memory) fail("MEMORY_NOT_FOUND", `No memory ${memoryId}.`, 2);
    validateBody(memory.tier, options.body);
    const refs = sourceRefs(store.cwd ?? store.root, sources);
    const envelope = {
      schema_version: 1,
      workspace_id: workspaceId(db),
      memory_id: memoryId,
      tier: memory.tier,
      domain_id: memory.domain_id,
      revision: expectedRevision + 1,
      owner: memory.owner,
      source_refs: refs,
      sensitivity: memory.sensitivity,
      body: options.body,
    };
    const bytes = envelopeBytes(envelope);
    const hash = requestHash({
      action: "update",
      memoryId,
      expectedRevision,
      author,
      refs,
      body: options.body,
    });
    let staleRevision;
    let conflict;
    try {
      conflict = write(db, () => {
        const replay = keyedRequest(db, options.idempotencyKey, hash);
        if (replay) {
          if (replay.memory_id !== memoryId)
            fail(
              "MEMORY_IDEMPOTENCY_CONFLICT",
              "Idempotency key belongs to another memory.",
              2,
            );
          return replay.kind === "revision"
            ? {
                replay: {
                  memory_id: replay.memory_id,
                  revision: replay.revision,
                },
              }
            : { conflict: { revision: replay.revision, stored: true } };
        }
        const { current_revision: revision } = db
          .prepare("SELECT current_revision FROM memory_records WHERE id = ?")
          .get(memoryId);
        if (revision !== expectedRevision) {
          staleRevision = revision;
          // Keep the incoming body as a conflict when it fits; never last-write-wins.
          try {
            assertCapacity(db, memory.tier, memory.domain_id, bytes);
            assertStorageCapacity(store);
          } catch (error) {
            if (error.code === "MEMORY_CAPACITY_EXCEEDED")
              return { conflict: { revision, stored: false } };
            throw error;
          }
          db.prepare(
            "INSERT INTO memory_conflicts (memory_id, expected_revision, actual_revision, candidate_envelope, created_at, author, payload_bytes, idempotency_key, request_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          ).run(
            memoryId,
            expectedRevision,
            revision,
            envelopeOf(refs, options.body),
            now(),
            author,
            bytes,
            options.idempotencyKey ?? null,
            hash,
          );
          return { conflict: { revision, stored: true } };
        }
        assertCapacity(db, memory.tier, memory.domain_id, bytes);
        assertStorageCapacity(store);
        const at = now();
        db.prepare(
          "INSERT INTO memory_revisions (memory_id, revision, envelope, payload_bytes, idempotency_key, created_at, author, request_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        ).run(
          memoryId,
          revision + 1,
          envelopeOf(refs, options.body),
          bytes,
          options.idempotencyKey ?? null,
          at,
          author,
          hash,
        );
        recordSources(db, memoryId, revision + 1, refs);
        db.prepare(
          "UPDATE memory_records SET current_revision = ?, source_refs = ?, valid_from = ? WHERE id = ?",
        ).run(revision + 1, JSON.stringify(refs), at, memoryId);
        // A changed body was not the one reviewed, so a current memory goes back to review.
        const reviewed = db
          .prepare(
            "UPDATE memory_records SET lifecycle = 'needs-review' WHERE id = ? AND lifecycle = 'current'",
          )
          .run(memoryId).changes;
        return {
          result: {
            memory_id: memoryId,
            revision: revision + 1,
            bytes,
            ...(reviewed ? { eligibility: "needs-review" } : {}),
          },
        };
      });
    } catch (error) {
      if (
        staleRevision === undefined ||
        error.code !== "MEMORY_CAPACITY_EXCEEDED"
      )
        throw error;
      conflict = { conflict: { revision: staleRevision, stored: false } };
    }
    if (conflict.replay) return { ...conflict.replay, replayed: true };
    if (conflict.conflict)
      fail(
        "MEMORY_REVISION_CONFLICT",
        `Expected revision ${expectedRevision}, current ${conflict.conflict.revision}; the incoming body was ${
          conflict.conflict.stored
            ? "kept as a conflict row"
            : "NOT stored (capacity)"
        }.`,
        4,
        {
          current_revision: conflict.conflict.revision,
          conflict_stored: conflict.conflict.stored,
        },
      );
    return conflict.result;
  } finally {
    db.close();
  }
}

const present = (memory, revision) => ({
  ...memory,
  revision_shown: revision.revision,
  author: revision.author,
  source_refs: JSON.parse(revision.source_refs),
  body: JSON.parse(revision.body),
});

// A stored value outside the scale ranks above every ceiling, so it is never shown by default.
function readable(memory, maxSensitivity = "internal") {
  const ceiling = SENSITIVITY.indexOf(maxSensitivity);
  if (ceiling < 0)
    fail(
      "MEMORY_USAGE",
      `--max-sensitivity must be one of ${SENSITIVITY.join(", ")}.`,
      2,
    );
  const level = SENSITIVITY.indexOf(memory.sensitivity);
  return level >= 0 && level <= ceiling;
}

export function get(store, { memoryId, revision, maxSensitivity }) {
  const db = open(store, { readOnly: true });
  try {
    const memory = db
      .prepare(`SELECT ${MEMORY_COLUMNS} FROM memory_records WHERE id = ?`)
      .get(memoryId);
    // Above the ceiling reads exactly like an absent memory.
    if (!memory || !readable(memory, maxSensitivity))
      fail("MEMORY_NOT_FOUND", `No memory ${memoryId}.`, 2);
    const shown = db
      .prepare(
        `SELECT ${REVISION_COLUMNS} FROM memory_revisions WHERE memory_id = ? AND revision = ?`,
      )
      .get(memoryId, revision ?? memory.revision);
    if (!shown)
      fail("MEMORY_NOT_FOUND", `No revision ${revision} of ${memoryId}.`, 2);
    const conflicts = db
      .prepare("SELECT COUNT(*) AS n FROM memory_conflicts WHERE memory_id = ?")
      .get(memoryId).n;
    return {
      notice: NOTICE,
      contract_version: MEMORY_CONTRACT_VERSION,
      workspace_id: workspaceId(db),
      memory: present(memory, shown),
      source_status: currentSources(store)(shown.source_refs),
      conflicts,
    };
  } finally {
    db.close();
  }
}

const fold = (value) => value.normalize("NFKC").toLowerCase();
const texts = (value) =>
  typeof value === "string"
    ? [value]
    : value && typeof value === "object"
      ? Object.values(value).flatMap(texts)
      : [];

/**
 * Lexical match over one stored memory. Every whitespace-separated term must occur
 * as a case-folded substring of the ID, domain, source paths or body values; a
 * term also matches with the text's spacing removed, so Korean spacing variants
 * and two-letter Korean terms match. An exact ID or source path ranks first.
 * ponytail: a linear scan, no derived index; add one when measured latency needs it.
 */
export function textMatch(memory, text) {
  const terms = fold(text).split(/\s+/u).filter(Boolean);
  const refs = JSON.parse(memory.source_refs);
  const sourceNames = refs.map((ref) => ref.path ?? ref.proposal_id ?? "");
  const exact = [memory.memory_id, ...sourceNames].map(fold);
  const haystack = fold(
    [
      memory.memory_id,
      memory.domain_id ?? "",
      ...sourceNames,
      ...texts(JSON.parse(memory.body)),
    ].join("\n"),
  );
  const compact = haystack.replace(/\s+/gu, "");
  if (!terms.every((term) => haystack.includes(term) || compact.includes(term)))
    return null;
  return { exact: terms.some((term) => exact.includes(term)), terms };
}

/** Default reuse requires current source blobs; explicit history preserves stored records.
 * Neither returns a memory above the reader's sensitivity ceiling. With --text, the
 * sensitivity and eligibility filters apply before matching and the source check
 * after it, all on one statement's snapshot; no index or cache holds another copy. */
export function query(
  store,
  { tier, domain, history = false, maxSensitivity, text } = {},
) {
  if (
    (tier !== undefined && !TIERS.includes(tier)) ||
    (domain !== undefined && (typeof domain !== "string" || !domain.trim())) ||
    (text !== undefined &&
      (!String(text).trim() || Buffer.byteLength(String(text)) > 4096))
  )
    fail(
      "MEMORY_USAGE",
      "Query needs a valid tier/domain and at most 4096 bytes of nonempty text.",
      2,
    );
  const started = Date.now();
  const db = open(store, { readOnly: true });
  try {
    const rows = db
      .prepare(
        `SELECT m.id AS memory_id, m.tier, m.domain_id, m.owner, m.created_at,
         m.current_revision AS revision, m.lifecycle AS eligibility, m.sensitivity,
         r.revision AS r_revision, r.author,
         json_extract(r.envelope, '$.source_refs') AS source_refs,
         json_extract(r.envelope, '$.body') AS body,
         (SELECT COUNT(*) FROM memory_conflicts c WHERE c.memory_id = m.id) AS unresolved_conflicts
       FROM memory_records m JOIN memory_revisions r ON r.memory_id = m.id AND r.revision = m.current_revision
       WHERE (? IS NULL OR m.tier = ?) AND (? IS NULL OR m.domain_id = ?)
       ORDER BY m.created_at, m.id`,
      )
      .iterate(tier ?? null, tier ?? null, domain ?? null, domain ?? null);
    const sourcesMatch = currentSources(store);
    const selected = [];
    const excluded = {
      eligibility: 0,
      changed: 0,
      unavailable: 0,
      content_expired: 0,
    };
    let truncated = false;
    for (const memory of rows) {
      if (Date.now() - started >= QUERY_LIMITS.ms) {
        truncated = true;
        break;
      }
      if (!readable(memory, maxSensitivity)) continue;
      if (!history && memory.eligibility !== "current") {
        excluded.eligibility++;
        continue;
      }
      const match = text === undefined ? null : textMatch(memory, text);
      if (text !== undefined && !match) continue;
      const source_status = sourcesMatch(memory.source_refs);
      if (!history && source_status !== "current") {
        excluded[source_status]++;
        continue;
      }
      const {
        r_revision: revision,
        author,
        source_refs: refs,
        body,
        ...metadata
      } = memory;
      selected.push({
        exact: match?.exact ?? false,
        memory: {
          ...present(metadata, { revision, author, source_refs: refs, body }),
          source_status,
          ...(match && {
            selection_reason: match.exact
              ? "exact ID or source path"
              : `all terms matched: ${match.terms.join(", ")}`,
          }),
        },
      });
      if (text !== undefined)
        selected.sort((a, b) => Number(b.exact) - Number(a.exact));
      if (selected.length > QUERY_LIMITS.results) {
        selected.pop();
        truncated = true;
      }
    }
    const result = {
      notice: NOTICE,
      contract_version: MEMORY_CONTRACT_VERSION,
      workspace_id: workspaceId(db),
      scope: { tier: tier ?? null, domain: domain ?? null },
      history,
      ...(text === undefined ? {} : { text, abstained: selected.length === 0 }),
      memories: selected.map(({ memory }) => memory),
      excluded,
      truncated,
      budget: {
        max_results: QUERY_LIMITS.results,
        max_bytes: QUERY_LIMITS.bytes,
        selection_ms: QUERY_LIMITS.ms,
      },
    };
    while (
      Buffer.byteLength(JSON.stringify(result)) > QUERY_LIMITS.bytes &&
      result.memories.length
    ) {
      result.memories.pop();
      result.truncated = true;
    }
    if (text !== undefined) result.abstained = result.memories.length === 0;
    return result;
  } finally {
    db.close();
  }
}

/** Compare-and-swap on revision and the eligibility the caller read; never last-write-wins. */
export function setEligibility(
  store,
  { memoryId, to, from, expectedRevision },
) {
  if (
    !memoryId ||
    !Number.isInteger(expectedRevision) ||
    !ELIGIBILITY.includes(from)
  )
    fail(
      "MEMORY_USAGE",
      "--id, --expected-revision and --from <state> are required.",
      2,
    );
  if (!ELIGIBILITY.includes(to))
    fail("MEMORY_USAGE", `--to must be one of ${ELIGIBILITY.join(", ")}.`, 2);
  const db = open(store);
  try {
    return write(db, () => {
      const memory = db
        .prepare(
          "SELECT current_revision AS revision, lifecycle AS eligibility FROM memory_records WHERE id = ?",
        )
        .get(memoryId);
      if (!memory) fail("MEMORY_NOT_FOUND", `No memory ${memoryId}.`, 2);
      if (memory.revision !== expectedRevision || memory.eligibility !== from)
        fail(
          "MEMORY_REVISION_CONFLICT",
          `Expected revision ${expectedRevision} at ${from}, current ${memory.revision} at ${memory.eligibility}.`,
          4,
        );
      assertStorageCapacity(store);
      db.prepare("UPDATE memory_records SET lifecycle = ? WHERE id = ?").run(
        to,
        memoryId,
      );
      return { memory_id: memoryId, eligibility: to };
    });
  } finally {
    db.close();
  }
}

/** A changed, moved or deleted source takes the memory out of default reads; nothing is deleted. */
export function revalidate(store) {
  const db = open(store);
  try {
    const top = git(store.cwd ?? store.root, ["rev-parse", "--show-toplevel"]);
    const sourcesMatch = currentSources(store);
    const rows = db
      .prepare(
        `SELECT m.id AS memory_id, m.current_revision AS revision,
         json_extract(r.envelope, '$.source_refs') AS source_refs FROM memory_records m
         JOIN memory_revisions r ON r.memory_id = m.id AND r.revision = m.current_revision
         WHERE m.lifecycle = 'current'`,
      )
      .all();
    const stale = rows.filter(
      ({ source_refs: refs }) => sourcesMatch(refs) !== "current",
    );
    // Only a memory unchanged since it was read is marked; a concurrent edit wins.
    const marked = write(db, () => {
      assertStorageCapacity(store);
      return stale
        .filter(
          ({ memory_id: id, revision }) =>
            db
              .prepare(
                "UPDATE memory_records SET lifecycle = 'needs-review' WHERE id = ? AND current_revision = ? AND lifecycle = 'current'",
              )
              .run(id, revision).changes,
        )
        .map(({ memory_id: id }) => id);
    });
    return { needs_review: marked, worktree: top };
  } finally {
    db.close();
  }
}

/** Name each bound the directory exceeds; reporting never deletes or trims. */
export function fileOverruns(files) {
  const over = [];
  if (files.length > FILE_BOUNDS.count)
    over.push(`${files.length} files exceed the bound of ${FILE_BOUNDS.count}`);
  for (const { name, bytes } of files) {
    if (name.endsWith("-wal") && bytes > FILE_BOUNDS.walBytes)
      over.push(
        `${name} is ${bytes} bytes; the WAL bound is ${FILE_BOUNDS.walBytes}`,
      );
    if (name.startsWith("backup.sqlite3") && bytes > FILE_BOUNDS.backupBytes)
      over.push(
        `${name} is ${bytes} bytes; the backup bound is ${FILE_BOUNDS.backupBytes}`,
      );
  }
  return over;
}

function storageFiles(store) {
  const directory = fs.lstatSync(store.dir, { throwIfNoEntry: false });
  if (!directory) return [];
  if (!directory.isDirectory() || directory.isSymbolicLink())
    fail(
      "MEMORY_STORAGE_IO",
      "The memory directory must be a regular directory.",
      3,
    );
  const walk = (relative = "") =>
    fs.readdirSync(path.join(store.dir, relative)).flatMap((leaf) => {
      const name = path.join(relative, leaf);
      const entry = fs.lstatSync(path.join(store.dir, name), {
        throwIfNoEntry: false,
      });
      // SQLite can remove a sidecar between enumeration and metadata inspection.
      if (!entry) return [];
      if (entry.isSymbolicLink() || (!entry.isFile() && !entry.isDirectory()))
        fail(
          "MEMORY_STORAGE_IO",
          `Memory storage contains a nonregular entry: ${name}.`,
          3,
        );
      const row = { name, bytes: entry.size };
      return entry.isDirectory() ? [row, ...walk(name)] : [row];
    });
  return walk();
}

/** Admission for this CLI's writers, not a filesystem quota. Count leftovers too. */
export function storageBudget(store, operation = "write") {
  const files = storageFiles(store);
  const databaseBytes =
    files.find(({ name }) => name === path.basename(store.db))?.bytes ?? 0;
  const databaseLimit = store.maxDatabaseBytes ?? LIMITS.databaseBytes;
  // Reserve a full transaction's WAL at SQLite's smallest page size, including
  // frame headers and WAL-index blocks. Existing WAL bytes are already counted.
  const frames = Math.ceil(databaseLimit / 512);
  const walGrowth = frames * (512 + 24) + 32 + Math.ceil(frames / 4062) * 32768;
  const requiredHeadroom =
    operation === "backup"
      ? 2 * databaseLimit + 65536
      : Math.max(0, databaseLimit - databaseBytes) + walGrowth;
  const totalBytes = files.reduce((total, { bytes }) => total + bytes, 0);
  const budgetBytes = store.maxDirectoryBytes ?? FILE_BOUNDS.directoryBytes;
  return {
    operation,
    total_bytes: totalBytes,
    budget_bytes: budgetBytes,
    required_headroom_bytes: requiredHeadroom,
    write_allowed: totalBytes + requiredHeadroom <= budgetBytes,
  };
}

function assertStorageCapacity(store, operation = "write") {
  const budget = storageBudget(store, operation);
  if (!budget.write_allowed)
    fail(
      "MEMORY_CAPACITY_EXCEEDED",
      `Memory ${operation} needs ${budget.required_headroom_bytes} bytes of headroom within the ${budget.budget_bytes}-byte directory budget; nothing was written.`,
      3,
      budget,
    );
}

export function usage(store) {
  const db = open(store, { readOnly: true });
  try {
    const files = storageFiles(store);
    return {
      workspace_id: workspaceId(db),
      logical: usageOf(db),
      limits: LIMITS,
      files,
      file_bounds: FILE_BOUNDS,
      over_bounds: fileOverruns(files),
      storage_budget: storageBudget(store),
      backup_budget: storageBudget(store, "backup"),
      physical_limit:
        "CLI write admission with reserved headroom; not a filesystem quota",
    };
  } finally {
    db.close();
  }
}

function backupState(db) {
  let meta;
  try {
    meta = readStoreMeta(db);
  } catch {
    fail("MEMORY_BACKUP_FAILED", "Backup store_meta is missing or invalid.", 1);
  }
  if (meta.purpose !== STORE_PURPOSE)
    fail(
      "MEMORY_PURPOSE_MISMATCH",
      `Backup source purpose ${meta.purpose} is not ${STORE_PURPOSE}.`,
      5,
    );
  const count = (table) =>
    db
      .prepare(
        `SELECT COUNT(*) AS count, COALESCE(SUM(payload_bytes), 0) AS bytes FROM ${table}`,
      )
      .get();
  const missing = db
    .prepare(
      "SELECT COUNT(*) AS count FROM memory_records m LEFT JOIN memory_revisions r ON r.memory_id = m.id AND r.revision = m.current_revision WHERE r.memory_id IS NULL",
    )
    .get().count;
  if (missing)
    fail("MEMORY_BACKUP_FAILED", "Backup has missing current revisions.", 1);
  return {
    meta,
    memories: db.prepare("SELECT COUNT(*) AS count FROM memory_records").get()
      .count,
    revisions: count("memory_revisions"),
    conflicts: count("memory_conflicts"),
    sources: db.prepare("SELECT COUNT(*) AS count FROM memory_sources").get()
      .count,
  };
}

/** One container holds every revision; it is replaced only after it verifies. */
export async function backup(store) {
  assertNotAliased(store);
  const directory = fs.lstatSync(store.dir, { throwIfNoEntry: false });
  const sourceFile = fs.lstatSync(store.db, { throwIfNoEntry: false });
  if (
    !directory?.isDirectory() ||
    directory.isSymbolicLink() ||
    !sourceFile?.isFile() ||
    sourceFile.isSymbolicLink()
  )
    fail(
      "MEMORY_BACKUP_FAILED",
      "Backup source is not a regular workspace database.",
      1,
    );
  const db = open(store);
  const temporary = `${store.backup}.tmp-${randomUUID()}`;
  let replaced = false;
  let result;
  try {
    const target = fs.lstatSync(store.backup, { throwIfNoEntry: false });
    if (target && !target.isFile())
      fail(
        "MEMORY_BACKUP_FAILED",
        "Backup target is not a regular file; it was not replaced.",
        1,
      );
    db.exec("BEGIN IMMEDIATE");
    assertStorageCapacity(store, "backup");
    const expected = backupState(db);
    const source = open(store, { readOnly: true });
    try {
      await sqliteBackup(source, temporary);
    } finally {
      source.close();
    }
    const copy = new DatabaseSync(temporary);
    try {
      if (
        copy.prepare("PRAGMA journal_mode = DELETE").get().journal_mode !==
        "delete"
      )
        fail(
          "MEMORY_BACKUP_FAILED",
          "Backup journal could not be consolidated.",
          1,
        );
      if (
        copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok" ||
        copy.prepare("PRAGMA foreign_key_check").get() ||
        JSON.stringify(backupState(copy)) !== JSON.stringify(expected)
      )
        fail(
          "MEMORY_BACKUP_FAILED",
          "Backup verification failed; the previous backup is kept.",
          1,
        );
    } finally {
      copy.close();
    }
    fs.renameSync(temporary, store.backup);
    replaced = true;
    db.exec("COMMIT");
    result = { backup: store.backup, bytes: fs.statSync(store.backup).size };
  } catch (error) {
    let rollbackFailed = false;
    if (db.isTransaction) {
      try {
        db.exec("ROLLBACK");
      } catch {
        rollbackFailed = true;
      }
    }
    let cleanupFailed = false;
    let inspectionFailed = false;
    const leftoverPaths = [];
    for (const suffix of ["", "-wal", "-shm"]) {
      const leftover = `${temporary}${suffix}`;
      try {
        fs.rmSync(leftover, { force: true });
      } catch {
        cleanupFailed = true;
      }
      try {
        if (fs.lstatSync(leftover, { throwIfNoEntry: false }))
          leftoverPaths.push(leftover);
      } catch {
        inspectionFailed = true;
        leftoverPaths.push(leftover);
      }
    }
    if (
      error.code === "MEMORY_CAPACITY_EXCEEDED" &&
      !rollbackFailed &&
      !cleanupFailed
    )
      throw error;
    fail(
      "MEMORY_BACKUP_FAILED",
      `Backup failed (${error.code ?? "failed"}); ${replaced ? "a verified backup replaced the previous file" : "the previous backup is kept"}.`,
      1,
      {
        backup_replaced: replaced,
        cleanup_failed: cleanupFailed,
        inspection_failed: inspectionFailed,
        leftover_paths: leftoverPaths,
        rollback_failed: rollbackFailed,
      },
    );
  } finally {
    db.close();
  }
  return result;
}

const USAGE = `Usage: node scripts/ops/workspace-memory.mjs <command> [options]
  init | where | usage | backup | revalidate | recover
  add --tier <short-term|long-term|domain> --owner <role> --body-file <json> [--domain <id>]
      [--source <path>]... [--eligibility <state>] [--sensitivity <public|internal|restricted>]
      [--idempotency-key <k>]
  update --id <memory> --expected-revision <n> --author <role> --body-file <json> [--source <path>]...
  get --id <memory> [--revision <n>] [--max-sensitivity <level>]
  query [--tier <tier>] [--domain <id>] [--text <terms>] [--history] [--max-sensitivity <level>]
  Reads default to --max-sensitivity internal; --history never lifts it.
  set-eligibility --id <memory> --from <state> --to <state> --expected-revision <n>
  --source paths resolve in the caller's worktree; revalidate compares their current content digest.`;

function parse(argv) {
  const [command, ...rest] = argv;
  const options = { sources: [] };
  for (let index = 0; index < rest.length; index += 1) {
    const flag = rest[index];
    if (flag === "--history") {
      options.history = true;
      continue;
    }
    const value = rest[++index];
    if (value === undefined)
      fail("MEMORY_USAGE", `${flag} needs a value.\n${USAGE}`, 2);
    const key = {
      "--tier": "tier",
      "--owner": "owner",
      "--author": "author",
      "--domain": "domain",
      "--id": "memoryId",
      "--to": "to",
      "--from": "from",
      "--eligibility": "eligibility",
      "--sensitivity": "sensitivity",
      "--max-sensitivity": "maxSensitivity",
      "--idempotency-key": "idempotencyKey",
      "--text": "text",
    }[flag];
    if (key) options[key] = value;
    else if (flag === "--source") options.sources.push(value);
    else if (flag === "--body-file") options.body = readJson(value);
    else if (flag === "--expected-revision" || flag === "--revision")
      options[flag === "--revision" ? "revision" : "expectedRevision"] =
        Number(value);
    else fail("MEMORY_USAGE", `Unknown option ${flag}.\n${USAGE}`, 2);
  }
  return { command, options };
}

export function run(argv, cwd = process.cwd()) {
  const { command, options } = parse(argv);
  const store = { ...resolveStore(cwd), cwd };
  const commands = {
    init: () => init(store),
    where: () => {
      const db = open(store, { readOnly: true });
      try {
        return {
          root: store.root,
          db: store.db,
          workspace_id: workspaceId(db),
          contract_version: MEMORY_CONTRACT_VERSION,
          generation: readStoreMeta(db).generation,
          sqlite_version: db.prepare("SELECT sqlite_version() AS v").get().v,
          wal_reset_fixed: walResetFixed(LINKED_SQLITE),
        };
      } finally {
        db.close();
      }
    },
    add: () => add(store, options),
    update: () => update(store, options),
    get: () => get(store, options),
    query: () => query(store, options),
    "set-eligibility": () => setEligibility(store, options),
    revalidate: () => revalidate(store),
    usage: () => usage(store),
    backup: () => backup(store),
    // Explicit only: a read-write open recovers a hot journal of this own store.
    recover: () => {
      open(store, { recover: true }).close();
      return { recovered: true, db: store.db };
    },
  };
  if (!commands[command]) fail("MEMORY_USAGE", USAGE, 2);
  try {
    return commands[command]();
  } catch (error) {
    throw storageError(error) ?? error;
  }
}

/** A full disk surfaces as SQLITE_IOERR (primary code 10) when the store opens, not SQLITE_FULL. */
export function storageError(error) {
  if (error instanceof MemoryError) return null;
  // SQLITE_READONLY (primary code 8): the file or directory refuses writes.
  if ((error?.errcode & 0xff) === 8)
    return new MemoryError(
      "MEMORY_STORAGE_READONLY",
      `The store refuses writes (${error.errstr ?? error.message}); nothing was written. Reads still work.`,
      3,
    );
  if ((error?.errcode & 0xff) !== 10) return null;
  return new MemoryError(
    "MEMORY_STORAGE_IO",
    `The store cannot use its files (${error.errstr ?? error.message}); check free disk space and retry. A failed write is rolled back.`,
    3,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  Promise.resolve()
    .then(() => run(process.argv.slice(2)))
    .then((result) => {
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    })
    .catch((error) => {
      const known = error instanceof MemoryError;
      process.stderr.write(
        `${JSON.stringify({ error: known ? error.code : "MEMORY_ERROR", message: error.message, ...(error.details ?? {}) })}\n`,
      );
      process.exitCode = known ? error.exitCode : 1;
    });
}

const RECOVERY_CODES = new Set([8, 11, 26]); // SQLITE_READONLY (hot journal), CORRUPT, NOTADB

/** Open a legacy store read-only; a file that needs recovery stops, its bytes untouched. */
function openLegacy(file) {
  let db;
  try {
    db = new DatabaseSync(file, { readOnly: true });
    db.prepare("SELECT COUNT(*) FROM sqlite_master").get();
    return db;
  } catch (error) {
    db?.close();
    if (LOCK_CODES.has(error?.errcode & 0xff))
      fail("BUSY", `${file} is locked.`, 5);
    if (
      RECOVERY_CODES.has(error?.errcode & 0xff) ||
      error?.errcode === undefined
    )
      fail(
        "RECOVERY_REQUIRED",
        `${file} cannot be read without recovery; it was not changed.`,
        5,
      );
    throw error;
  }
}

function legacyMeta(db) {
  const tables = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
    .all()
    .map(({ name }) => name);
  if (
    !["meta", "memories", "revisions", "conflicts"].every((name) =>
      tables.includes(name),
    )
  )
    fail(
      "PURPOSE_MISMATCH",
      "The legacy file is not a workspace-memory store.",
      5,
    );
  const meta = Object.fromEntries(
    db
      .prepare("SELECT key, value FROM meta")
      .all()
      .map(({ key, value }) => [key, value]),
  );
  if (meta.purpose !== undefined && meta.purpose !== STORE_PURPOSE)
    fail("PURPOSE_MISMATCH", `The legacy store purpose is ${meta.purpose}.`, 5);
  return meta;
}

/** The legacy store's workspace_id, which the layout switch adopts; the file is only read. */
export function readLegacyMemoryWorkspaceId(file) {
  const db = openLegacy(file);
  try {
    return legacyMeta(db).workspace_id ?? null;
  } finally {
    db.close();
  }
}

/**
 * A legacy Git-pinned file source becomes the current owner path and content
 * digest only when the file in `sourceRoot` still has the pinned blob; otherwise
 * it stays, unresolved with its reason, instead of being dropped or guessed.
 */
function legacySourceConverter(sourceRoot) {
  const seen = new Map();
  return (ref) => {
    if (ref?.kind === "analysis") return ref;
    const key = JSON.stringify(ref);
    if (seen.has(key)) return seen.get(key);
    let converted = { kind: "file", path: ref?.path ?? null, digest: null };
    if (!sourceRoot || !safeRelative(ref?.path))
      converted.unresolved = "legacy-source-unchecked";
    else {
      // The digest of the pinned blob itself, so a later read compares it with the
      // caller's HEAD as the legacy check did; a blob the repository no longer has
      // stays unresolved.
      try {
        if (!/^[0-9a-f]{40,64}$/u.test(ref.revision ?? ""))
          throw new Error("no blob");
        converted = {
          ...converted,
          digest: blobDigest(sourceRoot, ref.revision),
        };
      } catch {
        converted.unresolved = "legacy-blob-unavailable";
      }
    }
    seen.set(key, converted);
    return converted;
  };
}

const canonical = (value) => JSON.stringify(ordered(value));
const digestOf = (rows) =>
  createHash("sha256").update(canonical(rows)).digest("hex");

/** The mapped content of a legacy or a core store, in one comparable shape. */
function comparable(db, core) {
  const records = db
    .prepare(
      core
        ? "SELECT id, tier, domain_id, owner, created_at, current_revision AS revision, lifecycle AS eligibility, sensitivity FROM memory_records ORDER BY id"
        : "SELECT memory_id AS id, tier, domain_id, owner, created_at, revision, eligibility, sensitivity FROM memories ORDER BY memory_id",
    )
    .all();
  const revisions = db
    .prepare(
      core
        ? "SELECT memory_id, revision, created_at, author, json_extract(envelope, '$.body') AS body, payload_bytes AS bytes, idempotency_key, request_hash FROM memory_revisions ORDER BY memory_id, revision"
        : "SELECT memory_id, revision, created_at, author, body, bytes, idempotency_key, request_hash FROM revisions ORDER BY memory_id, revision",
    )
    .all()
    .map((row) => ({ ...row, body: JSON.parse(row.body) }));
  const conflicts = db
    .prepare(
      core
        ? "SELECT memory_id, expected_revision, actual_revision AS current_revision, created_at, author, json_extract(candidate_envelope, '$.body') AS body, payload_bytes AS bytes, idempotency_key, request_hash FROM memory_conflicts ORDER BY id"
        : "SELECT memory_id, expected_revision, current_revision, created_at, author, body, bytes, idempotency_key, request_hash FROM conflicts ORDER BY id",
    )
    .all()
    .map((row) => ({ ...row, body: JSON.parse(row.body) }));
  return {
    counts: {
      memories: records.length,
      revisions: revisions.length,
      conflicts: conflicts.length,
    },
    keys: {
      memory_ids: records.map(({ id }) => id),
      revisions: revisions.map(
        ({ memory_id: id, revision }) => `${id}#${revision}`,
      ),
      idempotency_keys: [...revisions, ...conflicts]
        .map(({ idempotency_key: key }) => key)
        .filter(Boolean)
        .sort(),
    },
    digest: digestOf({ records, revisions, conflicts }),
  };
}

/**
 * Convert a legacy memory store into a new candidate store. The legacy file is
 * only read; the candidate must not exist. IDs, revisions, idempotency keys,
 * request hashes and times are kept as they are; nothing restarts a TTL or
 * invents a value. Returns a comparison of the mapped content on both sides.
 */
export function migrateLegacyMemory({
  legacyFile,
  candidateFile,
  workspaceId,
  generation,
  sourceRoot,
  bindingRoot,
}) {
  const legacy = openLegacy(legacyFile);
  let candidate;
  try {
    const meta = legacyMeta(legacy);
    if (meta.workspace_id !== workspaceId)
      fail(
        "WORKSPACE_MISMATCH",
        "The legacy store belongs to another workspace.",
        5,
      );
    const convert = legacySourceConverter(sourceRoot);
    const refsOf = (json) => JSON.parse(json).map(convert);
    candidate = createContractStore(candidateFile, {
      purpose: STORE_PURPOSE,
      workspaceId,
      generation,
      schema: MEMORY_SCHEMA,
      bindingRoot,
    });
    candidate.exec("BEGIN IMMEDIATE");
    try {
      const revisionsOf = legacy.prepare(
        "SELECT * FROM revisions WHERE memory_id = ? ORDER BY revision",
      );
      const insertRecord = candidate.prepare(
        "INSERT INTO memory_records (id, tier, kind, domain_id, current_revision, lifecycle, source_refs, valid_from, expires_at, owner, sensitivity, created_at) VALUES (?, ?, 'memory', ?, ?, ?, ?, ?, NULL, ?, ?, ?)",
      );
      const insertRevision = candidate.prepare(
        "INSERT INTO memory_revisions (memory_id, revision, envelope, payload_bytes, idempotency_key, created_at, author, request_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      );
      for (const memory of legacy
        .prepare("SELECT * FROM memories ORDER BY memory_id")
        .all()) {
        const revisions = revisionsOf.all(memory.memory_id);
        const current = revisions.find(
          ({ revision }) => revision === memory.revision,
        );
        if (!current)
          fail(
            "UNSUPPORTED_SCHEMA",
            `Memory ${memory.memory_id} lacks its current revision.`,
            5,
          );
        insertRecord.run(
          memory.memory_id,
          memory.tier,
          memory.domain_id,
          memory.revision,
          memory.eligibility,
          JSON.stringify(refsOf(current.source_refs)),
          current.created_at,
          memory.owner,
          memory.sensitivity,
          memory.created_at,
        );
        for (const revision of revisions) {
          const refs = refsOf(revision.source_refs);
          insertRevision.run(
            revision.memory_id,
            revision.revision,
            envelopeOf(refs, JSON.parse(revision.body)),
            revision.bytes,
            revision.idempotency_key ?? null,
            revision.created_at,
            revision.author,
            revision.request_hash ?? null,
          );
          recordSources(candidate, revision.memory_id, revision.revision, refs);
        }
      }
      const insertConflict = candidate.prepare(
        "INSERT INTO memory_conflicts (id, memory_id, expected_revision, actual_revision, candidate_envelope, created_at, author, payload_bytes, idempotency_key, request_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      );
      for (const conflict of legacy
        .prepare("SELECT * FROM conflicts ORDER BY id")
        .all())
        insertConflict.run(
          conflict.id,
          conflict.memory_id,
          conflict.expected_revision,
          conflict.current_revision,
          envelopeOf(refsOf(conflict.source_refs), JSON.parse(conflict.body)),
          conflict.created_at,
          conflict.author,
          conflict.bytes,
          conflict.idempotency_key ?? null,
          conflict.request_hash ?? null,
        );
      candidate.exec("COMMIT");
    } catch (error) {
      if (candidate.isTransaction) candidate.exec("ROLLBACK");
      throw error;
    }
    const before = comparable(legacy, false);
    const after = comparable(candidate, true);
    return {
      store: STORE_PURPOSE,
      before,
      after: {
        ...after,
        counts: {
          memory_records: after.counts.memories,
          memory_revisions: after.counts.revisions,
          memory_conflicts: after.counts.conflicts,
          memory_sources: candidate
            .prepare("SELECT COUNT(*) AS n FROM memory_sources")
            .get().n,
        },
      },
      unresolved_sources: candidate
        .prepare(
          "SELECT unresolved_reason AS reason, COUNT(*) AS n FROM memory_sources WHERE unresolved_reason IS NOT NULL GROUP BY unresolved_reason",
        )
        .all()
        .map((row) => ({ ...row })),
      equal:
        canonical(before.counts) ===
          canonical({
            memories: after.counts.memories,
            revisions: after.counts.revisions,
            conflicts: after.counts.conflicts,
          }) &&
        canonical(before.keys) === canonical(after.keys) &&
        before.digest === after.digest,
    };
  } finally {
    candidate?.close();
    legacy.close();
  }
}
