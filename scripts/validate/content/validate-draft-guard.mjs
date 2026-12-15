#!/usr/bin/env node
// Published-only guard for content/. Posts reach this repository by a reviewed
// publication pull request, whose merge is the approval; a draft never enters.
// With --strict it fails on any Markdown file under content/ whose front
// matter does not say `draft: false` exactly (a missing key, `true` or any
// other value counts as unpublished); without it, it only reports them.

import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseYamlFrontmatter as matter } from "../../lib/docs/yaml-frontmatter.mjs";
import { REPO_ROOT } from "../../lib/workspace/repository-layout.mjs";

function markdownFiles(dir) {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return markdownFiles(full);
    return entry.isFile() && entry.name.endsWith(".md") ? [full] : [];
  });
}

/** Paths under content/ that are not marked `draft: false`. */
export function collectDrafts({ repoRoot = REPO_ROOT } = {}) {
  return markdownFiles(join(repoRoot, "content"))
    .filter((file) => matter(readFileSync(file, "utf8"), {}).data.draft !== false)
    .map((file) => relative(repoRoot, file).replaceAll("\\", "/"))
    .sort();
}

export function run({ repoRoot = REPO_ROOT, strict = false } = {}) {
  const drafts = collectDrafts({ repoRoot });
  for (const draft of drafts) console.warn(`draft-guard: not draft: false in ${draft}`);
  if (drafts.length === 0) {
    console.log("draft-guard: every file under content/ is published.");
    return 0;
  }
  if (strict) {
    console.error(`draft-guard --strict: ${drafts.length} draft(s) under content/; drafts never enter this repository.`);
    return 1;
  }
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = run({ strict: process.argv.includes("--strict") });
}
