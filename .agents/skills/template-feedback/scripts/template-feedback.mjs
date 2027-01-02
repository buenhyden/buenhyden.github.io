#!/usr/bin/env node
// Weekly reminder to report what this workspace corrected to its template: lists
// the changes, notes a report and turns the reminder on or off. Procedure:
// ../SKILL.md. The record is a local file that Git ignores, in the main worktree.
// Only the operator turns the reminder on or off. It sends nothing.
// skill-resource: ./template-feedback.test.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DAY_MS = 86_400_000;
const INTERVAL_DAYS = 7;
const NAME = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}$/u;
const COMMIT = /^[0-9a-f]{40,64}$/u;

const recordFile = (root) =>
  path.join(root, ".workspace-memory", "template-feedback.json");
const legacyRecordFile = (root) =>
  path.join(root, ".workspace", "template-feedback.json");
const dayOf = (now) => new Date(now).toISOString().slice(0, 10);

/** The last report, or null when there is none or the file is not trustworthy. */
export function readTemplateFeedback(root, now = Date.now()) {
  let record;
  try {
    const primary = recordFile(root);
    const target = fs.existsSync(primary) ? primary : legacyRecordFile(root);
    record = JSON.parse(fs.readFileSync(target, "utf8"));
  } catch {
    return null;
  }
  const { enabled, repository, reported, commit } = record ?? {};
  if (typeof repository !== "string" || !NAME.test(repository)) return null;
  if (typeof commit !== "string" || !COMMIT.test(commit)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(reported)) return null;
  if (!(Date.parse(`${reported}T00:00:00Z`) <= now)) return null;
  return { enabled: enabled === true, repository, reported, commit };
}

function write(root, record) {
  const file = recordFile(root);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(record, null, 2)}\n`);
  return record;
}

/**
 * Turns the reminder on or off. The last report stays, so turning it on again
 * looks at everything since then; the first time counts from now.
 */
export function switchTemplateFeedback(
  root,
  { enabled, repository, commit },
  now = Date.now(),
) {
  const last = readTemplateFeedback(root, now);
  if (!enabled && !last) throw new Error("Template feedback was never on.");
  const name = repository ?? last?.repository;
  if (!NAME.test(name ?? ""))
    throw new Error("Name the template as owner/name to turn this on.");
  return write(root, {
    enabled,
    repository: name,
    reported: last?.reported ?? dayOf(now),
    commit: last?.commit ?? commit,
  });
}

/** Notes that the changes up to `commit` were looked at today. */
export function recordTemplateFeedback(root, commit, now = Date.now()) {
  const last = readTemplateFeedback(root, now);
  if (!last?.enabled) throw new Error("Template feedback is off.");
  return write(root, { ...last, reported: dayOf(now), commit });
}

/** One line for session start once a week has passed, or null. */
export function templateFeedbackNotice(root, now = Date.now()) {
  const last = readTemplateFeedback(root, now);
  if (!last?.enabled) return null;
  const days = Math.floor(
    (now - Date.parse(`${last.reported}T00:00:00Z`)) / DAY_MS,
  );
  if (days < INTERVAL_DAYS) return null;
  return `Template feedback: ${days} days since the last report. Tell the user and run the template-feedback Skill.`;
}

// The folders this workspace can have in common with its template.
const SHARED = [
  ".agents",
  ".claude",
  ".codex",
  ".github",
  "scripts",
  "docs/00.workspace",
  "docs/99.templates",
];

function runCli([name, repository, ...rest]) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^GIT_/iu.test(key)),
  );
  const git = (...args) =>
    execFileSync("git", args, { encoding: "utf8", env }).trim();
  const head = () => git("rev-parse", "HEAD");
  const mainRoot = () =>
    path.dirname(
      git("rev-parse", "--path-format=absolute", "--git-common-dir"),
    );
  const state = (last) =>
    `Template feedback is ${last.enabled ? "on" : "off"}. Last report to ${last.repository}: ${last.reported}.`;
  const commands = {
    status() {
      const last = readTemplateFeedback(mainRoot());
      if (!last) return "Template feedback was never turned on in this clone.";
      if (!last.enabled) return state(last);
      const log = git(
        "log",
        "--no-merges",
        "--format=%h %cs %s",
        `${last.commit}..HEAD`,
        "--",
        ...SHARED.map((folder) => `:/${folder}`),
      );
      return `${state(last)} Changes since then:\n${log || "none"}`;
    },
    record: () => state(recordTemplateFeedback(mainRoot(), head())),
    on: () =>
      state(
        switchTemplateFeedback(mainRoot(), {
          enabled: true,
          repository,
          commit: head(),
        }),
      ),
    off: () => state(switchTemplateFeedback(mainRoot(), { enabled: false })),
  };
  if (
    !Object.hasOwn(commands, name ?? "") ||
    (repository !== undefined && name !== "on") ||
    rest.length > 0
  ) {
    console.error(
      "Usage: template-feedback.mjs <status | record | on [owner/name] | off>",
    );
    return 2;
  }
  try {
    console.log(commands[name]());
    return 0;
  } catch (error) {
    console.error(`TEMPLATE_FEEDBACK: ${error.message}`);
    return 1;
  }
}
if (import.meta.main) process.exitCode = runCli(process.argv.slice(2));
