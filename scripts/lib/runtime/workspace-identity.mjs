/**
 * Workspace identity, generation state and store access checks from the shared
 * memory contract (.agents/config/shared-memory-contract.json).
 *
 * identity.json holds one workspace_id, the current generation and the state.
 * Every store carries a store_meta table with its own purpose and the same
 * workspace_id and generation. A normal write needs state "active"; maintenance
 * and fenced refuse it; verify_only accepts only a bound verification token.
 * A declared state is a precondition, not a grant: callers recheck at commit.
 */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export const STATES = Object.freeze([
  "uninitialized",
  "active",
  "maintenance",
  "fenced",
  "verify_only",
]);
export const TRANSITIONS = Object.freeze([
  ["uninitialized", "maintenance"],
  ["active", "maintenance"],
  ["maintenance", "fenced"],
  ["fenced", "verify_only"],
  ["verify_only", "active"],
  ["verify_only", "fenced"],
  ["fenced", "maintenance"],
]);
const ALLOWED = new Set(TRANSITIONS.map((pair) => pair.join(">")));
export const PURPOSES = Object.freeze([
  "workspace-memory",
  "session-capture",
  "session-analysis",
]);
export const CONTRACT_VERSION = "2.0.0";
/** Highest storage_revision this code reads and writes. */
export const STORAGE_REVISION = 1;
const SEMVER = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/u;
const WORKSPACE_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;
const REQUIRED_IDENTITY_KEYS = [
  "workspace_id",
  "generation",
  "contract_version",
  "state",
  "started_at",
];
// state_since changes on every transition, so a verification token issued
// before a state change can never be valid again (revoked_before_active).
const IDENTITY_KEYS = [...REQUIRED_IDENTITY_KEYS, "state_since"];
const STORE_META_KEYS = [
  "purpose",
  "workspace_id",
  "generation",
  "contract_version",
  "storage_revision",
];

export class WorkspaceIdentityError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}
const fail = (code, message) => {
  throw new WorkspaceIdentityError(code, message);
};

const isGeneration = (value) => Number.isSafeInteger(value) && value >= 1;
const isTime = (value) =>
  typeof value === "string" && !Number.isNaN(Date.parse(value));
const supportedContract = (value) =>
  SEMVER.test(value ?? "") &&
  value.split(".")[0] === CONTRACT_VERSION.split(".")[0];

/** A validated identity object; unknown keys are refused so nothing else rides along. */
export function validateIdentity(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value))
    fail("UNSUPPORTED_SCHEMA", "identity.json must be one JSON object.");
  const extra = Object.keys(value).filter(
    (key) => !IDENTITY_KEYS.includes(key),
  );
  if (extra.length)
    fail("UNSUPPORTED_SCHEMA", `identity.json has unknown keys: ${extra}.`);
  if (
    typeof value.workspace_id !== "string" ||
    !WORKSPACE_ID.test(value.workspace_id)
  )
    fail("UNSUPPORTED_SCHEMA", "workspace_id must be a lowercase UUID.");
  if (!isGeneration(value.generation))
    fail("UNSUPPORTED_SCHEMA", "generation must be a positive integer.");
  if (!supportedContract(value.contract_version))
    fail(
      "UNSUPPORTED_SCHEMA",
      `contract_version ${value.contract_version} is not supported.`,
    );
  if (!STATES.includes(value.state))
    fail("UNSUPPORTED_SCHEMA", `state ${value.state} is unknown.`);
  if (!isTime(value.started_at))
    fail("UNSUPPORTED_SCHEMA", "started_at must be an ISO time.");
  if (value.state_since !== undefined && !isTime(value.state_since))
    fail("UNSUPPORTED_SCHEMA", "state_since must be an ISO time.");
  return Object.freeze({ ...value });
}

/** The identity, or MIGRATION_REQUIRED when the workspace has none yet. */
export function readIdentity(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT")
      fail("MIGRATION_REQUIRED", `${file} does not exist.`);
    throw error;
  }
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    fail("UNSUPPORTED_SCHEMA", `${file} is not valid JSON.`);
  }
  return validateIdentity(value);
}

const pause = (ms) =>
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** rename, retried briefly: Windows refuses it while another process has the file open. */
function replaceFile(from, to) {
  for (let attempt = 0; ; attempt++) {
    try {
      return fs.renameSync(from, to);
    } catch (error) {
      if (!["EPERM", "EBUSY", "EACCES"].includes(error.code) || attempt >= 9)
        throw error;
      pause(20 * (attempt + 1));
    }
  }
}

/**
 * Compare-and-swap replace. `expected` is the identity the caller read (null
 * when creating); the write is refused when the file changed since, and a
 * generation never moves backwards. One writer holds identity.json.lock.
 * ponytail: a lock left by a killed writer is not reclaimed automatically; the
 * owner removes it after checking no transition is running.
 */
export function writeIdentity(file, identity, { expected = null } = {}) {
  const value = validateIdentity(identity);
  const lock = `${file}.lock`;
  try {
    fs.writeFileSync(lock, `${process.pid}\n`, { flag: "wx" });
  } catch (error) {
    if (error.code === "EEXIST")
      fail("BUSY", "Another identity transition holds the lock.");
    throw error;
  }
  try {
    let current = null;
    try {
      current = readIdentity(file);
    } catch (error) {
      if (error.code !== "MIGRATION_REQUIRED") throw error;
    }
    const same = (a, b) =>
      a === b ||
      (a !== null &&
        b !== null &&
        IDENTITY_KEYS.every((key) => (a[key] ?? null) === (b[key] ?? null)));
    if (!same(current, expected))
      fail("REVISION_CONFLICT", "identity.json changed since it was read.");
    if (current && value.workspace_id !== current.workspace_id)
      fail("WORKSPACE_MISMATCH", "identity.json belongs to another workspace.");
    if (current && value.generation < current.generation)
      fail(
        "STALE_GENERATION",
        `Generation ${value.generation} is behind ${current.generation}.`,
      );
    const temporary = path.join(
      path.dirname(file),
      `.identity.${process.pid}.${Date.now()}.tmp`,
    );
    const descriptor = fs.openSync(temporary, "wx");
    try {
      fs.writeFileSync(descriptor, `${JSON.stringify(value, null, 2)}\n`);
      fs.fsyncSync(descriptor);
    } finally {
      fs.closeSync(descriptor);
    }
    try {
      replaceFile(temporary, file);
    } catch (error) {
      fs.rmSync(temporary, { force: true });
      throw error;
    }
    return value;
  } finally {
    fs.rmSync(lock, { force: true });
  }
}

/**
 * The next identity. Only the contract's transitions are allowed. The one
 * generation change is publishing a new generation on entry to fenced, and it
 * must move forward. Every transition sets a new state_since.
 */
export function transitionIdentity(
  identity,
  to,
  { generation, now = new Date() } = {},
) {
  const current = validateIdentity(identity);
  if (!ALLOWED.has(`${current.state}>${to}`))
    fail("STATE_DISALLOWED", `${current.state} cannot move to ${to}.`);
  let next = current.generation;
  if (generation !== undefined) {
    if (to !== "fenced")
      fail("STATE_DISALLOWED", "A new generation is published only as fenced.");
    if (!isGeneration(generation) || generation <= current.generation)
      fail(
        "STALE_GENERATION",
        `Generation ${generation} does not follow ${current.generation}.`,
      );
    next = generation;
  }
  const stamp = now.toISOString();
  if (stamp === current.state_since)
    fail("BUSY", "Two transitions in the same millisecond; retry.");
  return validateIdentity({
    ...current,
    generation: next,
    state: to,
    started_at: next === current.generation ? current.started_at : stamp,
    state_since: stamp,
  });
}

/** Validated store_meta: every field present, typed and supported. */
export function validateStoreMeta(meta) {
  for (const key of STORE_META_KEYS)
    if (
      meta?.[key] === undefined ||
      meta[key] === null ||
      meta[key] === "undefined"
    )
      fail("UNSUPPORTED_SCHEMA", `store_meta lacks ${key}.`);
  if (!PURPOSES.includes(meta.purpose))
    fail("PURPOSE_MISMATCH", `Unknown purpose ${meta.purpose}.`);
  if (!WORKSPACE_ID.test(meta.workspace_id))
    fail(
      "UNSUPPORTED_SCHEMA",
      "store_meta workspace_id must be a lowercase UUID.",
    );
  const generation = Number(meta.generation);
  const revision = Number(meta.storage_revision);
  if (!isGeneration(generation))
    fail("UNSUPPORTED_SCHEMA", "store_meta generation is invalid.");
  if (!supportedContract(meta.contract_version))
    fail(
      "UNSUPPORTED_SCHEMA",
      `Store contract ${meta.contract_version} is not supported.`,
    );
  if (
    !Number.isSafeInteger(revision) ||
    revision < 1 ||
    revision > STORAGE_REVISION
  )
    fail(
      "UNSUPPORTED_SCHEMA",
      `storage_revision ${meta.storage_revision} is not supported.`,
    );
  return Object.freeze({
    purpose: meta.purpose,
    workspace_id: meta.workspace_id,
    generation,
    contract_version: meta.contract_version,
    storage_revision: revision,
  });
}

/**
 * store_meta as an object. A missing table means migration; a locked store is
 * BUSY; any other failure (a corrupt file) is raised as it is, never guessed.
 */
export function readStoreMeta(db) {
  let rows;
  try {
    rows = db.prepare("SELECT key, value FROM store_meta").all();
  } catch (error) {
    if (/no such table/iu.test(error.message))
      fail("MIGRATION_REQUIRED", "The store has no store_meta table.");
    if (
      [5, 6].includes(error.errcode & 0xff) ||
      /database is (locked|busy)/iu.test(error.message)
    )
      fail("BUSY", "The store is locked.");
    throw error;
  }
  return validateStoreMeta(
    Object.fromEntries(rows.map(({ key, value }) => [key, value])),
  );
}

/** All five keys in one transaction, so a crash never leaves mixed meta. */
export function writeStoreMeta(db, meta) {
  const value = validateStoreMeta(meta);
  db.exec("BEGIN IMMEDIATE");
  try {
    db.exec(
      "CREATE TABLE IF NOT EXISTS store_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
    );
    const upsert = db.prepare(
      "INSERT INTO store_meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    );
    for (const key of STORE_META_KEYS) upsert.run(key, String(value[key]));
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return value;
}

const fingerprint = (token) => createHash("sha256").update(token).digest();
const text = (value) => typeof value === "string" && value.trim() !== "";

/**
 * A verification token for verify_only. Only its fingerprint and binding are
 * kept; the raw token goes to the verifying owner and is never persisted. The
 * token is bound to this verify_only period (state_since): any later state
 * change retires it.
 */
export function issueVerificationToken({
  identity,
  purpose,
  operations,
  candidateDigest,
  owner,
  ttlMs,
  now = new Date(),
}) {
  const current = validateIdentity(identity);
  if (current.state !== "verify_only")
    fail(
      "STATE_DISALLOWED",
      "A verification token is issued only in verify_only.",
    );
  if (!current.state_since)
    fail(
      "STATE_DISALLOWED",
      "verify_only must be entered through a transition.",
    );
  if (!PURPOSES.includes(purpose))
    fail("PURPOSE_MISMATCH", `Unknown purpose ${purpose}.`);
  if (
    !Array.isArray(operations) ||
    operations.length === 0 ||
    !operations.every(text)
  )
    fail("VERIFY_TOKEN_INVALID", "A token needs an operation allowlist.");
  if (!text(candidateDigest) || !text(owner))
    fail(
      "VERIFY_TOKEN_INVALID",
      "A token is bound to a candidate digest and an owner.",
    );
  if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0 || ttlMs > 3_600_000)
    fail("VERIFY_TOKEN_INVALID", "A token lives at most one hour.");
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    record: Object.freeze({
      fingerprint: fingerprint(token).toString("hex"),
      workspace_id: current.workspace_id,
      generation: current.generation,
      state_since: current.state_since,
      purpose,
      operation_allowlist: Object.freeze([...operations]),
      candidate_digest: candidateDigest,
      owner,
      expires_at: new Date(now.getTime() + ttlMs).toISOString(),
    }),
  };
}

function checkToken(
  token,
  record,
  { identity, purpose, operation, owner, candidateDigest, now },
) {
  const stored = Buffer.from(
    typeof record?.fingerprint === "string" ? record.fingerprint : "",
    "hex",
  );
  const offered =
    typeof token === "string" ? fingerprint(token) : Buffer.alloc(32);
  const matches =
    stored.length === offered.length && timingSafeEqual(stored, offered);
  if (
    !matches ||
    typeof token !== "string" ||
    record.revoked === true ||
    record.workspace_id !== identity.workspace_id ||
    record.generation !== identity.generation ||
    record.state_since !== identity.state_since ||
    record.purpose !== purpose ||
    !Array.isArray(record.operation_allowlist) ||
    !record.operation_allowlist.includes(operation) ||
    record.owner !== owner ||
    record.candidate_digest !== candidateDigest ||
    !(Date.parse(record.expires_at) > now.getTime())
  )
    fail(
      "VERIFY_TOKEN_INVALID",
      "The verification token does not cover this operation.",
    );
}

/**
 * Throws the contract error for a store access that is not allowed. The caller
 * passes the generation it was admitted under; a late event keeps its old
 * generation and is refused instead of being rewrapped.
 */
export function assertStoreAccess({
  identity,
  storeMeta,
  purpose,
  admittedGeneration,
  mode,
  operation,
  token,
  tokenRecord,
  owner,
  candidateDigest,
  now = new Date(),
}) {
  const current = validateIdentity(identity);
  const meta = validateStoreMeta(storeMeta);
  if (meta.purpose !== purpose)
    fail(
      "PURPOSE_MISMATCH",
      `Store purpose ${meta.purpose} is not ${purpose}.`,
    );
  if (meta.workspace_id !== current.workspace_id)
    fail("WORKSPACE_MISMATCH", "The store belongs to another workspace.");
  if (meta.generation !== current.generation)
    fail("STALE_GENERATION", "The store is not at the current generation.");
  if (mode === "read") return;
  if (mode !== "write")
    fail("STATE_DISALLOWED", `Unknown access mode ${mode}.`);
  if (admittedGeneration !== current.generation)
    fail(
      "STALE_GENERATION",
      `Admitted at generation ${admittedGeneration}, now ${current.generation}.`,
    );
  if (current.state === "active") return;
  if (current.state === "verify_only")
    return checkToken(token, tokenRecord, {
      identity: current,
      purpose,
      operation,
      owner,
      candidateDigest,
      now,
    });
  if (current.state === "maintenance" || current.state === "fenced")
    fail(
      "WRITE_FENCED",
      `Writes are fenced while the workspace is ${current.state}.`,
    );
  fail(
    "STATE_DISALLOWED",
    `Writes are not allowed while the workspace is ${current.state}.`,
  );
}
