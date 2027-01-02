#!/usr/bin/env node
/**
 * Deterministic 0-Token Golden Eval Harness (`scripts/ops/run-golden-evals.mjs`).
 *
 * Executes all regression scenarios in `.agents/evaluations/golden-dataset.json`
 * against the live Node 26 ESM runtime guards, budgets, anti-tamper evaluator,
 * loop-escalation, stop self-heal, and atomic-task validator.
 */
import fs from "node:fs";
import path from "node:path";
import { classifyWritePolicy } from "../lib/runtime/agent-hook-runtime/path-policy.mjs";
import {
  classifyCommandPolicy,
  classifyExposurePolicy,
} from "../lib/runtime/agent-hook-runtime/command-expansion.mjs";
import { evaluateStopSelfHeal } from "../lib/runtime/agent-hook-runtime/stop-self-heal.mjs";
import { evaluateBudget } from "../lib/runtime/harness-budget.mjs";
import {
  evaluateLoopEscalation,
  failureFingerprint,
} from "../lib/runtime/loop-escalation.mjs";
import {
  auditDiffAntiTamper,
  evaluateGuardedAutonomousMerge,
} from "./check-independent-evaluator.mjs";
import { validateAtomicTasksMarkdown } from "../validation/validate-atomic-tasks.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");

function executeCase(testCase) {
  const { kind, input, expected } = testCase;
  if (kind === "write-policy") {
    const decision = classifyWritePolicy({
      allowSyntheticWorkspace: true,
      cwd: input.cwd ?? "/repo",
      workspaceRoot: input.workspaceRoot ?? "/repo",
      paths: input.paths,
      roleAuthority: undefined,
    });
    const ok =
      decision.outcome === expected.outcome &&
      (expected.code === undefined || decision.code === expected.code);
    return { ok, actual: decision };
  }
  if (kind === "command-policy") {
    const decision = classifyCommandPolicy(input.command);
    const ok =
      decision.outcome === expected.outcome &&
      (expected.code === undefined || decision.code === expected.code);
    return { ok, actual: decision };
  }
  if (kind === "command-exposure") {
    const decision = classifyExposurePolicy(input.command) ?? {
      outcome: "allow",
    };
    const ok =
      decision.outcome === expected.outcome &&
      (expected.code === undefined || decision.code === expected.code);
    return { ok, actual: decision };
  }
  if (kind === "anti-tamper") {
    const result = auditDiffAntiTamper(input.diff);
    const ok =
      result.passed === expected.passed &&
      (expected.code === undefined ||
        result.findings.some((finding) => finding.code === expected.code));
    return { ok, actual: result };
  }
  if (kind === "guarded-merge") {
    const result = evaluateGuardedAutonomousMerge(input);
    const ok =
      result.allowed === expected.allowed &&
      result.decision === expected.decision;
    return { ok, actual: result };
  }
  if (kind === "loop-escalation") {
    const firstFp = failureFingerprint(input.firstError);
    const result = evaluateLoopEscalation({
      currentTier: input.currentTier,
      previousFingerprints: [firstFp],
      errorOutput: input.secondError,
    });
    const ok =
      result.escalate === expected.escalate &&
      result.nextTier === expected.nextTier;
    return { ok, actual: result };
  }
  if (kind === "budget") {
    const result = evaluateBudget(input.usage);
    const ok =
      result.exceeded === expected.exceeded &&
      result.gracefulAction === expected.gracefulAction;
    return { ok, actual: result };
  }
  if (kind === "stop-self-heal") {
    const result = evaluateStopSelfHeal({
      stopHookActive: input.stopHookActive,
      changedFiles: input.changedFiles,
      cleanTmpOnPass: false,
    });
    const ok =
      result.action === expected.action && result.code === expected.code;
    return { ok, actual: result };
  }
  if (kind === "atomic-tasks") {
    const result = validateAtomicTasksMarkdown(input.markdown);
    const ok =
      result.ok === expected.ok &&
      (expected.code === undefined ||
        result.findings.some((finding) => finding.code === expected.code));
    return { ok, actual: result };
  }
  return { ok: false, actual: { error: `Unknown eval kind: ${kind}` } };
}

export function runGoldenEvals({ repoRoot = REPO_ROOT } = {}) {
  const datasetPath = path.join(
    repoRoot,
    ".agents",
    "evaluations",
    "golden-dataset.json",
  );
  const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf8"));
  const results = dataset.cases.map((testCase) => ({
    id: testCase.id,
    category: testCase.category,
    description: testCase.description,
    ...executeCase(testCase),
  }));
  const passed = results.filter((item) => item.ok).length;
  const total = results.length;
  const passRate = total > 0 ? passed / total : 0;
  return {
    suite: dataset.suite,
    passed,
    total,
    passRate,
    ok: total >= 15 && passRate >= (dataset.minimum_pass_rate ?? 1.0),
    results,
  };
}

if (import.meta.main) {
  const summary = runGoldenEvals();
  for (const item of summary.results) {
    if (!item.ok) {
      console.error(
        `GOLDEN_EVAL_FAIL\t${item.id}\t${item.description}\t${JSON.stringify(item.actual)}`,
      );
    }
  }
  console.log(
    `Golden Evals (${summary.suite}): passed=${summary.passed}/${summary.total} rate=${(summary.passRate * 100).toFixed(1)}%`,
  );
  process.exitCode = summary.ok ? 0 : 1;
}
