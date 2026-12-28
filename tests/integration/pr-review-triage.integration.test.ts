import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = path.resolve("scripts/lib/git/pr-review-triage.mjs");
let repo = "";

// An inherited GIT_DIR would point these commands at the real repository.
const isolatedEnv = {
  ...(Object.fromEntries(
    Object.entries(process.env).filter(([name]) => !/^GIT_/iu.test(name)),
  ) as NodeJS.ProcessEnv),
  GIT_CONFIG_GLOBAL: path.join(os.tmpdir(), "no-such-gitconfig"),
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};

const git = (...args: string[]) =>
  execFileSync("git", args, {
    cwd: repo,
    encoding: "utf8",
    env: isolatedEnv,
  }).trim();

function commit(file: string, text: string) {
  const target = path.join(repo, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, text);
  git("add", "--all");
  git("commit", "--quiet", "--no-verify", "--message", file);
  return git("rev-parse", "HEAD");
}

/** Check out the merge of the branch into main, as a pull request run does. */
function checkOutMerge(branch: string) {
  git("switch", "--quiet", "--detach", "main");
  git("merge", "--quiet", "--no-ff", "--no-verify", "--no-edit", branch);
}

function classify(
  headRef: string,
  staleBase: string,
  overrides: Record<string, string> = {},
) {
  const outputFile = path.join(repo, ".git", "github-output");
  const run = spawnSync(process.execPath, [script], {
    cwd: repo,
    encoding: "utf8",
    env: {
      ...isolatedEnv,
      EVENT_NAME: "pull_request",
      BASE_REF: "main",
      // What the event reports after main moved on; the script must not use it.
      BASE_SHA: staleBase,
      HEAD_REF: headRef,
      HEAD_REPO: "",
      GITHUB_REPOSITORY: "",
      GITHUB_OUTPUT: outputFile,
      GITHUB_STEP_SUMMARY: "",
      ...overrides,
    },
  });
  const output = fs.existsSync(outputFile)
    ? Object.fromEntries(
        fs
          .readFileSync(outputFile, "utf8")
          .trim()
          .split("\n")
          .map((line) => line.split("=")),
      )
    : {};
  return { status: run.status, stderr: run.stderr, output };
}

describe("pr-review-triage.mjs on a pull request opened before main moved on", () => {
  let opened = "";
  let current = "";

  beforeEach(() => {
    repo = fs.mkdtempSync(path.join(os.tmpdir(), "triage-"));
    git("init", "--quiet", "--initial-branch=main");
    opened = commit("README.md", "start\n");
    git("branch", "publication/posts");
    current = commit("src/app/page.tsx", "export default null;\n");
    git("update-ref", "refs/remotes/origin/main", "main");
    git("switch", "--quiet", "publication/posts");
  });

  afterEach(() => {
    fs.rmSync(repo, { recursive: true, force: true });
  });

  it("counts only the files of the pull request", () => {
    commit("content/entries/post/index.md", "post\n");
    checkOutMerge("publication/posts");

    const { status, stderr, output } = classify("publication/posts", opened);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    expect(output).toMatchObject({
      base_sha: current,
      app_code: "false",
      content_config: "true",
      is_publication: "true",
    });
  });

  it("still refuses a publication that changes another path", () => {
    commit("src/lib/extra.ts", "export {};\n");
    checkOutMerge("publication/posts");

    const { status, stderr } = classify("publication/posts", opened);
    expect(status).toBe(1);
    expect(stderr).toContain("src/lib/extra.ts");
    expect(stderr).not.toContain("src/app/page.tsx");
  });

  it("fails when the checkout is still the merge into another branch", () => {
    git("switch", "--quiet", "--create", "dev", "main");
    commit("src/lib/unreleased.ts", "export {};\n");
    git("switch", "--quiet", "--create", "publication/from-dev");
    commit("content/entries/post/index.md", "post\n");
    git("switch", "--quiet", "--detach", "dev");
    git("merge", "--quiet", "--no-ff", "--no-edit", "publication/from-dev");

    const { status, output } = classify("publication/from-dev", opened);
    expect(status).not.toBe(0);
    expect(output).toEqual({});
  });

  it("selects every check in a run without a pull request", () => {
    commit("content/entries/post/index.md", "post\n");
    checkOutMerge("publication/posts");

    const { status, output } = classify("", "", {
      EVENT_NAME: "workflow_dispatch",
      BASE_REF: "",
    });
    expect(status).toBe(0);
    expect(output).toMatchObject({
      base_sha: "",
      app_code: "true",
      content_config: "true",
      docs_gov: "true",
      workflows: "true",
      site: "true",
      pins: "true",
    });
  });

  it("fails when the checkout is not the merge of the pull request", () => {
    commit("content/entries/post/index.md", "post\n");

    const { status, output } = classify("publication/posts", opened);
    expect(status).not.toBe(0);
    expect(output).toEqual({});
  });
});
