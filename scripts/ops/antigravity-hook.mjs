#!/usr/bin/env node
/**
 * Antigravity-native transport into the shared hook runtime core.
 *
 *   node ../scripts/ops/antigravity-hook.mjs <Event> <capability>   (stdin: one JSON payload)
 *
 * Registered by .agents/hooks.json, which Antigravity runs from `.agents/`. It
 * owns no policy: it checks the payload belongs to this workspace, translates
 * it to the shared canonical shape, runs the core with provider "antigravity"
 * and returns its answer. Antigravity ignores a hook that exits non-zero (fails
 * open), so PreToolUse answers every failure with a deny and exit 0; the
 * observation and context events answer `{}` instead, so they never block.
 * A crash of Node itself or the native timeout still fails open.
 */
import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { translateAntigravityEvent } from "../lib/runtime/antigravity-payload.mjs";

// Not import.meta.dirname: a Node without it would throw here, before `fail`
// can answer, and Antigravity would let the call through.
const repoRoot = realpathSync.native(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."),
);
const MAX_INPUT = 1_048_576;
const TIMEOUT_MS = 10_000;
// The registry binds these event and capability pairs for Antigravity;
// validate-agent-imports keeps .agents/hooks.json equal to them.
const BINDINGS = Object.freeze({
  PreToolUse: "pre-edit-authority",
  SessionStart: "session-context",
  PostToolUse: "tool-capture",
  Stop: "turn-capture",
});

const [, , event, capability] = process.argv;
const blocking = event === "PreToolUse";

const fail = (code) => {
  process.stderr.write(
    `${JSON.stringify({ code, provider: "antigravity", event })}\n`,
  );
  process.stdout.write(
    blocking
      ? `${JSON.stringify({ decision: "deny", reason: `Repository hook refused the call (${code}).` })}\n`
      : "{}\n",
  );
};

const sameDir = (left, right) => {
  try {
    const a = realpathSync.native(left);
    return process.platform === "win32"
      ? a.toLowerCase() === right.toLowerCase()
      : a === right;
  } catch {
    return false;
  }
};

async function readPayload() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > MAX_INPUT) throw new Error("ANTIGRAVITY_STDIN_OVERSIZE");
    chunks.push(chunk);
  }
  const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (value === null || typeof value !== "object" || Array.isArray(value))
    throw new Error("ANTIGRAVITY_STDIN_SINGLE_JSON_OBJECT");
  return value;
}

const isRecord = (value) =>
  value !== null && typeof value === "object" && !Array.isArray(value);

/** Exported for tests: whether the core output is the documented shape for the event. */
export function isDocumentedOutput(name, output) {
  if (!isRecord(output)) return false;
  const keys = Object.keys(output);
  if (name === "PreToolUse")
    return (
      ["allow", "deny"].includes(output.decision) &&
      keys.every((key) => key === "decision" || key === "reason") &&
      (output.reason === undefined || typeof output.reason === "string")
    );
  if (name === "SessionStart")
    return (
      keys.length === 0 ||
      (keys.length === 1 &&
        Array.isArray(output.injectSteps) &&
        output.injectSteps.every(
          (step) =>
            isRecord(step) &&
            Object.keys(step).length === 1 &&
            typeof step.systemMessage?.systemMessage === "string",
        ))
    );
  return keys.length === 0;
}

async function main() {
  let payload;
  try {
    payload = await readPayload();
  } catch {
    return fail("ANTIGRAVITY_STDIN_INVALID");
  }
  if (
    BINDINGS[event] === undefined ||
    BINDINGS[event] !== capability ||
    payload.hookEventName !== event
  )
    return fail("ANTIGRAVITY_EVENT_CAPABILITY_MISMATCH");
  const workspaces = Array.isArray(payload.workspacePaths)
    ? payload.workspacePaths
    : [];
  if (
    !workspaces.some(
      (candidate) =>
        typeof candidate === "string" && sameDir(candidate, repoRoot),
    )
  )
    return fail("ANTIGRAVITY_WORKSPACE_MISMATCH");
  const translated = translateAntigravityEvent(event, payload);
  if (!translated) return fail("ANTIGRAVITY_TOOL_UNMAPPED");

  const child = spawnSync(
    process.execPath,
    [
      path.join(repoRoot, "scripts", "ops", "agent-hook-runtime.mjs"),
      "--provider",
      "antigravity",
      "--event",
      event,
      "--capability",
      capability,
      "--workspace-root",
      repoRoot,
    ],
    {
      cwd: repoRoot,
      encoding: "utf8",
      input: `${JSON.stringify(translated)}\n`,
      timeout: TIMEOUT_MS,
      maxBuffer: MAX_INPUT,
      env: {
        LANG: "C.UTF-8",
        LC_ALL: "C.UTF-8",
        PATH: process.env.PATH ?? "",
        SystemRoot: process.env.SystemRoot ?? "",
        TZ: "UTC",
      },
    },
  );
  if (child.error || child.signal !== null || child.status !== 0)
    return fail("ANTIGRAVITY_SHARED_CORE_FAILURE");
  let output;
  try {
    output = JSON.parse(child.stdout.trim());
  } catch {
    return fail("ANTIGRAVITY_SHARED_CORE_OUTPUT_INVALID");
  }
  if (!isDocumentedOutput(event, output))
    return fail("ANTIGRAVITY_RESPONSE_SCHEMA_INVALID");
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

// Always run: this file is only an entry point. Comparing argv[1] with the
// module URL would skip main() when the workspace is opened through a junction
// or symlink, and an empty answer would let Antigravity run the tool.
try {
  await main();
} catch {
  fail("ANTIGRAVITY_ADAPTER_FAILURE");
}
