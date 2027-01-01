// The survey names each sign once, and nothing where a document is in order.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { run } from "./docs-survey.mjs";

const SAID = "This paragraph says one thing at some length, ".repeat(6);
let repo = "";

function git(day, ...args) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^GIT_/iu.test(key)),
  );
  const done = spawnSync(
    "git",
    [
      "-c",
      "user.name=t",
      "-c",
      "user.email=t@example.com",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "core.autocrlf=false",
      "-c",
      `core.hooksPath=${path.join(repo, "none")}`,
      ...args,
    ],
    {
      cwd: repo,
      encoding: "utf8",
      env: {
        ...env,
        GIT_CONFIG_GLOBAL: "/dev/null",
        GIT_AUTHOR_DATE: day,
        GIT_COMMITTER_DATE: day,
      },
    },
  );
  expect(done.status, done.stderr).toBe(0);
  return done.stdout;
}

function put(files) {
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(repo, name)), { recursive: true });
    fs.writeFileSync(path.join(repo, name), text);
  }
}

function write(day, files) {
  put(files);
  git(`${day}T00:00:00Z`, "add", "-A");
  git(`${day}T00:00:00Z`, "commit", "-qm", "change");
}

function survey(args, { code = 0, from = repo } = {}) {
  const done = run(args, from);
  expect(done.code, done.err).toBe(code);
  return done.out + done.err;
}

function one(text, name = "docs/x.md") {
  write("2026-01-02", { [name]: text });
  return survey(["docs", "--file", name]);
}

describe("docs survey", () => {
  let base = "";
  // Starting Git is slow on Windows, so one first commit serves every test.
  beforeAll(() => {
    base = fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), "docs-survey-base-")),
    );
    repo = base;
    git("2026-01-01T00:00:00Z", "init", "-q");
    write("2026-01-01", {
      "src/a.py": "1",
      ".gitignore": "local.json\nsrc/own.json\n",
      "docs/README.md": "# Docs\n\n[good](good.md) and [other](sub/other.md)\n",
      "docs/good.md":
        "# Good\n\nSee `src/a.py`, `local.json`, `src/own.json` and `src/<name>.py`.\n",
      "docs/sub/other.md": "# Other\n\nText.\n",
    });
  });
  afterAll(() => fs.rmSync(base, { recursive: true, force: true }));
  beforeEach(() => {
    repo = fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), "docs-survey-")),
    );
    fs.cpSync(base, repo, { recursive: true });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it("shows no sign for documents in order", () => {
    for (const name of ["docs/README.md", "docs/good.md", "docs/sub/other.md"])
      expect(survey(["docs", "--file", name])).toBe("no sign");
  });

  it("names code that changed later, with its count", () => {
    write("2026-02-01", { "src/a.py": "2" });
    write("2026-02-02", { "src/a.py": "3" });
    expect(survey(["docs", "--file", "docs/good.md"])).toBe(
      "behind: src/a.py changed 2 times since",
    );
  });

  it("sees a change within the same day", () => {
    put({ "src/a.py": "2" });
    git("2026-01-01T09:00:00Z", "commit", "-qam", "later that day");
    expect(survey(["--file", "docs/good.md"])).toContain("changed 1 times");
  });

  it("lists settings that no document names", () => {
    write("2026-01-02", {
      "src/s.py":
        'os.environ["WIKI_FOLDER"]\nos.getenv("WIKI_KNOWN")\nos.environ["HOME"]\n',
      "src/s.mjs": "process.env.WIKI_NODE;\n",
      "compose.yaml": "a: ${WIKI_NEEDED:?set it}\nb: ${WIKI_FREE:-x}\n",
      "docs/x.md": "`WIKI_KNOWN`\n",
      "tests/t.py": 'os.environ["ONLY_TEST"]\n',
    });
    const said = survey(["."]);
    expect(said).toContain("no document names: 3");
    expect(said).toContain("- WIKI_FOLDER, read in src/s.py");
    expect(said).toContain("- WIKI_NODE, read in src/s.mjs");
    expect(said).toContain("- WIKI_NEEDED, read in compose.yaml");
  });

  it("answers about a document that Git does not hold yet", () => {
    put({ "docs/new.md": "# N\n\n[a](no.md) `src/a.py`\n" });
    expect(survey(["--file", "docs/new.md"])).toBe(
      "broken: links to no.md\nalone: no document links to it",
    );
  });

  it("reports each other sign", () => {
    const cases = [
      ["`src/gone.py`", "names src/gone.py"],
      ["```bash\npython3 src/lost.py --x\n```", "names src/lost.py"],
      ["[a](no.md)", "links to no.md"],
      ["TODO", "holds TODO"],
      ["## Empty\n\n## Next\n\nText.", "empty section: Empty"],
      ["line\n".repeat(500), "503 lines"],
      ["word ".repeat(300), "one line of 1500 characters"],
      ["On 192.168.7.9.", "1 addresses of a person, a computer or a network"],
      ["Text.", "no document links to it"],
    ];
    write(
      "2026-01-02",
      Object.fromEntries(
        cases.map(([text], at) => [`docs/s${at}.md`, `# X\n\n${text}\n`]),
      ),
    );
    const said = survey(["docs", "--limit", "99"]);
    for (const [at, [, told]] of cases.entries())
      expect(said).toContain(`- docs/s${at}.md: ${told}`);
    expect(said).not.toContain("192.168");
  });

  it("reports nothing for what is no sign", () => {
    const texts = [
      "`other/path.py` and `src/*.py` and `https://a.example/b.md`",
      "[web](https://a.example/x) [here](#x) `[a](no.md)`",
      "```text\n[a](no.md) TODO src/gone.py\n```",
      "<!-- TODO -->\n\n## Parent\n\n### Child\n\nText.",
      "The package `tool@1.2.3`.",
      "- a\n\n  ```md\n  [b](gone.md) TODO\n  ```",
      "Text[^1].\n\n[^1]: See it.",
    ];
    write(
      "2026-01-02",
      Object.fromEntries(
        texts.map((text, at) => [`docs/n${at}.md`, `# X\n\n${text}\n`]),
      ),
    );
    const said = survey(["docs", "--limit", "99"]);
    for (const at of texts.keys())
      expect(
        said.split("\n").filter((line) => line.includes(`docs/n${at}.md`)),
      ).toEqual([`- docs/n${at}.md: no document links to it`]);
  });

  it("names the other document of a repeated paragraph", () => {
    write("2026-01-02", { "docs/x.md": SAID, "docs/y.md": `# Y\n\n${SAID}\n` });
    expect(survey(["docs", "--file", "docs/x.md"])).toContain(
      "repeated: 1 paragraphs also in docs/y.md",
    );
  });

  it("leaves records out of the report and shows new code", () => {
    write("2026-01-02", {
      "tool/0.py": "0",
      "tool/1.py": "1",
      "tool/2.py": "2",
      "docs/old/x.md": "TODO",
      "docs/z.md": "TODO",
    });
    const said = survey(["docs", "--skip", "docs/old"]);
    expect(said).toContain("4 documents");
    expect(said).toContain("- docs/z.md: holds TODO");
    expect(said).not.toContain("docs/old/x.md");
    expect(said).toContain("- tool: 3 changes");
  });

  it("says what it cannot read", () => {
    expect(survey(["wiki"], { code: 1 })).toContain("no document in wiki");
    expect(survey(["--file", "docs/n.md"], { code: 1 })).toContain(
      "no Markdown",
    );
    expect(survey(["--limit", "x"], { code: 2 })).toContain("--limit");
    expect(survey(["--nothing"], { code: 2 })).toContain("ERROR");
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), "docs-survey-"));
    try {
      expect(survey(["docs"], { code: 1, from: empty })).toContain("no Git");
      spawnSync("git", ["init", "-q", empty]);
      expect(survey([], { code: 1, from: empty })).toContain("no commit yet");
    } finally {
      fs.rmSync(empty, { recursive: true, force: true });
    }
  });

  it("opens no other file by name", () => {
    put({ ".env": "# KEY=value\n" });
    expect(survey(["--file", ".env"], { code: 1 })).not.toContain("value");
    expect(survey(["--file", "../x.md"], { code: 1 })).toContain("outside");
  });

  it("shows no address", () => {
    const host = "10.1.2.3";
    const who = ["someone", "corp.test"].join("@");
    const text = `# X\n\n[a](${host}/admin) and \`docs/${host}/x.py\`.\n\n## ${who}\n`;
    const said = one(text) + survey(["docs"]);
    expect(said).toContain("(address)");
    expect(said).not.toContain(host);
    expect(said).not.toContain(who);
  });

  it("follows a link by reference or in HTML", () => {
    const said = one('# X\n\n[a][b] <img src="no.png"/>\n\n[b]: gone.md\n');
    expect(said).toContain("links to gone.md");
    expect(said).toContain("links to no.png");
  });

  it("asks the system for no name outside the repository", () => {
    const asked = vi.spyOn(fs, "lstatSync");
    const said = one(
      "# X\n\n[a](%5C%5Chost%5Cshare%5Cx.md) [b](../../far.md) [c](D%3A/x.md)\n",
    );
    expect(said).toContain("far.md");
    expect(said).toContain("host");
    const names = asked.mock.calls.map(([name]) => String(name));
    expect(names.length).toBeGreaterThan(0);
    expect(
      names.filter((name) => /host|far\.md|D:.x\.md$/u.test(name)),
    ).toEqual([]);
  });

  it("does not follow a link on the way to a name", () => {
    const far = fs.mkdtempSync(path.join(os.tmpdir(), "docs-survey-far-"));
    try {
      fs.writeFileSync(path.join(far, "x.md"), "# Far\n");
      write("2026-01-02", {
        ".gitignore": "docs/far\n",
        "docs/x.md": "# X\n\n[a](far/x.md) and `docs/far/x.md`\n",
      });
      fs.symlinkSync(far, path.join(repo, "docs/far"), "junction");
      const said = survey(["docs", "--file", "docs/x.md"]);
      expect(said).toContain("broken: links to far/x.md");
      expect(said).toContain("gone: names docs/far/x.md");
    } finally {
      fs.rmSync(path.join(repo, "docs/far"), { force: true });
      fs.rmSync(far, { recursive: true, force: true });
    }
  });

  it("finds a folder from where the command runs", () => {
    expect(survey(["./docs"])).toContain("3 documents");
    const from = path.join(repo, "docs");
    expect(survey(["--file", "good.md"], { from })).toBe("no sign");
  });

  it("reads text that never ends quickly", () => {
    put({
      "docs/x.md": `# X\n\n${"<!-- a\n".repeat(30_000)}${"[a](b \n".repeat(30_000)}`,
    });
    const started = performance.now();
    survey(["--file", "docs/x.md"]);
    expect(performance.now() - started).toBeLessThan(20_000);
  });

  it("writes nothing", () => {
    survey(["docs"]);
    expect(
      git("2026-01-01T00:00:00Z", "status", "--porcelain", "--ignored"),
    ).toBe("");
  });
});
