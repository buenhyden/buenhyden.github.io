#!/usr/bin/env node
// Lists what may be worth reporting to the template, or notes that a report was
// made. Policy: docs/00.workspace/06.maintenance/0001-maintenance.md (Template
// improvements).
import { execFileSync } from "node:child_process";

import { sanitizedGitEnv } from "../lib/git/git-env.mjs";
import {
  readTemplateFeedback,
  recordTemplateFeedback,
} from "../lib/runtime/template-feedback.mjs";

// The folders a workspace can have in common with its template.
const SHARED = [
  ".agents",
  ".claude",
  ".codex",
  ".github",
  "scripts",
  "docs/00.workspace",
  "docs/99.templates",
];
const root = process.cwd();
const git = (...args) =>
  execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8",
    env: sanitizedGitEnv(),
  }).trim();

const commands = {
  status() {
    const record = readTemplateFeedback(root);
    if (!record) return "No report is recorded in this clone.";
    const log = git(
      "log",
      "--no-merges",
      "--format=%h %cs %s",
      `${record.commit}..HEAD`,
      "--",
      ...SHARED,
    );
    return `Last report to ${record.repository}: ${record.reported}. Changes since then:\n${log || "none"}`;
  },
  record: (repository) =>
    `Recorded ${recordTemplateFeedback(root, { repository, commit: git("rev-parse", "HEAD") })}.`,
};

const [name, repository, ...rest] = process.argv.slice(2);
if (
  !Object.hasOwn(commands, name ?? "") ||
  (name === "record") !== Boolean(repository) ||
  rest.length > 0
) {
  console.error(
    "Usage: node scripts/ops/template-feedback.mjs <status | record owner/name>",
  );
  process.exitCode = 2;
} else {
  try {
    console.log(commands[name](repository));
  } catch (error) {
    console.error(`TEMPLATE_FEEDBACK: ${error.message}`);
    process.exitCode = 1;
  }
}
