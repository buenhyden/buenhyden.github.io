/**
 * Antigravity PreToolUse payload -> the shared core's canonical tool call.
 * Only documented tool names map; an argument the core needs must be a
 * non-empty string, so a renamed key is refused instead of reaching the core
 * as an unjudged call.
 */
const text = (value) => typeof value === "string" && value.trim() !== "";

const TOOLS = Object.freeze({
  write_file: {
    name: "Write",
    input: (args) => text(args.Path) && { file_path: args.Path },
  },
  edit_file: {
    name: "Edit",
    input: (args) => text(args.Path) && { file_path: args.Path },
  },
  run_command: {
    name: "Bash",
    input: (args) => text(args.CommandLine) && { command: args.CommandLine },
  },
  ask_question: {
    name: "AskUserQuestion",
    input: (args) => ({ questions: args.questions }),
  },
});

/** The core payload, or undefined when the call cannot be translated. */
export function translateAntigravityPayload(payload) {
  const tool = TOOLS[payload?.toolCall?.name];
  if (!tool) return undefined;
  const args = payload.toolCall.args;
  if (args === null || typeof args !== "object" || Array.isArray(args))
    return undefined;
  const input = tool.input(args);
  if (!input) return undefined;
  return {
    cwd: payload.cwd,
    session_id: payload.conversationId,
    tool_name: tool.name,
    tool_input: input,
  };
}

const id = (value) =>
  typeof value === "string" && value !== "" ? value : undefined;

/**
 * The core payload for one Antigravity event, or undefined when it cannot be
 * translated. Values Antigravity does not send (exit code, assistant message,
 * parent agent) stay absent: they are unobserved, never invented.
 */
export function translateAntigravityEvent(event, payload) {
  if (event === "PreToolUse") return translateAntigravityPayload(payload);
  const session = { session_id: id(payload?.conversationId) };
  if (event === "SessionStart") return { ...session, source: "startup" };
  if (event === "Stop")
    return { ...session, transcript_path: id(payload?.transcriptPath) };
  if (event === "PostToolUse") {
    const error = typeof payload?.error === "string" ? payload.error : "";
    return {
      ...session,
      tool_use_id: id(payload?.toolCall?.id),
      tool_name: id(payload?.toolCall?.name),
      transcript_path: id(payload?.transcriptPath),
      tool_response:
        error === ""
          ? { outcome: "pass", reason_category: "unknown" }
          : {
              outcome: "fail",
              reason_category: /denied by pre-tool hook/u.test(error)
                ? "hook_denied"
                : "tool_failure",
            },
    };
  }
  return undefined;
}
