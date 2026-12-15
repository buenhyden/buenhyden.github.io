#!/usr/bin/env node
import { appendFileSync, lstatSync, readSync, realpathSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import process from "node:process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const [event, capability, ...extra] = process.argv.slice(2);
const startedAt = Date.now();
let status = 0;
let diagnosticCode = "CODEX_HOOK_EXECUTION_FAILURE";
const safeEvent = /^[A-Za-z]+$/u.test(event ?? "") ? event : "unavailable";
const safeCapability = /^[a-z]+(?:-[a-z]+)*$/u.test(capability ?? "")
  ? capability
  : "unavailable";
try {
  const [
    { sanitizedGitEnv },
    { parseCodexHookOutput },
    {
      ADAPTER_TRANSPORT_TIMEOUT_MS,
      HOOK_INPUT_MAX_BYTES,
      capabilityBindingsForProvider,
      loadHookCapabilityRegistry,
    },
  ] = await Promise.all([
    import("../scripts/lib/git/git-env.mjs"),
    import("../scripts/lib/runtime/codex-hook-output.mjs"),
    import("../scripts/lib/runtime/hook-capability-registry.mjs"),
  ]);
  if (extra.length || !event || !capability)
    throw new Error("CODEX_HOOK_ARGUMENTS");
  if (process.env.CODEX_SHARED_HOOK_ACTIVE === "1")
    throw new Error("CODEX_HOOK_REENTRY");
  const ownRoot = realpathSync.native(
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
  );
  // A main worktree owns its .git directory and .codex holds no repository of
  // its own, so Git would report ownRoot; skip the spawn then.
  const gitEntry = (dir) =>
    lstatSync(path.join(dir, ".git"), { throwIfNoEntry: false });
  const reported =
    gitEntry(ownRoot)?.isDirectory() && !gitEntry(path.join(ownRoot, ".codex"))
      ? ownRoot
      : realpathSync.native(
          execFileSync("git", ["-C", ownRoot, "rev-parse", "--show-toplevel"], {
            encoding: "utf8",
            env: sanitizedGitEnv(),
            stdio: ["ignore", "pipe", "pipe"],
            timeout: 3000,
          }).trim(),
        );
  if (
    reported !== ownRoot ||
    (process.env.CODEX_PROJECT_DIR !== undefined &&
      realpathSync.native(process.env.CODEX_PROJECT_DIR) !== ownRoot)
  )
    throw new Error("CODEX_PROJECT_DIR_MISMATCH");
  const bindings = capabilityBindingsForProvider({
    registry: await loadHookCapabilityRegistry({ repoRoot: ownRoot }),
    provider: "codex",
  });
  if (
    !bindings.some(
      (binding) => binding.event === event && binding.capability === capability,
    )
  )
    throw new Error("CODEX_EVENT_CAPABILITY_MISMATCH");
  // Counted while read and refused above the bound before any parse.
  const chunks = [];
  let size = 0;
  for (const buffer = Buffer.alloc(65536); ;) {
    let count;
    try {
      count = readSync(0, buffer, 0, buffer.length, null);
    } catch (error) {
      if (error.code === "EAGAIN") {
        // A non-blocking pipe with no data yet: wait briefly, within the bound.
        if (Date.now() - startedAt >= ADAPTER_TRANSPORT_TIMEOUT_MS)
          throw new Error("CODEX_HOOK_TIMEOUT", { cause: error });
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5);
        continue;
      }
      if (error.code === "EOF") break;
      throw error;
    }
    if (count === 0) break;
    size += count;
    if (size > HOOK_INPUT_MAX_BYTES)
      throw new Error("CODEX_HOOK_INPUT_OVERSIZE");
    chunks.push(Buffer.from(buffer.subarray(0, count)));
  }
  const input = Buffer.concat(chunks);
  const remaining = ADAPTER_TRANSPORT_TIMEOUT_MS - (Date.now() - startedAt);
  if (remaining <= 0) throw new Error("CODEX_HOOK_TIMEOUT");
  const child = spawnSync(
    process.execPath,
    [
      path.join(ownRoot, "scripts/ops/agent-hook-runtime.mjs"),
      "--provider",
      "codex",
      "--event",
      event,
      "--capability",
      capability,
      "--workspace-root",
      ownRoot,
    ],
    {
      cwd: ownRoot,
      input,
      timeout: remaining,
      killSignal: "SIGKILL",
      env: { ...sanitizedGitEnv(), CODEX_SHARED_HOOK_ACTIVE: "1" },
    },
  );
  if (child.error?.code === "ETIMEDOUT") throw new Error("CODEX_HOOK_TIMEOUT");
  if (child.error || child.status !== 0)
    throw new Error("CODEX_HOOK_EXECUTION_FAILURE");
  let output;
  try {
    output = parseCodexHookOutput(event, child.stdout);
  } catch {
    throw new Error("CODEX_HOOK_OUTPUT_INVALID");
  }
  diagnosticCode = "CODEX_HOOK_OK";
  process.stdout.write(`${JSON.stringify(output)}\n`);
  try {
    const code = JSON.parse(
      child.stderr.toString("utf8").trim().split(/\r?\n/u)[0],
    ).code;
    if (/^[A-Z][A-Z0-9_]{1,127}$/u.test(code)) diagnosticCode = code;
  } catch {
    /* Raw child diagnostics are never forwarded. */
  }
} catch (error) {
  diagnosticCode = /^CODEX_[A-Z0-9_]+$/u.test(error.message ?? "")
    ? error.message
    : "CODEX_HOOK_EXECUTION_FAILURE";
  if (event === "PermissionRequest") {
    process.stdout.write(
      `${JSON.stringify({
        hookSpecificOutput: {
          hookEventName: event,
          decision: {
            behavior: "deny",
            message: `Repository permission hook failed. ${diagnosticCode}`,
          },
        },
      })}\n`,
    );
  } else status = event === "PreToolUse" ? 2 : 1;
} finally {
  process.stderr.write(
    `${JSON.stringify({
      code: diagnosticCode,
      provider: "codex",
      event: safeEvent,
      capability: safeCapability,
      redaction_status: "applied",
    })}\n`,
  );
  if (process.env.CODEX_HOOK_TRACE_FILE) {
    try {
      appendFileSync(
        process.env.CODEX_HOOK_TRACE_FILE,
        `${new Date().toISOString()}\t${safeEvent}\t${safeCapability}\t${status}\n`,
      );
    } catch {
      /* Trace failure must not change the native decision. */
    }
  }
  process.exitCode = status;
}
