import {
  ShellEnvironment,
  ShellEnvironmentRef,
  TokenTape,
  lexShellCommand,
  shellAssignment,
  tokenAt,
  tokenRanges,
  tokenValue,
} from "./shell-lexer.mjs";
import {
  broadRemovalInvocationBlocked,
  configReads,
  configWriteRenames,
  executableBasename,
  ghForcedMergeBlocked,
  gitInvocationBlocked,
  normalizeCompoundCommandRange,
  obsidianConfigDumpInvocationBlocked,
  parseCommandLauncher,
  parseEnvLauncher,
  parseCmdPayload,
  parseNiceLauncher,
  parsePowerShellPayload,
  parseShellPayload,
  REMOVAL_COMMANDS,
  windowsScriptMisreadRisk,
  parseSudoLauncher,
  rangeHasPotentialRemoval,
  scriptMutationInvocationBlocked,
} from "./command-rules.mjs";
import { translatePowerShell } from "./powershell-translate.mjs";

const COMMAND_LAUNCHERS = new Set(["command", "env", "nice", "sudo"]);
// Wrappers whose options are not parsed here run a later word as the command, so
// every later word is judged as a possible command start (fails closed).
// xargs runs its command with arguments from input no rule can see, so it may run
// only a command that reads or prints. A replace-string option is refused outright,
// since its placeholder can stand in the command position.
const XARGS_DATA_COMMANDS = new Set([
  "echo",
  "printf",
  "cat",
  "grep",
  "wc",
  "head",
  "tail",
  "ls",
  "stat",
  "file",
  "basename",
  "dirname",
  "realpath",
  "sha256sum",
  "md5sum",
]);
// Exact option words only; anything else, bundled or long, is refused.
const XARGS_FLAG_OPTIONS = new Set([
  "-0",
  "-r",
  "-t",
  "--null",
  "--no-run-if-empty",
  "--verbose",
]);
const XARGS_COUNT_OPTIONS = new Set(["-n", "-L", "-P"]);
const GUARDED_WORD = /(?:^|[\\/])(?:git|gh|rm)(?:\.exe)?$/iu;
function xargsRunsDataCommand(item, cursor, environment) {
  const words = [];
  for (let index = cursor + 1; index < item.end; index += 1) {
    const word = tokenValue(item.tokens, index, environment);
    if (word.dynamic) return false;
    words.push(String(word.value ?? ""));
  }
  // Backstop: no guarded name anywhere after xargs.
  if (words.some((value) => GUARDED_WORD.test(value))) return false;
  for (let index = 0; index < words.length; index += 1) {
    const value = words[index];
    if (XARGS_FLAG_OPTIONS.has(value)) continue;
    if (
      XARGS_COUNT_OPTIONS.has(value) &&
      /^[0-9]+$/u.test(words[index + 1] ?? "")
    ) {
      index += 1;
      continue;
    }
    if (value.startsWith("-")) return false;
    return XARGS_DATA_COMMANDS.has(value);
  }
  // No command means xargs runs echo.
  return true;
}
const GENERIC_WRAPPERS = new Set([
  "doas",
  "ionice",
  "chrt",
  "taskset",
  "nohup",
  "setsid",
  "time",
  "timeout",
  "stdbuf",
  "unbuffer",
  "xargs",
  "busybox",
  "exec",
]);
const SHELL_LAUNCHERS = new Set(["bash", "dash", "ksh", "sh", "zsh"]);
const POWERSHELL_LAUNCHERS = new Set(["pwsh", "powershell"]);
const DATA_ONLY_COMMANDS = new Set(["echo", "printf"]);

function enqueueShellSegments(tokens, environment, worklist, depth = 0) {
  const environmentRef =
    environment instanceof ShellEnvironmentRef
      ? environment
      : new ShellEnvironmentRef(environment);
  let start = 0;
  for (let index = 0; index <= tokens.length; index += 1) {
    if (
      index === tokens.length ||
      tokenAt(tokens, index).kind === "operator" ||
      tokenAt(tokens, index).kind === "control"
    ) {
      if (index > start) {
        const range = normalizeCompoundCommandRange(tokens, start, index);
        if (range !== undefined) {
          pushCommandWorkItem(
            tokens,
            range.start,
            range.end,
            environmentRef,
            worklist,
            depth,
          );
        }
      }
      start = index + 1;
    }
  }
}

const COMMAND_POLICY_MAX_NESTING = 128;
const COMMAND_POLICY_MAX_WORK_ITEMS = 4_096;

function pushCommandWorkItem(
  tokens,
  start,
  end,
  environmentRef,
  worklist,
  depth,
  substitutionRanges = tokenRanges(tokens, start, end),
) {
  worklist.push({
    depth,
    end,
    environmentRef,
    start,
    substitutionRanges,
    tokens,
  });
}

function enqueueCommandSubstitutions(item, environment, worklist) {
  for (const range of item.substitutionRanges) {
    for (let index = range.start; index < range.end; index += 1) {
      const token = range.tokens[index];
      if (token.kind !== "word") continue;
      for (const part of token.parts) {
        if (part.kind !== "substitution") continue;
        if (
          item.depth >= COMMAND_POLICY_MAX_NESTING ||
          worklist.length >= COMMAND_POLICY_MAX_WORK_ITEMS
        ) {
          return false;
        }
        const nestedTokens = lexShellCommand(part.payload);
        if (nestedTokens === undefined) return false;
        enqueueShellSegments(
          nestedTokens,
          environment,
          worklist,
          item.depth + 1,
        );
      }
    }
  }
  return true;
}

function literalShellWord(value) {
  return {
    dynamic: false,
    end: 0,
    escapedSyntax: false,
    kind: "word",
    parts: [{ kind: "bare", quoted: false, value }],
    quoted: false,
    raw: value,
    start: 0,
    value,
  };
}

function expandedExecutableTokens(resolved, tokens, tailStart, end) {
  const prefix = resolved.fields.map(literalShellWord);
  return new TokenTape([
    { end: prefix.length, start: 0, tokens: prefix },
    ...tokenRanges(tokens, tailStart, end),
  ]);
}

function enqueueSplitPayload(
  splitPayload,
  tokens,
  tailStart,
  end,
  environment,
  worklist,
  depth,
) {
  const splitTokens = lexShellCommand(splitPayload);
  if (splitTokens === undefined) return false;
  const environmentRef = new ShellEnvironmentRef(environment);
  let splitStart = 0;
  for (let index = 0; index < splitTokens.length; index += 1) {
    if (splitTokens[index].kind !== "operator") continue;
    if (index > splitStart) {
      pushCommandWorkItem(
        splitTokens,
        splitStart,
        index,
        environmentRef,
        worklist,
        depth,
      );
    }
    splitStart = index + 1;
  }
  const tape = new TokenTape([
    { end: splitTokens.length, start: splitStart, tokens: splitTokens },
    ...tokenRanges(tokens, tailStart, end),
  ]);
  if (tape.length > 0) {
    const substitutionRanges =
      splitStart < splitTokens.length
        ? [
            {
              end: splitTokens.length,
              start: splitStart,
              tokens: splitTokens,
            },
          ]
        : [];
    pushCommandWorkItem(
      tape,
      0,
      tape.length,
      environmentRef,
      worklist,
      depth,
      substitutionRanges,
    );
  }
  return true;
}

function execCommandIndex(tokens, execIndex, end, environment) {
  let cursor = execIndex + 1;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return undefined;
    const value = resolved.value;
    if (value === "--") return cursor + 1 < end ? cursor + 1 : undefined;
    if (!value.startsWith("-") || value === "-") return cursor;
    if (value === "-a") {
      if (cursor + 2 >= end) return undefined;
      const name = tokenValue(tokens, cursor + 1, environment);
      if (name.dynamic) return undefined;
      cursor += 2;
      continue;
    }
    if (/^-[cl]+$/u.test(value)) {
      cursor += 1;
      continue;
    }
    return undefined;
  }
  return undefined;
}

function enqueueEvalPayload(item, cursor, environment, worklist) {
  if (item.depth >= COMMAND_POLICY_MAX_NESTING || cursor + 1 >= item.end) {
    return false;
  }
  let payloadStart = cursor + 1;
  const first = tokenValue(item.tokens, payloadStart, environment);
  if (first.dynamic) return false;
  if (first.value === "--") {
    payloadStart += 1;
  } else if (first.value.startsWith("-")) {
    return false;
  }
  if (payloadStart >= item.end) return false;
  const parts = [];
  for (let index = payloadStart; index < item.end; index += 1) {
    const resolved = tokenValue(item.tokens, index, environment);
    if (resolved.dynamic) return false;
    parts.push(resolved.value);
  }
  const nestedTokens = lexShellCommand(parts.join(" "));
  if (nestedTokens === undefined) return false;
  enqueueShellSegments(nestedTokens, environment, worklist, item.depth + 1);
  return true;
}

function broadRemovalCommandBlocked(
  command,
  existingTokens,
  { removalOnly = false } = {},
) {
  const tokens = existingTokens ?? lexShellCommand(command);
  if (tokens === undefined) {
    return /(?:^|[\s;&|])(?:[^\s;&|]+\/)?rm(?:\s|$)/u.test(command);
  }
  const worklist = [];
  enqueueShellSegments(tokens, new ShellEnvironment(), worklist);
  for (let workIndex = 0; workIndex < worklist.length; workIndex += 1) {
    const item = worklist[workIndex];
    const itemEnvironment = item.environmentRef.current;
    if (!enqueueCommandSubstitutions(item, itemEnvironment, worklist)) {
      return true;
    }
    let environment = itemEnvironment;
    let cursor = item.start;
    let uncertainLauncherOption = false;
    while (cursor < item.end) {
      let assignmentEnvironment = environment;
      let assignmentCursor = cursor;
      while (assignmentCursor < item.end) {
        const assignment = shellAssignment(
          tokenAt(item.tokens, assignmentCursor),
          assignmentEnvironment,
        );
        if (assignment === undefined) break;
        assignmentEnvironment = assignmentEnvironment.withBinding(
          assignment.name,
          assignment.value,
        );
        assignmentCursor += 1;
      }
      if (assignmentCursor >= item.end) {
        if (assignmentEnvironment !== environment) {
          item.environmentRef.current = assignmentEnvironment;
        }
        break;
      }
      if (assignmentCursor > cursor) {
        environment = assignmentEnvironment;
        cursor = assignmentCursor;
      }

      const resolvedExecutable = tokenValue(item.tokens, cursor, environment);
      if (resolvedExecutable.fieldSplit) {
        const expandedTokens = expandedExecutableTokens(
          resolvedExecutable,
          item.tokens,
          cursor + 1,
          item.end,
        );
        if (expandedTokens.length === 0) break;
        pushCommandWorkItem(
          expandedTokens,
          0,
          expandedTokens.length,
          new ShellEnvironmentRef(environment),
          worklist,
          item.depth,
          [],
        );
        break;
      }
      if (resolvedExecutable.dynamic) {
        if (
          broadRemovalInvocationBlocked(
            item.tokens,
            cursor + 1,
            item.end,
            environment,
          )
        ) {
          return true;
        }
        break;
      }
      const executable = executableBasename(resolvedExecutable.value);
      // The pre-tool path also judges Git: auto mode and allowed commands raise no
      // permission prompt, so a protected push or discarded work would otherwise
      // pass unjudged. Script-mutation and Obsidian rules stay at the prompt.
      if (
        executable === "git" &&
        gitInvocationBlocked(item.tokens, cursor, item.end, environment)
      ) {
        return true;
      }
      if (
        executable === "gh" &&
        ghForcedMergeBlocked(item.tokens, cursor, item.end, environment)
      )
        return true;
      if (!removalOnly) {
        if (
          ["node", "nodejs", "python", "python3"].includes(executable) &&
          scriptMutationInvocationBlocked(
            item.tokens,
            cursor + 1,
            item.end,
            environment,
          )
        ) {
          return true;
        }
        if (
          ["cat", "grep", "head", "jq", "rg", "sed", "tail"].includes(
            executable,
          ) &&
          obsidianConfigDumpInvocationBlocked(
            item.tokens,
            cursor + 1,
            item.end,
            environment,
          )
        ) {
          return true;
        }
      }
      if (REMOVAL_COMMANDS.has(executable)) {
        if (
          broadRemovalInvocationBlocked(
            item.tokens,
            cursor + 1,
            item.end,
            environment,
          )
        ) {
          return true;
        }
        break;
      }
      if (DATA_ONLY_COMMANDS.has(executable)) break;
      if (executable === "exec") {
        const commandIndex = execCommandIndex(
          item.tokens,
          cursor,
          item.end,
          environment,
        );
        if (commandIndex === undefined) return true;
        cursor = commandIndex;
        continue;
      }
      // Invoke-Expression is PowerShell's eval.
      if (["eval", "iex", "invoke-expression"].includes(executable)) {
        if (!enqueueEvalPayload(item, cursor, environment, worklist)) {
          return true;
        }
        break;
      }
      if (executable === "busybox") {
        const appletIndex = cursor + 1;
        if (appletIndex >= item.end) return true;
        const applet = tokenValue(item.tokens, appletIndex, environment);
        if (applet.dynamic || applet.value.startsWith("-")) return true;
        cursor = appletIndex;
        continue;
      }
      if (executable === "cmd") {
        if (item.depth >= COMMAND_POLICY_MAX_NESTING) return true;
        const script = parseCmdPayload(
          item.tokens,
          cursor,
          item.end,
          environment,
        );
        if (script.opaque) return true;
        if (script.payload === undefined) break;
        if (windowsScriptMisreadRisk(script.payload)) return true;
        const nestedTokens = lexShellCommand(script.payload);
        if (nestedTokens === undefined) return true;
        enqueueShellSegments(
          nestedTokens,
          environment,
          worklist,
          item.depth + 1,
        );
        break;
      }
      if (POWERSHELL_LAUNCHERS.has(executable)) {
        if (item.depth >= COMMAND_POLICY_MAX_NESTING) return true;
        const script = parsePowerShellPayload(
          item.tokens,
          cursor,
          item.end,
          environment,
        );
        if (script.opaque) return true;
        const translated = translatePowerShell(script.payload);
        if (translated === undefined) return true;
        const nestedTokens = lexShellCommand(translated.text);
        if (nestedTokens === undefined) return true;
        enqueueShellSegments(
          nestedTokens,
          environment,
          worklist,
          item.depth + 1,
        );
        break;
      }
      if (SHELL_LAUNCHERS.has(executable)) {
        const payload = parseShellPayload(
          item.tokens,
          cursor,
          item.end,
          environment,
        );
        if (payload.payloadIndex === undefined) {
          if (
            (payload.invalid || uncertainLauncherOption) &&
            rangeHasPotentialRemoval(
              item.tokens,
              cursor + 1,
              item.end,
              environment,
            )
          ) {
            return true;
          }
          break;
        }
        const resolvedPayload = tokenValue(
          item.tokens,
          payload.payloadIndex,
          environment,
        );
        if (resolvedPayload.dynamic) {
          if (
            rangeHasPotentialRemoval(
              item.tokens,
              payload.payloadIndex,
              item.end,
              environment,
            )
          ) {
            return true;
          }
          break;
        }
        const nestedTokens = lexShellCommand(resolvedPayload.value);
        if (nestedTokens === undefined) {
          if (
            /(?:^|[\s;&|])(?:[^\s;&|]+\/)?rm(?:\s|$)/u.test(
              resolvedPayload.value,
            )
          ) {
            return true;
          }
        } else {
          enqueueShellSegments(
            nestedTokens,
            environment,
            worklist,
            item.depth + 1,
          );
        }
        break;
      }
      if (GENERIC_WRAPPERS.has(executable)) {
        // A queue that would pass the cap is refused, so nested wrappers cannot
        // stretch the walk past the hook's time limit.
        if (
          item.depth >= COMMAND_POLICY_MAX_NESTING ||
          worklist.length + (item.end - cursor) > COMMAND_POLICY_MAX_WORK_ITEMS
        )
          return true;
        // xargs adds arguments from its input that no rule can see, so a guarded
        // command after it is refused rather than judged on its visible words.
        if (
          executable === "xargs" &&
          !xargsRunsDataCommand(item, cursor, environment)
        )
          return true;
        for (let start = cursor + 1; start < item.end; start += 1)
          pushCommandWorkItem(
            item.tokens,
            start,
            item.end,
            new ShellEnvironmentRef(environment),
            worklist,
            item.depth + 1,
          );
        break;
      }
      if (!COMMAND_LAUNCHERS.has(executable)) {
        if (
          uncertainLauncherOption &&
          rangeHasPotentialRemoval(item.tokens, cursor, item.end, environment)
        ) {
          return true;
        }
        break;
      }

      let parsed;
      if (executable === "command") {
        parsed = parseCommandLauncher(
          item.tokens,
          cursor,
          item.end,
          environment,
        );
      } else if (executable === "sudo") {
        parsed = parseSudoLauncher(item.tokens, cursor, item.end, environment);
      } else if (executable === "env") {
        parsed = parseEnvLauncher(item.tokens, cursor, item.end, environment);
      } else {
        parsed = parseNiceLauncher(item.tokens, cursor, item.end, environment);
      }
      if (parsed.nonExecuting) break;
      uncertainLauncherOption ||= parsed.uncertain;
      environment = parsed.environment ?? environment;
      if (parsed.splitPayload !== undefined) {
        const enqueued = enqueueSplitPayload(
          parsed.splitPayload,
          item.tokens,
          parsed.splitTailStart,
          item.end,
          environment,
          worklist,
          item.depth,
        );
        if (!enqueued) {
          if (
            /(?:^|[\s;&|])(?:[^\s;&|]+\/)?rm(?:\s|$)/u.test(parsed.splitPayload)
          ) {
            return true;
          }
        }
        break;
      }
      if (parsed.commandIndex >= item.end) {
        if (
          uncertainLauncherOption &&
          rangeHasPotentialRemoval(
            item.tokens,
            cursor + 1,
            item.end,
            environment,
          )
        ) {
          return true;
        }
        break;
      }
      if (parsed.commandIndex <= cursor) {
        return (
          uncertainLauncherOption &&
          rangeHasPotentialRemoval(item.tokens, cursor, item.end, environment)
        );
      }
      cursor = parsed.commandIndex;
    }
  }
  return false;
}

// An instruction read from a README, issue or log is data, not authority. These
// are the shapes such an instruction takes to reach a secret or run code from
// the network: credential paths, printed secrets, a fetched script handed to an
// interpreter, and a write to global Git configuration. Like the removal check
// this is a best-effort reading of command text, not a sandbox.
const CREDENTIAL_PATH =
  /(?:^|\/)(?:\.ssh(?:\/|$)|\.aws(?:\/|$)|\.config\/gh(?:\/|$)|secrets\/|\.git-credentials$|\.netrc$|\.gitconfig$|\.env(?:\.(?!(?:example|sample|template)$)[a-z0-9_-]+)?$|[^/]+\.(?:pem|key|p12|pfx)$|[^/]*credentials[^/]*\.(?:json|ya?ml|toml|ini|env|txt|xml|conf|cfg)$)|\/credentials$|^\/proc\/[^/]+\/environ$/u;
// Names a glob or brace in one path component could reach. Bash never lets `*`
// or `?` match a leading dot, so only a component that can start with one counts.
const CREDENTIAL_COMPONENTS = [
  ".ssh",
  ".aws",
  ".git-credentials",
  ".netrc",
  ".gitconfig",
  ".env",
  ".env.local",
  ".env.production",
  ".env.development",
  ".env.staging",
  ".env.test",
];
const SECRET_VARIABLE =
  /\$(?:env:)?\{?!?[a-z0-9_]*(?:token|secret|password|passwd|api_?key|private_?key|credentials?)[a-z0-9_]*\}?/iu;
const FETCHERS = new Set([
  "curl",
  "wget",
  "iwr",
  "irm",
  "invoke-webrequest",
  "invoke-restmethod",
]);
const SHELLS = new Set(["sh", "bash", "zsh", "dash", "ksh", "fish"]);
const INTERPRETERS = new Set([
  ...SHELLS,
  "pwsh",
  "powershell",
  "iex",
  "invoke-expression",
  "python",
  "python3",
  "node",
  "deno",
  "bun",
  "perl",
  "ruby",
  "php",
  "source",
  ".",
]);
const LAUNCHERS = new Set([
  "sudo",
  "doas",
  "env",
  "command",
  "nice",
  "ionice",
  "chrt",
  "taskset",
  "nohup",
  "setsid",
  "time",
  "timeout",
  "stdbuf",
  "unbuffer",
  "xargs",
  "busybox",
  "exec",
  // Reserved words that open a compound command run the word after them.
  "!",
  "if",
  "then",
  "elif",
  "else",
  "while",
  "until",
  "do",
]);
const COMPOUND_OPENERS = new Set([
  "if",
  "while",
  "until",
  "for",
  "case",
  "select",
]);
const COMPOUND_CLOSERS = new Set(["fi", "done", "esac"]);
// Settings and variables whose value Git runs as a program or reads as more configuration.
const RISKY_GIT_KEYS =
  /^(?:core\.(?:sshcommand|fsmonitor|pager|editor|gitproxy|askpass|alternaterefscommand)|sequence\.editor|diff\.external|credential\..*helper|filter\..+\.(?:clean|smudge|process)|(?:diff|merge)\..+\.(?:command|driver|textconv)|(?:diff|merge)tool\..+\.(?:cmd|path)|include\.path|includeif\..+\.path|uploadpack\.packobjectshook|pager\..+|gpg\.(?:.+\.)?program|remote\..+\.(?:uploadpack|receivepack)|interactive\.difffilter|browser\..+\.(?:cmd|path)|web\.browser|protocol\.(?:.+\.)?allow)$/u;
const RISKY_GIT_VARIABLE =
  /^(GIT_SSH(?:_COMMAND)?|GIT_ASKPASS|SSH_ASKPASS|GIT_EXTERNAL_DIFF|GIT_PAGER|GIT_EDITOR|GIT_SEQUENCE_EDITOR|GIT_PROXY_COMMAND)=(.*)$/u;
const HARMLESS_RUNNER = /^(?:|cat|true|less|more)$/u;
const PIPELINE_ENDS = new Set([";", "&&", "||", "&", "\n"]);
const MAX_PAYLOAD_DEPTH = 4;

function globMatchesCredential(component) {
  if (!/[*?[{]/u.test(component)) return false;
  let source = "";
  for (let index = 0; index < component.length; index += 1) {
    const char = component[index];
    if (char === "*") source += "[^/]*";
    else if (char === "?") source += "[^/]";
    else if (char === "[" && component.indexOf("]", index + 1) > index + 1) {
      // An unclosed bracket, like the `[` test command, is literal.
      const close = component.indexOf("]", index + 1);
      source += `[${component
        .slice(index + 1, close)
        .replace(/^!/u, "^")
        .replaceAll("\\", "\\\\")}]`;
      index = close;
    } else if (char === "{" && component.indexOf("}", index + 1) > index) {
      const close = component.indexOf("}", index + 1);
      source += `(?:${component
        .slice(index + 1, close)
        .split(",")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))
        .join("|")})`;
      index = close;
    } else source += char.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  }
  let pattern;
  try {
    pattern = new RegExp(`^${source}$`, "u");
  } catch {
    return true;
  }
  return CREDENTIAL_COMPONENTS.some(
    (name) =>
      pattern.test(name) && !(name[0] === "." && /^[*?[]/u.test(component)),
  );
}

/** The literal words a brace list or sequence stands for, capped. */
function braceExpansions(word) {
  const match = /\{([^{}]*(?:,|\.\.)[^{}]*)\}/u.exec(word);
  if (!match) return [word];
  let parts = match[1].split(",");
  if (!match[1].includes(",")) {
    const range = /^(-?\d+|.)\.\.(-?\d+|.)$/u.exec(match[1]);
    const numeric =
      range && /^-?\d+$/u.test(range[1]) && /^-?\d+$/u.test(range[2]);
    const [from, to] = !range
      ? [0, Infinity]
      : numeric
        ? [Number(range[1]), Number(range[2])]
        : [range[1].codePointAt(0), range[2].codePointAt(0)];
    // A stepped or long range is read as `*`, so the glob check still sees it.
    if (Math.abs(to - from) >= 64) parts = ["*"];
    else {
      parts = [];
      for (
        let value = Math.min(from, to);
        value <= Math.max(from, to);
        value += 1
      )
        parts.push(numeric ? String(value) : String.fromCodePoint(value));
    }
  }
  const words = [];
  for (const part of parts) {
    if (words.length >= 64) break;
    words.push(
      ...braceExpansions(
        word.slice(0, match.index) +
          part +
          word.slice(match.index + match[0].length),
      ),
    );
  }
  return words;
}

function credentialWord(word) {
  if (/\s/u.test(word)) return false;
  const path = word.replace(/^["']|["']$/gu, "").replaceAll("\\", "/");
  // Expand before folding case: a range like `{Q..t}` spans both cases.
  return braceExpansions(path).some((original) => {
    const expanded = original.toLowerCase();
    if (CREDENTIAL_PATH.test(expanded)) return true;
    const parts = expanded.split("/");
    return parts.some((component, index) => {
      if (!/[*?[{]/u.test(component)) return false;
      // A glob under /proc can reach environ, one under .config can reach gh,
      // and one after `.env` can reach any environment file.
      if (expanded.startsWith("/proc/") || component.startsWith(".env"))
        return true;
      if (parts[index - 1] === ".config" && !component.startsWith("."))
        return true;
      return globMatchesCredential(component);
    });
  });
}

const ASSIGNMENT = /^[A-Za-z_][A-Za-z0-9_]*=/u;
const OPTION = /^-/u;

/**
 * Each word list the segment could run: itself, and every non-option word after
 * a launcher, with assignments set aside.
 */
function commandCandidates(words) {
  const starts = new Set();
  const pending = [0];
  while (pending.length > 0) {
    let index = pending.pop();
    while (index < words.length && ASSIGNMENT.test(words[index])) index += 1;
    if (starts.has(index)) continue;
    starts.add(index);
    if (!LAUNCHERS.has(executableBasename(words[index]))) continue;
    // A launcher option may take an argument (`sudo -u root`, `timeout -s KILL 10`),
    // so every later non-option word may be the command it runs.
    for (let next = index + 1; next < words.length; next += 1)
      if (!OPTION.test(words[next])) pending.push(next);
  }
  return [...starts].map((index) => words.slice(index));
}

function shellPayload(name, args) {
  if (name === "eval") return args.slice(1).join(" ");
  const flagged = (word, index) =>
    index > 0 &&
    (SHELLS.has(name) || name === "script"
      ? /^-[a-z]*c[a-z]*$/u.test(word)
      : ["pwsh", "powershell"].includes(name)
        ? /^-c(?:ommand)?$/iu.test(word)
        : name === "cmd" && /^\/c$/iu.test(word));
  const flag = args.findIndex(flagged);
  return flag > 0 ? args.slice(flag + 1).join(" ") : undefined;
}

// A repository-relative hooks path is how Husky installs; one elsewhere runs foreign code.
function repositoryRelative(path) {
  return !/^(?:[/~]|[a-z]:)|[$`]|(?:^|\/)\.\.(?:\/|$)/iu.test(
    path.replaceAll("\\", "/"),
  );
}

function riskyGitSetting(key, value) {
  const name = key.toLowerCase();
  if (name === "core.hookspath") return !repositoryRelative(value);
  if (name.startsWith("alias.")) return value.startsWith("!");
  return RISKY_GIT_KEYS.test(name) && !HARMLESS_RUNNER.test(value);
}

function riskyAssignment(word) {
  if (/^GIT_CONFIG_[A-Z_]*=/u.test(word)) return true;
  const runner = RISKY_GIT_VARIABLE.exec(word);
  return runner !== null && !HARMLESS_RUNNER.test(runner[2]);
}

function gitExposed(args) {
  for (const [index, word] of args.entries()) {
    if (word === "-c") {
      const setting = args[index + 1] ?? "";
      const at = setting.indexOf("=");
      if (
        riskyGitSetting(
          at < 0 ? setting : setting.slice(0, at),
          at < 0 ? "true" : setting.slice(at + 1),
        )
      )
        return true;
    }
    const fromEnvironment = /^--config-env=([^=]+)=/u.exec(word);
    if (fromEnvironment && riskyGitSetting(fromEnvironment[1], "$"))
      return true;
  }
  const config = args.indexOf("config");
  if (config < 0) return false;
  const rest = args.slice(config + 1);
  // Judged before the read test, which skips option values such as `--comment --get`.
  if (configWriteRenames(rest)) return true;
  if (configReads(rest)) return false;
  if (rest.some((word) => ["--global", "--system"].includes(word))) return true;
  return rest.some((word, index) =>
    riskyGitSetting(word, rest[index + 1] ?? ""),
  );
}

function commandExposed(args, depth) {
  const name = executableBasename(args[0]);
  const operands = args.slice(1);
  const payload = shellPayload(name, args);
  if (payload !== undefined) {
    const text = POWERSHELL_LAUNCHERS.has(name)
      ? translatePowerShell(payload)?.text
      : payload;
    return (
      text === undefined || exposureCommandBlocked(text, undefined, depth + 1)
    );
  }
  if (
    name === "gh" &&
    args[1] === "auth" &&
    (args[2] === "token" || args.includes("--show-token"))
  )
    return true;
  if (name === "printenv") return true;
  // With nothing to run or name, these print the environment or every variable.
  if (
    name === "env" &&
    operands.every((word) => OPTION.test(word) || ASSIGNMENT.test(word))
  )
    return true;
  if (
    ["export", "declare", "typeset"].includes(name) &&
    operands.every((word) => OPTION.test(word))
  )
    return true;
  if (name === "export" && args.includes("-p")) return true;
  if (
    ["declare", "typeset"].includes(name) &&
    args.some((word) => /^-[a-z]*[px]/u.test(word))
  )
    return true;
  if (name === "set" && operands.length === 0) return true;
  return name === "git" && gitExposed(args);
}

function segmentExposed(words, depth) {
  if (words.some(riskyAssignment)) return true;
  return commandCandidates(words).some((args) => commandExposed(args, depth));
}

function runsAny(words, names) {
  return commandCandidates(words).some((args) =>
    names.has(executableBasename(args[0])),
  );
}

/** Fallback for text the lexer cannot read: the same shapes, on whitespace pieces. */
function rawExposure(command) {
  return (
    SECRET_VARIABLE.test(command) ||
    /(?:\$\(|<\(|`)\s*(?:curl|wget|iwr|irm)\b/iu.test(command) ||
    /\b(?:curl|wget|iwr|irm)\b[^;&\n]*\|/iu.test(command) ||
    command.split(/[\s;&|<>()]+/u).some(credentialWord)
  );
}

function exposureCommandBlocked(command, existingTokens, depth = 0) {
  if (depth > MAX_PAYLOAD_DEPTH) return true;
  const tokens = existingTokens ?? lexShellCommand(command);
  if (tokens === undefined) return rawExposure(command);
  // Only a word the shell expands can print a variable or run a fetch; single
  // quotes keep both as data.
  const expanding = tokens.filter(
    (token) =>
      token.kind === "word" &&
      token.parts.some(
        (part) => part.kind === "param" || part.kind === "substitution",
      ),
  );
  if (expanding.some((token) => SECRET_VARIABLE.test(token.raw))) return true;
  if (
    expanding.some((token) =>
      /(?:\$\(|`)\s*(?:curl|wget|iwr|irm)\b/iu.test(token.raw),
    )
  )
    return true;
  if (/<\(\s*(?:curl|wget|iwr|irm)\b/iu.test(command)) return true;
  // A Windows path keeps its separators only in the raw word.
  if (
    tokens.some(
      (token) =>
        token.kind === "word" &&
        (credentialWord(token.raw) || credentialWord(token.value ?? "")),
    )
  )
    return true;
  const segments = [[]];
  const separators = [];
  let groupDepth = 0;
  for (const token of tokens) {
    if (token.kind === "control")
      groupDepth += ["(", "{"].includes(token.op ?? token.value ?? token.raw)
        ? 1
        : -1;
    if (token.kind === "operator") {
      separators.push({ op: token.op, groupDepth });
      segments.push([]);
    } else if (token.kind === "word")
      segments.at(-1).push(token.value ?? token.raw);
  }
  let fetching = false;
  let compoundDepth = 0;
  for (const [index, words] of segments.entries()) {
    // A loop or conditional fed by a fetch reads it until the compound closes.
    if (COMPOUND_OPENERS.has(words[0])) compoundDepth += 1;
    if (COMPOUND_CLOSERS.has(words[0]))
      compoundDepth = Math.max(0, compoundDepth - 1);
    // Bash's `|&` lexes as `|` then `&`; the empty stage between them keeps the pipe.
    if (words.length === 0 && separators[index - 1]?.op === "|") continue;
    // Every later stage of a pipeline, and every command in a group it feeds, reads what a fetch wrote.
    if (fetching && runsAny(words, INTERPRETERS)) return true;
    if (segmentExposed(words, depth)) return true;
    if (runsAny(words, FETCHERS)) fetching = true;
    const separator = separators[index];
    if (
      separator === undefined ||
      (PIPELINE_ENDS.has(separator.op) &&
        separator.groupDepth === 0 &&
        compoundDepth === 0)
    )
      fetching = false;
  }
  return false;
}

// The refusal names the kind of rule, never the command text, so an agent can pick
// an allowed form instead of guessing and no refused value is echoed.
const REFUSALS = Object.freeze({
  unreadable: "the command text could not be read; run one simple command",
  action:
    "a deletion, protected Git or gh action, script write, plugin configuration read or launcher form is refused",
  exposure:
    "a credential path, printed secret or environment, fetched script or Git configuration is refused",
});

const refuse = (kind) => ({
  outcome: "deny",
  code: "COMMAND_BLOCKED",
  message: `Command is blocked by shared safety policy: ${REFUSALS[kind]}.`,
});

function centralRefusal(command) {
  if (typeof command !== "string" || command.trim() === "") return "unreadable";
  const tokens = lexShellCommand(command);
  if (tokens === undefined) return "unreadable";
  if (broadRemovalCommandBlocked(command, tokens)) return "action";
  if (exposureCommandBlocked(command, tokens)) return "exposure";
  return /(?:\bsk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[A-Za-z0-9-]+)/u.test(
    command,
  )
    ? "exposure"
    : undefined;
}

// Every shell call reaches the pre-tool hook, including the ones the sandbox
// runs without a prompt. Forced recursive removal, the Git rules and the
// opaque-launcher checks are enforced there; script-mutation and Obsidian
// configuration rules remain at the prompt.
// Any appearance of git, gh or rm as a word, whatever shell punctuation surrounds
// it: an unreadable command cannot be split into words reliably, so fail closed.
const UNREADABLE_GUARDED = /\b(?:git|gh|rm)\b/iu;

export function classifyRemovalPolicy(command) {
  // A command the lexer cannot read cannot be judged against the Git rules, so one
  // naming git, gh or rm is refused here as at the prompt; Bash may still run it,
  // for example after a trailing comment holding a lone quote.
  if (typeof command !== "string") return undefined;
  if (
    lexShellCommand(command) === undefined &&
    UNREADABLE_GUARDED.test(command)
  )
    return refuse("unreadable");
  return broadRemovalCommandBlocked(command, undefined, { removalOnly: true })
    ? refuse("action")
    : undefined;
}

// Like removal, exposure is refused on every shell call, not only at a prompt.
export function classifyExposurePolicy(command) {
  return typeof command === "string" && exposureCommandBlocked(command)
    ? refuse("exposure")
    : undefined;
}

export function classifyCommandPolicy(command) {
  const refusal = centralRefusal(command);
  return refusal !== undefined
    ? refuse(refusal)
    : {
        outcome: "allow",
        code: "COMMAND_ALLOWED",
        message: "Command may continue through native authorization.",
      };
}
