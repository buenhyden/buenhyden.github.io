#!/usr/bin/env node
// Keeps this repository separate from the private writing repository
// (SPEC-0180 AC-0012). Two rules:
// 1. No tracked path under that repository's roots.
// 2. No governance text that names its roots, tools or Roles. Naming the
//    repository itself (`blog-data`) as the source of publication pull
//    requests is allowed.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";
import {
  findPhysicalForbiddenAgentSurfaces,
  isForbiddenAgentSurface,
} from "../lib/runtime/provider-runtime-surface.mjs";

const FOREIGN_ROOT =
  /^(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets|99_Publish|site)\//u;
const BUSINESS_ONLY_PATH =
  /^(?:api\/|business-content\/|config\/business\/|\.github\/workflows\/business-site-deploy\.yml$|src\/lib\/business\/|scripts\/build\/generate-business-public\.mjs$)|\.business\.tsx?$/u;
const GOVERNANCE =
  /^(?:\.agents|\.claude|\.codex|docs)\/|^[^/]+\.md$|^[^/]+\/(?:AGENTS|README)\.md$/u;
const FOREIGN_TERM =
  /\b(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets|99_Publish|Obsidian|Templater|Vault|wiki-curator|vault-organizer|knowledge-pipeline)\b|site\/(?:web|config)\b|scripts\/qa\//u;

export function auditRepositoryBoundary({ repoRoot = process.cwd() } = {}) {
  const raw = execFileSync(
    "git",
    ["-C", repoRoot, "ls-files", "--stage", "-z"],
    {
      encoding: "utf8",
      env: sanitizedGitEnv(),
      maxBuffer: 64 * 1024 * 1024,
    },
  );
  const entries = new Map();
  for (const record of raw.split("\0")) {
    if (!record) continue;
    const tabAt = record.indexOf("\t");
    if (tabAt < 0) continue;
    const mode = record.slice(0, record.indexOf(" "));
    const file = record.slice(tabAt + 1);
    const prev = entries.get(file);
    entries.set(file, prev === "120000" ? prev : mode);
  }

  const findings = [];
  const reportedForbidden = new Set();
  const reportForbidden = (target) => {
    const key = target.toLowerCase();
    if (reportedForbidden.has(key)) return;
    reportedForbidden.add(key);
    findings.push(
      `${target}\tretired or forbidden agent surface must remain absent`,
    );
  };
  for (const retired of findPhysicalForbiddenAgentSurfaces(repoRoot)) {
    reportForbidden(retired);
  }
  for (const [file, mode] of entries.entries()) {
    if (FOREIGN_ROOT.test(file)) {
      findings.push(`${file}\tpath belongs to the private writing repository`);
      continue;
    }
    if (BUSINESS_ONLY_PATH.test(file)) {
      findings.push(
        `${file}\tpath belongs to the separated hy-business.web repository`,
      );
      continue;
    }
    if (isForbiddenAgentSurface(file)) {
      reportForbidden(file);
      continue;
    }
    // CHANGELOG.md is the release history and keeps its past wording.
    if (!GOVERNANCE.test(file) || file === "CHANGELOG.md") continue;
    const absPath = path.join(repoRoot, file);
    const stat = fs.lstatSync(absPath, { throwIfNoEntry: false });
    if (mode === "120000" || stat?.isSymbolicLink()) {
      findings.push(`${file}\tsymbolic link is forbidden in governed paths`);
      continue;
    }
    if (!stat || !stat.isFile()) continue;
    fs.readFileSync(absPath, "utf8")
      .split("\n")
      .forEach((line, index) => {
        const match = line.match(FOREIGN_TERM);
        if (match) findings.push(`${file}:${index + 1}\tnames "${match[0]}"`);
      });
  }
  return { filesCount: entries.size, findings };
}

if (import.meta.main) {
  const { filesCount, findings } = auditRepositoryBoundary();
  for (const finding of findings)
    console.log(`REPOSITORY_BOUNDARY\t${finding}`);
  console.log(
    `Repository boundary: files=${filesCount} findings=${findings.length}`,
  );
  process.exitCode = findings.length ? 1 : 0;
}
