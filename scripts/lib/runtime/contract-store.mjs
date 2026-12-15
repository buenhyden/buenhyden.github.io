/**
 * Open one of the three shared-memory stores under the contract layout and run
 * writes with the contract's commit-time recheck.
 *
 *   const store = openContractStore(checkoutRoot, "session-capture", { mode: "write" });
 *   store.write(() => { ...SQL... });
 *   store.close();
 *
 * A store opens only when identity.json and its own store_meta agree on
 * workspace and generation and the purpose is its own. A write runs inside
 * BEGIN IMMEDIATE and re-reads identity and store_meta under that lock, so a
 * fence published while the caller was working refuses the write instead of
 * committing it under the old generation. Initialization and migration create
 * stores through createContractStore, never through a normal open.
 *
 * ponytail: the recheck and COMMIT are not atomic with an identity write, which
 * takes no store lock. A writer that rechecked just before a fence is published
 * still commits. A migration that snapshots after a fence must therefore take
 * BEGIN EXCLUSIVE on each store first, so in-flight writers drain; the A04A
 * switch is not exposed because the new stores do not exist while it runs.
 */
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";

import {
  assertStoreAccess,
  CONTRACT_VERSION,
  readIdentity,
  readStoreMeta,
  STORAGE_REVISION,
  WorkspaceIdentityError,
  writeStoreMeta,
} from "./workspace-identity.mjs";
import { workspaceLayout } from "./workspace-layout.mjs";

const FILES = Object.freeze({
  "workspace-memory": "memoryDb",
  "session-capture": "sessionsDb",
  "session-analysis": "analysisDb",
});
const LOCK_CODES = new Set([5, 6]); // SQLITE_BUSY, SQLITE_LOCKED

export function contractStorePath(layout, purpose) {
  const key = FILES[purpose];
  if (!key)
    throw new WorkspaceIdentityError(
      "PURPOSE_MISMATCH",
      `Unknown purpose ${purpose}.`,
    );
  return layout[key];
}

const sameRoot = (a, b) =>
  process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;

/**
 * The checkout a store was created for. A copied checkout carries a copy of the
 * stores and the identity; the binding keeps that copy from opening them as its
 * own, so two checkouts never act as one workspace.
 */
function assertBinding(db, root) {
  const bound = db
    .prepare("SELECT value FROM store_meta WHERE key = 'binding_root'")
    .get()?.value;
  if (bound === undefined || !sameRoot(bound, root))
    throw new WorkspaceIdentityError(
      "WORKSPACE_MISMATCH",
      "The store belongs to another checkout; an explicit transfer is required.",
    );
}

function connect(file, readOnly) {
  if (!fs.existsSync(file))
    throw new WorkspaceIdentityError(
      "MIGRATION_REQUIRED",
      `${file} does not exist.`,
    );
  const entry = fs.lstatSync(file);
  if (entry.isSymbolicLink() || entry.nlink > 1)
    throw new WorkspaceIdentityError("PATH_ALIAS", `${file} has another name.`);
  const db = new DatabaseSync(file, readOnly ? { readOnly: true } : {});
  db.exec("PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON");
  return db;
}

/**
 * The store for `purpose`, checked for reading or writing. `verification` is
 * { token, tokenRecord, owner, candidateDigest, operation } in verify_only.
 */
export function openContractStore(
  checkoutRoot,
  purpose,
  { mode = "read", verification } = {},
) {
  const layout = workspaceLayout(checkoutRoot);
  const file = contractStorePath(layout, purpose);
  const identity = readIdentity(layout.identity);
  const db = connect(file, mode === "read");
  const check = (current, meta) =>
    assertStoreAccess({
      identity: current,
      storeMeta: meta,
      purpose,
      // Admitted at open: a generation published later refuses this handle.
      admittedGeneration: identity.generation,
      mode,
      ...verification,
    });
  try {
    check(identity, readStoreMeta(db));
    assertBinding(db, layout.root);
  } catch (error) {
    db.close();
    throw error;
  }
  return Object.freeze({
    db,
    layout,
    identity,
    purpose,
    /** Run `action(db)` in one transaction, rechecking identity and store_meta at the lock. */
    write(action) {
      if (mode !== "write")
        throw new WorkspaceIdentityError(
          "STATE_DISALLOWED",
          "The store was opened read-only.",
        );
      db.exec("BEGIN IMMEDIATE");
      try {
        check(readIdentity(layout.identity), readStoreMeta(db));
        const result = action(db);
        if (result && typeof result.then === "function")
          throw new Error("A contract store write must be synchronous.");
        db.exec("COMMIT");
        return result;
      } catch (error) {
        if (db.isTransaction) db.exec("ROLLBACK");
        if (LOCK_CODES.has(error?.errcode & 0xff))
          throw new WorkspaceIdentityError("BUSY", "The store is locked.");
        throw error;
      }
    },
    close() {
      db.close();
    },
  });
}

/**
 * Create a new store file with its schema and store_meta, for initialization
 * or a migration candidate. Refuses an existing file (TARGET_COLLISION): a
 * candidate is never merged into or written over another file.
 */
export function createContractStore(
  file,
  { purpose, workspaceId, generation, schema, bindingRoot },
) {
  if (typeof bindingRoot !== "string" || bindingRoot === "")
    throw new WorkspaceIdentityError(
      "WORKSPACE_ROOT_UNRESOLVED",
      "A store needs its binding root.",
    );
  if (fs.existsSync(file))
    throw new WorkspaceIdentityError(
      "TARGET_COLLISION",
      `${file} already exists.`,
    );
  const db = new DatabaseSync(file);
  try {
    // Owner-only where the OS honours modes; Windows keeps the profile's default ACL.
    fs.chmodSync(file, 0o600);
    db.exec("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON");
    db.exec(schema);
    writeStoreMeta(db, {
      purpose,
      workspace_id: workspaceId,
      generation,
      contract_version: CONTRACT_VERSION,
      storage_revision: STORAGE_REVISION,
    });
    db.prepare(
      "INSERT INTO store_meta (key, value) VALUES ('binding_root', ?)",
    ).run(bindingRoot);
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
