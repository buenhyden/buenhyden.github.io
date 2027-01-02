import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  auditSourceAstAntiTamper,
  evaluateGuardedAutonomousMerge,
  formatMergeTrailers,
  validateEvaluatorOutput,
} from "../../scripts/ops/check-independent-evaluator.mjs";
import {
  buildSecretBlindEnv,
  detectOsSandbox,
  runInSandbox,
  validateSandboxCommand,
} from "../../scripts/ops/sandbox-runner.mjs";
import {
  assertSafeGitRef,
  bootstrapWorktree,
  deriveIsolatedDevPort,
  inspectWorktreeBinding,
} from "../../scripts/ops/worktree-bootstrap.mjs";
import { saveSessionCheckpoint } from "../../scripts/lib/runtime/request-brief-store.mjs";
import {
  acquireMergeQueueLock,
  isProcessAlive,
  recoverWorkspaceRuntime,
  releaseMergeQueueLock,
} from "../../scripts/lib/runtime/session-recovery.mjs";
import { assertSafeRuntimeId } from "../../scripts/lib/runtime/workspace-layout.mjs";
import { validateRootLayout } from "../../scripts/validation/validate-root-layout.mjs";
import { runSandboxSelfTest } from "../../scripts/validation/validate-sandbox.mjs";

let tmpRoot = "";

describe("2027.01.23 Delta — 4-layer sandbox, AST anti-tamper, crash recovery, and root layout", () => {
  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "delta-20270123-"));
  });
  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it("runs the 4-layer AI Agent sandbox self-test cleanly against the repository", () => {
    const result = runSandboxSelfTest({ repoRoot: process.cwd() });
    expect(result.ok).toBe(true);
    expect(result.passed).toBe(result.total);
    expect(result.total).toBeGreaterThanOrEqual(14);
  });

  it("enforces Secret-Blind env scrubbing (isolating HOME/USERPROFILE), traversal, secret args, and shell network indirection", () => {
    const isolatedTmp = path.join(tmpRoot, "tmp");
    const scrubbed = buildSecretBlindEnv(
      {
        PATH: "/usr/bin",
        HOME: "/home/real-user",
        USERPROFILE: "C:\\Users\\real-user",
        OPENAI_API_KEY: "secret-1",
        ANTHROPIC_API_KEY: "secret-2",
        GITHUB_TOKEN: "secret-3",
        CUSTOM_SAFE: "allowed-val",
      },
      {
        tmpDir: isolatedTmp,
        extraAllowedKeys: ["CUSTOM_SAFE", "OPENAI_API_KEY", "HOME"],
      },
    );
    expect(scrubbed.PATH).toBe("/usr/bin");
    expect(scrubbed.CUSTOM_SAFE).toBe("allowed-val");
    expect(scrubbed.SANDBOX_SECRET_BLIND).toBe("1");
    expect(scrubbed.HOME).toBe(isolatedTmp);
    expect(scrubbed.USERPROFILE).toBe(isolatedTmp);
    expect(scrubbed.OPENAI_API_KEY).toBeUndefined();
    expect(scrubbed.ANTHROPIC_API_KEY).toBeUndefined();
    expect(scrubbed.GITHUB_TOKEN).toBeUndefined();

    expect(detectOsSandbox({ platform: "win32" })).toMatchObject({
      backend: "windows-env-and-policy-scoped",
      osIsolated: false,
      policyScoped: true,
    });
    expect(
      validateSandboxCommand({
        command: "",
        workspaceRoot: tmpRoot,
      }),
    ).toMatchObject({ ok: false, code: "SANDBOX_COMMAND_EMPTY" });
    expect(
      validateSandboxCommand({
        command: "node",
        args: ["-v"],
        workspaceRoot: tmpRoot,
        cwd: path.dirname(tmpRoot),
      }),
    ).toMatchObject({ ok: false, code: "SANDBOX_CWD_ESCAPE" });
    expect(
      validateSandboxCommand({
        command: "curl",
        args: ["https://example.invalid"],
        workspaceRoot: tmpRoot,
        allowNetwork: false,
      }),
    ).toMatchObject({ ok: false, code: "SANDBOX_NETWORK_EGRESS_DENIED" });
    // Shell/launcher indirection for network egress must also be blocked
    for (const [cmd, args] of [
      ["sh", ["-c", "curl https://example.invalid"]],
      ["bash", ["-c", "wget https://example.invalid"]],
      ["cmd", ["/c", "curl https://example.invalid"]],
      ["pwsh", ["-c", "iwr https://example.invalid"]],
      ["env", ["curl", "https://example.invalid"]],
    ] as const) {
      expect(
        validateSandboxCommand({
          command: cmd,
          args: [...args],
          workspaceRoot: tmpRoot,
          allowNetwork: false,
        }),
      ).toMatchObject({ ok: false, code: "SANDBOX_NETWORK_EGRESS_DENIED" });
    }
    // Traversal and secret/flag-prefixed/multi-dot/credential args must be blocked
    expect(
      validateSandboxCommand({
        command: "node",
        args: ["../escape.js"],
        workspaceRoot: tmpRoot,
      }),
    ).toMatchObject({ ok: false, code: "SANDBOX_PATH_ESCAPE" });
    for (const badArg of [
      "secrets/prod.key",
      "--env-file=.env",
      "--env-file=.env.local.bak",
      "--config=.git/config",
      ".npmrc",
      "cert.pem",
      'fs.readFileSync(".env")',
    ]) {
      expect(
        validateSandboxCommand({
          command: "node",
          args: [badArg],
          workspaceRoot: tmpRoot,
        }),
      ).toMatchObject({ ok: false, code: "SANDBOX_SECRET_PATH_DENIED" });
    }
    expect(
      validateSandboxCommand({
        command: "node",
        args: ["a\0b"],
        workspaceRoot: tmpRoot,
      }),
    ).toMatchObject({ ok: false, code: "SANDBOX_NULL_BYTE" });

    const deniedRun = runInSandbox({
      command: "wget",
      args: ["https://example.invalid"],
      workspaceRoot: tmpRoot,
      cwd: tmpRoot,
      sessionId: "deny-net",
    });
    expect(deniedRun).toMatchObject({
      ok: false,
      exitCode: 2,
      code: "SANDBOX_NETWORK_EGRESS_DENIED",
    });
  });

  it("detects AST-level reward hacking including computed keys, chained modifiers, literal tautologies, 3-arg/noop tests, and parse errors", () => {
    const cleanSource = `
      import { expect, it } from "vitest";
      it("verifies actual sum", () => {
        const sum = 2 + 2;
        expect(sum).toBe(4);
      });
    `;
    expect(
      auditSourceAstAntiTamper(cleanSource, "tests/unit/clean.unit.test.ts")
        .passed,
    ).toBe(true);

    // Syntax error fails closed (no errorRecovery bypass)
    const brokenSyntax = auditSourceAstAntiTamper(
      "export function broken( {",
      "tests/unit/broken.unit.test.ts",
    );
    expect(brokenSyntax.passed).toBe(false);
    expect(brokenSyntax.findings[0].code).toBe("AST_PARSE_ERROR");

    const badTest = [
      `// ${"@"}ts-ignore`,
      `it.${"skip"}("skipped case", () => { expect(1).toBe(1); });`,
      `it["${"only"}"]("computed only", () => { expect("a").toEqual("a"); });`,
      `it.concurrent.${"skip"}("chained skip", () => { expect(true).toBeTruthy(); });`,
      `it("empty 2-arg", () => {});`,
      `it("empty 3-arg", { timeout: 5000 }, () => {});`,
      `it("noop expr", () => undefined);`,
    ].join("\n");
    const astAudit = auditSourceAstAntiTamper(
      badTest,
      "tests/unit/bad.unit.test.ts",
    );
    expect(astAudit.passed).toBe(false);
    const codes = astAudit.findings.map((f) => f.code);
    expect(codes).toEqual(
      expect.arrayContaining([
        "AST_LINT_SUPPRESSION",
        "AST_TEST_SKIP_OR_ONLY",
        "AST_TAUTOLOGICAL_ASSERTION",
        "AST_EMPTY_TEST_BODY",
      ]),
    );
    expect(codes.filter((c) => c === "AST_TEST_SKIP_OR_ONLY").length).toBe(3);
    expect(codes.filter((c) => c === "AST_TAUTOLOGICAL_ASSERTION").length).toBe(
      3,
    );
    expect(codes.filter((c) => c === "AST_EMPTY_TEST_BODY").length).toBe(3);

    expect(
      validateEvaluatorOutput({
        VERDICT: "PASS",
        VIOLATIONS: [],
        ACTIONABLE_FIXES: [],
      }).ok,
    ).toBe(true);
    expect(
      validateEvaluatorOutput({
        VERDICT: "FAIL",
        VIOLATIONS: ["Missing negative assertion"],
        ACTIONABLE_FIXES: ["Add negative path test"],
      }).ok,
    ).toBe(true);
    expect(
      validateEvaluatorOutput({
        VERDICT: "PASS",
        VIOLATIONS: ["Contradictory violation"],
        ACTIONABLE_FIXES: [],
      }).ok,
    ).toBe(false);
    expect(
      validateEvaluatorOutput({
        VERDICT: "FAIL",
        VIOLATIONS: [],
        ACTIONABLE_FIXES: [],
      }).ok,
    ).toBe(false);
    expect(validateEvaluatorOutput(null).ok).toBe(false);
  });

  it("enforces fail-closed rebase sync, merge-queue.lock serialization, and newline-safe squash trailers", () => {
    // Omitted baseSynced fails closed
    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "dev",
        verifyFastPassed: true,
        evaluatorVerdict: "PASS",
        ciChecksPassed: true,
        mergeConflictCount: 0,
      }),
    ).toMatchObject({ allowed: false, decision: "blocked" });

    expect(
      evaluateGuardedAutonomousMerge({
        targetBranch: "dev",
        verifyFastPassed: true,
        evaluatorVerdict: "PASS",
        ciChecksPassed: true,
        mergeConflictCount: 0,
        baseSynced: true,
      }),
    ).toMatchObject({ allowed: true, decision: "auto-allow-dev-merge" });

    const trailers = formatMergeTrailers({
      briefId: "RB-20270103-001",
      specRef: "AUD-0001-m0009",
      evaluatorVerdict: "PASS",
    });
    expect(trailers).toBe(
      "Brief-ID: RB-20270103-001\nSpec-Ref: AUD-0001-m0009\nEvaluator-Verdict: PASS",
    );
    expect(() =>
      formatMergeTrailers({
        briefId: "INVALID",
        specRef: "SPEC-1",
      }),
    ).toThrow(/Invalid Brief-ID/);
    expect(() =>
      formatMergeTrailers({
        briefId: "RB-20270103-001",
        specRef: "SPEC-1\nSigned-off-by: spoofed",
      }),
    ).toThrow(/single-line/);

    const t0 = Date.parse("2027-01-03T00:00:00Z");
    const acquired = acquireMergeQueueLock({
      repoRoot: tmpRoot,
      sessionId: "merge-s1",
      nowMs: t0,
    });
    expect(acquired.acquired).toBe(true);
    expect(
      acquireMergeQueueLock({
        repoRoot: tmpRoot,
        sessionId: "merge-s2",
        nowMs: t0 + 1000,
      }).acquired,
    ).toBe(false);
    expect(
      releaseMergeQueueLock({ repoRoot: tmpRoot, sessionId: "merge-s1" }),
    ).toBe(true);
  });

  it("recovers real acquireMergeQueueLock (*.lock) and saveSessionCheckpoint (checkpoint.json) states cleanly", () => {
    expect(isProcessAlive(process.pid)).toBe(true);
    expect(isProcessAlive(-1)).toBe(false);

    const t0 = Date.parse("2027-01-03T00:00:00Z");
    // Real lock via acquireMergeQueueLock (`merge-queue.lock` with heartbeat_at + ttl_sec)
    const liveLock = acquireMergeQueueLock({
      repoRoot: tmpRoot,
      sessionId: "sess-live",
      ttlSec: 300,
      nowMs: t0,
    });
    expect(liveLock.acquired).toBe(true);
    expect(path.basename(liveLock.lockFile)).toBe("merge-queue.lock");

    // Second lock simulating a dead PID in real `.lock` format
    const deadLockPath = path.join(
      tmpRoot,
      ".workspace-sessions",
      "locks",
      "dead-worktree.lock",
    );
    fs.writeFileSync(
      deadLockPath,
      JSON.stringify({
        resource: "dead-worktree",
        session_id: "sess-dead",
        pid: 999999,
        heartbeat_at: new Date(t0).toISOString(),
        ttl_sec: 300,
      }),
    );

    // Real checkpoint via saveSessionCheckpoint + corrupt checkpoint.json
    saveSessionCheckpoint({
      repoRoot: tmpRoot,
      sessionId: "sess-live",
      checkpoint: { step: 2 },
    });
    const corruptSessionDir = path.join(
      tmpRoot,
      ".workspace-sessions",
      "sess-corrupt",
    );
    fs.mkdirSync(corruptSessionDir, { recursive: true });
    fs.writeFileSync(
      path.join(corruptSessionDir, "checkpoint.json"),
      "{broken-checkpoint",
    );

    // Active vs orphan .workspace-tmp
    fs.mkdirSync(path.join(tmpRoot, ".workspace-tmp", "sess-live"), {
      recursive: true,
    });
    fs.mkdirSync(path.join(tmpRoot, ".workspace-tmp", "sess-orphan"), {
      recursive: true,
    });

    const recovered = recoverWorkspaceRuntime({
      repoRoot: tmpRoot,
      nowMs: t0 + 5_000,
      pidAlive: (pid) => pid === process.pid,
    });
    expect(recovered.reclaimedLocks).toHaveLength(1);
    expect(recovered.reclaimedLocks[0].reason).toBe("dead-pid");
    expect(recovered.quarantinedFiles).toHaveLength(1);
    expect(recovered.reclaimedTmpSessions).toEqual(["sess-orphan"]);
    expect(recovered.activeSessionIds).toEqual(["sess-live"]);
    // Live session's .workspace-tmp MUST be preserved because its `.lock` is active!
    expect(
      fs.existsSync(path.join(tmpRoot, ".workspace-tmp", "sess-live")),
    ).toBe(true);
    expect(
      fs.existsSync(path.join(tmpRoot, ".workspace-tmp", "sess-orphan")),
    ).toBe(false);
  });

  it("rejects option-injection git refs and leading-hyphen runtime IDs, derives ports, and validates root layout", () => {
    expect(() => assertSafeRuntimeId("worktreeId", "--dry-run")).toThrow(
      /Invalid worktreeId/,
    );
    expect(() => assertSafeGitRef("branchName", "--track")).toThrow(
      /Invalid branchName/,
    );
    expect(() => assertSafeGitRef("baseRef", "dev..main")).toThrow(
      /Invalid baseRef/,
    );
    expect(() =>
      bootstrapWorktree({
        repoRoot: process.cwd(),
        worktreeId: "valid-wt",
        baseRef: "--detach",
        dryRun: true,
      }),
    ).toThrow(/Invalid baseRef/);

    const portA = deriveIsolatedDevPort("delta-20270123");
    const portB = deriveIsolatedDevPort("delta-20270123");
    expect(portA).toBe(portB);
    expect(portA).toBeGreaterThanOrEqual(3100);
    expect(portA).toBeLessThan(3900);

    const binding = inspectWorktreeBinding(process.cwd());
    expect(binding.sharesPrimaryRoot).toBe(true);

    const layout = validateRootLayout({ repoRoot: process.cwd() });
    expect(layout.ok).toBe(true);
    expect(layout.findings).toEqual([]);
  });
});
