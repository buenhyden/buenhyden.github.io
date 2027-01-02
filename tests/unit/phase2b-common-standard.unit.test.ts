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
import {
  admitBrief,
  questionId,
  recordCurrentRequest,
  settleQuestions,
} from "../../scripts/lib/runtime/request-brief.mjs";
import { spoolRoot } from "../../scripts/lib/runtime/session-capture.mjs";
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
import {
  assertContainedPath,
  assertSafeRuntimeId,
  workspaceLayout,
} from "../../scripts/lib/runtime/workspace-layout.mjs";
import {
  auditDiffAntiTamper,
  evaluateGuardedAutonomousMerge,
  validateBaseRef,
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

  it("cleans session .workspace-tmp subdirectories, rejects traversal/symlinks, and removes root atomically", () => {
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
    expect(dry.remainingEntries).toEqual(["sess-2"]);
    expect(fs.existsSync(s1)).toBe(true);

    const first = cleanWorkspaceTmp({ repoRoot: tmpRoot, sessionId: "sess-1" });
    expect(first.rootRemoved).toBe(false);
    expect(first.remainingEntries).toEqual(["sess-2"]);

    // Dry-run removing the sole remaining session predicts tmpRoot removal
    const dryLast = cleanWorkspaceTmp({
      repoRoot: tmpRoot,
      sessionId: "sess-2",
      dryRun: true,
    });
    expect(dryLast.remainingEntries).toEqual([]);
    expect(dryLast.removedPaths).toContain(
      path.join(tmpRoot, ".workspace-tmp"),
    );

    const second = cleanWorkspaceTmp({
      repoRoot: tmpRoot,
      sessionId: "sess-2",
    });
    expect(second.rootRemoved).toBe(true);
    expect(fs.existsSync(path.join(tmpRoot, ".workspace-tmp"))).toBe(false);

    // Calling on absent .workspace-tmp returns cleanly
    expect(
      cleanWorkspaceTmp({ repoRoot: tmpRoot, sessionId: "sess-missing" })
        .removedPaths,
    ).toEqual([]);

    fs.mkdirSync(s1, { recursive: true });
    const all = cleanWorkspaceTmp({ repoRoot: tmpRoot, removeAll: true });
    expect(all.rootRemoved).toBe(true);

    // Reject path traversal & dot identifiers even when .workspace-tmp does not exist
    for (const badId of ["../escape", "..", ".", "trailing."]) {
      expect(() =>
        cleanWorkspaceTmp({ repoRoot: tmpRoot, sessionId: badId }),
      ).toThrow(/Invalid session identifier/);
    }
    expect(
      parseCleanArgs([
        "--session",
        "s1",
        "--root",
        tmpRoot,
        "--dry-run",
        "--all",
      ]),
    ).toMatchObject({
      sessionId: "s1",
      repoRoot: tmpRoot,
      dryRun: true,
      removeAll: true,
    });
    expect(() => parseCleanArgs(["--bogus"])).toThrow(/Unknown argument/);
    expect(() => parseCleanArgs(["--session"])).toThrow(/Missing or invalid/);
    expect(() => parseCleanArgs(["--root", "--all"])).toThrow(
      /Missing or invalid/,
    );
  });

  it("resolves the 3-folder layout and rejects unsafe runtime IDs or path escapes", () => {
    const layout = workspaceLayout(process.cwd());
    expect(path.basename(layout.temporary)).toBe(".workspace-tmp");
    expect(path.basename(layout.memory)).toBe(".workspace-memory");
    expect(path.basename(layout.sessions)).toBe(".workspace-sessions");
    expect(path.basename(layout.legacyTemporary)).toBe(".workspace");
    expect(() => assertSafeRuntimeId("id", "..")).toThrow(/Invalid id/);
    expect(() => assertSafeRuntimeId("id", ".")).toThrow(/Invalid id/);
    expect(() =>
      assertContainedPath(tmpRoot, path.join(tmpRoot, "..", "outside.txt")),
    ).toThrow(/escapes workspace root/);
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
    expect(() => evaluateBudget({ steps: 1 }, { max_steps: 0 })).toThrow(
      /Invalid budget limit/,
    );
    expect(() => evaluateConcurrency(-1, 4)).toThrow(
      /activeAgents must be a non-negative integer/,
    );
    expect(() => evaluateConcurrency(1, 0)).toThrow(
      /maxParallelAgents must be a positive integer/,
    );

    expect(evaluateConcurrency(3, 4)).toMatchObject({
      allowed: true,
      remainingSlots: 1,
    });
    expect(evaluateConcurrency(4, 4)).toMatchObject({
      allowed: false,
      remainingSlots: 0,
    });
  });

  it("emits recursively redacted OTel JSONL spans and blocks traversal sessionIds", () => {
    const fakeGh = `ghp_${"A".repeat(24)}`;
    const fakePat = `github_pat_${"B".repeat(24)}`;
    const fakeSk = `sk-${"b".repeat(24)}`;
    const fakeAws = `AKIA${"1".repeat(16)}`;
    const fakePem = `-----BEGIN PRIVATE KEY-----\nMIIE\n-----END PRIVATE KEY-----`;
    const { span } = emitOtelSpan({
      repoRoot: tmpRoot,
      sessionId: "sess-trace",
      event: `tool_call ${fakeGh} ${fakePat} ${fakeSk} ${fakeAws}`,
      attributes: {
        api_key: "secret-val",
        "x-api-key": "header-secret",
        authorization: "Bearer abcdefghijklmnop==",
        note: "Bearer secret_token_1234567890== at 10.0.1.5 127.0.0.1 169.254.169.254 https://alice:pass123@host.invalid user@private.invalid",
        nested: [{ secret_field: "s", text: fakePem, pat: fakePat }],
        count: 3,
        ok: true,
      },
    });
    expect(span.event).not.toContain(fakeGh);
    expect(span.event).not.toContain(fakePat);
    expect(span.event).not.toContain(fakeSk);
    expect(span.event).not.toContain(fakeAws);
    expect(span.attributes.api_key).toBe("[REDACTED]");
    expect(span.attributes["x-api-key"]).toBe("[REDACTED]");
    expect(span.attributes.authorization).toBe("[REDACTED]");
    expect(span.attributes.note).toContain("[REDACTED_AUTH_HEADER]");
    expect(span.attributes.note).toContain("[REDACTED_PRIVATE_IP]");
    expect(span.attributes.note).toContain("[REDACTED_USER]:[REDACTED_PASS]@");
    expect(span.attributes.note).toContain("[REDACTED_EMAIL]");
    const nested = span.attributes.nested as Array<Record<string, unknown>>;
    expect(nested[0].secret_field).toBe("[REDACTED]");
    expect(nested[0].text).toBe("[REDACTED_PRIVATE_KEY]");
    expect(nested[0].pat).toBe("[REDACTED_GH_PAT]");
    expect(redactTraceString("safe text")).toBe("safe text");
    expect(readOtelSpans(tmpRoot, "sess-trace")).toHaveLength(1);
    expect(readOtelSpans(tmpRoot, "missing-sess")).toEqual([]);
    expect(() =>
      emitOtelSpan({ repoRoot: tmpRoot, sessionId: "..", event: "escape" }),
    ).toThrow(/Invalid sessionId/);
    expect(() =>
      emitOtelSpan({
        repoRoot: tmpRoot,
        sessionId: "sess-trace",
        event: "   ",
      }),
    ).toThrow(/non-empty event/);
  });

  it("manages RB-YYYYMMDD-SEQ briefs, RBAC, atomic locks, checkpoints, and compaction", () => {
    expect(checkSessionPermission("explorer", "writeWorktree")).toBe(false);
    expect(checkSessionPermission("implementer", "writeWorktree")).toBe(true);
    expect(checkSessionPermission("implementer", "writeSharedMemory")).toBe(
      false,
    );
    expect(checkSessionPermission("curator", "writeSharedMemory")).toBe(true);
    expect(checkSessionPermission("unknown", "readWorkspace")).toBe(false);
    expect(checkSessionPermission("toString", "readWorkspace")).toBe(false);

    const now = new Date("2027-01-02T03:00:00Z");
    const first = writeRequestBrief({
      repoRoot: tmpRoot,
      sessionId: "sess-brief",
      provider: 'antigravity"\ninjected',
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
    const briefContent = fs.readFileSync(first.filePath, "utf8");
    expect(briefContent).toContain(
      "## 3. Clarification Q&A & Confirmed Features",
    );
    expect(briefContent).toContain('provider: "antigravity\\" injected"');

    expect(() =>
      writeRequestBrief({
        repoRoot: tmpRoot,
        sessionId: "sess-brief",
        riskTier: "Tier 9",
        goal: "bad tier",
      }),
    ).toThrow(/Unsupported riskTier/);
    expect(() =>
      writeRequestBrief({
        repoRoot: tmpRoot,
        sessionId: "sess-brief",
        status: "bogus",
        goal: "bad status",
      }),
    ).toThrow(/Unsupported brief status/);
    expect(() =>
      writeRequestBrief({
        repoRoot: tmpRoot,
        sessionId: "sess-brief",
        goal: "  ",
      }),
    ).toThrow(/non-empty goal/);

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
    // Stale lock evicted atomically after TTL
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
    expect(
      releaseSessionLock({
        repoRoot: tmpRoot,
        resource: "worktree-main",
        sessionId: "s2",
      }),
    ).toBe(false);

    // Corrupt lock past TTL is evicted rather than deadlocking
    fs.writeFileSync(recovered.lockFile, "{corrupt-json", "utf8");
    const oldTime = new Date(t0 - 120_000);
    fs.utimesSync(recovered.lockFile, oldTime, oldTime);
    expect(
      acquireSessionLock({
        repoRoot: tmpRoot,
        resource: "worktree-main",
        sessionId: "s3",
        ttlSec: 60,
        nowMs: t0,
      }).acquired,
    ).toBe(true);

    // Envelope metadata in checkpoints cannot be overwritten by caller payload
    saveSessionCheckpoint({
      repoRoot: tmpRoot,
      sessionId: "sess-brief",
      checkpoint: { step: 4, head: "abc123", session_id: "spoofed" },
    });
    expect(
      loadSessionCheckpoint({ repoRoot: tmpRoot, sessionId: "sess-brief" }),
    ).toMatchObject({ step: 4, head: "abc123", session_id: "sess-brief" });
    expect(
      loadSessionCheckpoint({ repoRoot: tmpRoot, sessionId: "missing" }),
    ).toBeNull();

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

  it("escalates routing tiers after 2 identical failure fingerprints across Windows/POSIX paths", () => {
    const fp1 = failureFingerprint(
      "Error at D:/repo/a/b.ts:12:4 2027-01-02T01:00:00Z",
    );
    const fpPosix = failureFingerprint(
      "Error at /repo/a/b.ts:99:1 2027-01-02T02:00:00Z",
    );
    expect(fp1).toBe(fpPosix);

    const first = evaluateLoopEscalation({
      currentTier: "tier_b_native_implementer",
      previousFingerprints: [],
      errorOutput: "Error at D:/repo/a/b.ts:12:4 2027-01-02T01:00:00Z",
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
    expect(() =>
      evaluateLoopEscalation({
        currentTier: "tier_unknown",
        errorOutput: "err",
      }),
    ).toThrow(/Unknown routing tier/);
    expect(() =>
      evaluateLoopEscalation({
        currentTier: "tier_b_native_implementer",
        errorOutput: "err",
        threshold: 0,
      }),
    ).toThrow(/positive integer/);
  });

  it("bounds Stop self-healing retries, rejects traversal IDs, resets state on halt, and cleans .workspace-tmp", () => {
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-reentry",
        stopHookActive: true,
        changedFiles: ["src/a.ts"],
      }),
    ).toMatchObject({ action: "allow", code: "STOP_REENTRY_GUARD" });

    expect(() =>
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "..",
        changedFiles: ["src/a.ts"],
      }),
    ).toThrow(/Invalid sessionId/);

    // Empty changedFiles cleans tmp and returns allow
    const emptyScratch = path.join(tmpRoot, ".workspace-tmp", "s-empty");
    fs.mkdirSync(emptyScratch, { recursive: true });
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-empty",
        changedFiles: [],
      }),
    ).toMatchObject({ action: "allow", code: "STOP_NO_CHANGED_FILES" });
    expect(fs.existsSync(path.join(tmpRoot, ".workspace-tmp"))).toBe(false);

    // Clean pass removes .workspace-tmp and clamps negative timeoutMs safely
    const scratchDir = path.join(tmpRoot, ".workspace-tmp", "s-clean");
    fs.mkdirSync(scratchDir, { recursive: true });
    fs.writeFileSync(path.join(scratchDir, "x.tmp"), "1");
    let observedTimeout = 0;
    expect(
      evaluateStopSelfHeal({
        workspaceRoot: tmpRoot,
        sessionId: "s-clean",
        timeoutMs: -500,
        changedFiles: ["src/a.ts"],
        runFastCheck: (_root, timeout) => {
          observedTimeout = timeout;
          return { ok: true, output: "PASS", timedOut: false };
        },
      }),
    ).toMatchObject({ action: "allow", code: "STOP_VERIFIED_PASS" });
    expect(observedTimeout).toBe(15_000);
    expect(fs.existsSync(path.join(tmpRoot, ".workspace-tmp"))).toBe(false);

    // Same failure hash halts on attempt 2 and clears state for next turn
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
    expect(
      fs.existsSync(
        path.join(
          tmpRoot,
          ".workspace-sessions",
          "s-same",
          "stop-self-heal.json",
        ),
      ),
    ).toBe(false);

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

  it("detects diff anti-tamper signals, handles deleted files, validates git refs, and allowlists dev merges only", () => {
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

    // Deleted file (+++ /dev/null) must NOT attribute removals to the preceding test file
    const deletedAfterTest = auditDiffAntiTamper(
      [
        "+++ b/tests/unit/keep.unit.test.ts",
        "+expect(ok).toBe(true);",
        "--- a/tests/unit/removed.unit.test.ts",
        "+++ /dev/null",
        "-expect(old).toBe(1);",
      ].join("\n"),
    );
    expect(deletedAfterTest.passed).toBe(true);

    // Strict allowlist: main, refs/heads/main, MAIN, publication/*, release/*, "" all require approval
    for (const [targetBranch, headBranch] of [
      ["main", "dev"],
      ["refs/heads/main", "dev"],
      ["MAIN", "dev"],
      ["dev", "publication/post-1"],
      ["dev", "refs/heads/publication/post-1"],
      ["release/v2", "feat/x"],
      ["", "feat/x"],
    ]) {
      expect(
        evaluateGuardedAutonomousMerge({
          targetBranch,
          headBranch,
          verifyFastPassed: true,
          evaluatorVerdict: "PASS",
          ciChecksPassed: true,
          mergeConflictCount: 0,
        }),
      ).toMatchObject({
        allowed: false,
        decision: "require-operator-approval",
      });
    }

    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "refs/heads/dev",
        verifyFastPassed: true,
        evaluatorVerdict: "PASS",
        ciChecksPassed: true,
        mergeConflictCount: 0,
        baseSynced: true,
        antiTamperFindings: [],
      }),
    ).toMatchObject({ allowed: true, decision: "auto-allow-dev-merge" });

    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "dev",
        verifyFastPassed: false,
        evaluatorVerdict: "FAIL",
        ciChecksPassed: false,
        mergeConflictCount: 1,
        antiTamperFindings: tampered.findings,
      }).reasons.length,
    ).toBeGreaterThanOrEqual(4);

    // Non-array antiTamperFindings fails closed
    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "dev",
        verifyFastPassed: true,
        evaluatorVerdict: "PASS",
        ciChecksPassed: true,
        mergeConflictCount: 0,
        antiTamperFindings: {} as never,
      }).allowed,
    ).toBe(false);

    expect(validateBaseRef("dev")).toBe("dev");
    expect(() => validateBaseRef("--output=pwn")).toThrow(/Invalid git base/);
    expect(() => validateBaseRef("dev..main")).toThrow(/Invalid git base/);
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

    // Missing, invalid YAML, array root, and malformed fields all fail cleanly
    expect(validateWorkspaceProfile({ repoRoot: tmpRoot }).ok).toBe(false);
    fs.writeFileSync(path.join(tmpRoot, "workspace-profile.yaml"), ": bad: [");
    expect(validateWorkspaceProfile({ repoRoot: tmpRoot }).ok).toBe(false);
    fs.writeFileSync(path.join(tmpRoot, "workspace-profile.yaml"), "- list\n");
    expect(validateWorkspaceProfile({ repoRoot: tmpRoot }).ok).toBe(false);
    fs.writeFileSync(
      path.join(tmpRoot, "workspace-profile.yaml"),
      [
        'schema_version: "1.0.0"',
        "repository: { role_purpose: wrong }",
        "agent_layout_constraints: { allowed_directories: not-array, allowed_instruction_files: [] }",
        "three_folder_runtime: { temporary_root: .workspace }",
        "periodic_request_codification: { cadence: monthly, min_recurrence_threshold: 1, stale_rule_prune_days: 0 }",
        "budgets: { max_parallel_agents: 99, stop_self_heal_max_retries: 9, max_steps: 0 }",
        "autonomy_policy: {}",
        "security_updates: { security_min_severities: [low], security_automerge: true }",
      ].join("\n"),
    );
    const badProfile = validateWorkspaceProfile({ repoRoot: tmpRoot });
    expect(badProfile.ok).toBe(false);
    expect(badProfile.findings.length).toBeGreaterThanOrEqual(10);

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

    const allowlistFile = path.join(
      tmpRoot,
      ".agents",
      "config",
      "secret-scan-allowlist.json",
    );
    fs.mkdirSync(path.dirname(allowlistFile), { recursive: true });

    // Invalid JSON & non-object root fail closed with exit 2
    fs.writeFileSync(allowlistFile, "{bad json");
    expect(validateSecretAllowlist({ repoRoot: tmpRoot }).exitCode).toBe(2);
    fs.writeFileSync(allowlistFile, "[]");
    expect(validateSecretAllowlist({ repoRoot: tmpRoot }).exitCode).toBe(2);

    // Invalid calendar dates (2026-99-99, 2026-02-31), absolute/glob paths, unknown keys, expired entries -> exit 2
    fs.writeFileSync(
      allowlistFile,
      JSON.stringify({
        schema_version: "9.9.9",
        extra_root: true,
        entries: [
          "not-an-object",
          {
            rule_id: "gitleaks",
            path: "/etc/passwd",
            reason: "abs path",
            owner: "ops",
            expires_at: "2026-99-99",
            fingerprint: "",
            unknown_key: 1,
          },
          {
            rule_id: "gitleaks",
            path: "src/[a].ts",
            reason: "glob class",
            owner: "ops",
            expires_at: "2026-02-31",
          },
          {
            rule_id: "gitleaks",
            path: "docs/fixture.md",
            reason: "expired",
            owner: "ops",
            expires_at: "2025-01-01",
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
    expect(badAllowlist.findings.length).toBeGreaterThanOrEqual(8);

    // Valid non-expired exact relative path entry passes
    fs.writeFileSync(
      allowlistFile,
      JSON.stringify({
        schema_version: "1.0.0",
        entries: [
          {
            rule_id: "gitleaks-generic",
            path: "tests/fixtures/sample.txt",
            reason: "Deterministic synthetic test token",
            owner: "security-analyst",
            expires_at: "2027-06-30",
            fingerprint: "sha256:abc",
          },
        ],
      }),
    );
    expect(
      validateSecretAllowlist({
        repoRoot: tmpRoot,
        nowMs: Date.parse("2027-01-02T00:00:00Z"),
      }),
    ).toMatchObject({ ok: true, exitCode: 0, entriesCount: 1 });

    // Security scanner CLI fails closed with exit 2 when allowlist is missing
    fs.rmSync(allowlistFile);
    const scannerCode = await runSecurityScannersCli({
      argv: ["--mode", "full"],
      platform: "linux",
      arch: "x64",
      repoRoot: tmpRoot,
      log: () => {},
      error: () => {},
    });
    expect(scannerCode).toBe(2);
  });

  it("validates 8-field atomic tasks (bullet blocks and task.template.md tables) and fails closed on empty input", () => {
    // Empty input fails closed
    expect(validateAtomicTasksMarkdown("# Notes without tasks")).toMatchObject({
      ok: false,
      tasksChecked: 0,
      findings: [expect.objectContaining({ code: "ATOMIC_TASK_NONE_FOUND" })],
    });

    const validBullets = [
      "## Task T-01: Add budget module",
      "- **Status:** `ready`",
      "- **Risk Tier:** `Tier 1`",
      "- **Depends On:** `[]`",
      "- **Design Ref:** `docs/03.specs/0001/design.md#budgets`",
      '- **Context Inputs:** `["scripts/lib/runtime/harness-budget.mjs"]`',
      '- **Allowed Touch Paths:** `["scripts/lib/runtime/harness-budget.mjs"]`',
      "- **Deterministic Verify Command:** `npm run verify:fast`",
      "- **Done Criteria:**",
      "  1. Unit tests pass",
    ].join("\n");
    expect(validateAtomicTasksMarkdown(validBullets)).toMatchObject({
      ok: true,
      tasksChecked: 1,
      findings: [],
    });

    // Instantiated task.template.md Markdown table format
    const validTable = [
      "---",
      'artifact_id: "SPEC-0001-TSK-0001"',
      "---",
      "| Field | Value |",
      "| :--- | :--- |",
      "| Status | `ready` |",
      "| Risk Tier | `Tier 1` |",
      "| Depends On | `[]` |",
      "| Design Ref | `docs/03.specs/0001/design.md#a` |",
      '| Context Inputs | `["AGENTS.md"]` |',
      '| Allowed Touch Paths | `["src/a.ts"]` |',
      "| Deterministic Verify Command | `npm run verify:fast` |",
      "| Done Criteria | `All checks pass` |",
    ].join("\n");
    expect(validateAtomicTasksMarkdown(validTable)).toMatchObject({
      ok: true,
      tasksChecked: 1,
      findings: [],
    });

    const broken = [
      "## Task T-01: Cycle A",
      "- **Status:** `unknown`",
      "- **Risk Tier:** `Tier 9`",
      '- **Depends On:** `["T-02", "T-01", "T-99"]`',
      "- **Design Ref:** `docs/03.specs/0001/design.md#a`",
      '- **Context Inputs:** `["AGENTS.md"]`',
      '- **Allowed Touch Paths:** `["."]`',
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
        "ATOMIC_TASK_SELF_DEPENDENCY",
        "ATOMIC_TASK_UNKNOWN_DEPENDENCY",
        "ATOMIC_TASK_UNBOUNDED_TOUCH_PATH",
        "ATOMIC_TASK_DEPENDENCY_CYCLE",
      ]),
    );
  });

  it("passes all 18 deterministic Golden Eval scenarios and preserves answered-question deduplication under unlimited policy", () => {
    const evals = runGoldenEvals({ repoRoot: process.cwd() });
    expect(evals.ok).toBe(true);
    expect(evals.total).toBeGreaterThanOrEqual(15);
    expect(evals.passed).toBe(evals.total);

    // Isolated synthetic checkout inside tmpRoot so tests never mutate live .workspace-memory
    fs.mkdirSync(path.join(tmpRoot, ".git"), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, ".workspace-memory"), { recursive: true });
    const workspaceId = "00000000-0000-4000-8000-000000000001";
    fs.writeFileSync(
      path.join(tmpRoot, ".workspace-memory", "identity.json"),
      JSON.stringify({
        workspace_id: workspaceId,
        generation: 1,
        contract_version: "2.0.0",
        state: "active",
        started_at: "2027-01-02T00:00:00Z",
      }),
    );
    fs.mkdirSync(path.join(tmpRoot, ".agents", "governance"), {
      recursive: true,
    });
    fs.copyFileSync(
      path.join(
        process.cwd(),
        ".agents",
        "governance",
        "interaction-policy.json",
      ),
      path.join(tmpRoot, ".agents", "governance", "interaction-policy.json"),
    );

    const sessionId = "sess-unlimited-dedup";
    const spool = spoolRoot(tmpRoot);
    const intake = {
      request_ref: "req-phase2b-1",
      request_revision: "rev-1",
      workspace_id: workspaceId,
    };
    recordCurrentRequest({ spool, provider: "claude", sessionId, intake });
    admitBrief({
      spool,
      brief: {
        ...intake,
        task_id: "SPEC-9999-TSK-0001",
        material_inputs: {},
      },
      mutationPaths: [],
    });

    const questions = Array.from({ length: 8 }, (_, idx) => ({
      question: `Clarification ${idx}?`,
    }));
    const envelope = normalizeHookInput({
      provider: "claude",
      event: "PreToolUse",
      capability: "pre-edit-authority",
      payload: {
        session_id: sessionId,
        tool_name: "AskUserQuestion",
        tool_use_id: "call-1",
        tool_input: { questions },
      },
    });
    const decision = evaluateHookPolicy({
      capability: "pre-edit-authority",
      envelope,
      workspaceRoot: tmpRoot,
      allowSyntheticWorkspace: true,
    });
    expect(decision.outcome).toBe("allow");
    expect(decision.code).toBe("QUESTION_BUDGET");
    expect(decision.message).toContain("unlimited per request");

    // Settling an answer keeps QUESTION_ALREADY_ANSWERED deduplication active even with unlimited budget
    expect(
      settleQuestions({
        spool,
        provider: "claude",
        sessionId,
        ids: [questionId("call-1", 0)],
        status: "answered",
      }),
    ).toBe(1);
    const repeatEnvelope = normalizeHookInput({
      provider: "claude",
      event: "PreToolUse",
      capability: "pre-edit-authority",
      payload: {
        session_id: sessionId,
        tool_name: "AskUserQuestion",
        tool_use_id: "call-2",
        tool_input: { questions: [{ question: "Clarification 0?" }] },
      },
    });
    const repeatDecision = evaluateHookPolicy({
      capability: "pre-edit-authority",
      envelope: repeatEnvelope,
      workspaceRoot: tmpRoot,
      allowSyntheticWorkspace: true,
    });
    expect(repeatDecision.outcome).toBe("deny");
    expect(repeatDecision.code).toBe("QUESTION_ALREADY_ANSWERED");
  });
});
