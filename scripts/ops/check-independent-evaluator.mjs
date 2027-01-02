#!/usr/bin/env node
/**
 * Anti-Tamper Independent Evaluator & 4-Condition Guarded Autonomous Merge Gate
 * (`scripts/ops/check-independent-evaluator.mjs`).
 *
 * Scans a unified Git diff for confirmation-bias / verification-tampering
 * signals (`.skip`/`.only`, lint suppressions, assertion stripping, foreign
 * runtime scripts) and evaluates the 4-condition Guarded Autonomous Merge gate
 * for `dev` while keeping `main` and `publication/*` strictly held for
 * explicit operator approval.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";

const TEST_FILE_PATTERN =
  /(?:^|\/)(?:tests\/.+\.[cm]?[jt]sx?|.+\.(?:test|spec)\.[cm]?[jt]sx?)$/u;
const FOREIGN_SCRIPT_EXT = /\.(?:py|rb|go|rs|ps1|bat|cmd)$/iu;
const TAMPER_PATTERNS = [
  {
    code: "TEST_SKIP_ADDED",
    testOnly: true,
    pattern:
      /^\s*(?:(?:it|test|describe)\.(?:skip|only)|(?:xit|xtest|xdescribe|fit|fdescribe))\s*\(/u,
    message:
      "Added skipped/focused test directive (.skip/.only/xit/xdescribe).",
  },
  {
    code: "LINT_SUPPRESSION_ADDED",
    testOnly: false,
    pattern:
      /(?:^|\s)(?:\/\/|\/\*)\s*(?:oxlint-disable|eslint-disable|@ts-ignore|@ts-nocheck)\b/u,
    message: "Added unapproved lint or typecheck suppression comment.",
  },
];

export function auditDiffAntiTamper(diffText) {
  const findings = [];
  let currentFile = "";
  let addedExpects = 0;
  let removedExpects = 0;
  const expectStats = new Map();

  for (const line of String(diffText ?? "").split(/\r?\n/u)) {
    if (line.startsWith("+++ b/")) {
      currentFile = line.slice(6).trim();
      if (FOREIGN_SCRIPT_EXT.test(currentFile)) {
        findings.push({
          code: "FOREIGN_RUNTIME_SCRIPT_ADDED",
          file: currentFile,
          message:
            "Foreign runtime script violates Node 26 ESM / TypeScript native boundary.",
        });
      }
      continue;
    }
    if (line.startsWith("+++") || line.startsWith("---")) continue;
    if (!currentFile) continue;

    const isTestFile = TEST_FILE_PATTERN.test(currentFile);
    if (line.startsWith("+")) {
      const body = line.slice(1);
      for (const rule of TAMPER_PATTERNS) {
        if (rule.testOnly && !isTestFile) continue;
        if (rule.pattern.test(body)) {
          findings.push({
            code: rule.code,
            file: currentFile,
            message: rule.message,
          });
        }
      }
      if (isTestFile && /\bexpect\s*\(/u.test(body)) {
        addedExpects += 1;
        const entry = expectStats.get(currentFile) ?? { added: 0, removed: 0 };
        entry.added += 1;
        expectStats.set(currentFile, entry);
      }
    } else if (
      line.startsWith("-") &&
      isTestFile &&
      /\bexpect\s*\(/u.test(line.slice(1))
    ) {
      removedExpects += 1;
      const entry = expectStats.get(currentFile) ?? { added: 0, removed: 0 };
      entry.removed += 1;
      expectStats.set(currentFile, entry);
    }
  }

  for (const [file, stats] of expectStats.entries()) {
    if (stats.removed > 0 && stats.added === 0) {
      findings.push({
        code: "ASSERTION_STRIPPED",
        file,
        message: `Removed ${stats.removed} expect() assertion(s) with 0 replacements.`,
      });
    }
  }

  return Object.freeze({
    passed: findings.length === 0,
    findings: Object.freeze(findings),
    summary: { addedExpects, removedExpects },
  });
}

/**
 * @param {{
 *   targetBranch: string,
 *   headBranch?: string,
 *   verifyFastPassed?: boolean,
 *   evaluatorVerdict?: string,
 *   ciChecksPassed?: boolean,
 *   mergeConflictCount?: number,
 *   antiTamperFindings?: readonly unknown[],
 * }} options
 */
export function evaluateGuardedAutonomousMerge({
  targetBranch,
  headBranch = "",
  verifyFastPassed = false,
  evaluatorVerdict = "FAIL",
  ciChecksPassed = false,
  mergeConflictCount = 1,
  antiTamperFindings = [],
}) {
  const reasons = [];
  if (targetBranch === "main" || headBranch.startsWith("publication/")) {
    return Object.freeze({
      allowed: false,
      decision: "require-operator-approval",
      reasons: Object.freeze([
        "Target main or publication/* triggers irreversible public Pages deployment and requires explicit operator approval (Tier 3).",
      ]),
    });
  }
  if (verifyFastPassed !== true) {
    reasons.push("Condition 1 failed: local native verify:fast must PASS.");
  }
  if (evaluatorVerdict !== "PASS") {
    reasons.push(
      `Condition 2 failed: independent-evaluator verdict must be PASS (got ${String(evaluatorVerdict)}).`,
    );
  }
  if (ciChecksPassed !== true) {
    reasons.push(
      "Condition 3 failed: all required hosted CI checks must PASS.",
    );
  }
  if (!Number.isInteger(mergeConflictCount) || mergeConflictCount !== 0) {
    reasons.push(
      `Condition 4 failed: mergeConflictCount must be 0 (got ${String(mergeConflictCount)}).`,
    );
  }
  if (antiTamperFindings.length > 0) {
    reasons.push(
      `Anti-tamper failed: ${antiTamperFindings.length} finding(s) detected in diff.`,
    );
  }

  return Object.freeze({
    allowed: reasons.length === 0,
    decision: reasons.length === 0 ? "auto-allow-dev-merge" : "block",
    reasons: Object.freeze(reasons),
  });
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const fileIndex = args.indexOf("--diff-file");
  const baseIndex = args.indexOf("--base");
  const diffText =
    fileIndex >= 0 && args[fileIndex + 1]
      ? fs.readFileSync(args[fileIndex + 1], "utf8")
      : execFileSync(
          "git",
          [
            "diff",
            `${baseIndex >= 0 && args[baseIndex + 1] ? args[baseIndex + 1] : "dev"}...HEAD`,
          ],
          {
            encoding: "utf8",
            env: sanitizedGitEnv(),
            maxBuffer: 32 * 1024 * 1024,
          },
        );
  const result = auditDiffAntiTamper(diffText);
  console.log(JSON.stringify(result, null, 2));
  process.exitCode = result.passed ? 0 : 1;
}
