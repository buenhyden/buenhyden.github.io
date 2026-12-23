#!/usr/bin/env node
// Turns session capture on for this clone, or applies its retention now. Only
// the operator runs `enable`: from then on hooks keep redacted session content.
// Policy: .agents/governance/agent-operation.md (Session Capture).
import { ingestAllPending } from "../lib/runtime/session-capture.mjs";
import { purgeSessions } from "../lib/runtime/session-store.mjs";
import { initializeWorkspace } from "../lib/runtime/workspace-init.mjs";

const commands = {
  enable: (root) => initializeWorkspace(root),
  purge: (root) => {
    const result = purgeSessions(root);
    // Pending events of sessions that never captured again expire too.
    ingestAllPending(root);
    return result;
  },
};

const [name, ...rest] = process.argv.slice(2);
if (!Object.hasOwn(commands, name ?? "") || rest.length > 0) {
  console.error("Usage: node scripts/ops/session-capture.mjs <enable|purge>");
  process.exitCode = 2;
} else {
  try {
    console.log(JSON.stringify(commands[name](process.cwd())));
  } catch (error) {
    console.error(`${error.code ?? "SESSION_CAPTURE"}: ${error.message}`);
    process.exitCode = 1;
  }
}
