import { lexShellCommand } from "./shell-lexer.mjs";

// Rewrites PowerShell text as POSIX text that names the same commands, so one
// set of rules judges both shells. The text is read once, left to right, because
// what a quote, backtick or `#` means depends on the text before it.
// ponytail: a best-effort reader, not the PowerShell parser. A .NET call or an
// alias defined in the script is not followed; use the real AST if that matters.

const MAX_GROUP_DEPTH = 64;
const UNREADABLE = Symbol("unreadable-powershell");
const refuse = () => {
  throw UNREADABLE;
};

const SINGLE_QUOTES = "'\u2018\u2019\u201a\u201b";
const DOUBLE_QUOTES = '"\u201c\u201d\u201e';
const HERE_STRING = /@(['"\u2018-\u201e])[ \t]*(?=\r?\n)/y;
const WORD_END = /[\s{}();,|&<>]/u;
const REDIRECT = /[1-6*]?>(?:&[12]|>)?/y;
const VARIABLE =
  /\$(?:\{([^}]*)\}|((?:env|global|local|private|script|using|variable):\w+|\w+|[?$^]))/iy;
const ASSIGNMENT =
  /(?:\[[^\]\n'"({]*\]+\s*)*\$(?:\{[^}\n]*\}|[\w:]+)(?:\.\w+|\[(?:[^\]\n$({]|\$\w+\b)*\])*(?:\s*,\s*\$[\w:]+)*\s*(?:[-+*/%]|\?\?)?=(?!=)/y;
const CONSTANTS = new Map([
  ["true", "true"],
  ["false", "false"],
  ["null", "/dev/null"],
]);
const HASH_KEY = /(?:[\w.-]+|'[^'\n]*'|"[^"$`\n]*"|\$\w+)\s*=/y;
// The space and comments before the brace of a block.
const BEFORE_BODY = /(?:\s|#[^\n]*\n|<#(?:[^#]|#(?!>))*#>)*(?=\{)/y;
const ESCAPES = { 0: "", a: "\x07", b: "\b", f: "\f", n: "\n", r: "\r" };
Object.assign(ESCAPES, { t: "\t", v: "\v" });

// Keywords whose parentheses and braces hold the commands; the rest is syntax.
const BLOCK_KEYWORDS = new Set(
  "if elseif while until for foreach switch catch trap function filter workflow configuration class enum data".split(
    " ",
  ),
);
// Keywords a command or block may follow directly.
const PREFIX_KEYWORDS = new Set(
  "else do try finally begin process end clean dynamicparam return throw exit".split(
    " ",
  ),
);
const FETCHERS = new Set(
  "curl wget iwr irm invoke-webrequest invoke-restmethod".split(" "),
);
const ENVIRONMENT_READERS = new Set(
  "get-content gc cat type get-item gi get-childitem gci ls dir get-itemproperty gp get-itempropertyvalue gpv set-location sl cd chdir push-location pushd copy-item cpi cp copy".split(
    " ",
  ),
);
const WRITERS = new Set(
  "set-content sc add-content ac clear-content clc set-item si out-file tee-object tee new-item ni mkdir md copy-item cpi cp copy move-item mi mv move rename-item rni ren remove-item ri rm del erase rd rmdir expand-archive compress-archive start-transcript start-process saps start pwsh powershell cmd".split(
    " ",
  ),
);

const quote = (text) =>
  /^[\w./:=@%+~^*-]+$/u.test(text)
    ? text
    : `'${text.replaceAll("'", "'\\''")}'`;

const commandName = (word) =>
  word.plain
    .split(/[\\/]/u)
    .at(-1)
    .replace(/\.exe$/iu, "")
    .toLowerCase();

const PLACEHOLDER = Object.freeze({ plain: "", posix: "$_", dynamic: true });

/** The command `Start-Process` runs, with its argument strings split as Windows does. */
function startedCommand(words) {
  let file;
  const args = [];
  let taking = "position";
  for (const word of words) {
    if (word.bare && !word.listed && word.plain.startsWith("-")) {
      if (/^-(?:wa|nonew|pass|usen|load|wh|conf)/iu.test(word.plain))
        taking = "position";
      else if (/^-f/iu.test(word.plain)) taking = "file";
      else if (/^-a/iu.test(word.plain)) taking = "arguments";
      else taking = "skip";
      continue;
    }
    if (taking === "skip") taking = "position";
    else if (taking === "file" || (taking === "position" && !file)) {
      file = word;
      taking = "position";
    } else if (word.dynamic) args.push(word.posix);
    else
      for (const part of word.plain.match(/"[^"]*"|\S+/gu) ?? [])
        args.push(quote(part.replace(/^"|"$/gu, "")));
  }
  return file === undefined ? "echo" : [file.posix, ...args].join(" ");
}

function read(script) {
  // PowerShell also ends a line at a lone carriage return.
  const source = script.replace(/\r\n?/gu, "\n").replaceAll("\u0085", " ");
  const hoisted = [];
  // Texts of the groups in the current statement, kept beside it so that a
  // pipeline still feeds the commands of a block.
  let groups = [];
  let index = 0;
  let depth = 0;
  let writes = false;

  const sticky = (pattern) => {
    pattern.lastIndex = index;
    const match = pattern.exec(source);
    if (match !== null) index = pattern.lastIndex;
    return match;
  };

  function escaped() {
    const next = source[index + 1];
    if (next === undefined) refuse();
    const code = /^u\{([0-9a-f]{1,6})\}/iu.exec(
      source.slice(index + 1, index + 10),
    );
    if (code !== null) {
      index += 1 + code[0].length;
      const point = Number.parseInt(code[1], 16);
      return point <= 0x10ffff ? String.fromCodePoint(point) : refuse();
    }
    index += 2;
    return ESCAPES[next] ?? next;
  }

  function addVariable(word, name) {
    const environment = /^env:(\w+)$/iu.exec(name);
    const literal = CONSTANTS.get(name.toLowerCase());
    if (literal !== undefined) {
      word.plain += literal;
      word.posix += literal;
      return;
    }
    const local = name.replace(/^\w+:/u, "");
    word.dynamic = true;
    if (environment) word.environment = environment[1];
    word.posix += environment
      ? `"$env:${environment[1]}"`
      : `"$${/^[A-Za-z_]\w*$/u.test(local) ? local : "_"}"`;
  }

  function addText(word, text) {
    if (text === "") return;
    word.plain += text;
    word.posix += quote(text);
  }

  function addSubexpression(word) {
    index += 2;
    const group = statements(")");
    groups.push(group.text);
    // Bash refuses a fetch whose output is expanded into a word as well.
    if (group.fetches) refuse();
    word.dynamic = true;
    word.posix += '"$_"';
  }

  /** Expandable text up to `end`, or up to a closing double quote. */
  function addExpandable(word, end) {
    let text = "";
    const flush = () => {
      addText(word, text);
      text = "";
    };
    for (;;) {
      if (end === undefined ? index >= source.length : index >= end) {
        if (end === undefined) refuse();
        flush();
        return;
      }
      const character = source[index];
      if (end === undefined && DOUBLE_QUOTES.includes(character)) {
        index += 1;
        if (index < source.length && DOUBLE_QUOTES.includes(source[index])) {
          text += '"';
          index += 1;
          continue;
        }
        flush();
        return;
      }
      if (character === "`") {
        text += escaped();
      } else if (source.startsWith("$(", index)) {
        flush();
        addSubexpression(word);
      } else {
        const variable = character === "$" ? sticky(VARIABLE) : null;
        if (variable === null) {
          text += character;
          index += 1;
        } else {
          flush();
          addVariable(word, variable[1] ?? variable[2]);
        }
      }
    }
  }

  function addLiteral(word) {
    let text = "";
    for (index += 1; ; index += 1) {
      if (index >= source.length) refuse();
      if (!SINGLE_QUOTES.includes(source[index])) {
        text += source[index];
      } else if (
        index + 1 < source.length &&
        SINGLE_QUOTES.includes(source[index + 1])
      ) {
        text += "'";
        index += 1;
      } else break;
    }
    index += 1;
    addText(word, text);
  }

  function addHereString(word, mark) {
    const literal = SINGLE_QUOTES.includes(mark);
    const close = literal
      ? /\r?\n['\u2018-\u201b]@/gu
      : /\r?\n["\u201c-\u201e]@/gu;
    close.lastIndex = index;
    const end = close.exec(source);
    if (end === null) refuse();
    // An empty here-string shares one newline between its header and its footer.
    const start = Math.min(
      index + /^\r?\n/u.exec(source.slice(index, index + 2))[0].length,
      end.index,
    );
    index = start;
    if (literal) addText(word, source.slice(start, end.index));
    else addExpandable(word, end.index);
    index = close.lastIndex;
  }

  /** One word; in an expression it ends before `=`, which assigns. */
  function readWord(expression) {
    const start = index;
    const word = { plain: "", posix: "", dynamic: false, bare: true };
    word.code = !/['"\u2018-\u201e]/u.test(source[start]);
    // A member named by a string, variable or expression cannot be read when it
    // is called or static.
    let computed = false;
    const memberPending = () =>
      index > start &&
      /[$[.:]/u.test(source[start]) &&
      (source[index - 1] === "." || source.startsWith("::", index - 2));
    while (index < source.length && !WORD_END.test(source[index])) {
      const character = source[index];
      if (expression && character === "=" && index > start) break;
      if (/['"$\u2018-\u201e]/u.test(character) && memberPending()) {
        if (source[index - 1] === ":") refuse();
        computed = true;
      }
      if (SINGLE_QUOTES.includes(character)) {
        word.bare = false;
        addLiteral(word);
        if (source[index] === "#") refuse();
      } else if (DOUBLE_QUOTES.includes(character)) {
        word.bare = false;
        index += 1;
        addExpandable(word);
        if (source[index] === "#") refuse();
      } else if (character === "`") {
        if (/^`\r?\n/u.test(source.slice(index, index + 3))) break;
        addText(word, escaped());
      } else if (character === "$") {
        if (source[index + 1] === "(") {
          addSubexpression(word);
          continue;
        }
        const variable = sticky(VARIABLE);
        if (variable !== null) addVariable(word, variable[1] ?? variable[2]);
        else {
          addText(word, "$");
          index += 1;
        }
      } else if (character === "@") {
        const hereString = sticky(HERE_STRING);
        if (hereString !== null) {
          word.bare = false;
          addHereString(word, hereString[1]);
          continue;
        }
        // `@(` and `@{` open a group; a leading `@name` splats unseen arguments.
        if (/[({]/u.test(source[index + 1] ?? "")) break;
        index += 1;
        if (index === start + 1 && /\w/u.test(source[index] ?? "")) {
          word.dynamic = true;
          word.posix += "$_";
        } else addText(word, "@");
      } else {
        // PowerShell accepts typographic dashes, and `\` only separates paths.
        addText(
          word,
          character === "\\"
            ? "/"
            : /[\u2013-\u2015]/u.test(character)
              ? "-"
              : character,
        );
        index += 1;
      }
    }
    const pending = memberPending();
    if (
      (source[index] === "(" && (computed || pending)) ||
      (pending && source.startsWith("::", index - 2))
    )
      refuse();
    return word;
  }

  function render(statement) {
    const { keyword, environment, expression } = statement;
    let { words } = statement;
    for (const name of environment ?? []) {
      const [value] = words;
      const known = words.length === 1 && expression && !value.dynamic;
      // As a prefix the value is judged but is not bound to a later `$name`.
      hoisted.push(
        `${name}=${known ? quote(value.plain) : "dynamic"} echo "$env:${name}"`,
      );
    }
    if (words.length === 0) return "";
    const bareText = words
      .filter(({ bare, code }) => bare || (expression && code))
      .map(({ plain }) => plain)
      .join(" ");
    // Text these run or print is built at run time, so it cannot be read here.
    if (
      /scriptblock\s*\]\s*::\s*create|process\s*\]\s*::\s*start|\.(?:invokescript|newscriptblock|addscript|expandstring)\b|GetEnvironmentVariables/iu.test(
        bareText,
      )
    )
      refuse();
    if (
      /::(?:write|append|create|delete|move|copy|replace|open)|(?:^|[\s[])(?:system\.)?io\.(?!path\b)/iu.test(
        bareText,
      )
    )
      writes = true;
    // `-Switch:$true` is the switch and `-Switch:$false` leaves it out.
    words = words
      .filter(({ bare, plain }) => !(bare && /^-\w+:false$/iu.test(plain)))
      .map((word) =>
        word.bare && /^-\w+:true$/iu.test(word.plain)
          ? { ...word, posix: word.plain.slice(0, -5) }
          : word,
      );
    if (words.length === 0) return "";
    const text = words.map(({ posix }) => posix).join(" ");
    // What a called block receives may be a path that it reads.
    if (statement.block) return `cat ${text}`;
    if (expression || keyword) return `echo ${text}`;
    const name = commandName(words[0]);
    if (name === "iex" || name === "invoke-expression") refuse();
    if (
      WRITERS.has(name) ||
      name.startsWith("export-") ||
      words.some(({ plain }) => /^-outf/iu.test(plain)) ||
      (name === "new-object" &&
        words.some(
          ({ plain, dynamic }) => dynamic || /(?:^|[:.])io\./iu.test(plain),
        ))
    )
      writes = true;
    if (FETCHERS.has(name)) statement.fetches = true;
    if (ENVIRONMENT_READERS.has(name)) {
      for (const { plain, dynamic } of words) {
        const drive = /^(?:.*environment::|env:)[\\/]?(.*)$/iu.exec(plain);
        if (drive === null) continue;
        if (dynamic || !/^\w+$/u.test(drive[1])) refuse();
        hoisted.push(`echo "$env:${drive[1]}"`);
      }
    }
    if (["start-process", "saps", "start"].includes(name))
      return command(startedCommand(words.slice(1)));
    if (!words.some(({ glued }) => glued)) return command(text);
    // A cmdlet reads `a,b` as a list and a program gets it as one argument.
    const joined = words
      .map(({ glued, posix }) => (glued ? "," : " ") + posix)
      .join("")
      .trim();
    return `( ${command(joined)} ; ${command(text)} )`;
  }

  // PowerShell runs a word such as `a=b`; the POSIX rules would bind it.
  const command = (text) => (/^\w+\+?=/u.test(text) ? `echo ${text}` : text);

  /** Every statement up to `close`; a statement's groups go before it. */
  function statements(close, hash = false) {
    const outerGroups = groups;
    groups = [];
    depth += 1;
    if (depth > MAX_GROUP_DEPTH) refuse();
    let text = "";
    let fetches = false;
    const fresh = () => ({ words: [], fetches: false });
    let statement = fresh();
    let redirect = "";
    let listed = false;
    let glued = false;
    const flush = (separator) => {
      const own = render(statement);
      const parts = [...groups, own].filter((part) => /[^\s;]/u.test(part));
      text +=
        groups.length > 0 && parts.length > 0
          ? `( ${parts.join(" ; ")} )${separator}`
          : own + separator;
      groups = [];
      fetches ||= statement.fetches;
      statement = fresh();
      redirect = "";
      listed = false;
      glued = false;
    };
    const assign = () => {
      const from = index;
      if (sticky(ASSIGNMENT) === null) return false;
      // `$env:A = $b = 1` assigns to both.
      const names = source.slice(from, index).matchAll(/\$\{?env:(\w+)/giu);
      (statement.environment ??= []).push(
        ...[...names].map(([, name]) => name),
      );
      return true;
    };
    const add = (word) => {
      if (statement.words.length === 0 && !statement.called)
        statement.expression ??= true;
      statement.words.push(
        redirect === ""
          ? { ...word, listed, glued }
          : {
              ...word,
              posix: redirect + word.posix.replaceAll("\\", "/"),
              bare: false,
            },
      );
      redirect = "";
      listed = false;
      glued = false;
    };
    const group = (open, end) => {
      const starts = statement.words.length === 0;
      // The name a computed call runs cannot be read.
      if (starts && statement.called && open !== "{") refuse();
      index += open.length;
      const inner = statements(end, open === "@{");
      groups.push(inner.text);
      statement.fetches ||= inner.fetches;
      if (open === "{" && starts && statement.called) {
        statement.block = true;
        add(PLACEHOLDER);
      } else if (
        // A statement may follow these on the same line; a loop body stays with
        // the condition that feeds it.
        open === "{"
          ? starts || statement.keyword
          : statement.keyword === "param" ||
            (["while", "until"].includes(statement.keyword) &&
              sticky(BEFORE_BODY) === null)
      )
        flush(" ; ");
      else add(PLACEHOLDER);
    };
    for (;;) {
      if (index >= source.length) {
        if (close !== undefined) refuse();
        flush("");
        break;
      }
      const character = source[index];
      if (character === "\n") {
        // A block may open on a later line than its keyword.
        if (statement.keyword && sticky(BEFORE_BODY) !== null) continue;
        index += 1;
        // A line continues after a comma, and before a line starting with a pipe.
        if (!listed && !/^\s*(?:\||&&)/u.test(source.slice(index, index + 200)))
          flush(" ; ");
      } else if (/\s/u.test(character)) {
        index += 1;
      } else if (/^`\r?\n/u.test(source.slice(index, index + 3))) {
        index = source.indexOf("\n", index) + 1;
      } else if (character === "#") {
        const end = source.indexOf("\n", index);
        index = end === -1 ? source.length : end;
      } else if (character === "<") {
        const end = source.indexOf("#>", index + 2);
        if (source[index + 1] !== "#" || end === -1) refuse();
        if (/[^\s;(){}|]/u.test(source[index - 1] ?? " ")) refuse();
        index = end + 2;
      } else if (character === ";") {
        index += 1;
        flush(" ; ");
      } else if (character === "|") {
        const operator = source[index + 1] === "|" ? "||" : "|";
        index += operator.length;
        flush(` ${operator} `);
      } else if (character === "&") {
        const paired = source[index + 1] === "&";
        index += paired ? 2 : 1;
        if (paired) flush(" && ");
        else if (statement.words.length === 0 && !statement.keyword)
          statement.called = true;
        else flush(" ; ");
      } else if (character === ",") {
        glued =
          statement.words.length > 0 &&
          !/\s/u.test(source[index - 1] + (source[index + 1] ?? " "));
        index += 1;
        listed = true;
      } else if (character === "]" && statement.expression) {
        // The end of an attribute or index that held a group.
        index += 1;
        if (assign()) flush(" ; ");
      } else if (
        character === "=" &&
        statement.expression &&
        statement.words.length > 0
      ) {
        // An assignment `assign` could not read; what follows is a command.
        index += 1;
        (statement.environment ??= []).push(
          ...statement.words.flatMap(({ environment }) => environment ?? []),
        );
        flush(" ; ");
      } else if (character === close) {
        index += 1;
        flush("");
        break;
      } else if (character === ")" || character === "}") {
        refuse();
      } else if (character === "(") {
        group("(", ")");
      } else if (character === "{") {
        group("{", "}");
      } else if (source.startsWith("@(", index)) {
        group("@(", ")");
      } else if (source.startsWith("@{", index)) {
        group("@{", "}");
      } else {
        const operator = sticky(REDIRECT);
        if (operator !== null) {
          if (!operator[0].includes("&"))
            redirect = operator[0].endsWith(">>") ? ">>" : ">";
          continue;
        }
        const starts =
          statement.words.length === 0 &&
          !statement.keyword &&
          !statement.called &&
          redirect === "";
        if (starts) {
          if (assign() || (hash && sticky(HASH_KEY) !== null)) continue;
          if (
            /^\.[\s'"$({\u2018-\u201e]/u.test(source.slice(index, index + 2))
          ) {
            index += 1;
            statement.called = true;
            continue;
          }
          statement.expression = /[$@[!+\-'"\u2018-\u201e]/u.test(character);
        }
        const word = readWord(statement.expression);
        // What follows the stop-parsing token is not PowerShell text.
        if (word.plain === "--%") refuse();
        if (
          (starts || statement.expression) &&
          word.bare &&
          word.plain.toLowerCase() === "param"
        ) {
          if (sticky(/\s*(?=\()/y) === null) refuse();
          flush(" ; ");
          statement.keyword = "param";
          continue;
        }
        if (statement.expression && word.bare) {
          if (/^in$/iu.test(word.plain)) {
            flush(" ; ");
            continue;
          }
          if (/::GetEnvironmentVariable$/iu.test(word.plain)) {
            const name = /^\s*\(\s*(['"])(\w+)\1/u.exec(
              source.slice(index, index + 200),
            );
            if (name === null) refuse();
            hoisted.push(`echo "$env:${name[2]}"`);
          }
        }
        if (starts && !statement.expression && word.bare) {
          const name = word.plain.toLowerCase();
          if (PREFIX_KEYWORDS.has(name) || /^:\w+$/u.test(name)) {
            statement = fresh();
            continue;
          }
          if (BLOCK_KEYWORDS.has(name)) {
            statement.keyword = name;
            continue;
          }
        }
        add(word);
      }
    }
    depth -= 1;
    groups = outerGroups;
    return { text, fetches };
  }

  const { text } = statements();
  return { text: [...hoisted, text].join(" ; "), writes };
}

/**
 * `text` is the POSIX form of a PowerShell script and `writes` tells whether it
 * names a file write whose target is not resolved. A script that cannot be read
 * returns undefined, and the caller refuses it.
 */
export function translatePowerShell(script) {
  let result;
  try {
    result = read(script);
  } catch (error) {
    if (error === UNREADABLE) return undefined;
    throw error;
  }
  // Nothing but comments or literals still has to be readable text.
  const text = /[^\s;]/u.test(result.text) ? result.text : "echo";
  return lexShellCommand(text) === undefined
    ? undefined
    : { text, writes: result.writes };
}
