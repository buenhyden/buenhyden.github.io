#!/usr/bin/env node
// Warn-only scanner: flags content/ files with draft: false.
// Always exits 0 — publication gate is a human-approval step, not a CI blocker.

import { readFileSync, readdirSync } from "node:fs";
import { parseYamlFrontmatter as matter } from "../../lib/docs/yaml-frontmatter.mjs";
import { basename, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { REPO_ROOT } from "../../lib/workspace/repository-layout.mjs";

const SCAN_ROOTS = ["content/entries"];
const EXCLUDE_PATTERNS = [/^README\.md$/, /-Example\.md$/, /-Sample\.md$/];

function normalizeRel(filePath, repoRoot = REPO_ROOT) {
  return relative(repoRoot, filePath).replace(/\\/g, "/");
}

// A topic stored as content/entries/<key>/index.md is publish-relevant; the /posts/ root
// and pillar landings stored under content/collections are navigation.
// content/posts is retired: validate-structure fails on any file there.
function isPostTopicIndex(repoRelativePath) {
  return /^content\/entries\/[^/]+\/index\.md$/u.test(repoRelativePath);
}

function shouldExclude(filePath, repoRoot = REPO_ROOT) {
  const repoRelativePath = normalizeRel(filePath, repoRoot);
  const filename = basename(filePath);

  if (EXCLUDE_PATTERNS.some((re) => re.test(filename))) return true;
  if (/^_index(\..+)?\.md$/.test(filename)) {
    return !isPostTopicIndex(repoRelativePath);
  }
  return false;
}

function walkDir(dir, repoRoot = REPO_ROOT) {
  const results = [];
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath, repoRoot));
    } else if (entry.isFile() && entry.name.endsWith(".md") && !shouldExclude(fullPath, repoRoot)) {
      results.push(fullPath);
    }
  }
  return results;
}

function collectDraftWarnings({ repoRoot = REPO_ROOT } = {}) {
  const warnings = [];

  for (const root of SCAN_ROOTS) {
    const absRoot = join(repoRoot, root);
    const files = walkDir(absRoot, repoRoot);
    for (const file of files) {
      let src;
      try {
        src = readFileSync(file, "utf8");
      } catch {
        continue;
      }
      const { data } = matter(src, {});
      if (data.draft === false) {
        warnings.push(normalizeRel(file, repoRoot));
      }
    }
  }

  return warnings;
}

function loadApprovalManifest(repoRoot = REPO_ROOT) {
  try {
    const data = JSON.parse(readFileSync(join(repoRoot, ".publish-approval.json"), "utf8"));
    return new Set(Array.isArray(data.approved) ? data.approved : []);
  } catch {
    return new Set();
  }
}

function run({ repoRoot = REPO_ROOT, strict = false } = {}) {
  const warnings = collectDraftWarnings({ repoRoot });

  for (const warning of warnings) {
    console.warn(`draft-guard: draft: false in ${warning}`);
  }

  if (strict) {
    const approved = loadApprovalManifest(repoRoot);
    const unapproved = warnings.filter((w) => !approved.has(w));
    if (unapproved.length > 0) {
      console.error(
        `draft-guard --strict: ${unapproved.length} file(s) have draft: false without a .publish-approval.json entry.`,
      );
      return 1;
    }
    console.log(
      "draft-guard --strict: every draft: false file is listed in the approval manifest.",
    );
    return 0;
  }

  if (warnings.length > 0) {
    console.warn(
      `draft-guard: ${warnings.length} file(s) have draft: false — human approval required before merging.`,
    );
  } else {
    console.log("draft-guard: all scanned files are draft: true or unset.");
  }

  return 0;
}

export {
  collectDraftWarnings,
  isPostTopicIndex,
  loadApprovalManifest,
  run,
  shouldExclude,
  walkDir,
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(run({ strict: process.argv.includes("--strict") }));
}
