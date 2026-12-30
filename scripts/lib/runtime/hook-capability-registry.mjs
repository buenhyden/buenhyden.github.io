import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PROVIDER_NAMES } from "./provider-runtime-surface.mjs";

// The Claude adapter cancels its own child at this bound and converts the
// failure into a deny for blocking capabilities. A native hook timeout at or
// below it would expire first, and Claude Code discards a timed-out hook and
// lets the tool call proceed, so the deny would never be emitted. One owner
// keeps the adapter and the validator that enforces the ordering in agreement.
export const ADAPTER_TRANSPORT_TIMEOUT_MS = 10_000;

// Native events whose response envelope carries model-facing context. An event
// outside this set answers the operator through systemMessage alone: Claude
// rejects a PreCompact response that adds hookSpecificOutput, and rejecting it
// drops the systemMessage with it. Nothing is lost by that narrowing, because
// SessionStart matches `compact`, so session-context still injects recovery
// context once compaction completes. One owner keeps the serializer and the
// adapter that validates its output in agreement.
export const ADVISORY_CONTEXT_EVENTS = Object.freeze(
  new Set(["SessionStart", "PreToolUse", "UserPromptSubmit", "PostToolUse"]),
);

export const HOOK_CAPABILITY_REGISTRY_PATH =
  ".agents/governance/hook-capability-registry.json";

// How a capability reaches its provider. decision_sync answers allow or deny
// before the action; context_sync returns model context and is awaited;
// observation_async only records, so the provider may run it in the background
// (native `async: true`) and the action never waits on it.
export const HOOK_DELIVERY_MODES = Object.freeze([
  "decision_sync",
  "context_sync",
  "observation_async",
]);

// Hook stdin is counted while it is read and refused above this size, before
// any parse. It bounds transport cost only; stored content keeps its own
// 16 KiB selection limit.
export const HOOK_INPUT_MAX_BYTES = 1_048_576;

// Claude and Codex both document hook `timeout` in seconds; a millisecond value
// would read as hours. The registry value is checked against this bound.
export const MAX_NATIVE_TIMEOUT_SECONDS = 60;

const CAPABILITY_PATTERN = /^[a-z]+(?:-[a-z]+)*$/u;
const EVENT_PATTERN = /^[A-Z][A-Za-z]*$/u;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function hasExactKeySet(value, keys) {
  return (
    isRecord(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key))
  );
}

function finding(path, message) {
  return { code: "HOOK_CAPABILITY_REGISTRY_INVALID", path, message };
}

function deepFreeze(value) {
  if (!isRecord(value) && !Array.isArray(value)) return value;
  for (const child of Object.values(value)) deepFreeze(child);
  return Object.freeze(value);
}

function assertUniqueJsonObjectKeys(source) {
  let index = 0;
  const skipWhitespace = () => {
    while (/\s/u.test(source[index] ?? "")) index += 1;
  };
  const readString = () => {
    const start = index;
    index += 1;
    while (index < source.length) {
      if (source[index] === "\\") {
        index += 2;
        continue;
      }
      if (source[index] === '"') {
        index += 1;
        return JSON.parse(source.slice(start, index));
      }
      index += 1;
    }
    throw new SyntaxError("Unterminated JSON string.");
  };
  const readValue = () => {
    skipWhitespace();
    if (source[index] === "{") {
      index += 1;
      skipWhitespace();
      const keys = new Set();
      while (source[index] !== "}") {
        const key = readString();
        if (keys.has(key)) throw new SyntaxError("Duplicate JSON object key.");
        keys.add(key);
        skipWhitespace();
        index += 1;
        readValue();
        skipWhitespace();
        if (source[index] === ",") {
          index += 1;
          skipWhitespace();
        }
      }
      index += 1;
      return;
    }
    if (source[index] === "[") {
      index += 1;
      skipWhitespace();
      while (source[index] !== "]") {
        readValue();
        skipWhitespace();
        if (source[index] === ",") {
          index += 1;
          skipWhitespace();
        }
      }
      index += 1;
      return;
    }
    if (source[index] === '"') {
      readString();
      return;
    }
    while (index < source.length && !/[\s,}\]]/u.test(source[index]))
      index += 1;
  };
  readValue();
}

export function parseHookCapabilityRegistry(source) {
  const registry = JSON.parse(source);
  assertUniqueJsonObjectKeys(source);
  return registry;
}

export async function loadHookCapabilityRegistry({ repoRoot }) {
  return parseHookCapabilityRegistry(
    await readFile(join(repoRoot, HOOK_CAPABILITY_REGISTRY_PATH), "utf8"),
  );
}

export function validateHookCapabilityRegistry({ registry }) {
  const findings = [];
  if (!hasExactKeySet(registry, ["schema_version", "capabilities"])) {
    return {
      findings: [
        finding(
          HOOK_CAPABILITY_REGISTRY_PATH,
          "Registry must use the closed root shape.",
        ),
      ],
    };
  }
  if (registry.schema_version !== "2.1.0") {
    findings.push(
      finding(
        HOOK_CAPABILITY_REGISTRY_PATH,
        "Registry schema_version must be 2.1.0.",
      ),
    );
  }
  if (
    !isRecord(registry.capabilities) ||
    Object.keys(registry.capabilities).length === 0
  ) {
    findings.push(
      finding(
        `${HOOK_CAPABILITY_REGISTRY_PATH}#capabilities`,
        "Capabilities must be a non-empty object.",
      ),
    );
    return { findings };
  }

  const eventsByProvider = new Map(
    PROVIDER_NAMES.map((provider) => [provider, new Map()]),
  );
  for (const [capability, contract] of Object.entries(registry.capabilities)) {
    const path = `${HOOK_CAPABILITY_REGISTRY_PATH}#capabilities.${capability}`;
    if (!CAPABILITY_PATTERN.test(capability)) {
      findings.push(
        finding(path, "Capability identifiers must use lower-kebab-case."),
      );
    }
    if (
      !hasExactKeySet(contract, [
        "blocking",
        "delivery",
        "handler",
        "native_timeout_s",
        "bindings",
      ])
    ) {
      findings.push(
        finding(
          path,
          "Capability contracts must contain only blocking, delivery, handler, native_timeout_s, and bindings.",
        ),
      );
      continue;
    }
    if (typeof contract.blocking !== "boolean") {
      findings.push(
        finding(
          `${path}.blocking`,
          "Capability blocking metadata must be boolean.",
        ),
      );
    }
    // A decision must be synchronous to take effect, and a blocking capability
    // is exactly a decision. Observation may run in the background, where the
    // provider ignores its output; context must reach the model, so it stays
    // synchronous too.
    if (
      !HOOK_DELIVERY_MODES.includes(contract.delivery) ||
      (contract.blocking === true) !== (contract.delivery === "decision_sync")
    ) {
      findings.push(
        finding(
          `${path}.delivery`,
          `Delivery must be one of ${HOOK_DELIVERY_MODES.join(", ")}; decision_sync exactly for a blocking capability.`,
        ),
      );
    }
    // Every provider binding of this capability must declare exactly this value.
    // A blocking capability's value must outlive the adapter transport bound.
    const timeout = contract.native_timeout_s;
    if (
      !Number.isInteger(timeout) ||
      timeout < 1 ||
      timeout > MAX_NATIVE_TIMEOUT_SECONDS ||
      (contract.blocking === true &&
        timeout * 1000 <= ADAPTER_TRANSPORT_TIMEOUT_MS)
    ) {
      findings.push(
        finding(
          `${path}.native_timeout_s`,
          `Native timeout must be whole seconds from 1 to ${MAX_NATIVE_TIMEOUT_SECONDS}, above ${ADAPTER_TRANSPORT_TIMEOUT_MS / 1000} for a blocking capability.`,
        ),
      );
    }
    if (
      typeof contract.handler !== "string" ||
      !CAPABILITY_PATTERN.test(contract.handler)
    ) {
      findings.push(
        finding(
          `${path}.handler`,
          "Policy handler identifiers must use lower-kebab-case.",
        ),
      );
    }
    if (!hasExactKeySet(contract.bindings, PROVIDER_NAMES)) {
      findings.push(
        finding(
          `${path}.bindings`,
          "Capability bindings must equal the current native-provider set.",
        ),
      );
      continue;
    }
    for (const provider of PROVIDER_NAMES) {
      const binding = contract.bindings[provider];
      const bindingPath = `${path}.bindings.${provider}`;
      // Antigravity lacks native events for some capabilities and says so
      // explicitly. Claude and Codex bind every capability, so a binding there
      // cannot be dropped by marking it unsupported.
      if (
        provider === "antigravity" &&
        hasExactKeySet(binding, ["unsupported"]) &&
        binding.unsupported === true
      )
        continue;
      if (!hasExactKeySet(binding, ["event", "matcher"])) {
        findings.push(
          finding(
            bindingPath,
            "Provider bindings must contain only event and matcher.",
          ),
        );
        continue;
      }
      if (
        typeof binding.event !== "string" ||
        !EVENT_PATTERN.test(binding.event)
      ) {
        findings.push(
          finding(
            `${bindingPath}.event`,
            "Native events must use a non-empty PascalCase identifier.",
          ),
        );
      }
      if (
        typeof binding.matcher !== "string" ||
        binding.matcher.length === 0 ||
        /[\r\n]/u.test(binding.matcher)
      ) {
        findings.push(
          finding(
            `${bindingPath}.matcher`,
            "Native matchers must be one non-empty line.",
          ),
        );
      }
      if (
        typeof binding.event === "string" &&
        EVENT_PATTERN.test(binding.event)
      ) {
        // A failure is judged by its event alone, so an event that can deny
        // stays with one capability; others may share theirs.
        const seen = eventsByProvider.get(provider);
        if (
          seen.has(binding.event) &&
          (contract.blocking === true || seen.get(binding.event))
        ) {
          findings.push(
            finding(
              `${bindingPath}.event`,
              "A provider event with a blocking capability must bind to that one only.",
            ),
          );
        }
        seen.set(
          binding.event,
          contract.blocking === true || seen.get(binding.event) === true,
        );
      }
    }
  }
  return { findings };
}

export function capabilityBindingsForProvider({ registry, provider }) {
  if (!PROVIDER_NAMES.includes(provider)) return [];
  if (validateHookCapabilityRegistry({ registry }).findings.length > 0)
    return [];
  return Object.entries(registry.capabilities)
    .filter(([, contract]) => contract.bindings[provider]?.unsupported !== true)
    .map(([capability, contract]) => ({
      capability,
      blocking: contract.blocking,
      delivery: contract.delivery,
      handler: contract.handler,
      native_timeout_s: contract.native_timeout_s,
      ...contract.bindings[provider],
    }));
}

export function compileHookCapabilityRegistry({ registry }) {
  const { findings } = validateHookCapabilityRegistry({ registry });
  if (findings.length > 0) {
    throw new Error("Canonical hook capability registry is invalid.");
  }
  const bindings = Object.fromEntries(
    PROVIDER_NAMES.map((provider) => [
      provider,
      capabilityBindingsForProvider({ registry, provider }).map((binding) => ({
        ...binding,
      })),
    ]),
  );
  return deepFreeze({
    capabilities: Object.keys(registry.capabilities),
    handlers: [
      ...new Set(
        Object.values(registry.capabilities).map(({ handler }) => handler),
      ),
    ],
    providers: [...PROVIDER_NAMES],
    bindings,
    events: Object.fromEntries(
      PROVIDER_NAMES.map((provider) => [
        provider,
        [...new Set(bindings[provider].map(({ event }) => event))],
      ]),
    ),
  });
}
