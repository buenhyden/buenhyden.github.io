import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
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
          ...process.env,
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
const commit = (status: string | null, note = "") => {
  write(status, note);
  git(["add", "."]);
  git(["commit", "-qm", "step"]);
  return git(["rev-parse", "HEAD"]).trim();
};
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
  };

  it("does not read the commits of parallel branches as one line", () => {
    parallel();
    commit("completed", "a later note");
    expect(reasons(base)).toEqual([]);
  });

  it("reports a merge that undoes a completed Task", () => {
    parallel();
    commit("in-progress", "a later note");
    expect(reasons(base)).toEqual([
      "sdlc/task transition completed -> in-progress is not permitted",
    ]);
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
    expect(reasons(base)).toEqual([
      "sdlc/task transition completed -> in-progress is not permitted",
    ]);
  });

  it("reports a status that is removed", () => {
    commit(null);
    expect(reasons(base).join()).toContain("status (none) is not allowed");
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
});
