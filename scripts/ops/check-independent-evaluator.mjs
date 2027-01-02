#!/usr/bin/env node
/**
 * Anti-Tamper Independent Evaluator & 4-Condition Guarded Autonomous Merge Gate
 * (`scripts/ops/check-independent-evaluator.mjs`).
 *
 * Scans a unified Git diff for confirmation-bias / verification-tampering
 * signals (`.skip`/`.only`, lint suppressions, assertion stripping, foreign
 * runtime scripts) and evaluates the 4-condition Guarded Autonomous Merge gate
 * strictly allowlisted to `dev` while keeping `main`, `publication/*`, and any
 * other non-`dev` target held for explicit operator approval.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";

const TEST_FILE_PATTERN =
  /(?:^|\/)(?:tests\/.+\.[cm]?[jt]sx?|.+\.(?:test|spec)\.[cm]?[jt]sx?)$/u;
const FOREIGN_SCRIPT_EXT = /\.(?:py|rb|go|rs|ps1|bat|cmd)$/iu;
const SAFE_GIT_REF = /^[A-Za-z0-9._/-]{1,200}$/u;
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
    if (line.startsWith("+++ /dev/null")) {
      // Reset currentFile on deleted files so removals never attribute to the previous file.
      currentFile = "";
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

function normalizeBranchRef(ref) {
  return String(ref ?? "")
    .trim()
    .replace(/^refs\/(?:heads|remotes\/origin)\//iu, "");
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
  const normTarget = normalizeBranchRef(targetBranch);
  const normHead = normalizeBranchRef(headBranch);

  if (
    normTarget.toLowerCase() === "main" ||
    /^publication\//iu.test(normHead) ||
    /^publication\//iu.test(normTarget)
  ) {
    return Object.freeze({
      allowed: false,
      decision: "require-operator-approval",
      reasons: Object.freeze([
        "Merges into main or publication pull requests always require explicit operator approval.",
      ]),
    });
  }

  // Strict fail-closed allowlist: autonomous merge is permitted ONLY into `dev`.
  if (normTarget !== "dev") {
    return Object.freeze({
      allowed: false,
      decision: "require-operator-approval",
      reasons: Object.freeze([
        `Guarded autonomous merge is allowlisted exclusively for target branch "dev" (got "${String(targetBranch ?? "")}").`,
      ]),
    });
  }

  const reasons = [];
  if (!verifyFastPassed) {
    reasons.push("verify:fast / narrow test gate has not passed.");
  }
  if (evaluatorVerdict !== "PASS") {
    reasons.push("Independent read-only evaluator verdict is not PASS.");
  }
  if (!ciChecksPassed) {
    reasons.push("Hosted GitHub Actions CI checks are not all PASS.");
  }
  if (mergeConflictCount !== 0) {
    reasons.push("Merge conflict count must be 0.");
  }
  if (!Array.isArray(antiTamperFindings) || antiTamperFindings.length > 0) {
    reasons.push(
      Array.isArray(antiTamperFindings)
        ? `Anti-tamper audit reported ${antiTamperFindings.length} finding(s).`
        : "Anti-tamper findings must be provided as an array.",
    );
  }

  return Object.freeze({
    allowed: reasons.length === 0,
    decision: reasons.length === 0 ? "auto-allow-dev-merge" : "blocked",
    reasons: Object.freeze(reasons),
  });
}

export function validateBaseRef(base) {
  if (
    typeof base !== "string" ||
    !SAFE_GIT_REF.test(base) ||
    base.startsWith("-") ||
    base.includes("..")
  ) {
    throw new Error(`Invalid git base reference: ${String(base)}`);
  }
  return base;
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    const fileIndex = args.indexOf("--diff-file");
    const baseIndex = args.indexOf("--base");
    let diffText;
    if (fileIndex >= 0) {
      const diffFile = args[fileIndex + 1];
      if (!diffFile || diffFile.startsWith("-")) {
        throw new Error("Missing or invalid path after --diff-file.");
      }
      diffText = fs.readFileSync(diffFile, "utf8");
    } else {
      const rawBase = baseIndex >= 0 ? args[baseIndex + 1] : "dev";
      const base = validateBaseRef(rawBase);
      diffText = execFileSync("git", ["diff", `${base}...HEAD`, "--"], {
        encoding: "utf8",
        env: sanitizedGitEnv(),
        maxBuffer: 32 * 1024 * 1024,
      });
    }
    const result = auditDiffAntiTamper(diffText);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.passed ? 0 : 1;
  } catch (error) {
    console.error(`INDEPENDENT_EVALUATOR_ERROR: ${error.message}`);
    process.exitCode = 2;
  }
}
