// Weekly reminder to report what this workspace corrected to its template.
// Procedure: docs/00.workspace/06.maintenance/0001-maintenance.md (Template
// improvements). The record is a local, ignored file: this repository is public,
// so the template's name must not enter it. It sends nothing.
import fs from "node:fs";
import path from "node:path";

import { workspaceLayout } from "./workspace-layout.mjs";

const DAY_MS = 86_400_000;
const INTERVAL_DAYS = 7;
const GUIDE = "docs/00.workspace/06.maintenance/0001-maintenance.md";
// The record is shown at session start, so nothing but a name may stand in it.
const NAME = /^[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9._-]{1,100}$/u;
const COMMIT = /^[0-9a-f]{40,64}$/u;

const recordFile = (checkoutRoot) =>
  path.join(workspaceLayout(checkoutRoot).temporary, "template-feedback.json");

/** The last report, or null when there is none or the file is not trustworthy. */
export function readTemplateFeedback(checkoutRoot, now = Date.now()) {
  let record;
  try {
    record = JSON.parse(fs.readFileSync(recordFile(checkoutRoot), "utf8"));
  } catch {
    return null;
  }
  const { repository, reported, commit } = record ?? {};
  if (typeof repository !== "string" || !NAME.test(repository)) return null;
  if (typeof commit !== "string" || !COMMIT.test(commit)) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(reported)) return null;
  const day = Date.parse(`${reported}T00:00:00Z`);
  return day <= now ? { repository, reported, commit, day } : null;
}

export function recordTemplateFeedback(
  checkoutRoot,
  { repository, commit },
  now = Date.now(),
) {
  if (!NAME.test(repository ?? ""))
    throw new Error("The template is named as owner/name.");
  const file = recordFile(checkoutRoot);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const reported = new Date(now).toISOString().slice(0, 10);
  fs.writeFileSync(
    file,
    `${JSON.stringify({ repository, reported, commit }, null, 2)}\n`,
  );
  return reported;
}

/** One line for session start once a week has passed, or null. */
export function templateFeedbackNotice(checkoutRoot, now = Date.now()) {
  const record = readTemplateFeedback(checkoutRoot, now);
  if (!record) return null;
  const days = Math.floor((now - record.day) / DAY_MS);
  if (days < INTERVAL_DAYS) return null;
  return `Template feedback: ${days} days since the last report to ${record.repository}. Tell the user and follow "Template improvements" in ${GUIDE}.`;
}
