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
export const SECURITY_UPDATE_POLICY = Object.freeze({
  security_min_severities: Object.freeze(["high", "critical"]),
  security_automerge: false,
  cooldown_days: Object.freeze({ minor: 7, major: 14 }),
});
const BLOCKING_SEVERITIES = new Set(
  SECURITY_UPDATE_POLICY.security_min_severities,
);
const SEVERITY_KEYS = ["info", "low", "moderate", "high", "critical"];

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function sanitizeCell(text) {
  return String(text ?? "")
    .replace(/\r?\n/gu, " ")
    .replace(/\|/gu, "\\|")
    .trim();
}

function collectViaInfo(pkgName, vulns, visited = new Set()) {
  if (visited.has(pkgName)) return { maxCvss: 0, titles: [] };
  visited.add(pkgName);
  const vuln = vulns[pkgName];
  const via = Array.isArray(vuln?.via) ? vuln.via : [];
  let maxCvss = 0;
  const titles = [];

  for (const item of via) {
    if (typeof item === "string") {
      if (item in vulns) {
        const nested = collectViaInfo(item, vulns, visited);
        if (nested.maxCvss > maxCvss) maxCvss = nested.maxCvss;
        titles.push(...nested.titles);
      }
      continue;
    }
    if (isPlainObject(item)) {
      const score = Number(item?.cvss?.score ?? 0);
      if (Number.isFinite(score) && score > maxCvss) maxCvss = score;
      if (item.title) titles.push(sanitizeCell(item.title));
    }
  }
  return { maxCvss, titles: [...new Set(titles)] };
}

/**
 * Evaluate parsed `npm audit --package-lock-only --json` v2 output (fail-closed
 * on missing/malformed structure).
 */
export function evaluateAuditReport(report) {
  if (!isPlainObject(report)) {
    throw new Error("Invalid npm audit JSON report.");
  }
  if (report.error) {
    throw new Error(
      `npm audit returned an error: ${report.error.summary ?? JSON.stringify(report.error)}`,
    );
  }
  if (
    !isPlainObject(report.vulnerabilities) ||
    !isPlainObject(report.metadata?.vulnerabilities)
  ) {
    throw new Error(
      "Malformed npm audit v2 report: missing vulnerabilities or metadata.vulnerabilities map.",
    );
  }
  const vulns = report.vulnerabilities;
  const meta = report.metadata.vulnerabilities;
  const counts = {};
  for (const key of SEVERITY_KEYS) {
    const value = meta[key];
    if (!Number.isInteger(value) || value < 0) {
      throw new Error(
        `Malformed npm audit metadata count for ${key}: ${String(value)}`,
      );
    }
    counts[key] = value;
  }

  const blocking = [];
  const cooldownAdvisory = [];
  for (const [pkg, details] of Object.entries(vulns)) {
    const severity = String(details?.severity ?? "unknown").toLowerCase();
    const { maxCvss: cvss, titles } = collectViaInfo(pkg, vulns);
    const entry = {
      package: pkg,
      severity,
      cvss,
      isDirect: Boolean(details?.isDirect),
      fixAvailable: Boolean(details?.fixAvailable),
      titles,
    };
    if (BLOCKING_SEVERITIES.has(severity) || cvss >= 7.0) {
      blocking.push(entry);
    } else if (severity === "moderate" || severity === "low") {
      cooldownAdvisory.push(entry);
    }
  }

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
        `| \`${sanitizeCell(item.package)}\` | \`${sanitizeCell(item.severity)}\` | ${item.cvss ? item.cvss.toFixed(1) : "-"} | ${item.isDirect ? "yes" : "no"} | ${item.fixAvailable ? "yes" : "no"} | ${item.titles.join("; ") || "-"} |`,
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
    const flag = argv[i];
    if (flag === "--run") {
      run = true;
    } else if (flag === "--input") {
      const value = argv[i + 1];
      if (!value || value.startsWith("--")) {
        throw new Error("Missing value for --input");
      }
      inputFile = path.resolve(repoRoot, value);
      i += 1;
    } else {
      throw new Error(`Unknown argument: ${flag}`);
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
  let args;
  try {
    args = parseAdvisoryArgs(argv, repoRoot);
  } catch (err) {
    error(err.message);
    return 2;
  }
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
