#!/usr/bin/env node
/**
 * PR Diff Line Coverage Gate (`scripts/audit/check-diff-coverage.mjs`).
 *
 * Compares added/modified lines between `--base <sha>` and `HEAD` against
 * Vitest's Istanbul JSON coverage report (`coverage/coverage-final.json`) and
 * enforces a minimum line coverage threshold (default: 80%) on changed
 * executable lines under `src/` and `scripts/`.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const COVERABLE_PATH = /^(?:src\/.+\.tsx?|scripts\/.+\.mjs)$/u;
const EXCLUDED_PATH = /^src\/generated\/|\.d\.ts$|\.test\.[cm]?[jt]sx?$/u;
const HUNK_HEADER = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/u;

export function normalizeRepoRelativePath(filePath, repoRoot = REPO_ROOT) {
  const normalizedRoot = String(repoRoot ?? "")
    .replace(/\\/g, "/")
    .replace(/\/+$/u, "");
  let normalized = String(filePath ?? "").replace(/\\/g, "/");
  if (
    normalizedRoot &&
    (process.platform === "win32"
      ? normalized.toLowerCase().startsWith(`${normalizedRoot.toLowerCase()}/`)
      : normalized.startsWith(`${normalizedRoot}/`))
  ) {
    normalized = normalized.slice(normalizedRoot.length + 1);
  }
  return normalized.replace(/^\.\//u, "");
}

export function isCoverableSourcePath(relativePath) {
  return COVERABLE_PATH.test(relativePath) && !EXCLUDED_PATH.test(relativePath);
}

/**
 * Parse `git diff -U0` output and return a map of relative path -> Set of
 * 1-based added/modified line numbers in the target revision.
 */
export function parseChangedLinesFromDiff(diffText) {
  const changedByFile = new Map();
  let currentFile = null;
  let inHeader = false;
  for (const rawLine of String(diffText ?? "").split(/\r?\n/u)) {
    if (rawLine.startsWith("diff --git ")) {
      currentFile = null;
      inHeader = true;
      continue;
    }
    if (inHeader) {
      if (rawLine.startsWith("+++ b/")) {
        currentFile = rawLine.slice("+++ b/".length).trim();
        continue;
      }
      if (rawLine.startsWith("+++ /dev/null")) {
        currentFile = null;
        continue;
      }
    }
    const match = HUNK_HEADER.exec(rawLine);
    if (!match || !currentFile) continue;
    inHeader = false;
    const start = Number.parseInt(match[1], 10);
    const count = match[2] === undefined ? 1 : Number.parseInt(match[2], 10);
    if (count === 0) continue;
    let lines = changedByFile.get(currentFile);
    if (!lines) {
      lines = new Set();
      changedByFile.set(currentFile, lines);
    }
    for (let line = start; line < start + count; line += 1) {
      lines.add(line);
    }
  }
  return changedByFile;
}

/**
 * Compute executable line hit counts for one file from an Istanbul coverage
 * entry, mapping each statement strictly to its `start.line` (matching
 * `istanbul-lib-coverage`'s `getLineCoverage()`) so enclosing compound
 * statements never mask uncovered inner branch statements.
 */
export function lineHitCounts(fileCoverage) {
  const hitsByLine = new Map();
  const statementMap = fileCoverage?.statementMap ?? {};
  const counts = fileCoverage?.s ?? {};
  for (const [id, location] of Object.entries(statementMap)) {
    const startLine = location?.start?.line;
    if (!Number.isInteger(startLine)) continue;
    const hit = Number(counts[id] ?? 0);
    const prev = hitsByLine.get(startLine);
    hitsByLine.set(startLine, prev === undefined ? hit : Math.max(prev, hit));
  }
  return hitsByLine;
}

/**
 * Evaluate PR diff line coverage against an Istanbul coverage map.
 */
export function evaluateDiffCoverage({
  changedLinesByFile,
  coverageMap,
  repoRoot = REPO_ROOT,
  threshold = 80,
}) {
  const indexedCoverage = new Map();
  for (const [rawKey, entry] of Object.entries(coverageMap ?? {})) {
    const rel = normalizeRepoRelativePath(rawKey, repoRoot);
    indexedCoverage.set(rel, entry);
  }

  const fileReports = [];
  const uninstrumentedFiles = [];
  let totalExecutableLines = 0;
  let coveredLines = 0;

  for (const [rawFile, lineSet] of changedLinesByFile.entries()) {
    const file = normalizeRepoRelativePath(rawFile, repoRoot);
    if (!isCoverableSourcePath(file)) continue;
    const coverageEntry = indexedCoverage.get(file);
    if (!coverageEntry) {
      uninstrumentedFiles.push(file);
      continue;
    }
    const hits = lineHitCounts(coverageEntry);
    const uncoveredLines = [];
    let fileExecutable = 0;
    let fileCovered = 0;
    for (const line of [...lineSet].sort((a, b) => a - b)) {
      if (!hits.has(line)) continue;
      fileExecutable += 1;
      if (hits.get(line) > 0) {
        fileCovered += 1;
      } else {
        uncoveredLines.push(line);
      }
    }
    if (fileExecutable === 0) continue;
    totalExecutableLines += fileExecutable;
    coveredLines += fileCovered;
    fileReports.push({
      file,
      executableLines: fileExecutable,
      coveredLines: fileCovered,
      pct: (fileCovered / fileExecutable) * 100,
      uncoveredLines,
    });
  }

  const pct =
    totalExecutableLines === 0
      ? 100
      : (coveredLines / totalExecutableLines) * 100;
  const passed = pct >= threshold;
  return {
    passed,
    threshold,
    totalExecutableLines,
    coveredLines,
    pct,
    fileReports: fileReports.sort((a, b) => a.file.localeCompare(b.file)),
    uninstrumentedFiles: uninstrumentedFiles.sort(),
  };
}

export function formatDiffCoverageSummary(result) {
  const lines = [
    "## PR Diff Line Coverage",
    "",
    `- Status: \`${result.passed ? "PASS" : "FAIL"}\``,
    `- Changed executable lines covered: \`${result.coveredLines}/${result.totalExecutableLines}\` (\`${result.pct.toFixed(1)}%\`, threshold \`${result.threshold}%\`)`,
  ];
  if (result.fileReports.length > 0) {
    lines.push(
      "",
      "| File | Covered / Executable | Coverage | Uncovered lines |",
      "| :--- | ---: | ---: | :--- |",
    );
    for (const row of result.fileReports) {
      const missed =
        row.uncoveredLines.length === 0
          ? "-"
          : row.uncoveredLines.slice(0, 12).join(", ") +
            (row.uncoveredLines.length > 12 ? ", ..." : "");
      lines.push(
        `| \`${row.file}\` | ${row.coveredLines}/${row.executableLines} | ${row.pct.toFixed(1)}% | ${missed} |`,
      );
    }
  }
  if (result.uninstrumentedFiles.length > 0) {
    lines.push(
      "",
      `- Uninstrumented changed files (verified by contract/E2E/CLI suites): ${result.uninstrumentedFiles.map((f) => `\`${f}\``).join(", ")}`,
    );
  }
  return `${lines.join("\n")}\n`;
}

export function parseDiffCoverageArgs(argv, repoRoot = REPO_ROOT) {
  let base = "";
  let coverageFile = path.join(repoRoot, "coverage", "coverage-final.json");
  let threshold = 80;
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (flag === "--base") {
      if (!value || value.startsWith("--")) {
        throw new Error("Missing value for --base");
      }
      base = value;
      i += 1;
    } else if (flag === "--coverage") {
      if (!value || value.startsWith("--")) {
        throw new Error("Missing value for --coverage");
      }
      coverageFile = path.resolve(repoRoot, value);
      i += 1;
    } else if (flag === "--threshold") {
      if (!value || value.startsWith("--")) {
        throw new Error("Missing value for --threshold");
      }
      threshold = Number(value);
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${flag}`);
    }
  }
  return { base, coverageFile, threshold };
}

export function runDiffCoverageCli({
  argv = process.argv.slice(2),
  repoRoot = REPO_ROOT,
  stepSummaryPath = process.env.GITHUB_STEP_SUMMARY,
  getDiff = (base) =>
    String(
      execFileSync(
        "git",
        [
          "-C",
          repoRoot,
          "-c",
          "core.quotepath=false",
          "-c",
          "diff.noprefix=false",
          "-c",
          "diff.mnemonicPrefix=false",
          "diff",
          "-U0",
          "--no-color",
          `${base}...HEAD`,
          "--",
          "src",
          "scripts",
        ],
        {
          encoding: "utf8",
          env: sanitizedGitEnv(),
          maxBuffer: 64 * 1024 * 1024,
        },
      ),
    ),
  log = console.log,
  error = console.error,
} = {}) {
  let parsed;
  try {
    parsed = parseDiffCoverageArgs(argv, repoRoot);
  } catch (err) {
    error(err.message);
    return 2;
  }
  const { base, coverageFile, threshold } = parsed;
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) {
    error(`Invalid --threshold value: ${threshold}`);
    return 2;
  }
  if (!/^[0-9a-f]{40}$/iu.test(base)) {
    log("Diff coverage: skipped (no 40-char --base SHA provided for PR diff).");
    return 0;
  }
  if (!fs.existsSync(coverageFile)) {
    error(`Coverage report not found: ${coverageFile}`);
    return 1;
  }
  const diffText = getDiff(base);
  const changedLinesByFile = parseChangedLinesFromDiff(diffText);
  const coverageMap = JSON.parse(fs.readFileSync(coverageFile, "utf8"));
  const result = evaluateDiffCoverage({
    changedLinesByFile,
    coverageMap,
    repoRoot,
    threshold,
  });

  const summary = formatDiffCoverageSummary(result);
  log(summary.trim());
  if (stepSummaryPath) {
    fs.appendFileSync(stepSummaryPath, `\n${summary}`);
  }
  if (!result.passed) {
    error(
      `Diff coverage ${result.pct.toFixed(1)}% is below threshold ${result.threshold}%.`,
    );
    return 1;
  }
  return 0;
}

if (import.meta.main) {
  process.exitCode = runDiffCoverageCli();
}
