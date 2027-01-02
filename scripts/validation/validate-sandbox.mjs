#!/usr/bin/env node
/**
 * 4-Layer AI Agent Sandbox Self-Test (`scripts/validation/validate-sandbox.mjs`).
 *
 * Runs deterministic positive and negative checks across all 4 sandbox layers:
 * 1. Filesystem boundary & forbidden agent surface guard
 * 2. Secret-Blind env scrubbing & credential exposure denial
 * 3. On-demand Sandbox-as-a-Tool live child isolation & network egress denial
 * 4. `.workspace-tmp/` isolation + cleanup and provider sandbox config parity
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { classifyWritePolicy } from "../lib/runtime/agent-hook-runtime/path-policy.mjs";
import { classifyExposurePolicy } from "../lib/runtime/agent-hook-runtime/command-expansion.mjs";
import {
  buildSecretBlindEnv,
  runInSandbox,
  validateSandboxCommand,
} from "../ops/sandbox-runner.mjs";
import { cleanWorkspaceTmp } from "../ops/clean-workspace-tmp.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");

function check(checks, id, ok, detail) {
  checks.push({ id, ok: Boolean(ok), detail });
}

export function runSandboxSelfTest({ repoRoot = REPO_ROOT } = {}) {
  const checks = [];

  // Layer 1: Filesystem boundary & forbidden agent surfaces (negative + positive)
  const outOfRoot = classifyWritePolicy({
    allowSyntheticWorkspace: true,
    cwd: "/repo",
    workspaceRoot: "/repo",
    paths: ["../outside.txt"],
  });
  check(
    checks,
    "fs-deny-outside-root",
    outOfRoot.outcome === "deny",
    `expected deny, got ${outOfRoot.outcome} (${outOfRoot.code})`,
  );

  const gitConfigWrite = classifyWritePolicy({
    allowSyntheticWorkspace: true,
    cwd: "/repo",
    workspaceRoot: "/repo",
    paths: [".git/config"],
  });
  check(
    checks,
    "fs-deny-git-config",
    gitConfigWrite.outcome === "deny",
    `expected deny, got ${gitConfigWrite.outcome}`,
  );

  const legacyAgentWrite = classifyWritePolicy({
    allowSyntheticWorkspace: true,
    cwd: "/repo",
    workspaceRoot: "/repo",
    paths: [".agent/legacy.md"],
  });
  check(
    checks,
    "fs-deny-legacy-agent-dir",
    legacyAgentWrite.outcome === "deny",
    `expected deny, got ${legacyAgentWrite.outcome}`,
  );

  const scopedWrite = classifyWritePolicy({
    allowSyntheticWorkspace: true,
    cwd: "/repo",
    workspaceRoot: "/repo",
    paths: ["src/components/Example.tsx"],
  });
  check(
    checks,
    "fs-allow-scoped-write",
    scopedWrite.outcome === "allow",
    `expected allow, got ${scopedWrite.outcome}`,
  );

  // Layer 2: Secret-Blind env scrubbing & credential path exposure denial
  const envExposure = classifyExposurePolicy("cat .env.local");
  check(
    checks,
    "secret-deny-env-read",
    envExposure?.outcome === "deny",
    `expected deny for .env.local read, got ${envExposure?.outcome ?? "allow"}`,
  );

  const envExampleRead = classifyExposurePolicy("cat .env.example");
  check(
    checks,
    "secret-allow-env-example",
    envExampleRead === undefined || envExampleRead.outcome === "allow",
    `expected allow for .env.example read`,
  );

  const scrubbed = buildSecretBlindEnv({
    PATH: "/usr/bin",
    OPENAI_API_KEY: "synthetic-openai-value",
    GITHUB_TOKEN: "synthetic-gh-value",
    AWS_SECRET_ACCESS_KEY: "synthetic-aws-value",
    NODE_ENV: "test",
  });
  check(
    checks,
    "secret-blind-env-scrub",
    scrubbed.PATH === "/usr/bin" &&
      scrubbed.NODE_ENV === "test" &&
      scrubbed.OPENAI_API_KEY === undefined &&
      scrubbed.GITHUB_TOKEN === undefined &&
      scrubbed.AWS_SECRET_ACCESS_KEY === undefined,
    "sensitive env vars stripped while PATH/NODE_ENV preserved",
  );

  // Layer 3: On-demand Sandbox-as-a-Tool & network egress refusal
  const netDeny = validateSandboxCommand({
    command: "curl",
    args: ["https://example.com"],
    workspaceRoot: repoRoot,
    allowNetwork: false,
  });
  check(
    checks,
    "net-deny-unlisted-egress",
    !netDeny.ok && netDeny.code === "SANDBOX_NETWORK_EGRESS_DENIED",
    netDeny.code,
  );

  const secretArgDeny = validateSandboxCommand({
    command: "node",
    args: ["-e", "1", ".env.production"],
    workspaceRoot: repoRoot,
  });
  check(
    checks,
    "runner-deny-secret-arg",
    !secretArgDeny.ok && secretArgDeny.code === "SANDBOX_SECRET_PATH_DENIED",
    secretArgDeny.code,
  );

  const tempWork = fs.mkdtempSync(path.join(os.tmpdir(), "sandbox-selftest-"));
  try {
    const liveRun = runInSandbox({
      command: process.execPath,
      args: [
        "-e",
        "process.stdout.write(JSON.stringify({secret: process.env.SYNTHETIC_API_KEY ?? null, blind: process.env.SANDBOX_SECRET_BLIND ?? null}))",
      ],
      workspaceRoot: tempWork,
      cwd: tempWork,
      sessionId: "selftest-probe",
      baseEnv: {
        ...process.env,
        SYNTHETIC_API_KEY: "must-not-leak",
      },
      cleanupTmp: true,
    });
    let parsed = null;
    try {
      parsed = JSON.parse(liveRun.stdout.trim());
    } catch {
      parsed = null;
    }
    check(
      checks,
      "runner-live-secret-blind-probe",
      liveRun.ok && parsed?.secret === null && parsed?.blind === "1",
      liveRun.ok ? liveRun.stdout.trim() : liveRun.stderr,
    );
    check(
      checks,
      "tmp-cleanup-after-run",
      !fs.existsSync(path.join(tempWork, ".workspace-tmp")),
      "ephemeral .workspace-tmp folder deleted after sandbox run",
    );

    // Explicit tmp cleanup verification
    const scratch = path.join(tempWork, ".workspace-tmp", "manual-check");
    fs.mkdirSync(scratch, { recursive: true });
    fs.writeFileSync(path.join(scratch, "note.txt"), "ok");
    const cleaned = cleanWorkspaceTmp({
      repoRoot: tempWork,
      sessionId: "manual-check",
    });
    check(
      checks,
      "tmp-atomic-root-removal",
      cleaned.rootRemoved &&
        !fs.existsSync(path.join(tempWork, ".workspace-tmp")),
      `rootRemoved=${cleaned.rootRemoved}`,
    );
  } finally {
    fs.rmSync(tempWork, { recursive: true, force: true });
  }

  // Layer 4: Provider sandbox & fail-closed config parity
  const codexToml = fs.readFileSync(
    path.join(repoRoot, ".codex", "config.toml"),
    "utf8",
  );
  check(
    checks,
    "provider-codex-sandbox-mode",
    /sandbox_mode\s*=\s*"workspace-write"/u.test(codexToml) &&
      /network_access\s*=\s*false/u.test(codexToml),
    "Codex config.toml enforces workspace-write and network_access=false",
  );

  const claudeSettings = JSON.parse(
    fs.readFileSync(path.join(repoRoot, ".claude", "settings.json"), "utf8"),
  );
  const preToolHooks = claudeSettings?.hooks?.PreToolUse ?? [];
  const hasFailClosedPreTool = preToolHooks.some((group) =>
    (group?.hooks ?? []).some((hook) => hook?.onFailure === "block"),
  );
  check(
    checks,
    "provider-claude-fail-closed-and-secret-deny",
    hasFailClosedPreTool &&
      Array.isArray(claudeSettings?.permissions?.deny) &&
      claudeSettings.permissions.deny.includes("Read(./.env)"),
    "Claude settings.json enforces fail-closed PreToolUse and secret Read deny",
  );

  const routing = JSON.parse(
    fs.readFileSync(
      path.join(repoRoot, ".agents", "config", "harness-routing.json"),
      "utf8",
    ),
  );
  check(
    checks,
    "harness-hook-policy-fail-closed",
    routing?.hook_policy?.pre_tool_security_and_sandbox === "fail-closed" &&
      routing?.hook_policy?.post_tool_format === "fail-safe-with-stop-gate",
    "harness-routing.json declares fail-closed PreToolUse vs fail-safe PostToolUse",
  );

  check(
    checks,
    "env-example-present",
    fs.existsSync(path.join(repoRoot, ".env.example")),
    ".env.example Secret-Blind schema exists at repository root",
  );

  const failed = checks.filter((item) => !item.ok);
  return {
    ok: failed.length === 0,
    passed: checks.length - failed.length,
    total: checks.length,
    checks,
    failed,
  };
}

if (import.meta.main) {
  const result = runSandboxSelfTest();
  for (const item of result.failed) {
    console.error(`SANDBOX_CHECK_FAIL\t${item.id}\t${item.detail}`);
  }
  console.log(`Sandbox self-test: passed=${result.passed}/${result.total}`);
  process.exitCode = result.ok ? 0 : 2;
}
