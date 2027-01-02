#!/usr/bin/env node
/**
 * SHA-256-Pinned CI Security Scanners (`scripts/audit/run-security-scanners.mjs`).
 *
 * Downloads official Linux x64 release archives for `gitleaks`, `zizmor`, and
 * `actionlint`, verifies every tarball against a hardcoded 64-char SHA-256
 * digest before extraction, and executes them under least-privilege `actions/*`
 * workflows without requiring third-party GitHub Actions.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateSecretAllowlist } from "../validation/validate-secret-allowlist.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");

export const SECURITY_SCANNERS = Object.freeze([
  Object.freeze({
    name: "gitleaks",
    version: "v8.30.1",
    url: "https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz",
    sha256: "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb",
    binary: "gitleaks",
  }),
  Object.freeze({
    name: "zizmor",
    version: "v1.34.0",
    url: "https://github.com/zizmorcore/zizmor/releases/download/v1.34.0/zizmor-x86_64-unknown-linux-gnu.tar.gz",
    sha256: "00033f081cb32597a3b65c1eb127d463fa2ea3a568ff3f0c0a0b7eeb4c0fed50",
    binary: "zizmor",
  }),
  Object.freeze({
    name: "actionlint",
    version: "v1.7.12",
    url: "https://github.com/rhysd/actionlint/releases/download/v1.7.12/actionlint_1.7.12_linux_amd64.tar.gz",
    sha256: "8aca8db96f1b94770f1b0d72b6dddcb1ebb8123cb3712530b08cc387b349a3d8",
    binary: "actionlint",
  }),
]);

export function verifyBufferSha256(bytes, expectedSha256, label) {
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== expectedSha256.toLowerCase()) {
    throw new Error(
      `SHA-256 mismatch for ${label}: expected ${expectedSha256}, got ${actual}`,
    );
  }
  return actual;
}

export function parseScannerArgs(argv) {
  let mode = "full";
  let base = "";
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (flag === "--mode") {
      if (!value || value.startsWith("--")) {
        throw new Error("Missing value for --mode");
      }
      mode = value;
      i += 1;
    } else if (flag === "--base") {
      if (value === undefined || value.startsWith("--")) {
        throw new Error("Missing value for --base");
      }
      base = value;
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${flag}`);
    }
  }
  if (mode !== "pr" && mode !== "full") {
    throw new Error(`Unsupported --mode value: ${mode}`);
  }
  return { mode, base };
}

export function buildScannerCommands({ binDir, mode, base }) {
  const gitleaksArgs = ["git", "--redact", "--no-banner"];
  if (mode === "pr" && /^[0-9a-f]{40}$/iu.test(base)) {
    gitleaksArgs.push("--log-opts", `${base}..HEAD`);
  }
  gitleaksArgs.push(".");

  return [
    {
      name: "gitleaks",
      command: path.join(binDir, "gitleaks"),
      args: gitleaksArgs,
    },
    {
      name: "zizmor",
      command: path.join(binDir, "zizmor"),
      args: ["--offline", "--format", "github", "."],
    },
    {
      name: "actionlint",
      command: path.join(binDir, "actionlint"),
      args: [],
    },
  ];
}

function findBinaryRecursive(rootDir, binaryName) {
  for (const entry of fs.readdirSync(rootDir, { withFileTypes: true })) {
    const full = path.join(rootDir, entry.name);
    if (entry.isFile() && entry.name === binaryName) return full;
    if (entry.isDirectory()) {
      const nested = findBinaryRecursive(full, binaryName);
      if (nested) return nested;
    }
  }
  return null;
}

export async function downloadAndVerifyBinary({
  scanner,
  workDir,
  binDir,
  fetchImpl = fetch,
  extractTar = (archivePath, destDir) => {
    const result = spawnSync("tar", ["-xzf", archivePath, "-C", destDir], {
      encoding: "utf8",
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(
        `tar extraction failed for ${scanner.name}: ${result.stderr}`,
      );
    }
  },
}) {
  const response = await fetchImpl(scanner.url, {
    redirect: "follow",
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    throw new Error(
      `Failed to download ${scanner.name} ${scanner.version}: HTTP ${response.status}`,
    );
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  verifyBufferSha256(
    bytes,
    scanner.sha256,
    `${scanner.name}@${scanner.version}`,
  );

  const archivePath = path.join(workDir, `${scanner.name}.tar.gz`);
  const extractDir = path.join(workDir, scanner.name);
  fs.mkdirSync(extractDir, { recursive: true });
  fs.writeFileSync(archivePath, bytes);
  extractTar(archivePath, extractDir);

  const extracted = findBinaryRecursive(extractDir, scanner.binary);
  if (!extracted) {
    throw new Error(
      `Binary ${scanner.binary} not found after extracting ${scanner.name}`,
    );
  }
  const target = path.join(binDir, scanner.binary);
  fs.copyFileSync(extracted, target);
  fs.chmodSync(target, 0o755);
  return target;
}

export async function runSecurityScannersCli({
  argv = process.argv.slice(2),
  platform = process.platform,
  arch = process.arch,
  repoRoot = REPO_ROOT,
  scanners = SECURITY_SCANNERS,
  stepSummaryPath = process.env.GITHUB_STEP_SUMMARY,
  fetchImpl = fetch,
  extractTar = /** @type {((archivePath: string, destDir: string) => void) | undefined} */ (
    undefined
  ),
  execCommand = (command, args, cwd) =>
    spawnSync(command, args, { cwd, stdio: "inherit" }),
  log = console.log,
  error = console.error,
} = {}) {
  const { mode, base } = parseScannerArgs(argv);
  const allowlistCheck = validateSecretAllowlist({ repoRoot });
  if (!allowlistCheck.ok) {
    for (const finding of allowlistCheck.findings) {
      error(`SECRET_ALLOWLIST: ${finding}`);
    }
    return 2;
  }
  if (platform !== "linux" || arch !== "x64") {
    error(
      `run-security-scanners.mjs pins Linux x64 binaries (current: ${platform}/${arch}).`,
    );
    return 2;
  }

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "sec-scanners-"));
  const binDir = path.join(tempRoot, "bin");
  fs.mkdirSync(binDir, { recursive: true });

  const results = [];
  try {
    for (const scanner of scanners) {
      await downloadAndVerifyBinary({
        scanner,
        workDir: tempRoot,
        binDir,
        fetchImpl,
        ...(extractTar ? { extractTar } : {}),
      });
    }

    const commands = buildScannerCommands({ binDir, mode, base });
    for (const item of commands) {
      log(`Running ${item.name}...`);
      const outcome = execCommand(item.command, item.args, repoRoot);
      if (outcome?.error) {
        error(`${item.name} failed to execute: ${outcome.error.message}`);
      }
      const exitCode = outcome?.error ? 1 : (outcome?.status ?? 1);
      results.push({ name: item.name, passed: exitCode === 0, exitCode });
    }
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }

  const lines = [
    "## Security & Workflow Scanners",
    "",
    `- Mode: \`${mode}\``,
    "",
    "| Scanner | Status | Exit Code |",
    "| :--- | :---: | ---: |",
    ...results.map(
      (r) =>
        `| \`${r.name}\` | \`${r.passed ? "PASS" : "FAIL"}\` | ${r.exitCode} |`,
    ),
  ];
  const summary = `${lines.join("\n")}\n`;
  log(summary.trim());
  if (stepSummaryPath) {
    fs.appendFileSync(stepSummaryPath, `\n${summary}`);
  }
  return results.every((r) => r.passed) ? 0 : 1;
}

if (import.meta.main) {
  runSecurityScannersCli()
    .then((code) => {
      process.exitCode = code;
    })
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 1;
    });
}
