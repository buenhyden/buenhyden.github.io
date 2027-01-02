#!/usr/bin/env node
// Periodic request-to-codification analyzer for request-codification-review.
// Reads `.workspace-sessions/*/briefs/RB-*.md` and rule usage metadata, filters
// candidates meeting `minRecurrence` (>= 2), prioritizes 0-token guards over
// prose rules, and flags rules unused for `staleDays` (30+) days.
// skill-resource: ./codification-review.test.mjs
import fs from "node:fs";
import path from "node:path";

const DAY_MS = 86_400_000;

function collectBriefFiles(sessionsDir) {
  if (!fs.existsSync(sessionsDir)) return [];
  const files = [];
  for (const sessionEntry of fs.readdirSync(sessionsDir, {
    withFileTypes: true,
  })) {
    if (!sessionEntry.isDirectory()) continue;
    const briefsDir = path.join(sessionsDir, sessionEntry.name, "briefs");
    if (!fs.existsSync(briefsDir)) continue;
    for (const file of fs.readdirSync(briefsDir)) {
      if (/^RB-\d{8}-\d+\.md$/u.test(file)) {
        files.push(path.join(briefsDir, file));
      }
    }
  }
  return files.sort();
}

export function extractCodificationCandidates(markdown) {
  const lines = String(markdown ?? "").split(/\r?\n/u);
  let inSection = false;
  const candidates = [];
  for (const line of lines) {
    if (/^##\s+7\.\s+Continuous Harness Codification Review/iu.test(line)) {
      inSection = true;
      continue;
    }
    if (inSection && /^##\s+/u.test(line)) break;
    if (!inSection) continue;
    const match = /^-\s*(?:Candidate:\s*)?(.+)$/iu.exec(line.trim());
    if (!match) continue;
    const value = match[1].trim();
    if (!value || /^none$/iu.test(value)) continue;
    candidates.push(value);
  }
  return candidates;
}

export function recommendTargetLayer(pattern) {
  const lower = String(pattern ?? "").toLowerCase();
  if (
    /(?:block|forbid|deny|lint|schema|path|secret|format|exit)/u.test(lower)
  ) {
    return "0-token-native-guard";
  }
  if (/(?:workflow|checklist|survey|procedure|step|review)/u.test(lower)) {
    return "skill-merge-or-new";
  }
  if (/(?:policy|approval|lifecycle|adr|architecture)/u.test(lower)) {
    return "governance-policy";
  }
  return "conditional-rule";
}

export function analyzeCodification({
  repoRoot = process.cwd(),
  minRecurrence = 2,
  staleDays = 30,
  ruleUsage = [],
  nowMs = Date.now(),
} = {}) {
  const sessionsDir = path.join(path.resolve(repoRoot), ".workspace-sessions");
  const briefFiles = collectBriefFiles(sessionsDir);
  const counts = new Map();

  for (const file of briefFiles) {
    const text = fs.readFileSync(file, "utf8");
    for (const raw of extractCodificationCandidates(text)) {
      const normalized = raw.toLowerCase().replace(/\s+/gu, " ").trim();
      const prev = counts.get(normalized) ?? {
        pattern: raw,
        occurrences: 0,
        sources: [],
      };
      prev.occurrences += 1;
      prev.sources.push(path.relative(repoRoot, file).replaceAll("\\", "/"));
      counts.set(normalized, prev);
    }
  }

  const promoted = [...counts.values()]
    .filter((item) => item.occurrences >= minRecurrence)
    .sort(
      (a, b) =>
        b.occurrences - a.occurrences || a.pattern.localeCompare(b.pattern),
    )
    .map((item) => ({
      ...item,
      recommendedLayer: recommendTargetLayer(item.pattern),
    }));

  const staleRules = ruleUsage
    .filter((rule) => {
      const lastMs = Date.parse(rule.lastTriggeredAt ?? "");
      if (!Number.isFinite(lastMs)) return true;
      return (nowMs - lastMs) / DAY_MS >= staleDays;
    })
    .map((rule) => ({
      rule: rule.rule,
      lastTriggeredAt: rule.lastTriggeredAt ?? "never",
      action: "review-for-prune",
    }));

  return {
    briefsScanned: briefFiles.length,
    minRecurrence,
    staleDays,
    promoted,
    staleRules,
  };
}

export function formatCodificationReport(result) {
  const lines = [
    "# Weekly Request Codification Review",
    "",
    `- Briefs scanned: ${result.briefsScanned}`,
    `- Recurrence threshold: >= ${result.minRecurrence}`,
    `- Stale-rule prune window: >= ${result.staleDays} days`,
    "",
    "## Promotion Candidates",
    "",
  ];
  if (result.promoted.length === 0) {
    lines.push("- None reaching threshold.");
  } else {
    lines.push("| Pattern | Occurrences | Recommended Layer | Sources |");
    lines.push("| :--- | ---: | :--- | :--- |");
    for (const item of result.promoted) {
      lines.push(
        `| ${item.pattern} | ${item.occurrences} | \`${item.recommendedLayer}\` | ${item.sources.join(", ")} |`,
      );
    }
  }
  lines.push("", "## Stale Rule Prune Candidates", "");
  if (result.staleRules.length === 0) {
    lines.push("- None.");
  } else {
    for (const item of result.staleRules) {
      lines.push(
        `- \`${item.rule}\` (last triggered: ${item.lastTriggeredAt})`,
      );
    }
  }
  return `${lines.join("\n")}\n`;
}

if (import.meta.main) {
  const result = analyzeCodification();
  console.log(formatCodificationReport(result).trim());
}
