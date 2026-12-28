#!/usr/bin/env bash
set -euo pipefail
EVENT="${1:?Codex hook event is required}"
CAPABILITY="${2:?Codex shared capability is required}"
OUTPUT_FILE=""
# Opt-in attribution: Codex's own output does not say which hook ran, so an
# operator may set CODEX_HOOK_TRACE_FILE to record that this project transport
# ran and how it exited, including an early refusal below. Only time, event,
# capability and exit status are written, never the payload; a failed trace
# write never changes the hook's result.
finish_hook() {
  local status=$?
  trap - EXIT
  if [[ -n "$OUTPUT_FILE" ]]; then rm -f -- "$OUTPUT_FILE" || true; fi
  if [[ "$status" -ne 0 ]]; then
    case "$EVENT" in
      PreToolUse) status=2 ;;
      PermissionRequest)
        printf '%s\n' '{"hookSpecificOutput":{"hookEventName":"PermissionRequest","decision":{"behavior":"deny","message":"Repository permission hook failed."}}}'
        status=0
        ;;
    esac
  fi
  if [[ -n "${CODEX_HOOK_TRACE_FILE:-}" ]]; then
    { printf '%s\t%s\t%s\t%s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$EVENT" "$CAPABILITY" \
      "$status" >>"$CODEX_HOOK_TRACE_FILE"; } 2>/dev/null || true
  fi
  exit "$status"
}
trap finish_hook EXIT
if [[ "${CODEX_SHARED_HOOK_ACTIVE:-}" == "1" ]]; then
  printf '%s\n' 'CODEX_HOOK_REENTRY: nested transport invocation rejected.' >&2
  exit 2
fi
export CODEX_SHARED_HOOK_ACTIVE=1
SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
PROJECT="$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
PROJECT="$(cd -- "$PROJECT" && pwd -P)"
if [[ -n "${CODEX_PROJECT_DIR:-}" ]]; then
  if [[ ! -d "$CODEX_PROJECT_DIR" ]]; then
    printf '%s\n' \
      'CODEX_PROJECT_DIR_MISMATCH: injected root must resolve to the trusted repository root.' >&2
    exit 1
  fi
  INJECTED_PROJECT="$(cd -- "$CODEX_PROJECT_DIR" && pwd -P)"
  if [[ "$INJECTED_PROJECT" != "$PROJECT" ]]; then
    printf '%s\n' \
      'CODEX_PROJECT_DIR_MISMATCH: injected root must resolve to the trusted repository root.' >&2
    exit 1
  fi
fi
if ! command -v timeout >/dev/null 2>&1; then
  printf '%s\n' 'CODEX_HOOK_TOOL_MISSING: GNU timeout is required.' >&2
  exit 2
fi
if ! command -v node >/dev/null 2>&1; then
  NODE_PIN=""
  [[ -f "$PROJECT/.nvmrc" ]] && NODE_PIN="$(< "$PROJECT/.nvmrc")"
  if [[ "$NODE_PIN" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    NODE_ROOT="${NVM_DIR:-${HOME:-}/.nvm}/versions/node"
    # The pinned version first, then any other release of its major.
    for NODE_RUNTIME in "$NODE_ROOT/v$NODE_PIN/bin/node" "$NODE_ROOT/v${NODE_PIN%%.*}".*/bin/node; do
      if [[ -x "$NODE_RUNTIME" ]]; then
        export PATH="$(dirname "$NODE_RUNTIME"):$PATH"
        break
      fi
    done
  fi
fi
if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' 'CODEX_HOOK_TOOL_MISSING: Node from the project .nvmrc is required.' >&2
  exit 2
fi
# Hold stdout until the core succeeds; a partial allow followed by failure is
# never forwarded. The deadline matches ADAPTER_TRANSPORT_TIMEOUT_MS in
# scripts/lib/runtime/hook-capability-registry.mjs and stays below the native
# timeout in .codex/hooks.json, so this transport reports the failure before
# Codex discards the hook. validate-agent-imports.mjs checks the native timeout;
# nothing checks the 10s below, so change it together with that constant.
CHILD_STATUS=0
OUTPUT_FILE="$(mktemp)"
timeout --signal=KILL 10s \
  node "$PROJECT/scripts/ops/agent-hook-runtime.mjs" \
  --provider codex \
  --event "$EVENT" \
  --capability "$CAPABILITY" \
  --workspace-root "$PROJECT" >"$OUTPUT_FILE" || CHILD_STATUS=$?
if [[ "$CHILD_STATUS" -eq 0 ]]; then
  # Bash command substitution silently drops NUL bytes. Reject them before interpretation.
  if IFS= read -r -d '' OUTPUT <"$OUTPUT_FILE"; then
    printf '%s\n' 'CODEX_HOOK_OUTPUT_INVALID: shared core output contains a NUL byte.' >&2
    exit 1
  fi
  OUTPUT="${OUTPUT%$'\n'}"
  if ! printf '%s\n' "$OUTPUT" | timeout -s KILL 2s node --input-type=module -e '
    import { readFileSync } from "node:fs";
    import { pathToFileURL } from "node:url";
    try {
      const { parseCodexHookOutput } = await import(pathToFileURL(process.argv[2] + "/scripts/lib/runtime/codex-hook-output.mjs"));
      parseCodexHookOutput(process.argv[1], readFileSync(0));
    } catch { process.exitCode = 1; }
  ' -- "$EVENT" "$PROJECT"; then
    printf '%s\n' 'CODEX_HOOK_OUTPUT_INVALID: shared core returned an unsupported output.' >&2
    exit 1
  fi
  printf '%s\n' "$OUTPUT"
else
  case "$CHILD_STATUS" in
    124|137)
      printf '%s\n' 'CODEX_HOOK_TIMEOUT: shared core exceeded transport deadline.' >&2
      exit 2
      ;;
    125|126|127)
      printf '%s\n' 'CODEX_HOOK_EXECUTION_FAILURE: shared core could not execute.' >&2
      exit 2
      ;;
    *) exit "$CHILD_STATUS" ;;
  esac
fi
