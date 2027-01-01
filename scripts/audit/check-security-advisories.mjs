#!/usr/bin/env node
/**
 * Security Advisory Gate (`scripts/audit/check-security-advisories.mjs`).
 *
 * Enforces the dependency security update policy:
 * - `high` and `critical` advisories (or CVSS >= 7.0) fail the gate immediately
 *   (0-day cooldown bypass required; `automerge: false`, human review + green CI).
 * - `low` and `moderate` advisories (with CVSS < 7.0) are reported as
 *   informational advisories while preserving the standard 7/14-day cooldown.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const BLOCKING_SEVERITIES = new Set(["high", "critical"]);

function maxCvssForVulnerability(vuln) {
  let maxScore = 0;
  const via = Array.isArray(vuln?.via) ? vuln.via : [];
  for (const item of via) {
    const score = Number(item?.cvss?.score ?? 0);
    if (Number.isFinite(score) && score > maxScore) maxScore = score;
  }
  return maxScore;
}

function advisoryTitles(vuln) {
  const via = Array.isArray(vuln?.via) ? vuln.via : [];
  const titles = [];
  for (const item of via) {
    if (typeof item === "object" && item !== null && item.title) {
      titles.push(String(item.title));
    }
  }
  return [...new Set(titles)];
}

/**
 * Evaluate parsed `npm audit --package-lock-only --json` output.
 */
export function evaluateAuditReport(report) {
  if (!report || typeof report !== "object") {
    throw new Error("Invalid npm audit JSON report.");
  }
  if (report.error) {
    throw new Error(
      `npm audit returned an error: ${report.error.summary ?? JSON.stringify(report.error)}`,
    );
  }
  const vulns = report.vulnerabilities ?? {};
  const meta = report.metadata?.vulnerabilities ?? {};
  const counts = {
    info: Number(meta.info ?? 0),
    low: Number(meta.low ?? 0),
    moderate: Number(meta.moderate ?? 0),
    high: Number(meta.high ?? 0),
    critical: Number(meta.critical ?? 0),
  };

  const blocking = [];
  const cooldownAdvisory = [];
  for (const [pkg, details] of Object.entries(vulns)) {
    const severity = String(details?.severity ?? "unknown").toLowerCase();
    const cvss = maxCvssForVulnerability(details);
    const entry = {
      package: pkg,
      severity,
      cvss,
      isDirect: Boolean(details?.isDirect),
      fixAvailable: Boolean(details?.fixAvailable),
      titles: advisoryTitles(details),
    };
    if (BLOCKING_SEVERITIES.has(severity) || cvss >= 7.0) {
      blocking.push(entry);
    } else if (severity === "moderate" || severity === "low") {
      cooldownAdvisory.push(entry);
    }
  }

  // Also fail if metadata reports high/critical even when vulnerability map is omitted.
  const passed =
    blocking.length === 0 && counts.high === 0 && counts.critical === 0;

  return {
    passed,
    counts,
    blocking: blocking.sort((a, b) => a.package.localeCompare(b.package)),
    cooldownAdvisory: cooldownAdvisory.sort((a, b) =>
      a.package.localeCompare(b.package),
    ),
  };
}

export function formatAuditSummary(result) {
  const lines = [
    "## Dependency Security Advisory Gate",
    "",
    `- Status: \`${result.passed ? "PASS" : "FAIL (0-day bypass required, automerge: false)"}\``,
    `- Counts: critical=\`${result.counts.critical}\`, high=\`${result.counts.high}\`, moderate=\`${result.counts.moderate}\`, low=\`${result.counts.low}\`, info=\`${result.counts.info}\``,
  ];
  if (result.blocking.length > 0) {
    lines.push(
      "",
      "### Blocking (`high` / `critical` / CVSS >= 7.0 — 0-day immediate update)",
      "",
      "| Package | Severity | Max CVSS | Direct | Fix Available | Advisory |",
      "| :--- | :--- | ---: | :---: | :---: | :--- |",
    );
    for (const item of result.blocking) {
      lines.push(
        `| \`${item.package}\` | \`${item.severity}\` | ${item.cvss ? item.cvss.toFixed(1) : "-"} | ${item.isDirect ? "yes" : "no"} | ${item.fixAvailable ? "yes" : "no"} | ${item.titles.join("; ") || "-"} |`,
      );
    }
  }
  if (result.cooldownAdvisory.length > 0) {
    lines.push(
      "",
      `### Non-blocking (\`low\` / \`moderate\`, CVSS < 7.0 — standard 7/14-day cooldown): ${result.cooldownAdvisory.length} package(s)`,
    );
  }
  return `${lines.join("\n")}\n`;
}

export function parseAdvisoryArgs(argv, repoRoot = REPO_ROOT) {
  let run = false;
  let inputFile = "";
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--run") run = true;
    else if (argv[i] === "--input" && argv[i + 1]) {
      inputFile = path.resolve(repoRoot, argv[i + 1]);
      i += 1;
    }
  }
  return { run, inputFile };
}

export function readAuditJson({ run, inputFile }, repoRoot = REPO_ROOT) {
  if (inputFile) return fs.readFileSync(inputFile, "utf8");
  if (run) {
    const child =
      process.platform === "win32"
        ? spawnSync(
            process.env.ComSpec || "cmd.exe",
            ["/d", "/s", "/c", "npm", "audit", "--package-lock-only", "--json"],
            {
              cwd: repoRoot,
              encoding: "utf8",
              maxBuffer: 64 * 1024 * 1024,
            },
          )
        : spawnSync("npm", ["audit", "--package-lock-only", "--json"], {
            cwd: repoRoot,
            encoding: "utf8",
            maxBuffer: 64 * 1024 * 1024,
          });
    if (child.error) throw child.error;
    // `npm audit` exits non-zero whenever any vulnerability exists; stdout still carries valid JSON.
    if (!child.stdout?.trim()) {
      throw new Error(
        `npm audit produced empty output (exit=${child.status}): ${child.stderr}`,
      );
    }
    return child.stdout;
  }
  return fs.readFileSync(0, "utf8");
}

export function runSecurityAdvisoriesCli({
  argv = process.argv.slice(2),
  repoRoot = REPO_ROOT,
  stepSummaryPath = process.env.GITHUB_STEP_SUMMARY,
  readJson = (args) => readAuditJson(args, repoRoot),
  log = console.log,
  error = console.error,
} = {}) {
  const args = parseAdvisoryArgs(argv, repoRoot);
  const report = JSON.parse(readJson(args));
  const result = evaluateAuditReport(report);
  const summary = formatAuditSummary(result);
  log(summary.trim());
  if (stepSummaryPath) {
    fs.appendFileSync(stepSummaryPath, `\n${summary}`);
  }
  if (!result.passed) {
    error(
      "Blocking high/critical (or CVSS >= 7.0) dependency advisories detected; 0-day immediate security update required (automerge: false).",
    );
    return 1;
  }
  return 0;
}

if (import.meta.main) {
  process.exitCode = runSecurityAdvisoriesCli();
}
