import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  ADVISORY_CONTEXT_EVENTS,
  compileHookCapabilityRegistry,
  loadHookCapabilityRegistry,
} from "../hook-capability-registry.mjs";
import { parseApplyPatchPaths } from "./apply-patch-paths.mjs";
import { translatePowerShell } from "./powershell-translate.mjs";
import {
  classifyCommandPolicy,
  classifyExposurePolicy,
  classifyRemovalPolicy,
} from "./command-expansion.mjs";
import { analysisNotice } from "../session-analysis.mjs";
import { captureEvent, spoolRoot } from "../session-capture.mjs";
import { templateFeedbackNotice } from "../../../../.agents/skills/template-feedback/scripts/template-feedback.mjs";
import {
  briefAdmissionState,
  countQuestion,
  questionId,
  settleQuestions,
  createRequestIntake,
  recordCurrentRequest,
  requestIntakeContext,
  supersedeCurrentRequest,
} from "../request-brief.mjs";
import { classifyWritePolicy } from "./path-policy.mjs";
import { isForbiddenAgentSurface } from "../provider-runtime-surface.mjs";
import { postEditFindings } from "./post-edit-check.mjs";
import { extractShellWriteTargets } from "./shell-write-targets.mjs";
import { cleanWorkspaceTmp } from "../../../ops/clean-workspace-tmp.mjs";
import { resolveRuntimeRoot } from "../workspace-layout.mjs";

// These access classes narrow what a Role may write. Removal, opaque-launcher
// and secret-exposure checks run first for every caller; other command safety
// rules remain at the prompt-time capability. Role handling then restricts enumerable write targets.
const RESTRICTED_ACCESS_CLASSES = Object.freeze(
  new Set(["read-only", "scoped-write"]),
);

function matchesWindowsRootPrefix(value, mount) {
  const absolute = /^([A-Za-z]):[\\/](.*)$/u.exec(value);
  return (
    absolute !== null &&
    absolute[1].toLowerCase() === mount[1] &&
    mount[2]
      .split("/")
      .every(
        (component, index) => absolute[2].split(/[\\/]+/u)[index] === component,
      )
  );
}

function caseAmbiguousUnderRoot(root, relative) {
  let parent = root;
  for (const component of relative.split("\\")) {
    // A later link may return inside the root; never read an outside parent on the way.
    if (
      parent !== root &&
      classifyWritePolicy({ cwd: root, paths: [parent], workspaceRoot: root })
        .outcome !== "allow"
    ) {
      return true;
    }
    let entries;
    try {
      entries = readdirSync(parent);
    } catch (error) {
      return error?.code !== "ENOENT";
    }
    if (
      entries.some(
        (entry) =>
          entry !== component &&
          (entry.toLowerCase() === component.toLowerCase() ||
            entry.toUpperCase() === component.toUpperCase()),
      )
    ) {
      return true;
    }
    parent = path.posix.join(parent, component);
  }
  return false;
}

function editWriteDecision({
  allowSyntheticWorkspace,
  cwd,
  paths,
  workspaceRoot,
  roleAuthority,
}) {
  const original = () =>
    classifyWritePolicy({
      allowSyntheticWorkspace,
      cwd,
      paths,
      workspaceRoot,
      roleAuthority,
    });
  const mount =
    typeof workspaceRoot === "string" &&
    /^\/mnt\/([a-z])\/(.+)$/u.exec(workspaceRoot);
  if (
    !mount ||
    (process.platform === "win32" && !allowSyntheticWorkspace) ||
    typeof cwd !== "string" ||
    !matchesWindowsRootPrefix(cwd, mount) ||
    cwd.split(/[\\/]+/u).includes("..") ||
    path.posix.normalize(workspaceRoot) !== workspaceRoot ||
    mount[2]
      .split("/")
      .some((component) => /[\\:*?"<>|]|[. ]$/u.test(component))
  ) {
    return original();
  }
  const windowsRoot = `${mount[1]}:\\${mount[2].replaceAll("/", "\\")}`;
  const cwdRelative = path.win32.relative(windowsRoot, cwd);
  if (
    cwdRelative === ".." ||
    cwdRelative.startsWith("..\\") ||
    path.win32.isAbsolute(cwdRelative)
  ) {
    return original();
  }
  const windows = classifyWritePolicy({
    allowSyntheticWorkspace,
    cwd,
    paths,
    workspaceRoot: windowsRoot,
    roleAuthority,
  });
  if (windows.outcome !== "allow") return windows;
  if (
    paths.some(
      (filePath) =>
        /^[A-Za-z]:[\\/]/u.test(filePath) &&
        !matchesWindowsRootPrefix(filePath, mount),
    )
  ) {
    return classifyWritePolicy({ paths: [] });
  }
  const relatives = paths.map((filePath) =>
    path.win32.relative(windowsRoot, path.win32.resolve(cwd, filePath)),
  );
  if (
    relatives.some(
      (relative) =>
        relative === "" ||
        relative === ".." ||
        relative.startsWith("..\\") ||
        path.win32.isAbsolute(relative) ||
        /[:*?"<>|]/u.test(relative),
    )
  ) {
    return classifyWritePolicy({ paths: [] });
  }
  const native = classifyWritePolicy({
    allowSyntheticWorkspace,
    cwd: workspaceRoot,
    paths: relatives.map((relative) =>
      path.posix.join(workspaceRoot, ...relative.split("\\")),
    ),
    workspaceRoot,
    roleAuthority,
  });
  if (native.outcome !== "allow") return native;
  // A differently cased existing name may resolve differently through Windows and WSL.
  if (
    !allowSyntheticWorkspace &&
    relatives.some((relative) =>
      caseAmbiguousUnderRoot(workspaceRoot, relative),
    )
  ) {
    return classifyWritePolicy({ paths: [] });
  }
  return native;
}

function shellWriteDecision({
  allowSyntheticWorkspace,
  envelope,
  workspaceRoot,
}) {
  // A shell call without a command cannot be judged; allowing it would skip every
  // removal, Git and exposure check (a provider that renamed its argument key).
  if (typeof envelope.command !== "string" || envelope.command.trim() === "")
    return {
      outcome: "deny",
      code: "SHELL_COMMAND_MISSING",
      message: "A shell call without a command cannot be judged.",
    };
  const { text: command, writes } = readShellCommand(envelope);
  if (command === undefined) return classifyCommandPolicy(command);
  const removal =
    classifyRemovalPolicy(command) ?? classifyExposurePolicy(command);
  if (removal !== undefined) return removal;
  const roleAuthority = roleAuthorityFor(envelope.agentType);
  const restricted = RESTRICTED_ACCESS_CLASSES.has(roleAuthority?.accessClass);
  if (restricted && writes) return classifyWritePolicy({ paths: [] });
  const paths = extractShellWriteTargets({
    command,
    cwd: envelope.cwd,
    includeRemovals: restricted,
    workspaceRoot,
  });
  if (paths.length === 0) {
    return {
      outcome: "allow",
      code: restricted ? "SHELL_WRITE_NO_TARGET" : "SHELL_WRITE_UNJUDGED",
      message: "Command may continue through native authorization.",
    };
  }
  if (restricted) {
    return classifyWritePolicy({
      allowSyntheticWorkspace,
      cwd: workspaceRoot,
      paths,
      workspaceRoot,
      roleAuthority,
    });
  }
  // For unrestricted sessions, still block writes targeting .git, NTFS ADS
  // colons, or forbidden agent surfaces (including globs under .agent/*),
  // while permitting benign shell globs (e.g. `sed -i ... src/*.ts`).
  const isWinRoot = /^[A-Za-z]:[\\/]/u.test(workspaceRoot);
  const api = isWinRoot ? path.win32 : path.posix;
  const concretePaths = [];
  for (const target of paths) {
    const rel = api.relative(workspaceRoot, target).replaceAll("\\", "/");
    const relLower = rel.toLowerCase();
    if (
      relLower === ".git" ||
      relLower.startsWith(".git/") ||
      relLower.includes("/.git/") ||
      (isWinRoot && /:/u.test(rel))
    ) {
      return {
        outcome: "deny",
        code: "WRITE_BLOCKED",
        message: "Write target is blocked by shared path safety policy.",
      };
    }
    if (
      isForbiddenAgentSurface(rel) ||
      isForbiddenAgentSurface(rel.split(":", 1)[0])
    ) {
      return {
        outcome: "deny",
        code: "WRITE_BLOCKED",
        message:
          "Write target is a retired or forbidden agent surface; keep agent configuration under .agents, .claude, .codex and AGENTS.md/CLAUDE.md only.",
      };
    }
    if (!/[*?]/u.test(rel)) concretePaths.push(target);
  }
  if (concretePaths.length === 0) {
    return {
      outcome: "allow",
      code: "SHELL_WRITE_UNJUDGED",
      message: "Command may continue through native authorization.",
    };
  }
  return classifyWritePolicy({
    allowSyntheticWorkspace,
    cwd: workspaceRoot,
    paths: concretePaths,
    workspaceRoot,
    roleAuthority: undefined,
  });
}

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");

const HOOK_CAPABILITY_CONTRACT = compileHookCapabilityRegistry({
  registry: await loadHookCapabilityRegistry({ repoRoot: REPO_ROOT }),
});

// The Role declarations this runtime enforces. access_class and write_paths
// sit in the registry as a declaration; reading them here
// is what turns the declaration into a decision. This runtime only reads them,
// so a Role can never widen its own authority from inside a hook.
const ROLE_DECLARATIONS = JSON.parse(
  await readFile(
    path.join(REPO_ROOT, ".agents/roles/model-routing-registry.json"),
    "utf8",
  ),
).roles;

// The authority a reported agent name carries, or nothing. A name the registry
// does not carry answers nothing on purpose: built-in and plugin agents are not
// Roles, and failing closed on them would take writing away from every one.
function roleAuthorityFor(agentType) {
  // An own-property lookup, so a prototype member name is never read as a Role.
  if (agentType === undefined || !Object.hasOwn(ROLE_DECLARATIONS, agentType))
    return undefined;
  const role = ROLE_DECLARATIONS[agentType];
  return Object.freeze({
    role: agentType,
    accessClass: role.access_class,
    writePaths: Object.freeze([...(role.write_paths ?? [])]),
  });
}

export const COMMON_OUTCOMES = Object.freeze([
  "allow",
  "deny",
  "advisory-context",
]);

export const PROVIDER_EVENTS = HOOK_CAPABILITY_CONTRACT.events;

const EVENT_CAPABILITY_BINDINGS = new Map(
  HOOK_CAPABILITY_CONTRACT.providers.flatMap((provider) =>
    HOOK_CAPABILITY_CONTRACT.bindings[provider].map((binding) => [
      `${provider}:${binding.event}:${binding.capability}`,
      binding,
    ]),
  ),
);

// Whether a provider event can express a denial. The registry owns the flag;
// this only reads it, so a transport never restates the blocking set. An
// unrecognized pair answers true, because a failure this runtime cannot classify
// must not be reported as harmless on a path that might have been blocking.
export function isBlockingProviderEvent(provider, event) {
  const bindings = (HOOK_CAPABILITY_CONTRACT.bindings[provider] ?? []).filter(
    (binding) => binding.event === event,
  );
  return bindings.length === 0 || bindings.some(({ blocking }) => blocking);
}

export function listProviderEventCapabilityPairs(provider) {
  return (HOOK_CAPABILITY_CONTRACT.bindings[provider] ?? []).map(
    ({ event, capability }) => Object.freeze([event, capability]),
  );
}

export class HookRuntimeError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "HookRuntimeError";
    this.code = code;
  }
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validateProviderEvent(provider, event) {
  if (!Object.hasOwn(PROVIDER_EVENTS, provider)) {
    throw new HookRuntimeError(
      "UNSUPPORTED_PROVIDER",
      "Unsupported hook provider.",
    );
  }
  if (!PROVIDER_EVENTS[provider].includes(event)) {
    throw new HookRuntimeError(
      "UNSUPPORTED_EVENT",
      "Unsupported provider hook event.",
    );
  }
}

function capabilityBinding(provider, event, capability) {
  return EVENT_CAPABILITY_BINDINGS.get(`${provider}:${event}:${capability}`);
}

// The Role name a provider reports for the calling subagent, when it reports
// one. A provider that sends nothing and a value that is not a Role name answer
// the same way, because the decision this feeds must stay available: refusing
// to decide over a malformed optional field would deny more than it protects.
function roleIdentity(payload) {
  const value = payload.agent_type ?? payload.agentType;
  return typeof value === "string" && value !== "" ? value : undefined;
}

function nativeToolInput(payload) {
  return isRecord(payload.tool_input)
    ? payload.tool_input
    : isRecord(payload.toolInput)
      ? payload.toolInput
      : {};
}

// The native edit tools whose write targets this runtime can resolve. The Codex
// hooks reference states that a patch call reports `apply_patch` and that a
// PreToolUse matcher also accepts the `Edit` and `Write` aliases for it, so the
// configured matcher fires and the payload arrives under the patch name. Claude
// reports its tool name directly.
const NATIVE_EDIT_TOOLS = Object.freeze([
  "Write",
  "Edit",
  "MultiEdit",
  "apply_patch",
]);

// The native shell tools whose command this runtime can classify. Both providers
// report `Bash` for shell execution: Claude reports its tool name directly, and
// the Codex hooks reference states the same value reaches `tool_name`. Claude
// reports its native PowerShell tool as `PowerShell`. The set
// stays closed to what is documented, because a name added on speculation would
// route an envelope this runtime cannot actually interpret into the classifier
// instead of denying it. A name outside the set leaves the command unresolved,
// which the shared command policy denies.
const NATIVE_COMMAND_TOOLS = Object.freeze(["Bash", "PowerShell"]);

// The command text the POSIX rules judge. PowerShell text that cannot be read
// comes back undefined, which the command policy denies. `writes` says a cmdlet
// write is named, without its target.
// ponytail: a caller whose writes are judged by path is refused such a write;
// resolve cmdlet targets if those Roles need them.
function readShellCommand({ command, toolName }) {
  if (toolName !== "PowerShell" || typeof command !== "string")
    return { text: command, writes: false };
  return translatePowerShell(command) ?? { text: undefined, writes: false };
}

function nativeWritePaths(payload) {
  const toolInput = nativeToolInput(payload);
  const toolName = payload.tool_name ?? payload.toolName;
  if (toolName === "apply_patch") {
    // An unparseable patch resolves to no target, which the shared write policy
    // denies. Guessing a target from a malformed envelope would be unsafe.
    const parsed = parseApplyPatchPaths(toolInput.command ?? payload.command);
    return parsed.ok ? parsed.paths : [];
  }
  if (toolName === "MultiEdit" || Object.hasOwn(toolInput, "edits")) {
    if (!Array.isArray(toolInput.edits)) return [];
    return toolInput.edits.map((edit) =>
      isRecord(edit) ? (edit.file_path ?? edit.filePath) : undefined,
    );
  }
  const filePath =
    toolInput.file_path ??
    toolInput.filePath ??
    toolInput.path ??
    payload.file_path;
  return filePath === undefined ? [] : [filePath];
}

// The folder rule files on the way from the repository root down to each
// allowed edit target, root AGENTS.md excluded: top working root first, then the
// nearer stage, deduplicated in first-seen order. It runs only after the write
// policy allowed every target, so each path already resolves inside the root.
// Only existence is checked and only repo-relative names leave; a linked
// AGENTS.md is skipped so nothing outside the root is ever probed through it.
function folderRuleChain({ cwd, paths, workspaceRoot }) {
  if (typeof workspaceRoot !== "string") return [];
  const api = /^(?:[A-Za-z]:[\\/]|\\\\)/u.test(workspaceRoot)
    ? path.win32
    : path.posix;
  const chain = new Map();
  for (const filePath of paths) {
    if (typeof filePath !== "string") continue;
    const relative = api.relative(
      workspaceRoot,
      api.resolve(cwd ?? workspaceRoot, filePath),
    );
    if (
      relative === "" ||
      relative.startsWith("..") ||
      api.isAbsolute(relative)
    )
      continue;
    const parents = relative.split(/[\\/]+/u).slice(0, -1);
    for (let depth = 1; depth <= parents.length; depth += 1) {
      const candidate = [...parents.slice(0, depth), "AGENTS.md"].join("/");
      const key = api === path.win32 ? candidate.toLowerCase() : candidate;
      if (chain.has(key)) continue;
      let stats;
      try {
        stats = lstatSync(api.join(workspaceRoot, candidate), {
          throwIfNoEntry: false,
        });
      } catch {
        // Advice only: an unreadable parent (EPERM, ELOOP) skips the entry instead of
        // failing the allowed edit closed.
        continue;
      }
      if (stats?.isFile()) chain.set(key, candidate);
    }
  }
  return [...chain.values()];
}

const NATIVE_QUESTION_TOOLS = Object.freeze(["AskUserQuestion"]);
const hasAnswers = (result) =>
  isRecord(result?.answers) && Object.keys(result.answers).length > 0;
const DEFAULT_QUESTION_BUDGET = 5;

function questionBudget(workspaceRoot) {
  try {
    const policy = JSON.parse(
      readFileSync(
        path.join(workspaceRoot, ".agents/governance/interaction-policy.json"),
        "utf8",
      ),
    );
    const clarification = policy?.clarification;
    if (
      clarification?.unlimited_per_request === true ||
      (clarification?.unlimited_per_request !== false &&
        clarification?.max_questions_per_task === null &&
        clarification?.max_questions_per_request === null)
    ) {
      return Number.POSITIVE_INFINITY;
    }
    const max =
      clarification?.max_questions_per_task ??
      clarification?.max_questions_per_request;
    return Number.isInteger(max) && max >= 0 ? max : DEFAULT_QUESTION_BUDGET;
  } catch {
    return DEFAULT_QUESTION_BUDGET;
  }
}

function questionBudgetDecision({ envelope, workspaceRoot }) {
  const max = questionBudget(workspaceRoot);
  let result;
  try {
    result = countQuestion({
      spool: spoolRoot(workspaceRoot),
      provider: envelope.provider,
      sessionId: envelope.sessionId,
      max,
      amount: envelope.questionCount ?? 1,
      questions: envelope.questions,
    });
  } catch (error) {
    // The ledger could not prove how many questions are left, so none is asked
    // (D03 keeps unknown state conservative); the session id is a separate case.
    const where = String(error?.message ?? "QUESTION_LEDGER");
    return {
      outcome: "deny",
      code: "QUESTION_BUDGET_UNKNOWN",
      message: `The question ledger cannot be read (${where.slice(0, 64)}), so the remaining budget is unknown. Do not ask now, in the tool or in plain text: hold only the changes the question affects, report the ledger problem to the operator and continue the independent work.`,
    };
  }
  if (result.outcome === "answered")
    return {
      outcome: "deny",
      code: "QUESTION_ALREADY_ANSWERED",
      message:
        "This task already had this question answered. Use that answer instead of asking again; if it no longer fits, say why in plain text and continue the independent work.",
    };
  if (result.outcome !== "exhausted")
    return {
      outcome: "allow",
      code: "QUESTION_BUDGET",
      message:
        max === Number.POSITIVE_INFINITY
          ? `Question ${result.count} (unlimited per request) for this ${result.scope ?? "request"}.`
          : `Question ${result.count} of ${max} for this ${result.scope ?? "request"}.`,
    };
  return {
    outcome: "deny",
    code: "QUESTION_BUDGET_EXHAUSTED",
    message: `This call would exceed the ${max} questions this ${result.scope ?? "request"} may ask (${result.count} used). Do not ask again: hold only the changes the open question affects, report them as pending the operator's answer, and continue the independent work.`,
  };
}

// A session that admitted a brief may write only while that brief belongs to the
// current request and its material inputs are unchanged. Reads continue; a shell
// command is refused only when it names a write target.
function briefAdmissionDecision({ envelope, workspaceRoot, shell }) {
  let state;
  try {
    state = briefAdmissionState({
      spool: spoolRoot(workspaceRoot),
      provider: envelope.provider,
      sessionId: envelope.sessionId,
      workspaceRoot,
    });
  } catch {
    // Without a locatable spool no admission can exist, so the session is not gated.
    return undefined;
  }
  if (state === undefined || state === "current") return undefined;
  const { text: command, writes } = readShellCommand(envelope);
  if (
    shell &&
    !writes &&
    extractShellWriteTargets({
      command,
      cwd: envelope.cwd,
      workspaceRoot,
    }).length === 0
  )
    return undefined;
  return {
    outcome: "deny",
    code: state,
    message:
      "The admitted brief no longer matches the current request or its inputs. Brief the current request and admit it with scripts/ops/admit-brief.mjs before writing.",
  };
}

const COMPACTION_RECOVERY_LINE =
  "Read .agents/README.md and the active task before continuing. Before resuming execution, validate the handoff with --brief and --request against the current request.";

const FOLDER_RULES_LINE =
  "Before reading or editing under a working root, read its AGENTS.md and the nearer stage AGENTS.md; the list is in .agents/governance/runtime-entry.md.";

// Session capture never blocks a prompt or a turn: a failed append answers
// allow with a degraded code, which the transport reports on stderr.
function captureHandler(kind) {
  const text = (value) =>
    typeof value === "string" && value ? value : undefined;
  return Object.freeze({
    normalize({ envelope, payload }) {
      envelope.capture = {
        kind,
        sessionId: text(payload.session_id),
        turnId: text(payload.turn_id) ?? text(payload.prompt_id),
        prompt:
          kind === "prompt" && typeof payload.prompt === "string"
            ? payload.prompt
            : undefined,
        response:
          kind === "stop" ? text(payload.last_assistant_message) : undefined,
        toolResult:
          kind === "tool-result" && isRecord(payload.tool_response)
            ? payload.tool_response
            : undefined,
        callId: text(payload.tool_use_id),
        toolName: text(payload.tool_name),
        questionCount: Array.isArray(payload.tool_input?.questions)
          ? payload.tool_input.questions.length
          : undefined,
        eventId: text(payload.event_id),
        occurredAt: text(payload.occurred_at),
        requestRevision: text(payload.request_revision),
        transcriptPath: text(payload.transcript_path),
        agentId: text(payload.agent_id),
        agentType: text(payload.agent_type),
      };
    },
    evaluate({ envelope, workspaceRoot }) {
      if (kind === "prompt") {
        // Before capture or intake can fail: an earlier admission is stale now.
        try {
          supersedeCurrentRequest({
            spool: spoolRoot(workspaceRoot),
            provider: envelope.provider,
            sessionId: envelope.capture.sessionId,
          });
        } catch {
          // No spool, so no admission exists to make stale; the session is not gated.
        }
      }
      let decision;
      try {
        captureEvent({
          root: spoolRoot(workspaceRoot),
          provider: envelope.provider,
          ...envelope.capture,
        });
        decision = {
          outcome: "allow",
          code: "SESSION_CAPTURED",
          message: "Session event captured.",
        };
      } catch {
        decision = {
          outcome: "allow",
          code: "SESSION_CAPTURE_DEGRADED",
          message: "Session capture or its retention failed.",
        };
      }
      if (
        kind === "tool-result" &&
        NATIVE_QUESTION_TOOLS.includes(envelope.capture.toolName)
      ) {
        // Best effort: an unsettled reservation simply stays spent.
        try {
          settleQuestions({
            spool: spoolRoot(workspaceRoot),
            provider: envelope.provider,
            sessionId: envelope.capture.sessionId,
            ids: Array.from(
              { length: envelope.capture.questionCount ?? 0 },
              (_, index) => questionId(envelope.capture.callId, index),
            ),
            // Only a result carrying answers counts as answered; anything else
            // (declined, empty, missing) leaves the question unknown.
            status: hasAnswers(envelope.capture.toolResult)
              ? "answered"
              : "unknown",
          });
        } catch {
          // the ledger keeps the reservation
        }
      }
      if (kind === "stop") {
        // Best-effort cleanup of session-owned `.workspace-tmp/` under canonical root W on Stop.
        try {
          if (envelope.capture.sessionId) {
            cleanWorkspaceTmp({
              repoRoot: resolveRuntimeRoot(workspaceRoot),
              sessionId: envelope.capture.sessionId,
            });
          }
        } catch {
          // Cleanup is best-effort and never breaks turn-capture observation.
        }
      }
      if (kind !== "prompt") return decision;
      try {
        const intake = createRequestIntake({
          provider: envelope.provider,
          workspaceRoot,
          sessionId: envelope.capture.sessionId,
          turnId: envelope.capture.turnId,
          prompt: envelope.capture.prompt,
        });
        try {
          recordCurrentRequest({
            spool: spoolRoot(workspaceRoot),
            provider: envelope.provider,
            sessionId: envelope.capture.sessionId,
            intake,
          });
        } catch {
          // Without a current-request record a stale admission is not detected;
          // the intake context still reaches the model.
        }
        return {
          ...decision,
          outcome: "advisory-context",
          context: requestIntakeContext(intake),
        };
      } catch {
        return {
          outcome: "advisory-context",
          code: "REQUEST_INTAKE_UNAVAILABLE",
          message:
            "Current request intake is unavailable; no interpretation or display was verified.",
          context:
            "Read the actual current request and active Task, then show the user your understanding before the first change. Revalidate existing authority and affected inputs; continue independent authorized work. Native delivery, request binding and display are unobserved; do not invent them or write extra raw-prompt logs.",
        };
      }
    },
  });
}

// A notice that cannot be read never stops a session from starting.
function noticeLines(notice, workspaceRoot) {
  try {
    const line = notice(spoolRoot(workspaceRoot));
    return line ? [line] : [];
  } catch {
    return [];
  }
}

const CAPABILITY_POLICY_HANDLERS = Object.freeze({
  "permission-authority": Object.freeze({
    normalize({ envelope, payload }) {
      const toolInput = nativeToolInput(payload);
      envelope.command = toolInput.command ?? payload.command;
      envelope.toolName = payload.tool_name ?? payload.toolName;
    },
    evaluate({ envelope }) {
      if (!NATIVE_COMMAND_TOOLS.includes(envelope.toolName)) {
        return classifyCommandPolicy(undefined);
      }
      return classifyCommandPolicy(readShellCommand(envelope).text);
    },
  }),
  "pre-edit-authority": Object.freeze({
    normalize({ envelope, payload }) {
      envelope.cwd = payload.cwd;
      envelope.paths = nativeWritePaths(payload);
      envelope.toolName = payload.tool_name ?? payload.toolName;
      envelope.agentType = roleIdentity(payload);
      envelope.command = nativeToolInput(payload).command ?? payload.command;
      envelope.sessionId =
        typeof payload.session_id === "string" ? payload.session_id : undefined;
      const questions = nativeToolInput(payload).questions;
      envelope.questionCount =
        Array.isArray(questions) && questions.length > 0 ? questions.length : 1;
      // One id per question in the call, so a retried call is not counted twice.
      const callId =
        typeof payload.tool_use_id === "string"
          ? payload.tool_use_id
          : undefined;
      if (callId && Array.isArray(questions) && questions.length > 0)
        envelope.questions = questions.map((question, index) => ({
          id: questionId(callId, index),
          text: question?.question,
        }));
    },
    evaluate({ allowSyntheticWorkspace, envelope, workspaceRoot }) {
      // A native question writes nothing; it only spends the request's budget.
      if (NATIVE_QUESTION_TOOLS.includes(envelope.toolName))
        return questionBudgetDecision({ envelope, workspaceRoot });
      // Claude's PreToolUse matcher sends every shell call here, including the
      // ones no permission prompt would ever see.
      if (NATIVE_COMMAND_TOOLS.includes(envelope.toolName)) {
        const decision = shellWriteDecision({
          allowSyntheticWorkspace,
          envelope,
          workspaceRoot,
        });
        if (decision.outcome !== "allow") return decision;
        return (
          briefAdmissionDecision({ envelope, workspaceRoot, shell: true }) ??
          decision
        );
      }
      // Reaching this capability from any other tool is anomalous, so it
      // resolves to no permitted target and the shared write policy denies it.
      if (!NATIVE_EDIT_TOOLS.includes(envelope.toolName)) {
        return classifyWritePolicy({ paths: [] });
      }
      const decision = editWriteDecision({
        allowSyntheticWorkspace,
        cwd: envelope.cwd,
        paths: envelope.paths,
        workspaceRoot,
        roleAuthority: roleAuthorityFor(envelope.agentType),
      });
      if (decision.outcome !== "allow") return decision;
      const stale = briefAdmissionDecision({
        envelope,
        workspaceRoot,
        shell: false,
      });
      if (stale) return stale;
      // Bash targets are not resolved for every caller, so only edit tools
      // carry the folder rules. Allow semantics are unchanged.
      const chain = folderRuleChain({
        cwd: envelope.cwd,
        paths: envelope.paths,
        workspaceRoot,
      });
      if (chain.length === 0) return decision;
      return {
        outcome: "advisory-context",
        code: decision.code,
        message: decision.message,
        context: `Applicable folder rules: ${chain.join(", ")}. Read any not already in context before this edit.`,
      };
    },
  }),
  "session-context": Object.freeze({
    normalize({ envelope, payload }) {
      // Both providers report why the session started; compact and resume
      // continue earlier work, so the active Task is named as well.
      envelope.source =
        typeof payload.source === "string" ? payload.source : undefined;
    },
    evaluate({ envelope, workspaceRoot }) {
      return {
        outcome: "advisory-context",
        code: "SESSION_CONTEXT",
        message: "Shared session context is available.",
        context: [
          "Read .agents/README.md before task execution.",
          FOLDER_RULES_LINE,
          ...(["compact", "resume"].includes(envelope.source)
            ? [COMPACTION_RECOVERY_LINE]
            : []),
          // A failed or stale scheduled analysis is shown until a run succeeds.
          ...noticeLines(analysisNotice, workspaceRoot),
          ...noticeLines(templateFeedbackNotice, workspaceRoot),
        ].join("\n"),
      };
    },
  }),
  "prompt-capture": captureHandler("prompt"),
  "turn-capture": captureHandler("stop"),
  "tool-capture": captureHandler("tool-result"),
  "post-edit-check": Object.freeze({
    normalize({ envelope, payload }) {
      envelope.cwd = typeof payload.cwd === "string" ? payload.cwd : undefined;
      envelope.paths = nativeWritePaths(payload);
    },
    evaluate({ envelope, workspaceRoot }) {
      const context = postEditFindings({
        cwd: envelope.cwd,
        paths: envelope.paths,
        workspaceRoot,
      });
      return context
        ? {
            outcome: "advisory-context",
            code: "POST_EDIT_FINDINGS",
            message: "Oxfmt or Oxlint reports the edited file.",
            context,
          }
        : {
            outcome: "allow",
            code: "POST_EDIT_CLEAN",
            message: "The edited file has no finding.",
          };
    },
  }),
  "compaction-recovery": Object.freeze({
    normalize() {},
    evaluate() {
      return {
        outcome: "advisory-context",
        code: "COMPACTION_CONTEXT",
        message: "Shared compaction recovery context is available.",
        context: COMPACTION_RECOVERY_LINE,
      };
    },
  }),
});

if (
  JSON.stringify([...HOOK_CAPABILITY_CONTRACT.handlers].sort()) !==
  JSON.stringify(Object.keys(CAPABILITY_POLICY_HANDLERS).sort())
) {
  throw new Error(
    "Hook capability registry handlers do not match the live policy dispatcher.",
  );
}

export function normalizeHookInput({ provider, event, capability, payload }) {
  validateProviderEvent(provider, event);
  const binding = capabilityBinding(provider, event, capability);
  if (binding === undefined) {
    throw new HookRuntimeError(
      "UNSUPPORTED_EVENT_CAPABILITY",
      "The provider event and shared capability are not bound.",
    );
  }
  if (!isRecord(payload)) {
    throw new HookRuntimeError(
      "MALFORMED_PAYLOAD",
      "Hook payload must be one JSON object.",
    );
  }
  const envelope = { provider, event, capability };
  CAPABILITY_POLICY_HANDLERS[binding.handler].normalize({ envelope, payload });
  return envelope;
}

export function evaluateHookPolicy({
  capability,
  envelope,
  workspaceRoot,
  allowSyntheticWorkspace = false,
}) {
  if (!isRecord(envelope) || envelope.capability !== capability) {
    throw new HookRuntimeError(
      "CAPABILITY_ENVELOPE_MISMATCH",
      "The requested capability does not match the normalized envelope.",
    );
  }
  const binding = capabilityBinding(
    envelope.provider,
    envelope.event,
    capability,
  );
  if (binding === undefined) {
    throw new HookRuntimeError(
      "UNSUPPORTED_EVENT_CAPABILITY",
      "The provider event and shared capability are not bound.",
    );
  }
  return CAPABILITY_POLICY_HANDLERS[binding.handler].evaluate({
    allowSyntheticWorkspace,
    envelope,
    workspaceRoot,
  });
}

function validateCommonDecision(value) {
  if (
    !isRecord(value) ||
    !COMMON_OUTCOMES.includes(value.outcome) ||
    typeof value.code !== "string" ||
    !/^[A-Z][A-Z0-9_]*$/u.test(value.code) ||
    typeof value.message !== "string" ||
    value.message.length === 0 ||
    (value.context !== undefined && typeof value.context !== "string") ||
    !Object.keys(value).every((key) =>
      ["outcome", "code", "message", "context"].includes(key),
    )
  ) {
    throw new HookRuntimeError(
      "MALFORMED_DECISION",
      "Hook decision does not satisfy the closed common contract.",
    );
  }
}

export function serializeHookOutput({ provider, event, decision: value }) {
  validateProviderEvent(provider, event);
  validateCommonDecision(value);
  // Antigravity PreToolUse always answers with a decision; "allow" defers to the
  // next hook or the default policy, and context travels in the reason.
  if (provider === "antigravity") {
    // SessionStart takes injected steps; observation events answer an empty object.
    if (event === "SessionStart")
      return value.outcome === "advisory-context"
        ? {
            injectSteps: [
              {
                systemMessage: {
                  systemMessage: value.context ?? value.message,
                },
              },
            ],
          }
        : {};
    if (event === "PostToolUse" || event === "Stop") return {};
    if (event !== "PreToolUse")
      throw new HookRuntimeError(
        "UNREPRESENTABLE_PROVIDER_DECISION",
        "Antigravity binds no other event.",
      );
    if (value.outcome === "deny")
      return { decision: "deny", reason: value.message };
    if (value.outcome === "advisory-context")
      return { decision: "allow", reason: value.context ?? value.message };
    return { decision: "allow" };
  }
  if (value.outcome === "allow") return {};
  if (value.outcome === "advisory-context") {
    if (event === "PostCompact") {
      // Codex exposes recovery guidance here as an operator warning.
      return { systemMessage: value.context || value.message };
    }
    if (!ADVISORY_CONTEXT_EVENTS.has(event)) {
      return { systemMessage: value.message };
    }
    // PreToolUse context is model-facing only and keeps allow semantics: no
    // systemMessage, no permission decision. Claude's adapter accepts exactly
    // this shape, and Codex's PreToolUseHookSpecificOutputWire makes every field
    // but hookEventName optional, additionalContext included
    // (https://github.com/openai/codex/blob/main/codex-rs/hooks/src/schema.rs).
    if (event === "PreToolUse") {
      return {
        hookSpecificOutput: {
          hookEventName: event,
          additionalContext: value.context ?? value.message,
        },
      };
    }
    return {
      systemMessage: value.message,
      hookSpecificOutput: {
        hookEventName: event,
        additionalContext: value.context ?? value.message,
      },
    };
  }
  if (!isBlockingProviderEvent(provider, event)) {
    throw new HookRuntimeError(
      "UNREPRESENTABLE_PROVIDER_DECISION",
      "This provider event cannot represent a blocking decision.",
    );
  }
  if (event === "PermissionRequest") {
    return {
      hookSpecificOutput: {
        hookEventName: event,
        decision: { behavior: "deny", message: value.message },
      },
    };
  }
  if (event === "PreToolUse") {
    return {
      hookSpecificOutput: {
        hookEventName: event,
        permissionDecision: "deny",
        permissionDecisionReason: value.message,
      },
    };
  }
  throw new HookRuntimeError(
    "UNREPRESENTABLE_PROVIDER_DECISION",
    "This provider event cannot represent a blocking decision.",
  );
}
