import { lstatSync, realpathSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import path from "node:path";

import {
  ADAPTER_TRANSPORT_TIMEOUT_MS,
  ADVISORY_CONTEXT_EVENTS,
  HOOK_INPUT_MAX_BYTES,
  compileHookCapabilityRegistry,
  loadHookCapabilityRegistry,
} from "../../scripts/lib/runtime/hook-capability-registry.mjs";

const adapterDir = import.meta.dirname;
const timeoutMs = ADAPTER_TRANSPORT_TIMEOUT_MS;
// "allow" carries the pre-edit folder context; the core emits no "ask", and a
// PermissionRequest is only ever denied, so hook output can never approve a prompt.
const preToolDecisions = new Set(["allow", "deny"]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function nonEmptyString(value) {
  return typeof value === "string" && value.trim() !== "";
}

function hasExactKeys(value, expectedKeys) {
  return (
    isRecord(value) &&
    Object.keys(value).length === expectedKeys.size &&
    Object.keys(value).every((key) => expectedKeys.has(key))
  );
}

const QUESTION_TOOL = "AskUserQuestion";

function translatePayload(payload, handler) {
  if (handler === "pre-edit-authority") {
    // Claude adds agent_type inside a subagent, and it is the Role name the
    // registry is keyed by. agent_id travels with it and stays behind: no
    // policy reads a session-local identifier, so carrying it would only widen
    // what a diagnostic can leak.
    // session_id binds the write to the session's admitted brief.
    return {
      agent_type: payload.agent_type,
      cwd: payload.cwd,
      session_id: payload.session_id,
      tool_name: payload.tool_name,
      tool_input: payload.tool_input,
      // A question's call id names its ledger entry, so a retry is counted once.
      ...(payload.tool_name === QUESTION_TOOL && {
        tool_use_id: payload.tool_use_id,
      }),
    };
  }
  if (handler === "permission-authority") {
    return {
      tool_name: payload.tool_name,
      tool_input: payload.tool_input,
    };
  }
  if (handler === "post-edit-check") {
    // Only the path: the check reads the file itself, not the edit's text.
    return {
      cwd: payload.cwd,
      tool_name: payload.tool_name,
      tool_input: { file_path: payload.tool_input?.file_path },
    };
  }
  if (handler === "session-context") {
    // source (startup, resume, clear, compact) selects the recovery line.
    return { session_id: payload.session_id, source: payload.source };
  }
  if (
    handler === "prompt-capture" ||
    handler === "turn-capture" ||
    handler === "tool-capture"
  ) {
    // Capture records which turn and transcript an event belongs to; only the
    // prompt event carries the prompt text, which the core redacts before writing.
    return {
      session_id: payload.session_id,
      turn_id: payload.turn_id,
      prompt_id: payload.prompt_id,
      transcript_path: payload.transcript_path,
      agent_id: payload.agent_id,
      agent_type: payload.agent_type,
      ...(handler === "prompt-capture" && { prompt: payload.prompt }),
      ...(handler === "turn-capture" && {
        last_assistant_message: payload.last_assistant_message,
      }),
      // Only the classification fields capture keeps; tool output never
      // reaches the core.
      ...(handler === "tool-capture" && {
        tool_name: payload.tool_name,
        tool_use_id: payload.tool_use_id,
        tool_response: isRecord(payload.tool_response)
          ? Object.fromEntries(
              ["exit_code", "outcome", "reason_category"]
                .filter((key) => Object.hasOwn(payload.tool_response, key))
                .map((key) => [key, payload.tool_response[key]]),
            )
          : undefined,
      }),
      ...(handler === "tool-capture" &&
        payload.tool_name === QUESTION_TOOL &&
        questionOutcome(payload)),
    };
  }
  return { session_id: payload.session_id };
}

// The ledger needs only how many questions a call asked and whether the
// operator answered; question and answer text never reach the core. A dialog
// that closed on inactivity (afkTimeoutMs) is not an answer.
function questionOutcome(payload) {
  const questions = Array.isArray(payload.tool_input?.questions)
    ? payload.tool_input.questions.length
    : 0;
  const response = isRecord(payload.tool_response) ? payload.tool_response : {};
  const answered =
    isRecord(response.answers) &&
    Object.keys(response.answers).length > 0 &&
    response.afkTimeoutMs === undefined;
  return {
    tool_input: { questions: Array.from({ length: questions }, () => ({})) },
    tool_response: {
      ...Object.fromEntries(
        ["exit_code", "outcome", "reason_category"]
          .filter((key) => Object.hasOwn(response, key))
          .map((key) => [key, response[key]]),
      ),
      ...(answered && { answers: { answered: true } }),
    },
  };
}

function discoverTrustedRoot() {
  const candidateRoot = realpathSync(path.resolve(adapterDir, "../.."));
  // A main worktree owns a .git directory, and with no other .git between it
  // and this file Git would report the same top level; skip the spawn then.
  const gitEntry = (dir) =>
    lstatSync(path.join(dir, ".git"), { throwIfNoEntry: false });
  if (
    gitEntry(candidateRoot)?.isDirectory() &&
    !gitEntry(path.dirname(adapterDir)) &&
    !gitEntry(adapterDir)
  )
    return candidateRoot;
  const reportedRoot = realpathSync(
    execFileSync("git", ["-C", adapterDir, "rev-parse", "--show-toplevel"], {
      encoding: "utf8",
    }).trim(),
  );
  if (reportedRoot !== candidateRoot) {
    throw new Error("Git top-level does not match the adapter-location root.");
  }
  return candidateRoot;
}

function diagnostic(code) {
  return `${JSON.stringify({
    code,
    provider: "unavailable",
    event: "unavailable",
    capability: "unavailable",
    redaction_status: "applied",
  })}\n`;
}

function childDiagnostic(stderr, fallback) {
  if (!nonEmptyString(stderr)) {
    return fallback;
  }
  try {
    const parsed = JSON.parse(stderr.trim().split(/\r?\n/u)[0]);
    return typeof parsed.code === "string" &&
      /^[A-Z][A-Z0-9_]{1,127}$/u.test(parsed.code)
      ? parsed.code
      : fallback;
  } catch {
    return fallback;
  }
}

// The code is one of this file's constants or a name childDiagnostic matched, so
// showing it to the agent echoes no input.
function failureMessage(code) {
  if (code === "MALFORMED_SECURITY_INPUT")
    return "Malformed security-sensitive hook input was rejected.";
  if (code === "CLAUDE_ADAPTER_TIMEOUT")
    return `The governed hook runtime timed out before judging this request (${code}). The machine is busy: retry the same call when the load drops, not another route.`;
  return `The governed hook runtime could not validate this request (${code}).${recovery(code)}`;
}

// Every tool is refused while the runtime cannot load, so only the operator can
// undo the edit that broke it.
function recovery(code) {
  return code === "HOOK_RUNTIME_FAILURE"
    ? " If a hook runtime file was just edited, that edit broke it: ask the operator to run `git restore <that file>` in a terminal."
    : "";
}

function emitFailure({ binding, code, event }) {
  process.stderr.write(diagnostic(code));
  const message = failureMessage(code);
  if (event === "PreToolUse") {
    process.stdout.write(
      `${JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PreToolUse",
          permissionDecision: "deny",
          permissionDecisionReason: message,
        },
      })}\n`,
    );
    return;
  }
  if (event === "PermissionRequest") {
    process.stdout.write(
      `${JSON.stringify({
        hookSpecificOutput: {
          hookEventName: "PermissionRequest",
          decision: {
            behavior: "deny",
            message,
          },
        },
      })}\n`,
    );
    return;
  }
  if (event === undefined || binding?.blocking === true) {
    process.exitCode = 2;
    return;
  }
  if (binding !== undefined) {
    const unavailable = `The governed hook runtime was unavailable (${code}); this event was not blocked.${recovery(code)}`;
    process.stdout.write(
      `${JSON.stringify(
        ADVISORY_CONTEXT_EVENTS.has(event)
          ? {
              systemMessage: unavailable,
              hookSpecificOutput: {
                hookEventName: event,
                additionalContext:
                  "Reload the common router and active task before continuing.",
              },
            }
          : { systemMessage: unavailable },
      )}\n`,
    );
    return;
  }
  // No binding is known (the registry or stdin could not be read). PreToolUse
  // and PermissionRequest answered above; every other event fails without
  // blocking, so a broken registry cannot hold Stop or a prompt in a loop.
  process.exitCode = 1;
}

function isExactPreToolResponse(output) {
  if (hasExactKeys(output, new Set())) return true;
  if (!hasExactKeys(output, new Set(["hookSpecificOutput"]))) return false;
  const specific = output.hookSpecificOutput;
  if (hasExactKeys(specific, new Set(["hookEventName", "additionalContext"]))) {
    return (
      specific.hookEventName === "PreToolUse" &&
      nonEmptyString(specific.additionalContext)
    );
  }
  const baseKeys = new Set([
    "hookEventName",
    "permissionDecision",
    "permissionDecisionReason",
  ]);
  const keys =
    specific?.additionalContext === undefined
      ? baseKeys
      : new Set([...baseKeys, "additionalContext"]);
  return (
    hasExactKeys(specific, keys) &&
    specific.hookEventName === "PreToolUse" &&
    preToolDecisions.has(specific.permissionDecision) &&
    nonEmptyString(specific.permissionDecisionReason) &&
    (specific.additionalContext === undefined ||
      nonEmptyString(specific.additionalContext))
  );
}

function isExactPermissionResponse(output) {
  if (hasExactKeys(output, new Set())) return true;
  if (!hasExactKeys(output, new Set(["hookSpecificOutput"]))) return false;
  const specific = output.hookSpecificOutput;
  if (
    !hasExactKeys(specific, new Set(["hookEventName", "decision"])) ||
    specific.hookEventName !== "PermissionRequest" ||
    !isRecord(specific.decision)
  ) {
    return false;
  }
  return (
    specific.decision.behavior === "deny" &&
    hasExactKeys(specific.decision, new Set(["behavior", "message"])) &&
    nonEmptyString(specific.decision.message)
  );
}

function isExactCommonResponse(event, output) {
  if (hasExactKeys(output, new Set())) return true;
  if (!ADVISORY_CONTEXT_EVENTS.has(event)) {
    return (
      hasExactKeys(output, new Set(["systemMessage"])) &&
      nonEmptyString(output.systemMessage)
    );
  }
  if (!hasExactKeys(output, new Set(["systemMessage", "hookSpecificOutput"]))) {
    return false;
  }
  return (
    nonEmptyString(output.systemMessage) &&
    hasExactKeys(
      output.hookSpecificOutput,
      new Set(["hookEventName", "additionalContext"]),
    ) &&
    output.hookSpecificOutput.hookEventName === event &&
    nonEmptyString(output.hookSpecificOutput.additionalContext)
  );
}

function isDocumentedClaudeResponse(event, output) {
  if (!isRecord(output)) return false;
  if (event === "PreToolUse") return isExactPreToolResponse(output);
  if (event === "PermissionRequest") return isExactPermissionResponse(output);
  return isExactCommonResponse(event, output);
}

class OversizeInput extends Error {}

async function readPayload() {
  // Counted while read: an oversize payload is refused before it is buffered
  // whole or parsed, and none of it is echoed.
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > HOOK_INPUT_MAX_BYTES) throw new OversizeInput();
    chunks.push(chunk);
  }
  const parsed = JSON.parse(Buffer.concat(chunks).toString("utf8").trim());
  if (!isRecord(parsed)) throw new TypeError("stdin must contain one object");
  return parsed;
}

async function main() {
  const [, , event, capability] = process.argv;
  let payload;
  try {
    payload = await readPayload();
  } catch (error) {
    emitFailure({
      code:
        error instanceof OversizeInput
          ? "CLAUDE_STDIN_OVERSIZE"
          : "CLAUDE_STDIN_SINGLE_JSON_OBJECT",
      event,
    });
    return;
  }

  let binding;
  try {
    const contract = compileHookCapabilityRegistry({
      registry: await loadHookCapabilityRegistry({
        repoRoot: path.resolve(adapterDir, "../.."),
      }),
    });
    const bound = contract.bindings.claude.filter(
      (candidate) => candidate.event === event,
    );
    binding =
      bound.find((candidate) => candidate.capability === capability) ??
      bound[0];
  } catch {
    emitFailure({
      code: "CLAUDE_HOOK_REGISTRY_INVALID",
      event,
    });
    return;
  }
  if (
    payload.hook_event_name !== event ||
    typeof capability !== "string" ||
    binding?.capability !== capability
  ) {
    emitFailure({
      binding,
      code: "CLAUDE_EVENT_CAPABILITY_MISMATCH",
      event,
    });
    return;
  }

  let repoRoot;
  try {
    repoRoot = discoverTrustedRoot();
  } catch {
    emitFailure({
      binding,
      code: "CLAUDE_TRUSTED_ROOT_DISCOVERY_FAILED",
      event,
    });
    return;
  }
  try {
    if (
      typeof process.env.CLAUDE_PROJECT_DIR !== "string" ||
      realpathSync(process.env.CLAUDE_PROJECT_DIR) !== repoRoot
    ) {
      emitFailure({ binding, code: "CLAUDE_PROJECT_DIR_MISMATCH", event });
      return;
    }
  } catch {
    emitFailure({ binding, code: "CLAUDE_PROJECT_DIR_MISMATCH", event });
    return;
  }

  const sharedCliPath = path.join(
    repoRoot,
    "scripts",
    "ops",
    "agent-hook-runtime.mjs",
  );

  const child = spawnSync(
    process.execPath,
    [
      sharedCliPath,
      "--provider",
      "claude",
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
      input: `${JSON.stringify(translatePayload(payload, binding.handler))}\n`,
      timeout: timeoutMs,
      maxBuffer: 1_048_576,
      env: {
        LANG: "C.UTF-8",
        LC_ALL: "C.UTF-8",
        PATH: process.env.PATH ?? "",
        TZ: "UTC",
      },
    },
  );

  if (child.error !== undefined) {
    const code =
      child.error.code === "ETIMEDOUT"
        ? "CLAUDE_ADAPTER_TIMEOUT"
        : child.error.code === "ENOBUFS"
          ? "CLAUDE_ADAPTER_MAX_BUFFER"
          : "CLAUDE_ADAPTER_SPAWN_FAILURE";
    emitFailure({ binding, code, event });
    return;
  }
  if (child.signal !== null) {
    emitFailure({ binding, code: "CLAUDE_SHARED_CORE_SIGNAL", event });
    return;
  }
  if (child.status !== 0) {
    emitFailure({
      binding,
      code: childDiagnostic(child.stderr, "CLAUDE_SHARED_CORE_FAILURE"),
      event,
    });
    return;
  }

  let output;
  try {
    output = JSON.parse(child.stdout.trim());
  } catch {
    emitFailure({ binding, code: "CLAUDE_SHARED_CORE_OUTPUT_INVALID", event });
    return;
  }
  if (!isDocumentedClaudeResponse(event, output)) {
    emitFailure({ binding, code: "CLAUDE_RESPONSE_SCHEMA_INVALID", event });
    return;
  }

  process.stdout.write(`${JSON.stringify(output)}\n`);
  process.stderr.write(child.stderr);
}

await main();
