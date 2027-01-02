import path from "node:path";

import {
  ShellEnvironment,
  lexShellCommand,
  shellAssignment,
  tokenValue,
} from "./shell-lexer.mjs";
import {
  executableBasename,
  parseCommandLauncher,
  parseEnvLauncher,
  parseNiceLauncher,
  parseShellPayload,
  parseSudoLauncher,
} from "./command-rules.mjs";

// The write forms are enumerated and read by the rules below. The
// goal is to catch a Role writing outside its declaration by accident, not to
// defeat a determined bypass, so everything this module cannot resolve is left
// undecided rather than refused.

const MAX_REPARSE_DEPTH = 8;
const SHELL_LAUNCHERS = new Set(["bash", "dash", "ksh", "sh", "zsh"]);
const LAUNCHER_PARSERS = Object.freeze({
  command: parseCommandLauncher,
  env: parseEnvLauncher,
  nice: parseNiceLauncher,
  sudo: parseSudoLauncher,
});

// The delimiters a line's here-documents declare. Quoted `<<` is data and
// `<<<` is a here-string, which has no body.
function heredocDelimiters(line) {
  const delimiters = [];
  let quote;
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (quote !== undefined) {
      if (character === quote) quote = undefined;
      else if (quote === '"' && character === "\\") index += 1;
      continue;
    }
    if (character === "\\") {
      index += 1;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      continue;
    }
    if (character !== "<" || line[index + 1] !== "<") continue;
    if (line[index + 2] === "<") {
      index += 2;
      continue;
    }
    let cursor = index + 2;
    const stripTabs = line[cursor] === "-";
    if (stripTabs) cursor += 1;
    while (line[cursor] === " " || line[cursor] === "\t") cursor += 1;
    const match = /^(?:'([^']*)'|"([^"]*)"|\\?([A-Za-z0-9_.-]+))/u.exec(
      line.slice(cursor),
    );
    if (match === null) continue;
    delimiters.push({ stripTabs, word: match[1] ?? match[2] ?? match[3] });
    index = cursor + match[0].length - 1;
  }
  return delimiters;
}

// The lexer has no here-document support, so a body line would be read as a
// command: its `>` as a redirection, its lone apostrophe as an unterminated
// quote. The body is removed before lexing.
function stripHeredocBodies(command) {
  const kept = [];
  const pending = [];
  for (const line of command.split("\n")) {
    if (pending.length > 0) {
      const bare = line.replace(/\r$/u, "");
      const candidate = pending[0].stripTabs ? bare.replace(/^\t+/u, "") : bare;
      if (candidate === pending[0].word) pending.shift();
      continue;
    }
    kept.push(line);
    pending.push(...heredocDelimiters(line));
  }
  return kept.join("\n");
}

function partsWord(parts) {
  const raw = parts.map((part) => part.value).join("");
  return { kind: "word", parts, raw, value: raw };
}

function literalWord(value) {
  return partsWord([{ kind: "bare", value }]);
}

// The redirection a word opens when its leading unquoted characters are `>`,
// `>>`, `N>` or `N>>`. The lexer keeps `>` inside a word as one bare part per
// character, so a quoted or escaped `>` never matches.
function redirectionOf(token) {
  if (token?.kind !== "word") return undefined;
  const { parts } = token;
  let index = 0;
  while (parts[index]?.kind === "bare" && /^[0-9]$/u.test(parts[index].value))
    index += 1;
  if (parts[index]?.kind !== "bare" || parts[index].value !== ">")
    return undefined;
  index += 1;
  if (parts[index]?.kind === "bare" && parts[index].value === ">") index += 1;
  return { rest: parts.slice(index) };
}

function isOperator(token, op) {
  return token?.kind === "operator" && token.op === op;
}

function adjacent(left, right) {
  return right !== undefined && right.start === left.end;
}

// Commands split at operators. The lexer turns `&` and `|` into operators, so a
// redirection that uses them is recognised from the token sequence.
function commandSegments(tokens) {
  const segments = [];
  let segment = { redirects: [], words: [] };
  const flush = () => {
    if (segment.words.length > 0 || segment.redirects.length > 0)
      segments.push(segment);
    segment = { redirects: [], words: [] };
  };
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (token.kind === "word") {
      const redirection = redirectionOf(token);
      if (redirection === undefined) {
        segment.words.push(token);
      } else if (redirection.rest.length > 0) {
        segment.redirects.push(partsWord(redirection.rest));
      } else {
        const next = tokens[index + 1];
        const after = tokens[index + 2];
        if (
          (isOperator(next, "&") || isOperator(next, "|")) &&
          adjacent(token, next)
        ) {
          // `>&N` duplicates and `>&-` closes a descriptor; any other word after
          // `>&`, and every word after `>|`, is a file.
          const descriptor =
            isOperator(next, "&") && /^(?:[0-9]+|-)$/u.test(after?.raw ?? "");
          if (after?.kind === "word" && !descriptor)
            segment.redirects.push(after);
          index += after?.kind === "word" ? 2 : 1;
        } else if (next?.kind === "word") {
          segment.redirects.push(next);
          index += 1;
        }
      }
      continue;
    }
    // `&>` and `&>>`: an `&` touching a redirection word belongs to it.
    if (isOperator(token, "&") && adjacent(token, tokens[index + 1])) {
      if (redirectionOf(tokens[index + 1]) !== undefined) continue;
    }
    flush();
  }
  flush();
  return segments;
}

function addTarget(word, environment, state, targets) {
  if (word === undefined) return;
  const resolved = tokenValue([word], 0, environment);
  if (resolved.dynamic || resolved.fieldSplit) return;
  const value = resolved.value;
  if (value === "" || value.startsWith("~")) return;
  if (!path.posix.isAbsolute(value) && state.cwd === undefined) return;
  const absolute = path.posix.resolve(state.cwd ?? "/", value);
  if (absolute === "/dev" || absolute.startsWith("/dev/")) return;
  const relative = path.posix.relative(state.workspaceRoot, absolute);
  if (
    relative === ".." ||
    relative.startsWith("../") ||
    path.posix.isAbsolute(relative)
  )
    return;
  targets.add(absolute);
}

// Operands and options of a command. A value option consumes the next argument;
// an argument the environment cannot resolve stays an operand, which addTarget
// then leaves undecided.
function splitArguments(args, environment, valueOptions) {
  const operands = [];
  const options = [];
  let parsingOptions = true;
  for (let index = 0; index < args.length; index += 1) {
    const resolved = tokenValue(args, index, environment);
    const value = resolved.dynamic ? undefined : resolved.value;
    if (parsingOptions && value === "--") {
      parsingOptions = false;
    } else if (parsingOptions && value?.startsWith("-") && value !== "-") {
      const name = value.startsWith("--") ? value.split("=", 1)[0] : value;
      if (value.startsWith("--") && value.includes("=")) {
        options.push({
          name,
          word: literalWord(value.slice(value.indexOf("=") + 1)),
        });
      } else if (valueOptions.has(name)) {
        options.push({ name, word: args[index + 1] });
        index += 1;
      } else {
        options.push({ name });
      }
    } else {
      operands.push(args[index]);
    }
  }
  return { operands, options };
}

const DESTINATION_OPTIONS = new Set([
  "-t",
  "--target-directory",
  "-S",
  "--suffix",
]);
const INSTALL_OPTIONS = new Set([
  ...DESTINATION_OPTIONS,
  "-m",
  "--mode",
  "-o",
  "--owner",
  "-g",
  "--group",
]);

function targetDirectory(options) {
  return options.find(
    ({ name }) => name === "-t" || name === "--target-directory",
  )?.word;
}

function destination(args, environment, valueOptions) {
  const { operands, options } = splitArguments(args, environment, valueOptions);
  const directory = targetDirectory(options);
  if (directory !== undefined) return [directory];
  return operands.length >= 2 ? [operands.at(-1)] : [];
}

function everyOperand(valueOptions) {
  return (args, environment) =>
    splitArguments(args, environment, valueOptions).operands;
}

function sedTargets(args, environment) {
  let inPlace = false;
  let scriptGiven = false;
  let parsingOptions = true;
  const operands = [];
  for (let index = 0; index < args.length; index += 1) {
    const resolved = tokenValue(args, index, environment);
    const value = resolved.dynamic ? undefined : resolved.value;
    if (parsingOptions && value === "--") {
      parsingOptions = false;
    } else if (parsingOptions && value?.startsWith("-") && value !== "-") {
      if (
        value.startsWith("-i") ||
        value === "--in-place" ||
        value.startsWith("--in-place=")
      ) {
        inPlace = true;
      } else if (value === "--expression" || value === "--file") {
        scriptGiven = true;
        index += 1;
      } else if (
        value.startsWith("--expression=") ||
        value.startsWith("--file=")
      ) {
        scriptGiven = true;
      } else if (/^-[A-Za-z]+$/u.test(value)) {
        inPlace ||= value.includes("i");
        if (/[ef]$/u.test(value)) {
          scriptGiven = true;
          index += 1;
        }
      }
    } else {
      operands.push(args[index]);
    }
  }
  if (!inPlace) return [];
  return scriptGiven ? operands : operands.slice(1);
}

// The enumerated write commands and the arguments each one writes.
const WRITE_COMMANDS = Object.freeze({
  cp: (args, environment) =>
    destination(args, environment, DESTINATION_OPTIONS),
  dd: (args, environment) =>
    args.flatMap((_, index) => {
      const resolved = tokenValue(args, index, environment);
      return !resolved.dynamic && resolved.value.startsWith("of=")
        ? [literalWord(resolved.value.slice(3))]
        : [];
    }),
  install: (args, environment) => {
    const { operands, options } = splitArguments(
      args,
      environment,
      INSTALL_OPTIONS,
    );
    if (options.some(({ name }) => name === "-d" || name === "--directory"))
      return operands;
    return destination(args, environment, INSTALL_OPTIONS);
  },
  mkdir: everyOperand(new Set(["-m", "--mode"])),
  // A move removes its sources, so they are written too.
  mv: (args, environment) => {
    const { operands, options } = splitArguments(
      args,
      environment,
      DESTINATION_OPTIONS,
    );
    const directory = targetDirectory(options);
    return directory === undefined ? operands : [...operands, directory];
  },
  rm: everyOperand(new Set()),
  sed: sedTargets,
  tee: everyOperand(new Set()),
  touch: everyOperand(new Set(["-d", "--date", "-t", "-r", "--reference"])),
  truncate: everyOperand(new Set(["-s", "--size", "-r", "--reference"])),
});

function changeDirectory(executable, words, cursor, environment, state) {
  const argument =
    cursor + 1 < words.length
      ? tokenValue(words, cursor + 1, environment)
      : undefined;
  const value =
    argument === undefined || argument.dynamic ? undefined : argument.value;
  if (
    executable === "popd" ||
    value === undefined ||
    value === "" ||
    /^[-~]/u.test(value)
  ) {
    state.cwd = undefined;
  } else if (path.posix.isAbsolute(value) || state.cwd !== undefined) {
    state.cwd = path.posix.resolve(state.cwd ?? "/", value);
  }
}

function literalArguments(words, start, environment) {
  const values = [];
  for (let index = start; index < words.length; index += 1) {
    const resolved = tokenValue(words, index, environment);
    if (resolved.dynamic) return undefined;
    values.push(resolved.value);
  }
  return values.join(" ");
}

function visitCommand(words, start, environment, state, depth, targets) {
  let cursor = start;
  let current = environment;
  while (cursor < words.length) {
    const resolved = tokenValue(words, cursor, current);
    if (resolved.dynamic || resolved.fieldSplit) return;
    const executable = executableBasename(resolved.value);
    const nested = { ...state, environment: current };
    const launcher = LAUNCHER_PARSERS[executable];
    if (launcher !== undefined) {
      const parsed = launcher(words, cursor, words.length, current);
      if (parsed.nonExecuting) return;
      current = parsed.environment ?? current;
      if (parsed.splitPayload !== undefined) {
        extractFromCommand(
          parsed.splitPayload,
          { ...state, environment: current },
          depth + 1,
          targets,
        );
        return;
      }
      if (parsed.commandIndex <= cursor) return;
      cursor = parsed.commandIndex;
    } else if (executable === "exec") {
      cursor += 1;
    } else if (SHELL_LAUNCHERS.has(executable)) {
      const { payloadIndex } = parseShellPayload(
        words,
        cursor,
        words.length,
        current,
      );
      const payload =
        payloadIndex === undefined
          ? undefined
          : tokenValue(words, payloadIndex, current);
      if (payload !== undefined && !payload.dynamic) {
        extractFromCommand(payload.value, nested, depth + 1, targets);
      }
      return;
    } else if (executable === "eval") {
      const payload = literalArguments(words, cursor + 1, current);
      if (payload !== undefined)
        extractFromCommand(payload, nested, depth + 1, targets);
      return;
    } else if (
      executable === "cd" ||
      executable === "pushd" ||
      executable === "popd"
    ) {
      changeDirectory(executable, words, cursor, current, state);
      return;
    } else {
      const rule = WRITE_COMMANDS[executable];
      if (
        rule !== undefined &&
        (state.includeRemovals || executable !== "rm")
      ) {
        for (const word of rule(words.slice(cursor + 1), current)) {
          addTarget(word, current, state, targets);
        }
      }
      return;
    }
  }
}

function visitSegment({ redirects, words }, state, depth, targets) {
  for (const word of [...words, ...redirects]) {
    for (const part of word.parts) {
      if (part.kind === "substitution") {
        extractFromCommand(part.payload, { ...state }, depth + 1, targets);
      }
    }
  }
  let environment = state.environment;
  let cursor = 0;
  for (; cursor < words.length; cursor += 1) {
    const assignment = shellAssignment(words[cursor], environment);
    if (assignment === undefined) break;
    environment = environment.withBinding(assignment.name, assignment.value);
  }
  if (cursor === words.length) state.environment = environment;
  for (const word of redirects) addTarget(word, environment, state, targets);
  if (cursor < words.length)
    visitCommand(words, cursor, environment, state, depth, targets);
}

function extractFromCommand(command, state, depth, targets) {
  if (depth > MAX_REPARSE_DEPTH || typeof command !== "string") return;
  const tokens = lexShellCommand(stripHeredocBodies(command));
  if (tokens === undefined) return;
  for (const segment of commandSegments(tokens))
    visitSegment(segment, state, depth, targets);
}

// The absolute, normalized paths inside the workspace that a shell command
// writes through the enumerated forms. A target this module cannot resolve, or
// one outside the workspace, is not returned, so it is never refused here.
const WINDOWS_DRIVE_PATH = /^[A-Za-z]:[\\/]/u;

export function extractShellWriteTargets({
  command,
  cwd,
  includeRemovals = true,
  workspaceRoot,
}) {
  // A Windows root such as D:\repo is modelled as /D:/repo, and each target is
  // returned in the caller's form, so a drive-letter workspace is judged too.
  const windows =
    typeof workspaceRoot === "string" && WINDOWS_DRIVE_PATH.test(workspaceRoot);
  const toShell = (value) =>
    windows && WINDOWS_DRIVE_PATH.test(value)
      ? `/${value.replaceAll("\\", "/")}`
      : value;
  const fromShell = (value) =>
    windows ? value.slice(1).replaceAll("/", "\\") : value;
  const root =
    typeof workspaceRoot === "string" ? toShell(workspaceRoot) : workspaceRoot;
  if (typeof root !== "string" || !path.posix.isAbsolute(root)) return [];
  const shellCwd = typeof cwd === "string" ? toShell(cwd) : undefined;
  const state = {
    cwd:
      shellCwd && path.posix.isAbsolute(shellCwd)
        ? path.posix.normalize(shellCwd)
        : undefined,
    environment: new ShellEnvironment(),
    includeRemovals,
    workspaceRoot: path.posix.normalize(root),
  };
  const targets = new Set();
  extractFromCommand(command, state, 0, targets);
  // ponytail: a Git Bash target spelled /d/repo/... is outside /D:/repo and so
  // unjudged; map MSYS drive prefixes here if Windows Roles must be held to them.
  return [...targets].map(fromShell);
}
