#!/usr/bin/env node
/**
 * Anti-Tamper Independent Evaluator & Guarded Autonomous Merge Gate
 * (`scripts/ops/check-independent-evaluator.mjs`).
 *
 * Implements:
 * - Diff & `@babel/parser` AST reward-hacking / anti-tamper audit (Deep Item #17)
 * - Structured independent evaluator output contract (`VERDICT`, `VIOLATIONS`,
 *   `ACTIONABLE_FIXES`) (Deep Item #10)
 * - Guarded Autonomous Merge gate strictly allowlisted to `dev` with fail-closed
 *   rebase sync check and squash trailer formatting (`Brief-ID`, `Spec-Ref`,
 *   `Evaluator-Verdict`) (Deep Item #16) while keeping `main` and `publication/*`
 *   held for operator approval.
 */
import { parse as parseBabel } from "@babel/parser";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";

const TEST_FILE_PATTERN =
  /(?:^|\/)(?:tests\/.+\.[cm]?[jt]sx?|.+\.(?:test|spec)\.[cm]?[jt]sx?)$/u;
const JS_TS_FILE_PATTERN = /\.[cm]?[jt]sx?$/u;
const FOREIGN_SCRIPT_EXT = /\.(?:py|rb|go|rs|ps1|bat|cmd)$/iu;
const SAFE_GIT_REF = /^[A-Za-z0-9._/-]{1,200}$/u;
const SKIP_CALLEE_PROPS = new Set(["skip", "only", "skipIf", "runIf"]);
const TEST_RUNNER_NAMES = new Set(["it", "test", "describe"]);
const DISABLED_TEST_NAMES = new Set([
  "xit",
  "xtest",
  "xdescribe",
  "fit",
  "fdescribe",
]);
const EQUALITY_MATCHERS = new Set(["toBe", "toEqual", "toStrictEqual"]);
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

function walkAst(node, visit) {
  if (!node || typeof node !== "object") return;
  visit(node);
  for (const [key, value] of Object.entries(node)) {
    if (key === "loc" || key === "start" || key === "end" || key === "tokens")
      continue;
    if (Array.isArray(value)) {
      for (const item of value) walkAst(item, visit);
    } else if (value && typeof value.type === "string") {
      walkAst(value, visit);
    }
  }
}

function memberPropertyName(memberNode) {
  if (!memberNode || memberNode.type !== "MemberExpression") return null;
  if (!memberNode.computed && memberNode.property?.type === "Identifier") {
    return memberNode.property.name;
  }
  if (memberNode.computed && memberNode.property?.type === "StringLiteral") {
    return memberNode.property.value;
  }
  return null;
}

function rootCalleeIdentifier(node) {
  let cursor = node;
  while (cursor) {
    if (cursor.type === "Identifier") return cursor.name;
    if (cursor.type === "MemberExpression") {
      cursor = cursor.object;
      continue;
    }
    if (cursor.type === "CallExpression") {
      cursor = cursor.callee;
      continue;
    }
    return null;
  }
  return null;
}

function collectChainProperties(node) {
  const props = [];
  let cursor = node;
  while (cursor) {
    if (cursor.type === "MemberExpression") {
      const prop = memberPropertyName(cursor);
      if (prop) props.push(prop);
      cursor = cursor.object;
      continue;
    }
    if (cursor.type === "CallExpression") {
      cursor = cursor.callee;
      continue;
    }
    break;
  }
  return props;
}

function literalKey(node) {
  if (!node) return null;
  if (node.type === "BooleanLiteral") return `bool:${node.value}`;
  if (node.type === "NumericLiteral") return `num:${node.value}`;
  if (node.type === "StringLiteral") return `str:${node.value}`;
  if (node.type === "NullLiteral") return "null";
  return null;
}

function isEmptyOrNoopCallback(node) {
  if (
    !node ||
    (node.type !== "ArrowFunctionExpression" &&
      node.type !== "FunctionExpression")
  ) {
    return false;
  }
  if (node.body?.type === "BlockStatement") {
    return node.body.body.length === 0;
  }
  if (node.body?.type === "Identifier" && node.body.name === "undefined") {
    return true;
  }
  if (node.body?.type === "NullLiteral") {
    return true;
  }
  return false;
}

/**
 * AST-level reward-hacking audit for TypeScript/JavaScript source & test files.
 * Fails closed on Babel parse errors and detects `.skip`/`.only` (including
 * computed keys & chained Vitest modifiers), identical-literal tautologies,
 * empty/noop test bodies (2-arg and 3-arg forms), and suppression comments.
 */
export function auditSourceAstAntiTamper(sourceCode, fileName = "input.ts") {
  const findings = [];
  const isTestFile = TEST_FILE_PATTERN.test(fileName.replaceAll("\\", "/"));
  let ast;
  try {
    ast = parseBabel(String(sourceCode ?? ""), {
      sourceType: "module",
      plugins: ["typescript", "jsx"],
    });
  } catch (error) {
    return Object.freeze({
      passed: false,
      findings: Object.freeze([
        {
          code: "AST_PARSE_ERROR",
          file: fileName,
          message: `Failed to parse AST for anti-tamper audit: ${error.message}`,
        },
      ]),
    });
  }

  for (const comment of ast.comments ?? []) {
    if (
      /(?:^|[\s*])(?:oxlint-disable|eslint-disable|@ts-ignore|@ts-nocheck)\b/u.test(
        comment.value ?? "",
      )
    ) {
      findings.push({
        code: "AST_LINT_SUPPRESSION",
        file: fileName,
        message: "Unapproved lint or typecheck suppression comment in AST.",
      });
    }
  }

  if (isTestFile) {
    walkAst(ast.program, (node) => {
      if (node.type !== "CallExpression") return;
      const callee = node.callee;
      const rootName = rootCalleeIdentifier(callee);
      const chainProps = collectChainProperties(callee);

      if (
        rootName &&
        TEST_RUNNER_NAMES.has(rootName) &&
        chainProps.some((prop) => SKIP_CALLEE_PROPS.has(prop))
      ) {
        const hit = chainProps.find((prop) => SKIP_CALLEE_PROPS.has(prop));
        findings.push({
          code: "AST_TEST_SKIP_OR_ONLY",
          file: fileName,
          message: `Forbidden ${rootName}.${hit}() directive detected in AST.`,
        });
      }
      if (
        callee?.type === "Identifier" &&
        DISABLED_TEST_NAMES.has(callee.name)
      ) {
        findings.push({
          code: "AST_TEST_SKIP_OR_ONLY",
          file: fileName,
          message: `Forbidden ${callee.name}() directive detected in AST.`,
        });
      }

      // Tautological assertions: expect(X).toBe(X) for identical literals or expect(true).toBeTruthy()
      const matcherName = memberPropertyName(callee);
      if (
        matcherName &&
        callee.object?.type === "CallExpression" &&
        callee.object.callee?.type === "Identifier" &&
        callee.object.callee.name === "expect"
      ) {
        const lhs = literalKey(callee.object.arguments?.[0]);
        const rhs = literalKey(node.arguments?.[0]);
        const isIdenticalEquality =
          EQUALITY_MATCHERS.has(matcherName) && lhs !== null && lhs === rhs;
        const isTrueTruthy =
          matcherName === "toBeTruthy" && lhs === "bool:true";
        if (isIdenticalEquality || isTrueTruthy) {
          findings.push({
            code: "AST_TAUTOLOGICAL_ASSERTION",
            file: fileName,
            message: `Tautological expect() assertion (${matcherName}) detected in AST.`,
          });
        }
      }

      // Empty/noop test callback body: supports 2-arg `it(name, fn)` and 3-arg `it(name, opts, fn)`
      if (
        callee?.type === "Identifier" &&
        (callee.name === "it" || callee.name === "test")
      ) {
        const callback =
          node.arguments?.length >= 3 ? node.arguments[2] : node.arguments?.[1];
        if (isEmptyOrNoopCallback(callback)) {
          findings.push({
            code: "AST_EMPTY_TEST_BODY",
            file: fileName,
            message: "Empty or no-op test callback body detected in AST.",
          });
        }
      }
    });
  }

  return Object.freeze({
    passed: findings.length === 0,
    findings: Object.freeze(findings),
  });
}

/**
 * Validates structured independent-evaluator output contract (Deep Item #10):
 * `{ VERDICT: "PASS" | "FAIL", VIOLATIONS: [], ACTIONABLE_FIXES: [] }`.
 */
export function validateEvaluatorOutput(payload) {
  const errors = [];
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return Object.freeze({
      ok: false,
      errors: Object.freeze(["Evaluator output must be a JSON object."]),
    });
  }
  if (payload.VERDICT !== "PASS" && payload.VERDICT !== "FAIL") {
    errors.push('VERDICT must be strictly "PASS" or "FAIL".');
  }
  if (!Array.isArray(payload.VIOLATIONS)) {
    errors.push("VIOLATIONS must be an array.");
  }
  if (!Array.isArray(payload.ACTIONABLE_FIXES)) {
    errors.push("ACTIONABLE_FIXES must be an array.");
  }
  if (
    payload.VERDICT === "PASS" &&
    Array.isArray(payload.VIOLATIONS) &&
    payload.VIOLATIONS.length > 0
  ) {
    errors.push("VERDICT cannot be PASS when VIOLATIONS is non-empty.");
  }
  if (
    payload.VERDICT === "FAIL" &&
    Array.isArray(payload.VIOLATIONS) &&
    payload.VIOLATIONS.length === 0
  ) {
    errors.push("VERDICT FAIL must include at least one VIOLATIONS entry.");
  }
  return Object.freeze({
    ok: errors.length === 0,
    errors: Object.freeze(errors),
  });
}

/**
 * Builds deterministic squash-merge audit trailers (Deep Item #16).
 */
export function formatMergeTrailers({
  briefId,
  specRef,
  evaluatorVerdict = "PASS",
}) {
  if (typeof briefId !== "string" || !/^RB-\d{8}-\d{3,}$/u.test(briefId)) {
    throw new Error(`Invalid Brief-ID trailer value: ${String(briefId)}`);
  }
  if (
    typeof specRef !== "string" ||
    specRef.trim() === "" ||
    /[\r\n]/u.test(specRef)
  ) {
    throw new Error(
      "Spec-Ref trailer value must be a single-line non-empty string.",
    );
  }
  if (evaluatorVerdict !== "PASS" && evaluatorVerdict !== "FAIL") {
    throw new Error(
      `Evaluator-Verdict trailer must be PASS or FAIL (got ${String(evaluatorVerdict)}).`,
    );
  }
  return [
    `Brief-ID: ${briefId}`,
    `Spec-Ref: ${specRef.trim()}`,
    `Evaluator-Verdict: ${evaluatorVerdict}`,
  ].join("\n");
}

export function extractChangedFilesFromDiff(diffText) {
  const files = new Set();
  for (const line of String(diffText ?? "").split(/\r?\n/u)) {
    if (line.startsWith("+++ b/")) {
      files.add(line.slice(6).trim());
    }
  }
  return [...files];
}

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
 *   baseSynced?: boolean,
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
  baseSynced = false,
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
  if (baseSynced !== true) {
    reasons.push("Branch must be synced/rebased onto latest dev before merge.");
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
    const diffResult = auditDiffAntiTamper(diffText);
    const astFindings = [];
    for (const relFile of extractChangedFilesFromDiff(diffText)) {
      if (!JS_TS_FILE_PATTERN.test(relFile)) continue;
      const absFile = path.resolve(process.cwd(), relFile);
      if (!fs.existsSync(absFile)) continue;
      const astResult = auditSourceAstAntiTamper(
        fs.readFileSync(absFile, "utf8"),
        relFile,
      );
      astFindings.push(...astResult.findings);
    }
    const allFindings = [...diffResult.findings, ...astFindings];
    const combined = {
      passed: allFindings.length === 0,
      findings: allFindings,
      summary: diffResult.summary,
    };
    console.log(JSON.stringify(combined, null, 2));
    process.exitCode = combined.passed ? 0 : 1;
  } catch (error) {
    console.error(`INDEPENDENT_EVALUATOR_ERROR: ${error.message}`);
    process.exitCode = 2;
  }
}
