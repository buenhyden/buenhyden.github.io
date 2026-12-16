// Re-exports the public surface of the divided agent hook runtime modules
// under ./agent-hook-runtime/, grouped by concern: shell lexing, command
// policy rules, bounded command expansion, write-path policy, and the hook
// envelope (event/capability resolution and policy decision dispatch).
// Callers — scripts/ops/agent-hook-runtime.mjs and the test suites — import
// from this path, so it stays a stable public entry point.
export { classifyCommandPolicy } from "./agent-hook-runtime/command-expansion.mjs";
export { classifyWritePolicy } from "./agent-hook-runtime/path-policy.mjs";
export {
  COMMON_OUTCOMES,
  HookRuntimeError,
  PROVIDER_EVENTS,
  evaluateHookPolicy,
  isBlockingProviderEvent,
  listProviderEventCapabilityPairs,
  normalizeHookInput,
  serializeHookOutput,
} from "./agent-hook-runtime/hook-envelope.mjs";
