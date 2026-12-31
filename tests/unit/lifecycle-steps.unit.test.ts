import { execFileSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadFederatedRegistries } from "../../scripts/lib/docs/document-registry.mjs";
import { auditLifecycleHistories } from "../../scripts/lib/docs/lifecycle-history.mjs";
import { recordedHistories } from "../../scripts/validation/audit-lifecycle-transitions.mjs";

const federatedRegistries = loadFederatedRegistries({
  repoRoot: process.cwd(),
});
const [registry] = federatedRegistries;
const TASK = "docs/03.specs/0099-example/01.tasks/tsk-0001-example.md";

let root: string;
let clock: number;

const git = (
  parameters: string[],
  { allowFailure = false, input, encoding = "utf8" }: any = {},
): any => {
  try {
    const date = `${(clock += 60)} +0000`;
    return execFileSync(
      "git",
      ["-C", root, "-c", "core.autocrlf=false", ...parameters],
      {
        encoding,
        input,
        stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
        env: {
          ...(Object.fromEntries(
            Object.entries(process.env).filter(
              ([name]) => !/^GIT_/iu.test(name),
            ),
          ) as NodeJS.ProcessEnv),
          // The Git settings of the user must not decide a test.
          GIT_CONFIG_GLOBAL: path.join(root, ".no-config"),
          GIT_CONFIG_NOSYSTEM: "1",
          GIT_AUTHOR_NAME: "t",
          GIT_AUTHOR_EMAIL: "t@example.invalid",
          GIT_COMMITTER_NAME: "t",
          GIT_COMMITTER_EMAIL: "t@example.invalid",
          GIT_AUTHOR_DATE: date,
          GIT_COMMITTER_DATE: date,
        },
      },
    );
  } catch (error) {
    if (allowFailure) return "";
    throw error;
  }
};

const write = (status: string | null, note = "") => {
  mkdirSync(path.dirname(path.join(root, TASK)), { recursive: true });
  writeFileSync(
    path.join(root, TASK),
    `---\ntitle: "Example"\ntype: "sdlc/task"\n${status ? `status: "${status}"\n` : ""}---\n\n# Example\n\n${note}\n`,
  );
};
const save = () => {
  git(["add", "-A"]);
  git(["commit", "-qm", "step"]);
  return git(["rev-parse", "HEAD"]).trim();
};
const commit = (status: string | null, note = "") => {
  write(status, note);
  return save();
};
const remove = () => {
  rmSync(path.join(root, TASK));
  return save();
};
const items = (...states: string[]) =>
  [
    "## Execution Log",
    "",
    "### Work Performed",
    "",
    "| Item | Work Unit | Owner | Status | Blocker |",
    "| --- | --- | --- | --- | --- |",
    ...states.map(
      (state, index) =>
        `| ITEM-${index + 1} | WU-${index + 1} | owner | ${state} | none |`,
    ),
    "",
  ].join("\n");
const REOPENED =
  "sdlc/task transition completed -> in-progress is not permitted";
const reasons = (base: string) =>
  auditLifecycleHistories(
    recordedHistories({ registry, federatedRegistries }, base, { runGit: git }),
    new Map(registry.profiles.map((p: any) => [p.id, p.lifecycle])),
  ).map(({ reason }: any) => reason);

// Every step starts several git processes.
describe("lifecycle steps of a commit range", { timeout: 30_000 }, () => {
  let base: string;

  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), "lifecycle-"));
    clock = 1_700_000_000;
    git(["init", "-q", "-b", "main"]);
    git(["commit", "-q", "--allow-empty", "-m", "root"]);
    base = commit("in-progress");
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  /** One branch completes the Task, then the other records a note in it. */
  const parallel = () => {
    git(["switch", "-qc", "done"]);
    commit("completed");
    git(["switch", "-q", "main"]);
    commit("in-progress", "a later note");
    git(["merge", "-q", "--no-commit", "done"], { allowFailure: true });
    git(["rev-parse", "--verify", "MERGE_HEAD"]);
  };

  it("does not read the commits of parallel branches as one line", () => {
    parallel();
    commit("completed", "a later note");
    expect(reasons(base)).toEqual([]);
  });

  it("reports a merge that undoes a completed Task", () => {
    parallel();
    commit("in-progress", "a later note");
    expect(reasons(base)).toEqual([REOPENED]);
  });

  it("reports a merge that returns to the state before a step", () => {
    base = commit("ready");
    git(["switch", "-qc", "started"]);
    commit("in-progress");
    git(["switch", "-q", "main"]);
    commit("ready", "a later note");
    git(["merge", "-q", "--no-commit", "started"], { allowFailure: true });
    git(["rev-parse", "--verify", "MERGE_HEAD"]);
    commit("ready", "a later note");
    expect(reasons(base)).toEqual([
      "sdlc/task transition in-progress -> ready is not permitted",
    ]);
  });

  it("accepts a merge that brings in a way back of several steps", () => {
    git(["switch", "-qc", "back"]);
    commit("blocked");
    commit("ready");
    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-edit", "back"]);
    expect(reasons(base)).toEqual([]);
  });

  it("accepts a merge that brings in several steps at once", () => {
    base = commit("draft");
    git(["switch", "-qc", "steps"]);
    commit("ready");
    commit("in-progress");
    commit("completed");
    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-edit", "steps"]);
    expect(reasons(base)).toEqual([]);
  });

  it("reports a step back, also when a later commit repairs it", () => {
    base = commit("completed");
    commit("in-progress");
    commit("completed");
    expect(reasons(base)).toEqual([REOPENED]);
  });

  it("reports a status that is removed or never written, not its repair", () => {
    const before = base;
    base = commit(null);
    commit("in-progress");
    expect(reasons(base)).toEqual([]);
    expect(reasons(before)).toEqual([
      "sdlc/task status (none) is not allowed",
      "sdlc/task transition in-progress -> (none) is not permitted",
    ]);
    base = remove();
    commit(null);
    expect(reasons(base)).toContain("sdlc/task status (none) is not allowed");
  });

  it("decides a state removed since by the graph of its own commit", () => {
    const task = registry.profiles.find((p: any) => p.id === "sdlc/task");
    const file = path.join(root, "docs/99.templates/registry.json");
    mkdirSync(path.dirname(file), { recursive: true });
    const earlier = {
      ...task,
      lifecycle: {
        ...task.lifecycle,
        allowed: [...task.lifecycle.allowed, "waiting"],
        transitions: [
          ...task.lifecycle.transitions,
          { from: "waiting", to: "ready" },
        ],
      },
    };
    writeFileSync(file, JSON.stringify({ profiles: [earlier] }));
    base = commit("waiting");
    commit("ready");
    writeFileSync(file, JSON.stringify({ profiles: [task] }));
    commit("in-progress");
    expect(reasons(base)).toEqual([]);

    // The earlier graph had no such step, and no graph had the last state.
    writeFileSync(file, JSON.stringify({ profiles: [earlier] }));
    base = commit("waiting");
    commit("completed");
    expect(reasons(base)).toEqual([
      "sdlc/task transition waiting -> completed is not permitted",
    ]);
    base = git(["rev-parse", "HEAD"]).trim();
    commit("unknown");
    expect(reasons(base)).toContain("sdlc/task status unknown is not allowed");
  });

  it("accepts a status that moves into the Execution Items table", () => {
    commit(null, items("completed", "in-progress"));
    commit(null, items("completed", "completed"));
    expect(reasons(base)).toEqual([]);
  });

  it("reads a document that is deleted and added again as one history", () => {
    base = commit("completed");
    remove();
    commit("completed");
    expect(reasons(base)).toEqual([]);
    remove();
    commit("in-progress");
    expect(reasons(base)).toEqual([REOPENED]);
  });

  it("reports a document that is emptied and filled again", () => {
    base = commit("completed");
    writeFileSync(path.join(root, TASK), "");
    save();
    commit("in-progress");
    expect(reasons(base)).toContain(
      "sdlc/task transition completed -> (none) is not permitted",
    );
  });

  it("judges a state and a document that only the merge adds", () => {
    git(["switch", "-qc", "side"]);
    commit("in-progress", "side");
    git(["switch", "-q", "main"]);
    commit("in-progress", "main");
    git(["merge", "-q", "--no-commit", "side"], { allowFailure: true });
    git(["rev-parse", "--verify", "MERGE_HEAD"]);
    write("ready", "both");
    const added = path.join(root, TASK.replace("0001", "0003"));
    writeFileSync(
      added,
      readFileSync(path.join(root, TASK), "utf8").replace("ready", "completed"),
    );
    save();
    expect(reasons(base)).toEqual([
      "sdlc/task transition in-progress -> ready is not permitted",
      expect.stringContaining("cannot be created as completed"),
    ]);
  });

  it("reports a merge that reopens a Task with an Execution Items table", () => {
    base = commit(null, items("completed", "in-progress"));
    git(["switch", "-qc", "done"]);
    commit(null, items("completed", "completed"));
    git(["switch", "-q", "main"]);
    commit(null, `${items("completed", "in-progress")}\nA note.\n`);
    git(["merge", "-q", "--no-commit", "done"], { allowFailure: true });
    commit(null, `${items("completed", "in-progress")}\nA note.\n`);
    expect(reasons(base)).toEqual([REOPENED]);
  });

  it("judges a Task with an Execution Items table that only the merge adds", () => {
    base = remove();
    git(["commit", "-q", "--allow-empty", "-m", "main"]);
    git(["switch", "-qc", "side", base]);
    git(["commit", "-q", "--allow-empty", "-m", "side"]);
    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-commit", "side"]);
    git(["rev-parse", "--verify", "MERGE_HEAD"]);
    commit(null, items("completed", "completed"));
    expect(reasons(base)).toEqual([
      expect.stringContaining("cannot be created as completed"),
    ]);
  });

  it("accepts a completed Task with a table that a branch brings in", () => {
    base = remove();
    git(["switch", "-qc", "dev"]);
    commit(null, items("in-progress", "in-progress"));
    commit(null, items("completed", "completed"));
    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-edit", "dev"]);
    expect(reasons(base)).toEqual([]);
  });

  it("does not pair two look-alike documents across a merge", () => {
    const next = TASK.replace("0001", "0002");
    const text = (id: string, status: string) =>
      `---\ntitle: "Example"\ntype: "sdlc/task"\nstatus: "${status}"\nartifact_id: "${id}"\n---\n\n${"the same words ".repeat(20)}\n`;
    writeFileSync(path.join(root, TASK), text("T-1", "completed"));
    base = save();
    git(["switch", "-qc", "next"]);
    remove();
    writeFileSync(path.join(root, next), text("T-2", "draft"));
    save();
    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-edit", "next"]);
    expect(reasons(base)).toEqual([]);
  });

  it("follows a renamed document and judges a new one by its entry state", () => {
    const moved = TASK.replace("0001-example", "0002-example");
    base = commit("completed", "enough text to be found again ".repeat(9));
    git(["mv", TASK, moved]);
    git(["commit", "-qm", "move"]);
    expect(reasons(base)).toEqual([]);
    commit("completed");
    expect(reasons(base)).toEqual([
      expect.stringContaining("cannot be created as completed"),
    ]);
  });

  it("accepts a merge whose branch migrated and then retired an earlier state", () => {
    const task = registry.profiles.find((p: any) => p.id === "sdlc/task");
    const file = path.join(root, "docs/99.templates/registry.json");
    mkdirSync(path.dirname(file), { recursive: true });
    const oldOnly = {
      ...task,
      lifecycle: {
        ...task.lifecycle,
        allowed: [...task.lifecycle.allowed, "waiting"],
        transitions: [...task.lifecycle.transitions],
      },
    };
    const transitional = {
      ...task,
      lifecycle: {
        ...task.lifecycle,
        allowed: [...task.lifecycle.allowed, "waiting"],
        transitions: [
          ...task.lifecycle.transitions,
          { from: "waiting", to: "ready" },
        ],
      },
    };
    writeFileSync(file, JSON.stringify({ profiles: [oldOnly] }));
    base = commit("waiting");

    git(["switch", "-qc", "retire"]);
    writeFileSync(file, JSON.stringify({ profiles: [transitional] }));
    commit("ready");
    writeFileSync(file, JSON.stringify({ profiles: [task] }));
    save();

    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-edit", "retire"]);
    expect(reasons(base)).toEqual([]);
  });

  it("accepts a merge when the retired state's exit transition lived at the merge base", () => {
    const task = registry.profiles.find((p: any) => p.id === "sdlc/task");
    const file = path.join(root, "docs/99.templates/registry.json");
    mkdirSync(path.dirname(file), { recursive: true });
    const earlier = {
      ...task,
      lifecycle: {
        ...task.lifecycle,
        allowed: [...task.lifecycle.allowed, "waiting"],
        transitions: [
          ...task.lifecycle.transitions,
          { from: "waiting", to: "ready" },
        ],
      },
    };
    writeFileSync(file, JSON.stringify({ profiles: [earlier] }));
    base = commit("waiting");

    git(["switch", "-qc", "retire-existing"]);
    commit("ready");
    writeFileSync(file, JSON.stringify({ profiles: [task] }));
    save();

    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-edit", "retire-existing"]);
    expect(reasons(base)).toEqual([]);
  });

  it("rejects a merge that keeps a state the merged registry retired", () => {
    const task = registry.profiles.find((p: any) => p.id === "sdlc/task");
    const file = path.join(root, "docs/99.templates/registry.json");
    mkdirSync(path.dirname(file), { recursive: true });
    const earlier = {
      ...task,
      lifecycle: {
        ...task.lifecycle,
        allowed: [...task.lifecycle.allowed, "waiting"],
        transitions: [
          ...task.lifecycle.transitions,
          { from: "waiting", to: "ready" },
        ],
      },
    };
    writeFileSync(file, JSON.stringify({ profiles: [earlier] }));
    base = commit("waiting");

    git(["switch", "-qc", "retire"]);
    commit("ready");
    writeFileSync(file, JSON.stringify({ profiles: [task] }));
    save();

    git(["switch", "-q", "main"]);
    commit("waiting", "a note on main");
    git(["merge", "-q", "--no-commit", "retire"], { allowFailure: true });
    git(["rev-parse", "--verify", "MERGE_HEAD"]);
    writeFileSync(file, JSON.stringify({ profiles: [task] }));
    commit("waiting", "kept retired state");
    expect(reasons(base)).toEqual([
      "sdlc/task status waiting is not allowed",
      "sdlc/task transition ready -> waiting is not permitted",
    ]);
  });

  it("rejects a merge when no graph in the branch history bridged the retired state", () => {
    const task = registry.profiles.find((p: any) => p.id === "sdlc/task");
    const file = path.join(root, "docs/99.templates/registry.json");
    mkdirSync(path.dirname(file), { recursive: true });
    const oldOnly = {
      ...task,
      lifecycle: {
        ...task.lifecycle,
        allowed: [...task.lifecycle.allowed, "waiting"],
        transitions: [...task.lifecycle.transitions],
      },
    };
    writeFileSync(file, JSON.stringify({ profiles: [oldOnly] }));
    base = commit("waiting");

    git(["switch", "-qc", "jump"]);
    writeFileSync(file, JSON.stringify({ profiles: [task] }));
    commit("ready");

    git(["switch", "-q", "main"]);
    git(["merge", "-q", "--no-ff", "--no-edit", "jump"]);
    expect(reasons(base)).toContain(
      "sdlc/task transition waiting -> ready is not permitted",
    );
  });
});
