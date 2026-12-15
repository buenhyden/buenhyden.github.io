#!/usr/bin/env node

class CliRuntimeError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const ARGUMENT_NAMES = new Set([
  "provider",
  "event",
  "capability",
  "workspace-root",
]);

function parseArgs(argv) {
  const values = {};
  for (let index = 0; index < argv.length; index += 2) {
    const flag = argv[index];
    const value = argv[index + 1];
    const name = flag?.startsWith("--") ? flag.slice(2) : undefined;
    if (
      !ARGUMENT_NAMES.has(name) ||
      value === undefined ||
      values[name] !== undefined
    ) {
      throw new CliRuntimeError(
        "CLI_ARGUMENTS_INVALID",
        "CLI arguments must use the closed --name value contract.",
      );
    }
    values[name] = value;
  }
  for (const name of ARGUMENT_NAMES) {
    if (!values[name]) {
      throw new CliRuntimeError(
        "CLI_ARGUMENT_REQUIRED",
        "A required CLI argument is missing.",
      );
    }
  }
  return values;
}

// Kept equal to HOOK_INPUT_MAX_BYTES; the registry module is loaded after the
// input contract is checked, so the bound cannot depend on that import.
const INPUT_MAX_BYTES = 1_048_576;

async function readOneJsonObject() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > INPUT_MAX_BYTES) {
      throw new CliRuntimeError(
        "STDIN_OVERSIZE",
        "stdin exceeds the hook input bound.",
      );
    }
    chunks.push(chunk);
  }
  let parsed;
  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString("utf8").trim());
  } catch {
    throw new CliRuntimeError(
      "STDIN_SINGLE_JSON_OBJECT",
      "stdin must contain exactly one JSON object.",
    );
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new CliRuntimeError(
      "STDIN_SINGLE_JSON_OBJECT",
      "stdin must contain exactly one JSON object.",
    );
  }
  return parsed;
}

function safeField(value, pattern, allowed) {
  return allowed.has(value) && pattern.test(value) ? value : "unavailable";
}

function diagnostic({ code, provider, event, capability, runtime }) {
  const providers = new Set(Object.keys(runtime?.PROVIDER_EVENTS ?? {}));
  const events = new Set(Object.values(runtime?.PROVIDER_EVENTS ?? {}).flat());
  const capabilities = new Set(
    [...providers].flatMap((providerName) =>
      runtime
        .listProviderEventCapabilityPairs(providerName)
        .map(([, name]) => name),
    ),
  );
  return JSON.stringify({
    code:
      typeof code === "string" && /^[A-Z][A-Z0-9_]*$/u.test(code)
        ? code
        : "HOOK_RUNTIME_FAILURE",
    provider: safeField(provider, /^[a-z]+$/u, providers),
    event: safeField(event, /^[A-Za-z]+$/u, events),
    capability: safeField(capability, /^[a-z]+(?:-[a-z]+)*$/u, capabilities),
    redaction_status: "applied",
  });
}

async function main() {
  let args = {};
  let runtime;
  try {
    args = parseArgs(process.argv.slice(2));
    runtime = await import("../lib/runtime/agent-hook-runtime.mjs");
    const payload = await readOneJsonObject();
    const envelope = runtime.normalizeHookInput({
      provider: args.provider,
      event: args.event,
      capability: args.capability,
      payload,
    });
    const decision = runtime.evaluateHookPolicy({
      capability: args.capability,
      envelope,
      workspaceRoot: args["workspace-root"],
    });
    const output = runtime.serializeHookOutput({
      provider: args.provider,
      event: args.event,
      decision,
    });
    process.stdout.write(`${JSON.stringify(output)}\n`);
    process.stderr.write(
      `${diagnostic({ code: decision.code, runtime, ...args })}\n`,
    );
  } catch (error) {
    process.stderr.write(
      `${diagnostic({
        code:
          typeof error?.code === "string" ? error.code : "HOOK_RUNTIME_FAILURE",
        runtime,
        ...args,
      })}\n`,
    );
    // A native transport that execs this core inherits its status, so the status
    // has to carry the distinction the Claude adapter makes in JSON: 2 denies a
    // blocking event, and any other non-zero status is a failed hook with
    // nothing to deny. When the runtime itself could not load there is no
    // binding to consult, so the blocking answer is assumed and it fails closed.
    process.exitCode =
      runtime === undefined ||
      runtime.isBlockingProviderEvent(args.provider, args.event)
        ? 2
        : 1;
  }
}

await main();
