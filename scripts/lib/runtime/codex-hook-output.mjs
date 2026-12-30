// The same closed Codex wire contract is used by the POSIX and Windows transports.
export function parseCodexHookOutput(event, bytes) {
  const text = (value) => typeof value === "string" && Boolean(value.trim());
  const keys = (value, names) =>
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === names.length &&
    names.every((name) => Object.hasOwn(value, name));
  const decoded = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(bytes);
  const raw = decoded.endsWith("\n") ? decoded.slice(0, -1) : decoded;
  if (raw.includes("\0")) throw new Error("CODEX_HOOK_OUTPUT_INVALID");
  const output = JSON.parse(raw);
  const detail = output?.hookSpecificOutput;
  const pair =
    keys(output, ["hookSpecificOutput"]) && detail?.hookEventName === event;
  let valid = keys(output, []);
  if (event === "PreToolUse") {
    valid ||=
      pair &&
      ((keys(detail, [
        "hookEventName",
        "permissionDecision",
        "permissionDecisionReason",
      ]) &&
        detail.permissionDecision === "deny" &&
        text(detail.permissionDecisionReason)) ||
        (keys(detail, ["hookEventName", "additionalContext"]) &&
          text(detail.additionalContext)));
  } else if (event === "PermissionRequest") {
    valid ||=
      pair &&
      keys(detail, ["hookEventName", "decision"]) &&
      keys(detail.decision, ["behavior", "message"]) &&
      detail.decision.behavior === "deny" &&
      text(detail.decision.message);
  } else if (
    ["SessionStart", "UserPromptSubmit", "PostToolUse"].includes(event)
  ) {
    valid ||=
      keys(output, ["systemMessage", "hookSpecificOutput"]) &&
      text(output.systemMessage) &&
      keys(detail, ["hookEventName", "additionalContext"]) &&
      detail.hookEventName === event &&
      text(detail.additionalContext);
  } else if (event === "PostCompact") {
    valid ||= keys(output, ["systemMessage"]) && text(output.systemMessage);
  }
  if (!valid || JSON.stringify(output) !== raw)
    throw new Error("CODEX_HOOK_OUTPUT_INVALID");
  return output;
}
