/**
 * Explicit initialization of a workspace that has no shared-memory state yet:
 * a fresh clone or a derived project. It gets a new workspace_id and empty
 * stores; an existing identity or store is never reused (TARGET_COLLISION).
 * The identity walks the contract's sequence uninitialized -> maintenance ->
 * fenced -> verify_only -> active while the empty stores are created.
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";

import { MEMORY_SCHEMA } from "../../ops/workspace-memory.mjs";
import { createContractStore } from "./contract-store.mjs";
import { ANALYSIS_SCHEMA } from "./session-analysis.mjs";
import { SESSIONS_SCHEMA } from "./session-store.mjs";
import {
  CONTRACT_VERSION,
  readIdentity,
  transitionIdentity,
  WorkspaceIdentityError,
  writeIdentity,
} from "./workspace-identity.mjs";
import { workspaceLayout } from "./workspace-layout.mjs";

export function initializeWorkspace(checkoutRoot, { now = new Date() } = {}) {
  const layout = workspaceLayout(checkoutRoot);
  if (fs.existsSync(layout.identity))
    throw new WorkspaceIdentityError(
      "TARGET_COLLISION",
      `${layout.identity} already exists.`,
    );
  fs.mkdirSync(layout.memory, { recursive: true, mode: 0o700 });
  let at = now.getTime();
  const tick = () => new Date((at += 1));
  const start = now.toISOString();
  writeIdentity(layout.identity, {
    workspace_id: randomUUID(),
    generation: 1,
    contract_version: CONTRACT_VERSION,
    state: "uninitialized",
    started_at: start,
    state_since: start,
  });
  const step = (to) => {
    const current = readIdentity(layout.identity);
    return writeIdentity(
      layout.identity,
      transitionIdentity(current, to, { now: tick() }),
      {
        expected: current,
      },
    );
  };
  const identity = step("maintenance");
  for (const [file, purpose, schema] of [
    [layout.memoryDb, "workspace-memory", MEMORY_SCHEMA],
    [layout.sessionsDb, "session-capture", SESSIONS_SCHEMA],
    [layout.analysisDb, "session-analysis", ANALYSIS_SCHEMA],
  ])
    createContractStore(file, {
      purpose,
      workspaceId: identity.workspace_id,
      generation: identity.generation,
      schema,
      bindingRoot: layout.root,
    }).close();
  for (const directory of [layout.runtime, layout.spoolCapture])
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
  step("fenced");
  step("verify_only");
  return step("active");
}
