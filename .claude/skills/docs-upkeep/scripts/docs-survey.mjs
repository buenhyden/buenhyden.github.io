#!/usr/bin/env node
// Shows where the documents of a repository may be wrong; it reads and never writes.
//
//   node docs-survey.mjs docs --skip docs/old   signs, the worst first
//   node docs-survey.mjs .                      the whole repository
//   node docs-survey.mjs --file docs/guide.md   everything about one
//
// A sign is a question for a reader, not a finding. The script reads Git-tracked
// Markdown, code (for the names of settings) and the dates of all tracked files.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const LONG = 400; // lines
const HEAVY = 30; // KB
const DENSE = 1200; // characters in one line of prose
const SAME = 200; // characters of a paragraph that stands in two documents
const DAY = 86_400;
const DOCUMENT = /\.mdx?$/iu;
const FENCE = /^[ \t>]*(`{3,}|~{3,})[\s\S]*?^[ \t>]*\1[^\n]*$/gmu;
// Inline, by reference, and in HTML.
const LINK =
  /(?<!\\)\]\(\s*<?([^)\s>]+)>?[^)\n]*\)|^ {0,3}\[[^\]^\n][^\]\n]*\]:[ \t]*<?([^\s>]+)|<(?:a|img)\s[^>\n]*?(?:href|src)=["']([^"'\n]+)["']/gmu;
const WIKI = /\[\[([^\]|#]+)/gu;
const CODE = /`([^`\n]+)`/gu;
const PATH =
  /(?:[\p{L}\p{N}_.@+-]+\/)+[\p{L}\p{N}_.@+-]*|[\p{L}\p{N}_@+-][\p{L}\p{N}_.@+-]*\.[a-z][a-z0-9]{0,5}/gu;
const OPEN = /\b(?:TODO|TBD|FIXME|XXX)\b|\{\{[^}\n]+\}\}|작성 예정|추후 작성/gu;
const HEADING = /^(#{1,6})\s+(.+?)\s*#*$/gmu;
const SHELL =
  /^(?:`{3,}|~{3,})(?:ba|z|power)?sh(?:ell|ession)?\b[^\n]*\n([\s\S]*?)^(?:`{3,}|~{3,})/gmu;
// What tells who or where somebody is. No line that is printed holds the value.
const ADDRESS =
  /\b(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b|\b[\w.+-]+@(?!example\.|users\.noreply\.)(?:[\w-]+\.)+[A-Za-z]{2,}\b|(?:\/home|\/Users|[A-Z]:\\Users)[/\\](?!user\b|you\b|runner\b)\w+/gu;
// A setting that a program reads: `process.env.X`, `environ["X"]`, `${X:?}`, `$env:X`.
const READS =
  /(?:environ(?:\.get)?[[(]\s*|getenv\(\s*|ENV\[\s*)["']([A-Z][A-Z0-9_]{3,})["']|(?:process\.env\.|import\.meta\.env\.|\$env:)([A-Z][A-Z0-9_]{3,})|\$\{([A-Z][A-Z0-9_]{3,}):?\?/gu;
const CODE_FILE = /\.(?:py|[cm]?[jt]sx?|go|rs|rb|java|kt|sh|ps1|ya?ml|toml)$/u;
const NOT_READ =
  /(?:^|\/)(?:(?:tests?|vendor|node_modules|\.github)\/|test_[^/]*$)|\.test\.[cm]?[jt]sx?$/u;
const OUTSIDE =
  /^(?:(?:GITHUB|RUNNER|CI|GIT|XDG|NPM|PRE_COMMIT)(?:_|$)|(?:HOME|PATH|SHELL|USER|TMPDIR)$)/u;
const INDEX = new Set(["readme", "index", "agents", "claude", "_index"]);

const MEANING = {
  long: `More than ${LONG} lines, ${HEAVY} KB or ${DENSE} characters in a line`,
  behind: "Files they name changed after them",
  gone: "They name files that are not here",
  broken: "Links that lead nowhere",
  open: "Marks of unfinished text, or empty sections",
  repeated: "Paragraphs that another document holds word for word",
  address: "Addresses that may not belong here",
  alone: "Documents that no other links to",
};

const hide = (text) => text.replace(ADDRESS, "(address)");
const bytes = (text) => Buffer.byteLength(text);
const normal = (name) => path.posix.normalize(name).replace(/(?<=.)\/$/u, "");
const first = (groups) => groups.slice(1).find(Boolean);

function git(root, args, { input, accept = [0] } = {}) {
  // A Git hook hands these over; they would point at another repository.
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^GIT_/iu.test(key)),
  );
  const done = spawnSync(
    "git",
    ["-c", "core.quotePath=false", "-C", root, ...args],
    {
      encoding: "utf8",
      env: { ...env, GIT_NO_LAZY_FETCH: "1" },
      input,
      maxBuffer: 2 ** 29,
    },
  );
  if (done.error) throw done.error;
  if (!accept.includes(done.status))
    throw new Error(done.stderr.trim() || `git ${args[0]} failed`);
  return done.stdout;
}

/** The text without its comments; one that never ends hides nothing. */
function uncommented(text) {
  let kept = "";
  let at = 0;
  for (;;) {
    const start = text.indexOf("<!--", at);
    const end = start < 0 ? -1 : text.indexOf("-->", start);
    if (end < 0) return kept + text.slice(at);
    kept += text.slice(at, start);
    at = end + 3;
  }
}

/** Headings with nothing below them, not even a deeper heading. */
function emptySections(text) {
  const found = [...text.matchAll(HEADING)];
  return found
    .filter((one, at) => {
      const later = found[at + 1];
      const body = text.slice(one.index + one[0].length, later?.index);
      return !body.trim() && !(later && later[1].length > one[1].length);
    })
    .map((one) => one[2]);
}

class Survey {
  constructor(root, folders, skip) {
    this.root = root;
    this.files = new Set(
      git(root, ["ls-files", "-z"]).split("\0").filter(Boolean),
    );
    this.tops = new Set([...this.files].map((name) => name.split("/")[0]));
    this.folders = new Set(["."]);
    this.byName = new Map();
    for (const name of this.files) {
      for (let at = name.indexOf("/"); at > 0; at = name.indexOf("/", at + 1))
        this.folders.add(name.slice(0, at));
      const base = path.posix.basename(name);
      this.byName.set(base, [...(this.byName.get(base) ?? []), name]);
    }
    this.known = new Map();
    this.plains = new Map();
    this.changes();
    const under = (list) => (name) =>
      list.some((one) => one === "." || `${name}/`.startsWith(`${one}/`));
    this.read = new Map(
      [...this.files]
        .filter((name) => DOCUMENT.test(name) && !this.linked(name))
        .sort()
        .map((name) => [name, this.text(name)]),
    );
    this.docs = [...this.read.keys()].filter(
      (name) => under(folders)(name) && !under(skip)(name),
    );
    this.inbound = new Set();
    this.broken = new Map();
    for (const name of this.read.keys()) this.follow(name);
    this.shared = this.repeated();
  }

  /** Per file, the seconds of the commits that changed it. */
  changes() {
    this.times = new Map();
    const seconds = new Set();
    const log = git(this.root, [
      "log",
      "--no-merges",
      "--no-renames",
      "--name-only",
      "-z",
      "--format=%x01%ct",
    ]);
    for (const entry of log.split("\u0001").slice(1)) {
      const [second, ...names] = entry.split("\0");
      for (const name of names.map((one) => one.replace(/^\n+|\n+$/gu, "")))
        if (name) {
          seconds.add(second);
          if (!this.times.has(name)) this.times.set(name, []);
          this.times.get(name).push(Number(second));
        }
    }
    this.commits = seconds.size;
  }

  linked(name) {
    return fs
      .lstatSync(path.join(this.root, name), { throwIfNoEntry: false })
      ?.isSymbolicLink();
  }

  text(name) {
    const full = path.join(this.root, name);
    return fs.lstatSync(full, { throwIfNoEntry: false })?.isFile()
      ? fs.readFileSync(full, "utf8").replaceAll("\r\n", "\n")
      : "";
  }

  plain(name) {
    if (!this.plains.has(name))
      this.plains.set(
        name,
        uncommented(this.read.get(name).replace(FENCE, "")),
      );
    return this.plains.get(name);
  }

  /**
   * "here", "missing" or "outside". A name comes from a text, and on Windows only
   * asking for a share, or through a link to one, already calls that computer.
   */
  place(name) {
    if (this.files.has(name) || this.folders.has(name)) return "here";
    if (/[\\:\0]/u.test(name) || /^(?:\/|\.\.(?:\/|$))/u.test(name))
      return "outside";
    if (this.known.has(name)) return this.known.get(name);
    let found = "here";
    let full = this.root;
    for (const part of name.split("/")) {
      full = path.join(full, part);
      let entry;
      try {
        entry = fs.lstatSync(full, { throwIfNoEntry: false });
      } catch {
        // A name that this system cannot hold is not here.
      }
      if (!entry) found = "missing";
      else if (entry.isSymbolicLink()) found = "outside";
      if (found !== "here") break;
    }
    this.known.set(name, found);
    return found;
  }

  exists(name) {
    return this.place(name) === "here";
  }

  /** Notes what a document links to, and the links that lead nowhere. */
  follow(name) {
    const text = this.plain(name);
    const broken = [];
    for (const groups of text.replace(/`[^`\n]*`/gu, "").matchAll(LINK)) {
      let target = first(groups).split("#")[0].split("?")[0];
      try {
        target = decodeURIComponent(target);
      } catch {
        // A stray percent sign stays as it is written.
      }
      if (!target || /^(?:[a-z][a-z0-9+.-]*:|\/\/|\{)/iu.test(target)) continue;
      const absolute = target.startsWith("/");
      const base = absolute ? "" : path.posix.dirname(name);
      const found = normal(
        path.posix.join(base, target.replace(/^\/+/u, "") || "."),
      );
      if (!this.exists(found)) {
        // A site may leave out the ending, or start at a folder of its own.
        if (!absolute && !this.exists(`${found}.md`)) broken.push(target);
        continue;
      }
      for (const end of ["", "/README.md", "/index.md", "/_index.md"])
        this.inbound.add(normal(found + end));
    }
    for (const [, wiki] of text.matchAll(WIKI))
      for (const found of this.byName.get(
        `${path.posix.basename(wiki.trim())}.md`,
      ) ?? [])
        this.inbound.add(found);
    this.broken.set(name, broken);
  }

  /** The files a document names in code marks: those that exist and those that do not. */
  named(name) {
    const here = new Set();
    const gone = new Set();
    const spans = [
      ...[...this.plain(name).matchAll(CODE)].map((one) => one[1]),
      ...[...this.read.get(name).matchAll(SHELL)].flatMap((one) =>
        one[1].split(/\s+/u),
      ),
    ];
    for (const span of spans) {
      if (/[*<>{}$…]/u.test(span)) continue;
      for (const [match] of span.matchAll(PATH)) {
        const word = match.replace(/\.+$/u, "");
        if (!word || /^(?:http|www\.)/u.test(word)) continue;
        const hit = [
          normal(word),
          normal(path.posix.join(path.posix.dirname(name), word)),
        ].find((one) => this.exists(one));
        if (hit) here.add(hit);
        // Its first folder is here, so it means this repository.
        else if (word.includes("/") && this.tops.has(word.split("/")[0]))
          gone.add(word);
      }
    }
    return { here, gone };
  }

  /** Of these names, the ones Git leaves out: a local setting is not missing. */
  ignored(names) {
    // Git refuses the whole list for one name outside, or behind a link.
    const asked = names.filter(
      (name) => this.place(normal(name)) !== "outside",
    );
    if (asked.length === 0) return new Set();
    return new Set(
      git(this.root, ["check-ignore", "--stdin", "-z"], {
        input: `${asked.join("\0")}\0`,
        accept: [0, 1],
      }).split("\0"),
    );
  }

  /** Named files that are no documents and changed after the document did. */
  newer(name, here) {
    if (!this.times.has(name)) return []; // not committed yet, so nothing is later
    const last = Math.max(...this.times.get(name));
    return [...here]
      .filter((other) => this.files.has(other) && !this.read.has(other))
      .map((other) => ({ other, times: this.times.get(other) ?? [] }))
      // What changes with every tenth commit says nothing about this document.
      .filter(({ times }) => times.length * 10 < Math.max(this.commits, 100))
      .map(({ other, times }) => ({
        other,
        count: times.filter((second) => second > last).length,
      }))
      .filter(({ count }) => count > 0)
      .sort((a, b) => b.count - a.count || a.other.localeCompare(b.other));
  }

  /** Settings that a program reads and that no document or sample file names. */
  unsaid() {
    const said = new Set();
    const samples = [...this.files].filter((name) =>
      /(?:^|\/)\.env\.(?:example|sample|template)$/u.test(name),
    );
    for (const text of [
      ...this.read.values(),
      ...samples.map((name) => this.text(name)),
    ])
      for (const [word] of text.matchAll(/[A-Z][A-Z0-9_]{3,}/gu))
        said.add(word);
    const found = new Map();
    for (const name of [...this.files].sort()) {
      if (!CODE_FILE.test(name) || NOT_READ.test(name)) continue;
      for (const groups of this.text(name).matchAll(READS)) {
        const setting = first(groups);
        if (!OUTSIDE.test(setting) && !said.has(setting) && !found.has(setting))
          found.set(setting, name);
      }
    }
    return [...found].map(([setting, name]) => `${setting}, read in ${name}`);
  }

  /** Per document, how many long paragraphs another one holds word for word. */
  repeated() {
    const where = new Map();
    for (const name of this.docs) {
      const text = this.plain(name);
      const head = text.indexOf("\n---\n");
      const body = (head < 0 ? "" : text.slice(head + 5)) || text;
      for (const part of body.split(/\n\s*\n/u)) {
        const key = part.trim().split(/\s+/u).join(" ");
        if (key.length < SAME) continue;
        if (!where.has(key)) where.set(key, new Set());
        where.get(key).add(name);
      }
    }
    const shared = new Map();
    for (const names of where.values())
      for (const one of names)
        for (const other of names)
          if (one !== other) {
            if (!shared.has(one)) shared.set(one, new Map());
            const counts = shared.get(one);
            counts.set(other, (counts.get(other) ?? 0) + 1);
          }
    return shared;
  }

  /** Folders with code that changed a lot lately and that no document names. */
  unnamed() {
    const said = [...this.read.values()].join("\n");
    let newest = 0;
    for (const times of this.times.values())
      for (const second of times) newest = Math.max(newest, second);
    const busy = new Map();
    for (const [name, times] of this.times) {
      const folder = path.posix.dirname(name);
      if (!this.files.has(name) || this.read.has(name) || folder === ".")
        continue;
      const count = times.filter((one) => one >= newest - 90 * DAY).length;
      busy.set(folder, (busy.get(folder) ?? 0) + count);
    }
    return [...busy]
      .filter(([folder, count]) => count > 2 && !said.includes(folder))
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }

  signs(names) {
    const named = new Map(names.map((name) => [name, this.named(name)]));
    const ignored = this.ignored([
      ...new Set([...named.values()].flatMap(({ gone }) => [...gone])),
    ]);
    return new Map(
      names.map((name) => {
        const { here, gone } = named.get(name);
        const text = this.read.get(name);
        const plain = this.plain(name);
        const lines = text.replace(/\n$/u, "").split("\n").length;
        const size = Math.floor(bytes(text) / 1000);
        const dense = plain
          .split("\n")
          .filter((line) => !line.trimStart().startsWith("|"))
          .reduce((most, line) => Math.max(most, line.length), 0);
        const base = path.posix.basename(name).replace(/\.[^.]*$/u, "");
        const addresses = text.match(ADDRESS)?.length ?? 0;
        return [
          name,
          {
            long: [
              ...(lines > LONG ? [`${lines} lines`] : []),
              ...(size > HEAVY ? [`${size} KB`] : []),
              ...(dense > DENSE ? [`one line of ${dense} characters`] : []),
            ],
            behind: this.newer(name, here).map(
              ({ other, count }) => `${other} changed ${count} times since`,
            ),
            gone: [...gone]
              .filter((word) => !ignored.has(word))
              .sort()
              .map((word) => `names ${word}`),
            broken: this.broken.get(name).map((link) => `links to ${link}`),
            open: [
              ...[...new Set(plain.match(OPEN))].map((mark) => `holds ${mark}`),
              ...emptySections(text).map((title) => `empty section: ${title}`),
            ],
            repeated: [...(this.shared.get(name) ?? [])]
              .sort((a, b) => b[1] - a[1])
              .map(([other, count]) => `${count} paragraphs also in ${other}`),
            address: addresses
              ? [`${addresses} addresses of a person, a computer or a network`]
              : [],
            alone:
              INDEX.has(base.toLowerCase()) || this.inbound.has(name)
                ? []
                : ["no document links to it"],
          },
        ];
      }),
    );
  }
}

function weight(notes) {
  const numbers = notes
    .join(" ")
    .match(/\d+(?= (?:lines|times|paragraphs|addresses|characters))/gu);
  return (
    (numbers ?? []).reduce((sum, one) => sum + Number(one), 0) || notes.length
  );
}

function report(survey, limit) {
  const signs = survey.signs(survey.docs);
  const size = survey.docs.reduce((n, d) => n + bytes(survey.read.get(d)), 0);
  const lines = [`${signs.size} documents, ${Math.floor(size / 1000)} KB`];
  const list = (title, all) =>
    lines.push("", `## ${title}: ${all.length}`, ...all.slice(0, limit));
  for (const [sign, meaning] of Object.entries(MEANING)) {
    const hits = [...signs]
      .filter(([, found]) => found[sign].length > 0)
      .sort((a, b) => weight(b[1][sign]) - weight(a[1][sign]))
      .map(([name, { [sign]: notes }]) => {
        const more = notes.length > 3 ? ` (+${notes.length - 3})` : "";
        return `- ${name}: ${notes.slice(0, 3).join("; ")}${more}`;
      });
    list(`${meaning} [${sign}]`, hits);
    if (hits.length > limit) lines.push(`- and ${hits.length - limit} more`);
  }
  list(
    "Folders with new code that no document names",
    survey.unnamed().map(([f, count]) => `- ${f}: ${count} changes in 90 days`),
  );
  list(
    "Settings that a program reads and no document names",
    survey.unsaid().map((setting) => `- ${setting}`),
  );
  // A role or a record often has no link; that alone sends nobody to it first.
  const kinds = [...signs]
    .map(([name, found]) => ({
      name,
      held: Object.keys(found).filter((k) => k !== "alone" && found[k].length),
    }))
    .filter(({ held }) => held.length > 1)
    .sort((a, b) => b.held.length - a.held.length);
  lines.push("", "## Read first: the most kinds of signs");
  for (const { name, held } of kinds.slice(0, limit))
    lines.push(`- ${name}: ${held.join(", ")}`);
  return lines.join("\n");
}

/** A folder or file as Git names it, from the place where the command runs. */
function within(root, start, name) {
  const full = path.resolve(start, name);
  const from = path.relative(
    root,
    fs.existsSync(full) ? fs.realpathSync.native(full) : full,
  );
  const inside = from.replaceAll("\\", "/") || ".";
  return inside.startsWith("../") ||
    path.isAbsolute(from) ||
    !fs.existsSync(full)
    ? normal(name.replaceAll("\\", "/"))
    : inside;
}

export function run(argv, start = process.cwd()) {
  const fail = (text) => ({ code: 1, out: "", err: `ERROR: ${hide(text)}` });
  let values;
  let positionals;
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        skip: { type: "string", multiple: true, default: [] },
        file: { type: "string" },
        limit: { type: "string", default: "15" },
      },
    }));
  } catch (error) {
    return { ...fail(error.message), code: 2 };
  }
  const limit = Number(values.limit);
  if (!Number.isInteger(limit) || limit < 1)
    return { ...fail("--limit needs a whole number above 0"), code: 2 };
  if (values.file && !DOCUMENT.test(values.file))
    return fail("--file takes a Markdown file");
  const asked = positionals.length > 0 ? positionals : ["."];
  // Without a commit Git answers the first two and fails at HEAD.
  const [top, shallow, head = ""] = git(
    start,
    ["rev-parse", "--show-toplevel", "--is-shallow-repository", "HEAD"],
    { accept: [0, 128] },
  ).split("\n");
  if (!top) return fail("no Git repository to read");
  if (!/^[0-9a-f]{40,}$/u.test(head))
    return fail("this repository has no commit yet");
  const root = fs.realpathSync.native(top);
  const err =
    shallow === "true"
      ? "NOTE: the history is cut off, so the ages are wrong"
      : "";
  const inside = (names) => names.map((name) => within(root, start, name));
  const survey = new Survey(root, inside(asked), inside(values.skip));
  if (values.file) {
    const [file] = inside([values.file]);
    if (survey.place(file) === "outside")
      return fail(`${file} is outside this repository`);
    if (!survey.read.has(file)) {
      survey.read.set(file, survey.text(file)); // not added to Git yet
      survey.follow(file);
    }
    if (!survey.read.get(file))
      return fail(`${file} is no Markdown file with text`);
    const said = Object.entries(survey.signs([file]).get(file)).flatMap(
      ([kind, notes]) => notes.map((note) => `${kind}: ${note}`),
    );
    return { code: 0, out: hide(said.join("\n") || "no sign"), err };
  }
  if (survey.docs.length === 0)
    return fail(`no document in ${asked.join(", ")}`);
  return { code: 0, out: hide(report(survey, limit)), err };
}

if (
  process.argv[1] &&
  fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const { code, out, err } = run(process.argv.slice(2));
  if (err) console.error(err);
  if (out) console.log(out);
  process.exitCode = code;
}
