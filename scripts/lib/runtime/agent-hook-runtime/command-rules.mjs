import path from "node:path";

import { shellAssignment, tokenAt, tokenValue } from "./shell-lexer.mjs";

const GIT_GLOBAL_OPTIONS_WITH_VALUE = new Set([
  "-C",
  "-c",
  "--config-env",
  "--git-dir",
  "--namespace",
  "--super-prefix",
  "--work-tree",
]);

function gitSubcommandIndex(tokens, gitIndex, end, environment) {
  let cursor = gitIndex + 1;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic || !resolved.value.startsWith("-")) break;
    const optionName = resolved.value.split("=", 1)[0];
    cursor +=
      GIT_GLOBAL_OPTIONS_WITH_VALUE.has(optionName) &&
      !resolved.value.includes("=")
        ? 2
        : 1;
  }
  return cursor;
}

function protectedGitRef(value) {
  return (
    typeof value === "string" && /(?:^|[:/])(?:main|dev)(?::|$)/u.test(value)
  );
}

// Subcommands that can set aside or discard the user's uncommitted work or index.
const WORK_DISCARDING = new Set([
  "reset",
  "clean",
  "restore",
  "stash",
  "checkout",
  "switch",
]);

// Git accepts a unique prefix of a long option, so `--forc` is `--force`.
function longOption(argument, full, shortest) {
  return (
    argument.length >= shortest.length &&
    full.startsWith(argument.split("=", 1)[0])
  );
}

function shortBundle(argument, letter) {
  return /^-[A-Za-z]+$/u.test(argument) && argument.includes(letter);
}

function discardsWork(subcommand, args) {
  if (["reset", "clean", "restore"].includes(subcommand)) return true;
  if (subcommand === "stash") return !["list", "show"].includes(args[0]);
  const forced = args.some(
    (argument) =>
      shortBundle(argument, "f") || longOption(argument, "--force", "--f"),
  );
  if (subcommand === "switch")
    return (
      forced ||
      args.some((argument) => longOption(argument, "--discard-changes", "--di"))
    );
  if (subcommand !== "checkout") return false;
  // checkout also writes files (pathspecs, -p, --ours, -m, --pathspec-from-file);
  // only the branch-move options are open, every other option is refused.
  if (
    args.some(
      (argument) =>
        argument.startsWith("-") && !CHECKOUT_BRANCH_OPTIONS.has(argument),
    )
  )
    return true;
  // `checkout <tree-ish> <path>` and `checkout .` overwrite files. A branch move
  // names one target, or a new branch and its start point.
  const positional = args.filter((argument) => !argument.startsWith("-"));
  const creates = args.some((argument) => ["-b", "-B"].includes(argument));
  // ponytail: one bare positional may still be a file path; it cannot be told
  // from a branch without the repository, so `git switch` is the safe move.
  return positional.includes(".") || positional.length > (creates ? 2 : 1);
}

const CHECKOUT_BRANCH_OPTIONS = new Set([
  "-b",
  "-B",
  "--detach",
  "-q",
  "--quiet",
  "-t",
  "--track",
  "--no-track",
]);

// git config writes by key, or by section or editor; only the last two leave the key unnamed.
const CONFIG_UNNAMED_WRITE_MODES = new Set([
  "rename-section",
  "remove-section",
  "edit",
]);
const CONFIG_UNNAMED_WRITE_OPTIONS = [
  "--rename-section",
  "--remove-section",
  "--edit",
];
// Options whose next word is their value, so that word is neither an action nor a key.
const CONFIG_VALUE_OPTIONS = new Set([
  "-f",
  "--file",
  "--blob",
  "--type",
  "--default",
  "--comment",
  "--value",
]);
const CONFIG_READ_OPTIONS = new Set([
  "-l",
  "--list",
  "--get",
  "--get-all",
  "--get-regexp",
  "--get-urlmatch",
  "--get-color",
  "--get-colorbool",
]);

// Splits `git config` arguments into options and positionals, skipping option values.
function configWords(args) {
  const options = [];
  const positionals = [];
  for (let index = 0; index < args.length; index += 1) {
    const word = args[index];
    if (word === "--") {
      positionals.push(...args.slice(index + 1));
      break;
    }
    if (word.startsWith("-") && word !== "-") {
      options.push(word);
      if (CONFIG_VALUE_OPTIONS.has(word)) index += 1;
    } else positionals.push(word);
  }
  return { options, positionals };
}

// Git accepts an unambiguous prefix of a long option and bundled short flags.
function unnamedWriteOption(option) {
  if (!option.startsWith("--")) return /^-[a-z]*e[a-z]*$/iu.test(option);
  const name = option.split("=", 1)[0];
  return (
    name.length >= 4 &&
    CONFIG_UNNAMED_WRITE_OPTIONS.some((full) => full.startsWith(name))
  );
}

// Flags that take no value and do not change the action.
const CONFIG_PLAIN_FLAGS = new Set([
  "--local",
  "--global",
  "--system",
  "--worktree",
  "-z",
  "--null",
  "--name-only",
  "--show-origin",
  "--show-scope",
  "--includes",
  "--no-includes",
  "--bool",
  "--int",
  "--bool-or-int",
  "--path",
  "--expiry-date",
  "--fixed-value",
  "--all",
]);
const exactConfigOption = (option) => {
  const name = option.split("=", 1)[0];
  return (
    CONFIG_PLAIN_FLAGS.has(name) ||
    CONFIG_READ_OPTIONS.has(name) ||
    CONFIG_VALUE_OPTIONS.has(name)
  );
};

// The arguments after `git config` select a read action. An abbreviated,
// bundled or attached option could take the read word as its value, so the
// command is a read only when Git names every option exactly.
export function configReads(args) {
  const { options } = configWords(args);
  if (!options.every(exactConfigOption)) return false;
  return (
    options.some((option) => CONFIG_READ_OPTIONS.has(option)) ||
    // Git takes a subcommand only as the first word; elsewhere it is a key.
    ["get", "list"].includes(args[0])
  );
}

// A per-command alias can rename a refused subcommand; a persistent one is
// refused when it names one, and an unresolved config write is not trusted.
function aliasRenamesDiscard(
  tokens,
  gitIndex,
  subcommandIndex,
  subcommand,
  args,
  dynamic,
  environment,
) {
  for (let index = gitIndex + 1; index < subcommandIndex; index += 1) {
    const option = tokenValue(tokens, index, environment).value;
    let key = "";
    if (option === "-c" || option === "--config-env") {
      const next = tokenValue(tokens, index + 1, environment);
      if (next.dynamic) return true;
      key = next.value;
    } else if (option.startsWith("--config-env="))
      key = option.slice("--config-env=".length);
    else if (option.startsWith("-c")) key = option.slice(2);
    if (renamingKey(key)) return true;
  }
  if (subcommand !== "config") return false;
  // Any unresolved config argument may be a write to a renaming key.
  if (dynamic) return true;
  return configWriteRenames(args);
}

// The arguments after `git config` write a persistent alias or autocorrect
// setting. Such a write disguises a refused subcommand at every later prompt,
// so the pre-tool hook refuses it on every shell call as well.
export function configWriteRenames(args) {
  const { options, positionals } = configWords(args);
  // Section and editor modes write keys they never name, such as renaming a
  // section to `alias`; they are refused whatever the section.
  if (
    options.some(unnamedWriteOption) ||
    CONFIG_UNNAMED_WRITE_MODES.has(positionals[0])
  )
    return true;
  const key = positionals.find(renamingKey);
  // Reading a renaming key is harmless; any word after it, even one shaped
  // like an option, may be the value written.
  if (key === undefined || configReads(args)) return false;
  return args.lastIndexOf(key) < args.length - 1 || args[0] === "set";
}

// Keys whose value can make Git run a different subcommand than the one typed.
function renamingKey(key) {
  const name = key.toLowerCase().split("=", 1)[0];
  return (
    name.startsWith("alias.") ||
    name === "help.autocorrect" ||
    PUSH_ROUTING.test(name)
  );
}

// Keys that can send a push to another ref or URL than the one typed, such as a
// `remote.<name>.push` mapping of a feature branch onto main.
const PUSH_ROUTING =
  /^(?:remote\..+\.(?:push|pushurl|url|receivepack)|url\..+\.(?:insteadof|pushinsteadof)|push\.)/u;

/**
 * `gh pr merge --admin` merges past required checks and reviews: the one forced
 * merge the operator forbids. Every other pull-request command stays allowed.
 * An unresolved word may be the flag, so it is refused; pass a literal SHA instead.
 */
export function ghForcedMergeBlocked(tokens, ghIndex, end, environment) {
  const words = [];
  for (let index = ghIndex + 1; index < end; index += 1) {
    const word = tokenValue(tokens, index, environment);
    // A merge runs without a prompt, so an unresolved word fails closed.
    words.push(word.dynamic ? undefined : word.value);
  }
  // The next command word, skipping options and the value of -R, --repo or --hostname.
  const commandWord = (from) => {
    for (let index = from; index < words.length; index += 1) {
      const word = words[index];
      if (word === undefined) return { index, word };
      if (["-R", "--repo", "--hostname"].includes(word)) index += 1;
      else if (!word.startsWith("-")) return { index, word };
    }
    return { index: words.length, word: "" };
  };
  // Other gh commands may use variables; only an unresolved command word could be pr merge.
  const top = commandWord(0);
  if (top.word === undefined) return true;
  if (top.word !== "pr") return false;
  const action = commandWord(top.index + 1);
  if (action.word === undefined) return true;
  if (action.word !== "merge") return false;
  return words
    .slice(action.index + 1)
    .some(
      (word) =>
        word === undefined || word === "--admin" || word.startsWith("--admin="),
    );
}

export function gitInvocationBlocked(tokens, gitIndex, end, environment) {
  const subcommandIndex = gitSubcommandIndex(
    tokens,
    gitIndex,
    end,
    environment,
  );
  const subcommand = tokenValue(tokens, subcommandIndex, environment);
  if (subcommand.value === "" && !subcommand.dynamic) return false;
  // An unresolved subcommand may be any of the refused ones.
  if (subcommand.dynamic) return true;
  const args = [];
  let dynamic = false;
  for (let index = subcommandIndex + 1; index < end; index += 1) {
    const argument = tokenValue(tokens, index, environment);
    if (argument.dynamic) dynamic = true;
    else args.push(argument.value);
  }
  if (
    WORK_DISCARDING.has(subcommand.value) &&
    (dynamic || discardsWork(subcommand.value, args))
  )
    return true;
  if (
    aliasRenamesDiscard(
      tokens,
      gitIndex,
      subcommandIndex,
      subcommand.value,
      args,
      dynamic,
      environment,
    )
  )
    return true;
  if (subcommand.value !== "push") return false;
  return dynamic || pushBlocked(args);
}

// The only push options allowed without a prompt; every other option, including
// abbreviations Git would accept, is refused.
const PUSH_FLAGS = new Set([
  "-u",
  "--set-upstream",
  "--follow-tags",
  "--no-follow-tags",
  "-q",
  "--quiet",
  "-v",
  "--verbose",
  "--progress",
  "--no-progress",
  "--porcelain",
  "-n",
  "--dry-run",
  "-d",
  "--delete",
  "--atomic",
  "--no-atomic",
]);
const PUSH_VALUE_OPTIONS = new Set(["-o", "--push-option"]);

/**
 * A push is allowed without a prompt, so the guard fails closed: one remote and
 * explicit refspecs naming a branch that is not main or dev, without force. A bare
 * push or `HEAD` would follow the current branch, which may be main or dev.
 */
function pushBlocked(args) {
  const positionals = [];
  for (let index = 0; index < args.length; index += 1) {
    const word = args[index];
    if (word === "--") {
      positionals.push(...args.slice(index + 1));
      break;
    }
    if (!word.startsWith("-") || word === "-") {
      positionals.push(word);
      continue;
    }
    if (PUSH_VALUE_OPTIONS.has(word)) {
      index += 1;
      continue;
    }
    if (word.startsWith("--push-option=")) continue;
    if (PUSH_FLAGS.has(word) || /^-[uqvnd]+$/u.test(word)) continue;
    return true;
  }
  const refspecs = positionals.slice(1);
  if (refspecs.length === 0) return true;
  return refspecs.some((refspec) => {
    if (refspec.startsWith("+") || refspec.includes("*")) return true;
    const [source, destination = source] = refspec.split(":");
    return (
      destination === "" ||
      destination === "HEAD" ||
      source === "HEAD" ||
      source === "@" ||
      protectedGitRef(refspec)
    );
  });
}

export function scriptMutationInvocationBlocked(
  tokens,
  start,
  end,
  environment,
) {
  let scriptPath = false;
  let mutationFlag = false;
  for (let index = start; index < end; index += 1) {
    const argument = tokenValue(tokens, index, environment);
    if (argument.dynamic) continue;
    scriptPath ||= /(?:^|\/)scripts\/[^\s]+/u.test(argument.value);
    mutationFlag ||= [
      "--apply",
      "--delete",
      "--fix",
      "--force",
      "--write",
    ].includes(argument.value);
  }
  return scriptPath && mutationFlag;
}

export function obsidianConfigDumpInvocationBlocked(
  tokens,
  start,
  end,
  environment,
) {
  for (let index = start; index < end; index += 1) {
    const argument = tokenValue(tokens, index, environment);
    if (
      !argument.dynamic &&
      /(?:^|\/)\.obsidian\/plugins\/[^/]+\/data\.json$/u.test(argument.value)
    ) {
      return true;
    }
  }
  return false;
}

// `rm` and the PowerShell names that resolve to Remove-Item.
export const REMOVAL_COMMANDS = Object.freeze(
  new Set(["rm", "remove-item", "ri", "del", "erase", "rd", "rmdir"]),
);

// Any forced recursive removal is refused, matching Claude's `Bash(rm -rf:*)`
// deny; PowerShell's -Recurse/-Force accept unambiguous prefixes.
export function broadRemovalInvocationBlocked(tokens, start, end, environment) {
  let recursive = false;
  let force = false;
  let options = true;
  let dynamicTarget = false;

  for (let index = start; index < end; index += 1) {
    const resolved = tokenValue(tokens, index, environment);
    if (resolved.dynamic) {
      dynamicTarget = true;
      continue;
    }
    const value = resolved.value;
    if (options && value === "--") {
      options = false;
      continue;
    }
    if (options && value === "--recursive") {
      recursive = true;
      continue;
    }
    if (options && value === "--force") {
      force = true;
      continue;
    }
    // cmd: /s recurses and /q suppresses confirmation, the forced form.
    if (options && /^\/s$/iu.test(value)) {
      recursive = true;
      continue;
    }
    if (options && /^\/q$/iu.test(value)) {
      force = true;
      continue;
    }
    if (options && /^-rec(?:u(?:r(?:s(?:e)?)?)?)?$/iu.test(value)) {
      recursive = true;
      continue;
    }
    if (options && /^-fo(?:r(?:c(?:e)?)?)?$/iu.test(value)) {
      force = true;
      continue;
    }
    // Only rm's short option bundles carry character flags; PowerShell named
    // parameters such as -LiteralPath and -ErrorAction are not bundles.
    if (options && /^-[dfiIPRrvWx]+$/u.test(value)) {
      const flags = value.slice(1);
      if (/[rR]/u.test(flags)) recursive = true;
      if (flags.includes("f")) force = true;
      continue;
    }
    // PowerShell lets parameters follow the target, so options do not end here.
  }
  // A target the runtime cannot resolve is judged on its own, without waiting
  // for a flag combination: the write path already denies an unclassifiable
  // target, and requiring both -r and -f here left `rm -r $VAR` and `rm $VAR`
  // open.
  if (dynamicTarget) return true;
  return recursive && force;
}

// Windows paths and `.exe` reduce to the same name as POSIX ones (`pwsh`, `git`).
export function executableBasename(token) {
  if (typeof token !== "string" || token === "") return "";
  return path.posix
    .basename(token.replaceAll("\\", "/"))
    .replace(/\.exe$/iu, "")
    .toLowerCase();
}

/**
 * The script a PowerShell launcher runs. An encoded command or script file
 * cannot be inspected, so it is `opaque` and the caller refuses it.
 */
const WINDOWS_RISK_WORDS =
  /(?:^|[^A-Za-z0-9-])(?:rm|ri|del|erase|rd|rmdir|remove-item|iex|invoke-expression|invoke-command|icm|start-process|saps)(?:$|[^A-Za-z0-9-])/iu;
const WINDOWS_META = { cmd: /[\^%!]/u, powershell: /[`(){}+@[\]]/u };
// Characters each shell drops when it builds a word: cmd escapes, PowerShell
// quotes, backticks and string concatenation.
const WINDOWS_JOINERS = { cmd: /[\^"]/gu, powershell: /[`'"+]/gu };

/**
 * A POSIX lexer misreads PowerShell expressions and cmd escapes or variables,
 * so a script that uses them near a removal or eval word fails closed.
 * ponytail: word heuristic, a real PowerShell/cmd parser if this over-blocks.
 */
export function windowsScriptMisreadRisk(payload, shell) {
  return (
    WINDOWS_META[shell].test(payload) &&
    WINDOWS_RISK_WORDS.test(payload.replace(WINDOWS_JOINERS[shell], ""))
  );
}

// A here-string is one quoted word once its own quotes are dropped.
const POWERSHELL_HERE_STRING = /@(['"])[ \t]*\r?\n([\s\S]*?)\r?\n\1@/gu;
// `& (...)` runs whatever the expression builds, so its name cannot be read.
const POWERSHELL_COMPUTED_CALL = /(?:^|[^&])&\s*\(/u;
// Listing the environment prints every variable, as `printenv` does.
const POWERSHELL_ENVIRONMENT_DUMP =
  /\benv:[\\/]?\*?(?=$|[\s;|)'"])|GetEnvironmentVariables/iu;

/**
 * PowerShell text rewritten so the POSIX lexer reads the same words: a backtick
 * escapes, a backslash is only a path separator and a here-string is one word.
 * Text that cannot be read that way returns undefined and the caller refuses it.
 */
export function powerShellAsPosix(script) {
  const text = script
    .replace(
      POWERSHELL_HERE_STRING,
      (_, quote, body) => quote + body.replaceAll(quote, "") + quote,
    )
    .replace(/`\r?\n/gu, " ")
    .replace(/`['"]/gu, "")
    .replaceAll("`", "")
    .replaceAll("\\", "/");
  return windowsScriptMisreadRisk(script, "powershell") ||
    POWERSHELL_COMPUTED_CALL.test(text) ||
    POWERSHELL_ENVIRONMENT_DUMP.test(text)
    ? undefined
    : text;
}

/** The script `cmd /c` or `cmd /k` runs; without either nothing nested runs. */
export function parseCmdPayload(tokens, launcherIndex, end, environment) {
  for (let cursor = launcherIndex + 1; cursor < end; cursor += 1) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return { opaque: true };
    if (!/^\/[ck]$/iu.test(resolved.value)) continue;
    const parts = [];
    for (let index = cursor + 1; index < end; index += 1) {
      const part = tokenValue(tokens, index, environment);
      if (part.dynamic) return { opaque: true };
      parts.push(part.value);
    }
    return parts.length ? { payload: parts.join(" ") } : { opaque: true };
  }
  return {};
}

export function parsePowerShellPayload(
  tokens,
  launcherIndex,
  end,
  environment,
) {
  const valued =
    /^-(?:executionpolicy|ep|workingdirectory|wd|configurationname|outputformat|of|inputformat|if|windowstyle|w|version|v|settingsfile)$/iu;
  let cursor = launcherIndex + 1;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return { opaque: true };
    const value = resolved.value;
    if (/^-(?:e|ec|encodedcommand|f|file)$/iu.test(value))
      return { opaque: true };
    if (/^-(?:c|command)$/iu.test(value)) {
      cursor += 1;
      break;
    }
    if (valued.test(value)) {
      cursor += 2;
      continue;
    }
    if (value.startsWith("-")) {
      cursor += 1;
      continue;
    }
    // A bare positional argument is a script file for pwsh; fail closed for both.
    return { opaque: true };
  }
  if (cursor >= end) return { opaque: true };
  const parts = [];
  for (let index = cursor; index < end; index += 1) {
    const resolved = tokenValue(tokens, index, environment);
    if (resolved.dynamic) return { opaque: true };
    parts.push(resolved.value);
  }
  return { payload: parts.join(" ") };
}

export function rangeHasPotentialRemoval(tokens, start, end, environment) {
  for (let index = start; index < end; index += 1) {
    const resolved = tokenValue(tokens, index, environment);
    if (resolved.dynamic) return true;
    if (
      executableBasename(resolved.value) === "rm" ||
      /(?:^|\s)(?:[^\s]+\/)?rm(?:\s|$)/u.test(resolved.value)
    ) {
      return true;
    }
  }
  return false;
}

export function parseShellPayload(tokens, shellIndex, end, environment) {
  let cursor = shellIndex + 1;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return { invalid: true };
    const value = resolved.value;
    if (value === "--") return { invalid: false };
    if (!value.startsWith("-") || value === "-") return { invalid: false };
    if (value === "-O" || value === "-o" || value === "+O" || value === "+o") {
      if (cursor + 1 >= end) return { invalid: true };
      cursor += 2;
      continue;
    }
    if (
      value.startsWith("-O") ||
      value.startsWith("-o") ||
      value.startsWith("+O") ||
      value.startsWith("+o")
    ) {
      cursor += 1;
      continue;
    }
    if (value === "--rcfile" || value === "--init-file") {
      if (cursor + 1 >= end) return { invalid: true };
      cursor += 2;
      continue;
    }
    if (
      value.startsWith("--rcfile=") ||
      value.startsWith("--init-file=") ||
      [
        "--noprofile",
        "--norc",
        "--posix",
        "--restricted",
        "--verbose",
      ].includes(value)
    ) {
      cursor += 1;
      continue;
    }
    if (value === "-c" || value === "--command") {
      let payloadIndex = cursor + 1;
      if (payloadIndex < end) {
        const payload = tokenValue(tokens, payloadIndex, environment);
        if (!payload.dynamic && payload.value === "--") payloadIndex += 1;
      }
      return {
        invalid: payloadIndex >= end,
        payloadIndex: payloadIndex < end ? payloadIndex : undefined,
      };
    }
    if (/^-[^-]+$/u.test(value) && value.slice(1).includes("c")) {
      let payloadIndex = cursor + 1;
      if (payloadIndex < end) {
        const payload = tokenValue(tokens, payloadIndex, environment);
        if (!payload.dynamic && payload.value === "--") payloadIndex += 1;
      }
      return {
        invalid: payloadIndex >= end,
        payloadIndex: payloadIndex < end ? payloadIndex : undefined,
      };
    }
    cursor += 1;
  }
  return { invalid: false };
}

function parseGroupedShortOption(value, noValue, withValue) {
  const group = value.slice(1);
  for (let index = 0; index < group.length; index += 1) {
    const option = group[index];
    if (withValue.has(option)) {
      return {
        attachedValue: group.slice(index + 1),
        consumesNext: index + 1 === group.length,
        unknown: false,
        valueOption: option,
      };
    }
    if (!noValue.has(option)) {
      return {
        attachedValue: "",
        consumesNext: false,
        unknown: true,
      };
    }
  }
  return {
    attachedValue: "",
    consumesNext: false,
    unknown: false,
  };
}

export function parseCommandLauncher(tokens, launcherIndex, end, environment) {
  let cursor = launcherIndex + 1;
  let uncertain = false;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return { commandIndex: cursor, uncertain: true };
    const value = resolved.value;
    if (value === "--") {
      return { commandIndex: cursor + 1, uncertain };
    }
    if (!value.startsWith("-") || value === "-") break;
    if (/^-[pVv]+$/u.test(value)) {
      if (/[Vv]/u.test(value)) {
        return { commandIndex: end, nonExecuting: true, uncertain };
      }
    } else {
      uncertain = true;
    }
    cursor += 1;
  }
  return { commandIndex: cursor, uncertain };
}

const SUDO_SHORT_NO_VALUE = new Set([
  "A",
  "b",
  "E",
  "e",
  "H",
  "K",
  "k",
  "n",
  "P",
  "S",
  "s",
  "V",
  "v",
]);
const SUDO_SHORT_WITH_VALUE = new Set([
  "C",
  "D",
  "g",
  "h",
  "p",
  "R",
  "r",
  "T",
  "t",
  "u",
]);
const SUDO_LONG_WITH_VALUE = new Set([
  "--chdir",
  "--chroot",
  "--close-from",
  "--command-timeout",
  "--group",
  "--host",
  "--prompt",
  "--role",
  "--type",
  "--user",
]);
const SUDO_LONG_NO_VALUE = new Set([
  "--askpass",
  "--background",
  "--edit",
  "--help",
  "--host",
  "--login",
  "--non-interactive",
  "--preserve-env",
  "--remove-timestamp",
  "--reset-timestamp",
  "--set-home",
  "--shell",
  "--stdin",
  "--validate",
  "--version",
]);

export function parseSudoLauncher(tokens, launcherIndex, end, environment) {
  let cursor = launcherIndex + 1;
  let uncertain = false;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return { commandIndex: cursor, uncertain: true };
    const value = resolved.value;
    if (value === "--") return { commandIndex: cursor + 1, uncertain };
    if (!value.startsWith("-") || value === "-") break;
    const optionName = value.split("=", 1)[0];
    if (SUDO_LONG_WITH_VALUE.has(optionName)) {
      cursor += value.includes("=") ? 1 : 2;
      if (cursor > end) return { commandIndex: end, uncertain: true };
      continue;
    }
    if (SUDO_LONG_NO_VALUE.has(value) || value.startsWith("--preserve-env=")) {
      cursor += 1;
      continue;
    }
    if (value.startsWith("--")) {
      uncertain = true;
      cursor += 1;
      continue;
    }
    const grouped = parseGroupedShortOption(
      value,
      SUDO_SHORT_NO_VALUE,
      SUDO_SHORT_WITH_VALUE,
    );
    uncertain ||= grouped.unknown;
    cursor += grouped.consumesNext ? 2 : 1;
    if (cursor > end) return { commandIndex: end, uncertain: true };
  }
  return { commandIndex: cursor, uncertain };
}

const ENV_SHORT_NO_VALUE = new Set(["0", "i", "v"]);
const ENV_SHORT_WITH_VALUE = new Set(["C", "S", "u"]);
const ENV_LONG_WITH_VALUE = new Set(["--chdir", "--split-string", "--unset"]);
const ENV_LONG_NO_VALUE = new Set([
  "--debug",
  "--ignore-environment",
  "--null",
]);

export function parseEnvLauncher(tokens, launcherIndex, end, environment) {
  let cursor = launcherIndex + 1;
  let uncertain = false;
  let splitPayload;
  let splitTailStart;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return { commandIndex: cursor, uncertain: true };
    const value = resolved.value;
    if (value === "--") {
      cursor += 1;
      break;
    }
    if (!value.startsWith("-") || value === "-") break;
    const optionName = value.split("=", 1)[0];
    if (ENV_LONG_WITH_VALUE.has(optionName)) {
      const valueIndex = value.includes("=") ? undefined : cursor + 1;
      const optionValue = value.includes("=")
        ? { dynamic: false, value: value.slice(value.indexOf("=") + 1) }
        : tokenValue(tokens, valueIndex, environment);
      if (optionValue.dynamic || optionValue.value === "") {
        return { commandIndex: end, uncertain: true };
      }
      cursor += value.includes("=") ? 1 : 2;
      if (optionName === "--split-string") {
        splitPayload = optionValue.value;
        splitTailStart = cursor;
        break;
      }
      continue;
    }
    if (ENV_LONG_NO_VALUE.has(value)) {
      cursor += 1;
      continue;
    }
    if (value.startsWith("--")) {
      uncertain = true;
      cursor += 1;
      continue;
    }
    const grouped = parseGroupedShortOption(
      value,
      ENV_SHORT_NO_VALUE,
      ENV_SHORT_WITH_VALUE,
    );
    uncertain ||= grouped.unknown;
    if (grouped.valueOption === "S") {
      const optionValue = grouped.consumesNext
        ? tokenValue(tokens, cursor + 1, environment)
        : { dynamic: false, value: grouped.attachedValue };
      if (optionValue.dynamic || optionValue.value === "") {
        return { commandIndex: end, uncertain: true };
      }
      cursor += grouped.consumesNext ? 2 : 1;
      splitPayload = optionValue.value;
      splitTailStart = cursor;
      break;
    }
    cursor += grouped.consumesNext ? 2 : 1;
    if (cursor > end) return { commandIndex: end, uncertain: true };
  }

  let childEnvironment = environment;
  while (cursor < end) {
    const assignment = shellAssignment(
      tokenAt(tokens, cursor),
      childEnvironment,
    );
    if (assignment === undefined) break;
    childEnvironment = childEnvironment.withBinding(
      assignment.name,
      assignment.value,
    );
    cursor += 1;
  }
  return {
    commandIndex: cursor,
    environment: childEnvironment,
    splitPayload,
    splitTailStart,
    uncertain,
  };
}

export function parseNiceLauncher(tokens, launcherIndex, end, environment) {
  let cursor = launcherIndex + 1;
  let uncertain = false;
  while (cursor < end) {
    const resolved = tokenValue(tokens, cursor, environment);
    if (resolved.dynamic) return { commandIndex: cursor, uncertain: true };
    const value = resolved.value;
    if (value === "--") return { commandIndex: cursor + 1, uncertain };
    if (!value.startsWith("-") || value === "-") break;
    if (/^-\d+$/u.test(value) || /^-n.+/u.test(value)) {
      cursor += 1;
      continue;
    }
    if (value === "-n" || value === "--adjustment") {
      cursor += 2;
      if (cursor > end) return { commandIndex: end, uncertain: true };
      continue;
    }
    if (value.startsWith("--adjustment=")) {
      cursor += 1;
      continue;
    }
    uncertain = true;
    cursor += 1;
  }
  return { commandIndex: cursor, uncertain };
}

const COMPOUND_COMMAND_PREFIXES = new Set([
  "!",
  "do",
  "elif",
  "else",
  "if",
  "then",
  "time",
  "until",
  "while",
]);
const COMPOUND_COMMAND_TERMINATORS = new Set(["done", "esac", "fi"]);

function bareCompoundWord(token) {
  return token?.kind === "word" &&
    token.parts.length > 0 &&
    token.parts.every((part) => part.kind === "bare") &&
    token.value === token.raw
    ? token.raw
    : undefined;
}

export function normalizeCompoundCommandRange(tokens, start, end) {
  while (start < end) {
    const word = bareCompoundWord(tokenAt(tokens, start));
    if (COMPOUND_COMMAND_PREFIXES.has(word)) {
      start += 1;
      continue;
    }
    if (COMPOUND_COMMAND_TERMINATORS.has(word)) return undefined;
    break;
  }
  return start < end ? { start, end } : undefined;
}
