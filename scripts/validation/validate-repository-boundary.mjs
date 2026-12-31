#!/usr/bin/env node
// Keeps this repository separate from the private writing repository
// (SPEC-0180 AC-0012). Two rules:
// 1. No tracked path under that repository's roots.
// 2. No governance text that names its roots, tools or Roles. Naming the
//    repository itself (`blog-data`) as the source of publication pull
//    requests is allowed.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const FOREIGN_ROOT =
  /^(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets|99_Publish|site)\//u;
const BUSINESS_ONLY_PATH =
  /^(?:api\/|business-content\/|config\/business\/|\.github\/workflows\/business-site-deploy\.yml$|src\/lib\/business\/|scripts\/build\/generate-business-public\.mjs$)|\.business\.tsx?$/u;
const GOVERNANCE =
  /^(?:\.agents|\.claude|\.codex|docs)\/|^[^/]+\.md$|^[^/]+\/(?:AGENTS|README)\.md$/u;
const FOREIGN_TERM =
  /\b(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets|99_Publish|Obsidian|Templater|Vault|wiki-curator|vault-organizer|knowledge-pipeline)\b|site\/(?:web|config)\b|scripts\/qa\//u;

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
const findings = [];
for (const file of files) {
  if (!fs.existsSync(file)) continue;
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
  // CHANGELOG.md is the release history and keeps its past wording.
  if (!GOVERNANCE.test(file) || file === "CHANGELOG.md") continue;
  if (!fs.existsSync(file)) continue;
  const stat = fs.lstatSync(file);
  if (stat.isSymbolicLink() || !stat.isFile()) continue;
  fs.readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, index) => {
      const match = line.match(FOREIGN_TERM);
      if (match) findings.push(`${file}:${index + 1}\tnames "${match[0]}"`);
    });
}
for (const finding of findings) console.log(`REPOSITORY_BOUNDARY\t${finding}`);
console.log(
  `Repository boundary: files=${files.length} findings=${findings.length}`,
);
process.exitCode = findings.length ? 1 : 0;
