import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SECURITY_UPDATE_POLICY } from "../../scripts/audit/check-security-advisories.mjs";
import { runSecurityScannersCli } from "../../scripts/audit/run-security-scanners.mjs";
import {
  evaluateHookPolicy,
  normalizeHookInput,
} from "../../scripts/lib/runtime/agent-hook-runtime.mjs";
import { evaluateStopSelfHeal } from "../../scripts/lib/runtime/agent-hook-runtime/stop-self-heal.mjs";
import {
  evaluateBudget,
  evaluateConcurrency,
} from "../../scripts/lib/runtime/harness-budget.mjs";
import {
  evaluateLoopEscalation,
  failureFingerprint,
  nextRoutingTier,
} from "../../scripts/lib/runtime/loop-escalation.mjs";
import {
  emitOtelSpan,
  readOtelSpans,
  redactTraceString,
} from "../../scripts/lib/runtime/otel-trace.mjs";
import {
  acquireSessionLock,
  buildCompactionSummary,
  checkSessionPermission,
  loadSessionCheckpoint,
  releaseSessionLock,
  saveSessionCheckpoint,
  writeRequestBrief,
} from "../../scripts/lib/runtime/request-brief-store.mjs";
import { workspaceLayout } from "../../scripts/lib/runtime/workspace-layout.mjs";
import {
  auditDiffAntiTamper,
  evaluateGuardedAutonomousMerge,
} from "../../scripts/ops/check-independent-evaluator.mjs";
import {
  cleanWorkspaceTmp,
  parseCleanArgs,
} from "../../scripts/ops/clean-workspace-tmp.mjs";
import { runGoldenEvals } from "../../scripts/ops/run-golden-evals.mjs";
import { validateAtomicTasksMarkdown } from "../../scripts/validation/validate-atomic-tasks.mjs";
import { validateSecretAllowlist } from "../../scripts/validation/validate-secret-allowlist.mjs";
import { validateWorkspaceProfile } from "../../scripts/validation/validate-workspace-profile.mjs";

let tmpRoot = "";

describe("Phase 2B common standard runtime, guards, and evals", () => {
  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "phase2b-runtime-"));
  });
  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it("cleans session .workspace-tmp subdirectories and removes the root when empty", () => {
    const s1 = path.join(tmpRoot, ".workspace-tmp", "sess-1");
    const s2 = path.join(tmpRoot, ".workspace-tmp", "sess-2");
    fs.mkdirSync(s1, { recursive: true });
    fs.mkdirSync(s2, { recursive: true });
    fs.writeFileSync(path.join(s1, "buf.txt"), "hello");
    fs.writeFileSync(path.join(s2, "buf.txt"), "world");

    const dry = cleanWorkspaceTmp({
      repoRoot: tmpRoot,
      sessionId: "sess-1",
      dryRun: true,
    });
    expect(dry.removedPaths).toContain(s1);
    expect(fs.existsSync(s1)).toBe(true);

    const first = cleanWorkspaceTmp({ repoRoot: tmpRoot, sessionId: "sess-1" });
    expect(first.rootRemoved).toBe(false);
    expect(first.remainingEntries).toEqual(["sess-2"]);

    const second = cleanWorkspaceTmp({
      repoRoot: tmpRoot,
      sessionId: "sess-2",
    });
    expect(second.rootRemoved).toBe(true);
    expect(fs.existsSync(path.join(tmpRoot, ".workspace-tmp"))).toBe(false);

    fs.mkdirSync(s1, { recursive: true });
    const all = cleanWorkspaceTmp({ repoRoot: tmpRoot, removeAll: true });
    expect(all.rootRemoved).toBe(true);

    expect(() =>
      cleanWorkspaceTmp({ repoRoot: tmpRoot, sessionId: "../escape" }),
    ).toThrow(/Invalid session identifier/);
    expect(parseCleanArgs(["--session", "s1", "--dry-run"])).toMatchObject({
      sessionId: "s1",
      dryRun: true,
      removeAll: false,
    });
    expect(() => parseCleanArgs(["--bogus"])).toThrow(/Unknown argument/);
  });

  it("resolves the 3-folder layout (.workspace-tmp, .workspace-memory, .workspace-sessions)", () => {
    const layout = workspaceLayout(process.cwd());
    expect(path.basename(layout.temporary)).toBe(".workspace-tmp");
    expect(path.basename(layout.memory)).toBe(".workspace-memory");
    expect(path.basename(layout.sessions)).toBe(".workspace-sessions");
    expect(path.basename(layout.legacyTemporary)).toBe(".workspace");
  });

  it("enforces 4-axis budgets and max_parallel_agents concurrency", () => {
    expect(
      evaluateBudget({
        steps: 10,
        wall_time_sec: 100,
        tokens: 50_000,
        cost_usd: 0.5,
      }),
    ).toMatchObject({
      exceeded: false,
      breaches: [],
      gracefulAction: "continue",
    });

    const breached = evaluateBudget({
      steps: 31,
      wall_time_sec: 1500,
      tokens: 200_000,
      cost_usd: 3.0,
    });
    expect(breached.exceeded).toBe(true);
    expect(breached.breaches).toHaveLength(4);
    expect(breached.gracefulAction).toBe("checkpoint-and-stop");
    expect(() => evaluateBudget({ steps: -1 })).toThrow(/Invalid observed/);

    expect(evaluateConcurrency(3, 4)).toMatchObject({
      allowed: true,
      remainingSlots: 1,
    });
    expect(evaluateConcurrency(4, 4)).toMatchObject({
      allowed: false,
      remainingSlots: 0,
    });
  });

  it("emits redacted OTel JSONL spans under .workspace-sessions/<id>/traces", () => {
    const fakeGh = `ghp_${"A".repeat(24)}`;
    const fakeSk = `sk-${"b".repeat(24)}`;
    const fakeAws = `AKIA${"1".repeat(16)}`;
    const { span } = emitOtelSpan({
      repoRoot: tmpRoot,
      sessionId: "sess-trace",
      event: `tool_call ${fakeGh} ${fakeSk} ${fakeAws}`,
      attributes: {
        api_key: "secret-val",
        note: "Bearer secret_token_1234567890 at 10.0.1.5 user@private.org",
      },
    });
    expect(span.event).not.toContain(fakeGh);
    expect(span.event).not.toContain(fakeSk);
    expect(span.event).not.toContain(fakeAws);
    expect(span.attributes.api_key).toBe("[REDACTED]");
    expect(span.attributes.note).toContain("[REDACTED_PRIVATE_IP]");
    expect(span.attributes.note).toContain("[REDACTED_EMAIL]");
    expect(redactTraceString("safe text")).toBe("safe text");
    expect(readOtelSpans(tmpRoot, "sess-trace")).toHaveLength(1);
    expect(readOtelSpans(tmpRoot, "missing-sess")).toEqual([]);
  });

  it("manages RB-YYYYMMDD-SEQ briefs, RBAC, heartbeat/TTL locks, checkpoints, and compaction", () => {
    expect(checkSessionPermission("explorer", "writeWorktree")).toBe(false);
    expect(checkSessionPermission("implementer", "writeWorktree")).toBe(true);
    expect(checkSessionPermission("implementer", "writeSharedMemory")).toBe(
      false,
    );
    expect(checkSessionPermission("curator", "writeSharedMemory")).toBe(true);
    expect(checkSessionPermission("unknown", "readWorkspace")).toBe(false);

    const now = new Date("2027-01-02T03:00:00Z");
    const first = writeRequestBrief({
      repoRoot: tmpRoot,
      sessionId: "sess-brief",
      goal: "Sync Phase 2B common standard",
      clarificationQa: ["Q: Cadence? A: weekly"],
      deliverables: ["workspace-profile.yaml"],
      doneCriteria: ["verify:fast PASS"],
      now,
    });
    const second = writeRequestBrief({
      repoRoot: tmpRoot,
      sessionId: "sess-brief",
      goal: "Follow-up clarification in same session",
      now,
    });
    expect(first.briefId).toBe("RB-20270102-001");
    expect(second.briefId).toBe("RB-20270102-002");
    expect(fs.readFileSync(first.filePath, "utf8")).toContain(
      "## 3. Clarification Q&A & Confirmed Features",
    );

    const t0 = Date.parse("2027-01-02T00:00:00Z");
    const lock1 = acquireSessionLock({
      repoRoot: tmpRoot,
      resource: "worktree-main",
      sessionId: "s1",
      ttlSec: 60,
      nowMs: t0,
    });
    expect(lock1.acquired).toBe(true);
    const contended = acquireSessionLock({
      repoRoot: tmpRoot,
      resource: "worktree-main",
      sessionId: "s2",
      ttlSec: 60,
      nowMs: t0 + 10_000,
    });
    expect(contended.acquired).toBe(false);
    // Stale lock evicted after TTL
    const recovered = acquireSessionLock({
      repoRoot: tmpRoot,
      resource: "worktree-main",
      sessionId: "s2",
      ttlSec: 60,
      nowMs: t0 + 120_000,
    });
    expect(recovered.acquired).toBe(true);
    expect(
      releaseSessionLock({
        repoRoot: tmpRoot,
        resource: "worktree-main",
        sessionId: "s1",
      }),
    ).toBe(false);
    expect(
      releaseSessionLock({
        repoRoot: tmpRoot,
        resource: "worktree-main",
        sessionId: "s2",
      }),
    ).toBe(true);

    saveSessionCheckpoint({
      repoRoot: tmpRoot,
      sessionId: "sess-brief",
      checkpoint: { step: 4, head: "abc123" },
    });
    expect(
      loadSessionCheckpoint({ repoRoot: tmpRoot, sessionId: "sess-brief" }),
    ).toMatchObject({ step: 4, head: "abc123" });

    expect(
      buildCompactionSummary({
        contextUtilization: 0.85,
        activeBriefId: first.briefId,
        initialConstraints: ["Node 26 ESM only"],
      }),
    ).toMatchObject({
      shouldCompact: true,
      active_brief_id: "RB-20270102-001",
    });
    expect(
      buildCompactionSummary({ contextUtilization: 0.4 }).shouldCompact,
    ).toBe(false);
  });

  it("escalates routing tiers after 2 identical failure fingerprints", () => {
    const fp1 = failureFingerprint(
      "Error at /a/b.ts:12:4 2027-01-02T01:00:00Z",
    );
    const first = evaluateLoopEscalation({
      currentTier: "tier_b_native_implementer",
      previousFingerprints: [],
      errorOutput: "Error at /a/b.ts:12:4 2027-01-02T01:00:00Z",
    });
    expect(first.escalate).toBe(false);
    expect(first.fingerprint).toBe(fp1);

    const second = evaluateLoopEscalation({
      currentTier: "tier_b_native_implementer",
      previousFingerprints: [fp1],
      errorOutput: "Error at /c/d.ts:99:1 2027-01-02T02:00:00Z",
    });
    expect(second.escalate).toBe(true);
    expect(second.nextTier).toBe("tier_a_architect_evaluator");
    expect(nextRoutingTier("tier_s_frontier_escalation")).toBe(
      "human_escalation",
    );
  });

  it("bounds Stop self-healing retries, halts on identical failure hash, and cleans .workspace-tmp on pass", () => {
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-reentry",
        stopHookActive: true,
        changedFiles: ["src/a.ts"],
      }),
    ).toMatchObject({ action: "allow", code: "STOP_REENTRY_GUARD" });

    // Clean pass removes .workspace-tmp
    const scratchDir = path.join(tmpRoot, ".workspace-tmp", "s-clean");
    fs.mkdirSync(scratchDir, { recursive: true });
    fs.writeFileSync(path.join(scratchDir, "x.tmp"), "1");
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-clean",
        changedFiles: ["src/a.ts"],
        runFastCheck: () => ({ ok: true, output: "PASS", timedOut: false }),
      }),
    ).toMatchObject({ action: "allow", code: "STOP_VERIFIED_PASS" });
    expect(fs.existsSync(path.join(tmpRoot, ".workspace-tmp"))).toBe(false);

    // Same failure hash halts immediately on attempt 2
    const attempt1 = evaluateStopSelfHeal({
      workspaceRoot: tmpRoot,
      sessionId: "s-same",
      changedFiles: ["src/a.ts"],
      runFastCheck: () => ({ ok: false, output: "ERR_SAME", timedOut: false }),
    });
    expect(attempt1).toMatchObject({
      action: "retry",
      code: "STOP_SELF_HEAL_RETRY",
      retries: 1,
    });
    const attempt2 = evaluateStopSelfHeal({
      workspaceRoot: tmpRoot,
      sessionId: "s-same",
      changedFiles: ["src/a.ts"],
      runFastCheck: () => ({ ok: false, output: "ERR_SAME", timedOut: false }),
    });
    expect(attempt2).toMatchObject({
      action: "halt",
      code: "STOP_SAME_FAILURE_HASH_HALT",
      escalate: true,
    });

    // Distinct failures halt after retry limit (2)
    let counter = 0;
    const distinctRun = () => {
      counter += 1;
      return { ok: false, output: `ERR_DISTINCT_${counter}`, timedOut: false };
    };
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-limit",
        changedFiles: ["src/a.ts"],
        runFastCheck: distinctRun,
      }).action,
    ).toBe("retry");
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-limit",
        changedFiles: ["src/a.ts"],
        runFastCheck: distinctRun,
      }).action,
    ).toBe("retry");
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-limit",
        changedFiles: ["src/a.ts"],
        runFastCheck: distinctRun,
      }),
    ).toMatchObject({
      action: "halt",
      code: "STOP_RETRY_LIMIT_REACHED",
      escalate: true,
    });
  });

  it("detects diff anti-tamper signals and enforces 4-condition guarded autonomous merge", () => {
    const skipDirective = `it.${"skip"}('skipped', () => {});`;
    const tsSuppress = `// ${"@"}ts-ignore`;
    const tampered = auditDiffAntiTamper(
      [
        "+++ b/tests/unit/foo.unit.test.ts",
        "-expect(a).toBe(1);",
        `+${skipDirective}`,
        "+++ b/src/lib/x.ts",
        `+${tsSuppress}`,
        "+++ b/scripts/ops/bad.py",
        "+print(1)",
      ].join("\n"),
    );
    expect(tampered.passed).toBe(false);
    expect(tampered.findings.map((f) => f.code)).toEqual(
      expect.arrayContaining([
        "TEST_SKIP_ADDED",
        "ASSERTION_STRIPPED",
        "LINT_SUPPRESSION_ADDED",
        "FOREIGN_RUNTIME_SCRIPT_ADDED",
      ]),
    );

    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "main",
        verifyFastPassed: true,
        evaluatorVerdict: "PASS",
        ciChecksPassed: true,
        mergeConflictCount: 0,
      }),
    ).toMatchObject({
      allowed: false,
      decision: "require-operator-approval",
    });

    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "dev",
        verifyFastPassed: true,
        evaluatorVerdict: "PASS",
        ciChecksPassed: true,
        mergeConflictCount: 0,
        antiTamperFindings: [],
      }),
    ).toMatchObject({ allowed: true, decision: "auto-allow-dev-merge" });

    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "dev",
        verifyFastPassed: true,
        evaluatorVerdict: "FAIL",
        ciChecksPassed: false,
        mergeConflictCount: 1,
        antiTamperFindings: tampered.findings,
      }).allowed,
    ).toBe(false);
  });

  it("validates workspace-profile.yaml, secret-scan-allowlist.json (fail-closed exit 2), and R1 security policy", async () => {
    const liveProfile = validateWorkspaceProfile({ repoRoot: process.cwd() });
    expect(liveProfile.ok).toBe(true);
    expect(
      liveProfile.profile?.security_updates.security_min_severities,
    ).toEqual([...SECURITY_UPDATE_POLICY.security_min_severities]);
    expect(liveProfile.profile?.security_updates.security_automerge).toBe(
      SECURITY_UPDATE_POLICY.security_automerge,
    );

    expect(validateWorkspaceProfile({ repoRoot: tmpRoot }).ok).toBe(false);

    const liveAllowlist = validateSecretAllowlist({ repoRoot: process.cwd() });
    expect(liveAllowlist).toMatchObject({
      ok: true,
      exitCode: 0,
      entriesCount: 0,
    });

    // Missing allowlist fails closed with exit 2
    expect(validateSecretAllowlist({ repoRoot: tmpRoot })).toMatchObject({
      ok: false,
      exitCode: 2,
    });
    const scannerCode = await runSecurityScannersCli({
      argv: ["--mode", "pr"],
      platform: "linux",
      arch: "x64",
      repoRoot: tmpRoot,
      log: () => {},
      error: () => {},
    });
    expect(scannerCode).toBe(2);

    // Wildcard or expired entry fails closed with exit 2
    const cfgDir = path.join(tmpRoot, ".agents", "config");
    fs.mkdirSync(cfgDir, { recursive: true });
    fs.writeFileSync(
      path.join(cfgDir, "secret-scan-allowlist.json"),
      JSON.stringify({
        schema_version: "1.0.0",
        entries: [
          {
            rule_id: "generic-api-key",
            path: "src/**/*.ts",
            reason: "bad wildcard",
            owner: "security-analyst",
            expires_at: "2026-01-01",
          },
        ],
      }),
    );
    const badAllowlist = validateSecretAllowlist({
      repoRoot: tmpRoot,
      nowMs: Date.parse("2027-01-02T00:00:00Z"),
    });
    expect(badAllowlist.ok).toBe(false);
    expect(badAllowlist.exitCode).toBe(2);
    expect(badAllowlist.findings.length).toBeGreaterThanOrEqual(2);
  });

  it("validates 8-field atomic tasks markdown and rejects cycles and unbounded touch paths", () => {
    const valid = [
      "## Task T-01: First",
      "- **Status:** `ready`",
      "- **Risk Tier:** `Tier 1`",
      "- **Depends On:** `[]`",
      "- **Design Ref:** `docs/03.specs/0001/design.md#a`",
      '- **Context Inputs:** `["AGENTS.md"]`',
      '- **Allowed Touch Paths:** `["scripts/ops/clean-workspace-tmp.mjs"]`',
      "- **Deterministic Verify Command:** `npm run verify:fast`",
      "- **Done Criteria:**",
      "  1. verify:fast exits 0",
      "",
      "## Task T-02: Second",
      "- **Status:** `ready`",
      "- **Risk Tier:** `Tier 2`",
      '- **Depends On:** `["T-01"]`',
      "- **Design Ref:** `docs/03.specs/0001/design.md#b`",
      '- **Context Inputs:** `["scripts/ops/clean-workspace-tmp.mjs"]`',
      '- **Allowed Touch Paths:** `["tests/unit/phase2b-common-standard.unit.test.ts"]`',
      "- **Deterministic Verify Command:** `npm run test:unit`",
      "- **Done Criteria:** `all unit tests PASS`",
    ].join("\n");
    expect(validateAtomicTasksMarkdown(valid)).toMatchObject({
      ok: true,
      tasksChecked: 2,
      findings: [],
    });

    const broken = [
      "## Task T-01: Cycle A",
      "- **Status:** `weird`",
      "- **Risk Tier:** `Tier 9`",
      '- **Depends On:** `["T-02"]`',
      "- **Design Ref:** `docs/03.specs/0001/design.md#a`",
      '- **Context Inputs:** `["AGENTS.md"]`',
      '- **Allowed Touch Paths:** `["**/*"]`',
      "- **Deterministic Verify Command:** `npm run verify:fast`",
      "",
      "## Task T-02: Cycle B",
      "- **Status:** `ready`",
      "- **Risk Tier:** `Tier 1`",
      '- **Depends On:** `["T-01"]`',
      "- **Design Ref:** `docs/03.specs/0001/design.md#b`",
      '- **Context Inputs:** `["AGENTS.md"]`',
      '- **Allowed Touch Paths:** `["src/a.ts"]`',
      "- **Deterministic Verify Command:** `npm run verify:fast`",
      "- **Done Criteria:** `ok`",
    ].join("\n");
    const brokenResult = validateAtomicTasksMarkdown(broken);
    expect(brokenResult.ok).toBe(false);
    expect(brokenResult.findings.map((f) => f.code)).toEqual(
      expect.arrayContaining([
        "ATOMIC_TASK_MISSING_FIELD",
        "ATOMIC_TASK_INVALID_STATUS",
        "ATOMIC_TASK_INVALID_RISK_TIER",
        "ATOMIC_TASK_UNBOUNDED_TOUCH_PATH",
        "ATOMIC_TASK_DEPENDENCY_CYCLE",
      ]),
    );
  });

  it("passes all 18 deterministic Golden Eval scenarios and honors unlimited per-request clarification", () => {
    const evals = runGoldenEvals({ repoRoot: process.cwd() });
    expect(evals.ok).toBe(true);
    expect(evals.total).toBeGreaterThanOrEqual(15);
    expect(evals.passed).toBe(evals.total);

    const envelope = normalizeHookInput({
      provider: "claude",
      event: "PreToolUse",
      capability: "pre-edit-authority",
      payload: {
        session_id: "sess-unlimited",
        tool_name: "AskUserQuestion",
        tool_input: {
          questions: Array.from({ length: 8 }, (_, idx) => ({
            question: `Clarification ${idx}?`,
          })),
        },
      },
    });
    const decision = evaluateHookPolicy({
      capability: "pre-edit-authority",
      envelope,
      workspaceRoot: process.cwd(),
    });
    expect(decision.outcome).toBe("allow");
    expect(decision.code).toBe("QUESTION_BUDGET");
  });
});
