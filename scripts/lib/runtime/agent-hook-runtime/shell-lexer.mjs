function decodeAnsiCString(value) {
  let decoded = "";
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] !== "\\") {
      decoded += value[index];
      continue;
    }
    index += 1;
    if (index >= value.length) return undefined;
    const escape = value[index];
    const simple = {
      '"': '"',
      "'": "'",
      "?": "?",
      "\\": "\\",
      a: "\u0007",
      b: "\b",
      e: "\u001b",
      E: "\u001b",
      f: "\f",
      n: "\n",
      r: "\r",
      t: "\t",
      v: "\v",
    };
    if (Object.hasOwn(simple, escape)) {
      decoded += simple[escape];
      continue;
    }
    if (escape === "x") {
      const match = /^[0-9A-Fa-f]{1,2}/u.exec(value.slice(index + 1));
      if (match === null) {
        decoded += "x";
      } else {
        decoded += String.fromCodePoint(Number.parseInt(match[0], 16));
        index += match[0].length;
      }
      continue;
    }
    if (escape === "u" || escape === "U") {
      const length = escape === "u" ? 4 : 8;
      const candidate = value.slice(index + 1, index + 1 + length);
      if (!new RegExp(`^[0-9A-Fa-f]{${length}}$`, "u").test(candidate)) {
        decoded += escape;
      } else {
        const codePoint = Number.parseInt(candidate, 16);
        decoded +=
          codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : "\ufffd";
        index += length;
      }
      continue;
    }
    if (/[0-7]/u.test(escape)) {
      const match = /^[0-7]{1,3}/u.exec(value.slice(index));
      decoded += String.fromCodePoint(Number.parseInt(match[0], 8));
      index += match[0].length - 1;
      continue;
    }
    decoded += escape;
  }
  return decoded;
}

function commandSubstitutionEnd(command, start) {
  let depth = 1;
  let escaped = false;
  let quote;
  for (let index = start + 2; index < command.length; index += 1) {
    const character = command[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (character === "\\") {
      escaped = true;
      continue;
    }
    if (quote !== undefined) {
      if (character === quote) quote = undefined;
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      continue;
    }
    if (character === "$" && command[index + 1] === "(") {
      depth += 1;
      index += 1;
      continue;
    }
    if (character === ")") {
      depth -= 1;
      if (depth === 0) return index + 1;
    }
  }
  return undefined;
}

function backtickSubstitutionEnd(command, start) {
  let escaped = false;
  for (let index = start + 1; index < command.length; index += 1) {
    if (escaped) {
      escaped = false;
      continue;
    }
    if (command[index] === "\\") {
      escaped = true;
      continue;
    }
    if (command[index] === "`") return index + 1;
  }
  return undefined;
}

function decodeBacktickPayload(payload) {
  let decoded = "";
  for (let index = 0; index < payload.length; index += 1) {
    const character = payload[index];
    if (character !== "\\" || index + 1 >= payload.length) {
      decoded += character;
      continue;
    }
    const next = payload[index + 1];
    if (next === "\n") {
      index += 1;
      continue;
    }
    if (next === "$" || next === "`" || next === "\\") {
      decoded += next;
      index += 1;
      continue;
    }
    decoded += character;
  }
  return decoded;
}

function shellParameter(command, start) {
  if (command[start] !== "$") return undefined;
  if (command[start + 1] === "{") {
    const end = command.indexOf("}", start + 2);
    if (end === -1) return { end: command.length, name: undefined };
    const body = command.slice(start + 2, end);
    return {
      end: end + 1,
      name: /^[A-Za-z_][A-Za-z0-9_]*$/u.test(body) ? body : undefined,
    };
  }
  const match = /^[A-Za-z_][A-Za-z0-9_]*/u.exec(command.slice(start + 1));
  if (match !== null) {
    return { end: start + 1 + match[0].length, name: match[0] };
  }
  if (command[start + 1] === "(") {
    const end = commandSubstitutionEnd(command, start);
    return {
      end: end ?? command.length,
      kind: "substitution",
      malformed: end === undefined,
      payload:
        end === undefined
          ? command.slice(start + 2)
          : command.slice(start + 2, end - 1),
    };
  }
  return undefined;
}

export function lexShellCommand(command) {
  if (typeof command !== "string" || command.trim() === "") return undefined;
  const tokens = [];
  let index = 0;
  let word;

  const beginWord = () => {
    word ??= {
      escapedSyntax: false,
      parts: [],
      quoted: false,
      start: index,
    };
  };
  const addPart = (kind, value, extra = {}) => {
    beginWord();
    word.parts.push({ kind, value, ...extra });
  };
  const flushWord = (end = index) => {
    if (word === undefined) return;
    const dynamic = word.parts.some(
      ({ kind, name }) =>
        kind === "substitution" || (kind === "param" && name === undefined),
    );
    tokens.push({
      kind: "word",
      raw: command.slice(word.start, end),
      value: word.parts.map((part) => part.value).join(""),
      parts: word.parts,
      start: word.start,
      end,
      dynamic,
      quoted: word.quoted,
      escapedSyntax: word.escapedSyntax,
    });
    word = undefined;
  };
  const addOperator = (op, provenance, start, end) => {
    flushWord(start);
    tokens.push({
      kind: "operator",
      op,
      provenance,
      raw: command.slice(start, end),
      start,
      end,
    });
  };
  const addControl = (op, start, end) => {
    flushWord(start);
    tokens.push({
      kind: "control",
      op,
      provenance: "bare",
      raw: command.slice(start, end),
      start,
      end,
    });
  };
  const readSingleQuoted = (partKind, prefixLength = 0) => {
    const start = index;
    const contentStart = index + prefixLength + 1;
    const end = command.indexOf("'", contentStart);
    if (end === -1) return false;
    const source = command.slice(contentStart, end);
    const value = partKind === "ansiC" ? decodeAnsiCString(source) : source;
    if (value === undefined) return false;
    addPart(partKind, value, { quoted: true });
    word.quoted = true;
    index = end + 1;
    if (word.start > start) word.start = start;
    return true;
  };
  const readDoubleQuoted = (partKind, prefixLength = 0) => {
    const start = index;
    index += prefixLength + 1;
    beginWord();
    word.quoted = true;
    if (word.start > start) word.start = start;
    let literal = "";
    const flushLiteral = () => {
      if (literal !== "") {
        addPart(partKind, literal, { quoted: true });
        literal = "";
      }
    };
    while (index < command.length && command[index] !== '"') {
      if (command[index] === "\\") {
        const next = command[index + 1];
        if (next === undefined) return false;
        if (next === "\n") {
          index += 2;
          continue;
        }
        if (["$", "`", '"', "\\"].includes(next)) {
          literal += next;
          word.escapedSyntax = true;
          index += 2;
          continue;
        }
        literal += "\\";
        index += 1;
        continue;
      }
      if (command[index] === "$") {
        const parameter = shellParameter(command, index);
        if (parameter !== undefined) {
          if (parameter.malformed) return false;
          flushLiteral();
          if (parameter.kind === "substitution") {
            addPart("substitution", "", {
              payload: parameter.payload,
              quoted: true,
            });
          } else {
            addPart("param", "", {
              name: parameter.name,
              quoted: true,
            });
          }
          index = parameter.end;
          continue;
        }
      }
      if (command[index] === "`") {
        const end = backtickSubstitutionEnd(command, index);
        if (end === undefined) return false;
        flushLiteral();
        addPart("substitution", "", {
          payload: decodeBacktickPayload(command.slice(index + 1, end - 1)),
          quoted: true,
        });
        index = end;
        continue;
      }
      literal += command[index];
      index += 1;
    }
    if (index >= command.length) return false;
    flushLiteral();
    index += 1;
    return true;
  };

  while (index < command.length) {
    const character = command[index];
    if (character === "\r" && command[index + 1] === "\n") {
      addOperator(";", "newline", index, index + 2);
      index += 2;
      continue;
    }
    if (character === "\n") {
      addOperator(";", "newline", index, index + 1);
      index += 1;
      continue;
    }
    if (character !== "\r" && /\s/u.test(character)) {
      flushWord();
      index += 1;
      continue;
    }
    if ([";", "&", "|"].includes(character)) {
      const paired =
        (character === "&" || character === "|") &&
        command[index + 1] === character;
      addOperator(
        paired ? `${character}${character}` : character,
        "bare",
        index,
        index + (paired ? 2 : 1),
      );
      index += paired ? 2 : 1;
      continue;
    }
    if (character === "(" || character === ")") {
      addControl(character, index, index + 1);
      index += 1;
      continue;
    }
    if (["(", ")", "{", "}"].includes(character) && word === undefined) {
      addControl(character, index, index + 1);
      index += 1;
      continue;
    }
    if (character === "\\") {
      const next = command[index + 1];
      if (next === undefined) return undefined;
      beginWord();
      word.escapedSyntax = true;
      if (next === "\n") {
        index += 2;
        continue;
      }
      if (next === "\r" && command[index + 2] === "\n") {
        addPart("escape", "\r");
        index += 2;
        continue;
      }
      addPart("escape", next);
      index += 2;
      continue;
    }
    if (
      character === "'" ||
      (character === "$" && command[index + 1] === "'")
    ) {
      if (
        !readSingleQuoted(
          character === "$" ? "ansiC" : "single",
          character === "$" ? 1 : 0,
        )
      ) {
        return undefined;
      }
      continue;
    }
    if (
      character === '"' ||
      (character === "$" && command[index + 1] === '"')
    ) {
      if (
        !readDoubleQuoted(
          character === "$" ? "locale" : "double",
          character === "$" ? 1 : 0,
        )
      ) {
        return undefined;
      }
      continue;
    }
    if (character === "$") {
      const parameter = shellParameter(command, index);
      if (parameter !== undefined) {
        if (parameter.malformed) return undefined;
        if (parameter.kind === "substitution") {
          addPart("substitution", "", {
            payload: parameter.payload,
            quoted: false,
          });
        } else {
          addPart("param", "", {
            name: parameter.name,
            quoted: false,
          });
        }
        index = parameter.end;
        continue;
      }
    }
    if (character === "`") {
      const end = backtickSubstitutionEnd(command, index);
      if (end === undefined) return undefined;
      addPart("substitution", "", {
        payload: decodeBacktickPayload(command.slice(index + 1, end - 1)),
        quoted: false,
      });
      index = end;
      continue;
    }
    addPart("bare", character);
    index += 1;
  }
  flushWord(command.length);
  return tokens;
}

const DYNAMIC_ENVIRONMENT_VALUE = Symbol("dynamic-environment-value");
const MISSING_ENVIRONMENT_VALUE = Symbol("missing-environment-value");

export class ShellEnvironment {
  constructor(parent, bindings = new Map()) {
    this.bindings = bindings;
    this.cache = new Map();
    this.parent = parent;
  }

  lookup(name) {
    const traversed = [];
    let frame = this;
    let value = MISSING_ENVIRONMENT_VALUE;
    while (frame !== undefined) {
      if (frame.bindings.has(name)) {
        value = frame.bindings.get(name);
        break;
      }
      if (frame.cache.has(name)) {
        value = frame.cache.get(name);
        break;
      }
      traversed.push(frame);
      frame = frame.parent;
    }
    for (const traversedFrame of traversed) {
      traversedFrame.cache.set(name, value);
    }
    return value;
  }

  withBinding(name, value) {
    return new ShellEnvironment(this, new Map([[name, value]]));
  }
}

export class ShellEnvironmentRef {
  constructor(current) {
    this.current = current;
  }
}

function resolveShellWord(token, environment) {
  if (token?.kind !== "word") {
    return { dynamic: true, fieldSplit: false, fields: [], value: "" };
  }
  const fields = [""];
  let dynamic = false;
  let value = "";
  let fieldSplit = false;
  for (const part of token.parts) {
    if (part.kind === "substitution") {
      dynamic = true;
      continue;
    }
    if (part.kind !== "param") {
      value += part.value;
      fields[fields.length - 1] += part.value;
      continue;
    }
    const parameterValue =
      part.name === undefined
        ? MISSING_ENVIRONMENT_VALUE
        : environment.lookup(part.name);
    if (
      parameterValue === MISSING_ENVIRONMENT_VALUE ||
      parameterValue === DYNAMIC_ENVIRONMENT_VALUE
    ) {
      dynamic = true;
      continue;
    }
    value += parameterValue;
    if (part.quoted || !/[ \t\n]/u.test(parameterValue)) {
      fields[fields.length - 1] += parameterValue;
      continue;
    }
    fieldSplit = true;
    const leadingBoundary = /^[ \t\n]/u.test(parameterValue);
    const trailingBoundary = /[ \t\n]$/u.test(parameterValue);
    const fragments = parameterValue
      .split(/[ \t\n]+/u)
      .filter((fragment) => fragment !== "");
    if (fragments.length === 0) {
      if (fields[fields.length - 1] !== "") fields.push("");
      continue;
    }
    if (leadingBoundary && fields[fields.length - 1] !== "") {
      fields.push("");
    }
    fields[fields.length - 1] += fragments[0];
    for (const fragment of fragments.slice(1)) fields.push(fragment);
    if (trailingBoundary) fields.push("");
  }
  return {
    dynamic,
    fieldSplit,
    fields: fieldSplit ? fields.filter((field) => field !== "") : fields,
    value,
  };
}

export function shellAssignment(token, environment) {
  const match = /^([A-Za-z_][A-Za-z0-9_]*)=/u.exec(token?.raw ?? "");
  if (match === null) return undefined;
  const resolved = resolveShellWord(token, environment);
  return {
    name: match[1],
    value: resolved.dynamic
      ? DYNAMIC_ENVIRONMENT_VALUE
      : resolved.value.slice(match[1].length + 1),
  };
}

export class TokenTape {
  constructor(spans) {
    let offset = 0;
    this.spans = [];
    for (const span of spans) {
      if (span.end <= span.start) continue;
      const length = span.end - span.start;
      this.spans.push({ ...span, length, offset });
      offset += length;
    }
    this.length = offset;
  }

  at(index) {
    if (index < 0 || index >= this.length) return undefined;
    for (const span of this.spans) {
      if (index < span.offset + span.length) {
        return span.tokens[span.start + index - span.offset];
      }
    }
    return undefined;
  }

  ranges(start, end) {
    const ranges = [];
    for (const span of this.spans) {
      const overlapStart = Math.max(start, span.offset);
      const overlapEnd = Math.min(end, span.offset + span.length);
      if (overlapStart >= overlapEnd) continue;
      ranges.push({
        end: span.start + overlapEnd - span.offset,
        start: span.start + overlapStart - span.offset,
        tokens: span.tokens,
      });
    }
    return ranges;
  }
}

export function tokenRanges(tokens, start, end) {
  return tokens instanceof TokenTape
    ? tokens.ranges(start, end)
    : [{ end, start, tokens }];
}

export function tokenAt(tokens, index) {
  return tokens instanceof TokenTape ? tokens.at(index) : tokens[index];
}

export function tokenValue(tokens, index, environment) {
  return resolveShellWord(tokenAt(tokens, index), environment);
}
