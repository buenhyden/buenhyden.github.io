#!/usr/bin/env node
/**
 * On-Demand AI Agent Sandbox Runner (`scripts/ops/sandbox-runner.mjs`).
 *
 * Implements the 4-layer Sandbox-as-a-Tool contract:
 * 1. Filesystem boundary containment (canonical realpath CWD, rejects traversal
 *    & out-of-root absolute paths, checks containment before any mkdir)
 * 2. Secret-Blind environment scrubbing (strict allowlist; strips tokens/keys
 *    and redirects HOME/USERPROFILE into sessionTmp to block ambient host creds)
 * 3. Network egress refusal by default (blocks direct & shell-wrapped fetchers
 *    and applies shared exposure policy)
 * 4. OS isolation backend (invokes `/usr/bin/bwrap` on Linux when present;
 *    honestly reports policy-scoped non-OS isolation otherwise)
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { cleanWorkspaceTmp } from "./clean-workspace-tmp.mjs";
import { classifyExposurePolicy } from "../lib/runtime/agent-hook-runtime/command-expansion.mjs";
import {
  assertContainedPath,
  assertSafeRuntimeId,
  resolveRuntimeRoot,
} from "../lib/runtime/workspace-layout.mjs";

const ALLOWED_ENV_KEYS = Object.freeze([
  "PATH",
  "Path",
  "PATHEXT",
  "SystemRoot",
  "SYSTEMROOT",
  "COMSPEC",
  "ComSpec",
  "WINDIR",
  "LANG",
  "LC_ALL",
  "TZ",
  "NODE_ENV",
  "NO_COLOR",
  "CI",
]);

const SENSITIVE_ENV_NAME =
  /(?:TOKEN|SECRET|PASSWORD|PASSWD|API_?KEY|PRIVATE_?KEY|CREDENTIAL|AUTH|COOKIE|AWS_|GCP_|AZURE_|OPENAI_|ANTHROPIC_|GEMINI_|GH_|GITHUB_|HOME|USERPROFILE)/iu;

const BLOCKED_NET_EXECUTABLES = new Set([
  "curl",
  "wget",
  "nc",
  "ncat",
  "netcat",
  "ssh",
  "scp",
  "sftp",
  "rsync",
  "telnet",
  "ftp",
  "iwr",
  "irm",
  "invoke-webrequest",
  "invoke-restmethod",
]);

const SHELL_OR_LAUNCHER_EXECUTABLES = new Set([
  "sh",
  "bash",
  "dash",
  "zsh",
  "ksh",
  "fish",
  "cmd",
  "pwsh",
  "powershell",
  "env",
  "xargs",
  "sudo",
  "doas",
]);

const BLOCKED_NET_TOKEN_RE =
  /(?:^|[\s"'`;|&(=/\\])(?:curl|wget|nc|ncat|netcat|ssh|scp|sftp|rsync|telnet|ftp|iwr|irm|invoke-webrequest|invoke-restmethod)(?:\.exe)?(?:$|[\s"'`;|&)])/iu;

const SECRET_ARG_PATTERN =
  /(?:^|[\\/\s="'])(?:\.env(?:\.(?!(?:example|sample|template)(?:$|[\s"']))[a-z0-9._-]+)?(?:$|[\s"'])|secrets(?:[\\/]|$)|\.ssh(?:[\\/]|$)|\.aws(?:[\\/]|$)|\.config[\\/]gh(?:[\\/]|$)|\.git[\\/]config(?:$|[\s"'])|\.gitconfig(?:$|[\s"'])|\.git-credentials(?:$|[\s"'])|\.netrc(?:$|[\s"'])|\.npmrc(?:$|[\s"'])|[^\s"'\\/]+\.(?:pem|key|p12|pfx)(?:$|[\s"']))/iu;

function executableName(command) {
  return path.posix
    .basename(String(command ?? "").replaceAll("\\", "/"))
    .replace(/\.exe$/iu, "")
    .toLowerCase();
}

function isWithinRoot(realRoot, candidatePath) {
  const rel = path.relative(realRoot, candidatePath);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

function hasTraversalOrExternalPath(realRoot, rawArg, exec = "") {
  const segments = rawArg.split(/[\\/]+/u);
  if (segments.includes("..")) return true;
  if (exec === "cmd" && /^\/[a-z0-9]{1,3}$/iu.test(rawArg)) return false;
  // Extract potential path values from `--flag=value` forms as well as bare args.
  const candidates = [rawArg];
  const eqIndex = rawArg.indexOf("=");
  if (eqIndex > 0 && eqIndex + 1 < rawArg.length) {
    candidates.push(rawArg.slice(eqIndex + 1).replace(/^["']|["']$/gu, ""));
  }
  for (const candidate of candidates) {
    const isAbs =
      /^[A-Za-z]:[\\/]/u.test(candidate) ||
      candidate.startsWith("/") ||
      candidate.startsWith("\\\\");
    if (!isAbs) continue;
    // Allow node executable itself or paths strictly inside realRoot.
    const resolved = path.resolve(candidate);
    if (!isWithinRoot(realRoot, resolved)) {
      return true;
    }
  }
  return false;
}

/**
 * Builds a minimal Secret-Blind environment object. Sensitive variable names and
 * host HOME/USERPROFILE are never forwarded; when `tmpDir` is supplied, HOME and
 * USERPROFILE are isolated to `tmpDir` so host credentials cannot be read.
 *
 * @param {Record<string, string | undefined>} [baseEnv]
 * @param {{ tmpDir?: string, extraAllowedKeys?: string[] }} [options]
 */
export function buildSecretBlindEnv(
  baseEnv = process.env,
  { tmpDir = undefined, extraAllowedKeys = [] } = {},
) {
  const allow = new Set([...ALLOWED_ENV_KEYS, ...extraAllowedKeys]);
  /** @type {Record<string, string>} */
  const env = {};
  for (const [key, value] of Object.entries(baseEnv ?? {})) {
    if (typeof value !== "string") continue;
    if (SENSITIVE_ENV_NAME.test(key)) continue;
    if (allow.has(key)) {
      env[key] = value;
    }
  }
  env.TZ = env.TZ || "UTC";
  env.LANG = env.LANG || "C.UTF-8";
  env.SANDBOX_SECRET_BLIND = "1";
  if (tmpDir) {
    env.TMP = tmpDir;
    env.TEMP = tmpDir;
    env.TMPDIR = tmpDir;
    env.HOME = tmpDir;
    env.USERPROFILE = tmpDir;
  }
  return env;
}

export function detectOsSandbox({ platform = process.platform } = {}) {
  if (platform === "linux" && fs.existsSync("/usr/bin/bwrap")) {
    return Object.freeze({
      backend: "linux-bwrap",
      binary: "/usr/bin/bwrap",
      osIsolated: true,
      policyScoped: true,
    });
  }
  if (platform === "win32") {
    return Object.freeze({
      backend: "windows-env-and-policy-scoped",
      binary: null,
      osIsolated: false,
      policyScoped: true,
    });
  }
  return Object.freeze({
    backend: "posix-env-and-policy-scoped",
    binary: null,
    osIsolated: false,
    policyScoped: true,
  });
}

function validateCanonicalCwd(realRoot, cwd) {
  const resolvedCwd = path.resolve(cwd);
  if (!isWithinRoot(realRoot, resolvedCwd)) {
    return {
      ok: false,
      code: "SANDBOX_CWD_ESCAPE",
      message: `Sandbox cwd escapes workspace root: ${cwd}`,
    };
  }
  if (resolvedCwd !== realRoot) {
    try {
      assertContainedPath(realRoot, resolvedCwd);
    } catch (error) {
      return {
        ok: false,
        code: "SANDBOX_CWD_ESCAPE",
        message: error.message,
      };
    }
  }
  if (fs.existsSync(resolvedCwd)) {
    const physicalCwd = fs.realpathSync(resolvedCwd);
    if (!isWithinRoot(realRoot, physicalCwd)) {
      return {
        ok: false,
        code: "SANDBOX_CWD_ESCAPE",
        message: `Sandbox cwd realpath escapes workspace root: ${cwd}`,
      };
    }
  }
  return { ok: true, resolvedCwd };
}

/**
 * Validates command executable, arguments, and canonical working directory before spawn.
 *
 * @param {{
 *   command: string,
 *   args?: string[],
 *   workspaceRoot?: string,
 *   cwd?: string,
 *   allowNetwork?: boolean,
 * }} options
 */
export function validateSandboxCommand({
  command,
  args = [],
  workspaceRoot = process.cwd(),
  cwd = workspaceRoot,
  allowNetwork = false,
}) {
  if (typeof command !== "string" || command.trim() === "") {
    return {
      ok: false,
      code: "SANDBOX_COMMAND_EMPTY",
      message: "Sandbox command must be a non-empty executable string.",
    };
  }
  const realRoot = resolveRuntimeRoot(workspaceRoot);
  const cwdCheck = validateCanonicalCwd(realRoot, cwd);
  if (!cwdCheck.ok) {
    return {
      ok: false,
      code: cwdCheck.code,
      message: cwdCheck.message,
    };
  }
  const exec = executableName(command);
  if (!allowNetwork && BLOCKED_NET_EXECUTABLES.has(exec)) {
    return {
      ok: false,
      code: "SANDBOX_NETWORK_EGRESS_DENIED",
      message: `Network egress executable "${exec}" is denied by allowlist-only sandbox policy.`,
    };
  }
  const isShellOrLauncher = SHELL_OR_LAUNCHER_EXECUTABLES.has(exec);
  for (const arg of args) {
    const text = String(arg ?? "");
    if (text.includes("\0")) {
      return {
        ok: false,
        code: "SANDBOX_NULL_BYTE",
        message: "Sandbox argument contains a null byte.",
      };
    }
    if (SECRET_ARG_PATTERN.test(text)) {
      return {
        ok: false,
        code: "SANDBOX_SECRET_PATH_DENIED",
        message: `Sandbox argument targets a protected secret or credential path: ${text}`,
      };
    }
    if (!allowNetwork && isShellOrLauncher && BLOCKED_NET_TOKEN_RE.test(text)) {
      return {
        ok: false,
        code: "SANDBOX_NETWORK_EGRESS_DENIED",
        message: `Shell/launcher argument invokes denied network tool: ${text}`,
      };
    }
    if (hasTraversalOrExternalPath(realRoot, text, exec)) {
      return {
        ok: false,
        code: "SANDBOX_PATH_ESCAPE",
        message: `Sandbox argument traverses or targets outside workspace root: ${text}`,
      };
    }
  }
  const syntheticCommand = [exec, ...args.map((a) => String(a ?? ""))].join(
    " ",
  );
  const exposure = classifyExposurePolicy(syntheticCommand);
  if (exposure && exposure.outcome === "deny") {
    return {
      ok: false,
      code: "SANDBOX_SECRET_PATH_DENIED",
      message: exposure.message,
    };
  }
  return {
    ok: true,
    code: "SANDBOX_ALLOWED",
    message: "Sandbox command passed boundary validation.",
  };
}

/**
 * Executes a validated command inside the Secret-Blind scoped sandbox.
 *
 * @param {{
 *   command: string,
 *   args?: string[],
 *   workspaceRoot?: string,
 *   cwd?: string,
 *   sessionId?: string,
 *   timeoutMs?: number,
 *   allowNetwork?: boolean,
 *   baseEnv?: Record<string, string | undefined>,
 *   cleanupTmp?: boolean,
 * }} options
 */
export function runInSandbox({
  command,
  args = [],
  workspaceRoot = process.cwd(),
  cwd = workspaceRoot,
  sessionId = "sandbox-run",
  timeoutMs = 15_000,
  allowNetwork = false,
  baseEnv = process.env,
  cleanupTmp = true,
}) {
  assertSafeRuntimeId("sessionId", sessionId);
  const backend = detectOsSandbox();
  const validation = validateSandboxCommand({
    command,
    args,
    workspaceRoot,
    cwd,
    allowNetwork,
  });
  if (!validation.ok) {
    return {
      ok: false,
      exitCode: 2,
      code: validation.code,
      stdout: "",
      stderr: validation.message,
      backend: backend.backend,
      osIsolated: backend.osIsolated,
    };
  }
  const realRoot = resolveRuntimeRoot(workspaceRoot);
  const tmpRoot = path.join(realRoot, ".workspace-tmp");
  const sessionTmp = path.join(tmpRoot, sessionId);
  // Check containment BEFORE creating any directory so a symlinked .workspace-tmp cannot be written through.
  assertContainedPath(realRoot, tmpRoot);
  assertContainedPath(realRoot, sessionTmp);
  fs.mkdirSync(sessionTmp, { recursive: true });
  assertContainedPath(realRoot, sessionTmp);

  const env = buildSecretBlindEnv(baseEnv, { tmpDir: sessionTmp });
  const resolvedCwd = path.resolve(cwd);
  let spawnCmd = command;
  let spawnArgs = args;
  if (backend.backend === "linux-bwrap" && backend.binary) {
    spawnCmd = backend.binary;
    spawnArgs = [
      "--ro-bind",
      "/",
      "/",
      "--bind",
      realRoot,
      realRoot,
      "--dev",
      "/dev",
      "--proc",
      "/proc",
      "--tmpfs",
      "/tmp",
      "--die-with-parent",
      ...(allowNetwork ? [] : ["--unshare-net"]),
      "--chdir",
      resolvedCwd,
      "--",
      command,
      ...args,
    ];
  }
  try {
    const child = spawnSync(spawnCmd, spawnArgs, {
      cwd: resolvedCwd,
      env,
      encoding: "utf8",
      timeout: Math.max(100, Math.min(Number(timeoutMs) || 15_000, 120_000)),
      windowsHide: true,
    });
    return {
      ok: !child.error && child.status === 0,
      exitCode: child.status ?? (child.error ? 1 : 0),
      code:
        child.error?.code === "ETIMEDOUT"
          ? "SANDBOX_TIMEOUT"
          : child.status === 0
            ? "SANDBOX_EXEC_OK"
            : "SANDBOX_EXEC_FAILED",
      stdout: child.stdout ?? "",
      stderr: child.stderr ?? (child.error ? child.error.message : ""),
      backend: backend.backend,
      osIsolated: backend.osIsolated,
    };
  } finally {
    if (cleanupTmp) {
      cleanWorkspaceTmp({ repoRoot: realRoot, sessionId });
    }
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const sepIndex = args.indexOf("--");
  const flagArgs = sepIndex >= 0 ? args.slice(0, sepIndex) : [];
  const cmdArgs = sepIndex >= 0 ? args.slice(sepIndex + 1) : args;
  let sessionId = `sandbox-${process.pid}`;
  let allowNetwork = false;
  for (let i = 0; i < flagArgs.length; i += 1) {
    if (flagArgs[i] === "--session" && flagArgs[i + 1]) {
      sessionId = flagArgs[i + 1];
      i += 1;
    } else if (flagArgs[i] === "--allow-network") {
      allowNetwork = true;
    }
  }
  const [command, ...rest] = cmdArgs;
  const result = runInSandbox({
    command,
    args: rest,
    sessionId,
    allowNetwork,
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  process.exitCode = result.exitCode;
}
