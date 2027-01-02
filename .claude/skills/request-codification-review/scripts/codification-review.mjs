#!/usr/bin/env node
// Periodic request-to-codification analyzer for request-codification-review.
// Reads `.workspace-sessions/*/briefs/RB-*.md` and `.agents/rules/*.md`
// (skipping symlinks/junctions), filters candidates meeting `minRecurrence`
// (>= 2), prioritizes 0-token guards over prose rules, and flags rules unused
// for `staleDays` (30+) days. Supports `--json` for machine-readable output.
// skill-resource: ./codification-review.test.mjs
import fs from "node:fs";
import path from "node:path";

const DAY_MS = 86_400_000;
export const INSTRUCTION_LINE_BUDGETS = Object.freeze({
  "AGENTS.md": 120,
  "CLAUDE.md": 25,
});

export function auditInstructionBudgets(repoRoot) {
  const resolvedRoot = path.resolve(repoRoot);
  const results = [];
  for (const [fileName, maxLines] of Object.entries(INSTRUCTION_LINE_BUDGETS)) {
    const abs = path.join(resolvedRoot, fileName);
    if (!isRealFile(abs)) continue;
    const lines = fs.readFileSync(abs, "utf8").split(/\r?\n/u).length;
    results.push({
      file: fileName,
      lines,
      maxLines,
      withinBudget: lines <= maxLines,
    });
  }
  return results;
}

export function recommendMergeTarget(layer) {
  if (layer === "0-token-native-guard")
    return "scripts/lib/runtime/agent-hook-runtime/";
  if (layer === "skill-merge-or-new") return ".agents/skills/";
  if (layer === "governance-policy") return "docs/00.workspace/";
  return ".agents/rules/antigravity-workspace.md";
}

function isRealDir(dirPath) {
  const stat = fs.lstatSync(dirPath, { throwIfNoEntry: false });
  return Boolean(stat && !stat.isSymbolicLink() && stat.isDirectory());
}

function isRealFile(filePath) {
  const stat = fs.lstatSync(filePath, { throwIfNoEntry: false });
  return Boolean(stat && !stat.isSymbolicLink() && stat.isFile());
}

function collectBriefFiles(sessionsDir) {
  if (!isRealDir(sessionsDir)) return [];
  const files = [];
  for (const sessionEntry of fs.readdirSync(sessionsDir, {
    withFileTypes: true,
  })) {
    if (sessionEntry.isSymbolicLink() || !sessionEntry.isDirectory()) continue;
    const briefsDir = path.join(sessionsDir, sessionEntry.name, "briefs");
    if (!isRealDir(briefsDir)) continue;
    for (const file of fs.readdirSync(briefsDir)) {
      if (!/^RB-\d{8}-\d+\.md$/u.test(file)) continue;
      const fullPath = path.join(briefsDir, file);
      if (isRealFile(fullPath)) files.push(fullPath);
    }
  }
  return files.sort();
}

function discoverRuleUsage(repoRoot) {
  const rulesDir = path.join(path.resolve(repoRoot), ".agents", "rules");
  if (!isRealDir(rulesDir)) return [];
  const discovered = [];
  for (const name of fs.readdirSync(rulesDir).sort()) {
    if (!name.endsWith(".md")) continue;
    const fullPath = path.join(rulesDir, name);
    if (!isRealFile(fullPath)) continue;
    const stat = fs.lstatSync(fullPath);
    discovered.push({
      rule: `.agents/rules/${name}`,
      lastTriggeredAt: stat.mtime.toISOString(),
    });
  }
  return discovered;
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
    /\b(?:block|forbid|deny|lint|schema|path|secret|format|exit)\b/u.test(lower)
  ) {
    return "0-token-native-guard";
  }
  if (/\b(?:workflow|checklist|survey|procedure|step|review)\b/u.test(lower)) {
    return "skill-merge-or-new";
  }
  if (/\b(?:policy|approval|lifecycle|adr|architecture)\b/u.test(lower)) {
    return "governance-policy";
  }
  return "conditional-rule";
}

function escapeTableCell(value) {
  return String(value ?? "")
    .replaceAll("|", "\\|")
    .replace(/[\r\n]+/gu, " ");
}

export function analyzeCodification({
  repoRoot = process.cwd(),
  minRecurrence = 2,
  staleDays = 30,
  ruleUsage = undefined,
  nowMs = Date.now(),
} = {}) {
  const resolvedRoot = path.resolve(repoRoot);
  const sessionsDir = path.join(resolvedRoot, ".workspace-sessions");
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
      prev.sources.push(
        path.relative(resolvedRoot, file).replaceAll("\\", "/"),
      );
      counts.set(normalized, prev);
    }
  }

  const promoted = [...counts.values()]
    .filter((item) => item.occurrences >= minRecurrence)
    .sort(
      (a, b) =>
        b.occurrences - a.occurrences || a.pattern.localeCompare(b.pattern),
    )
    .map((item) => {
      const recommendedLayer = recommendTargetLayer(item.pattern);
      return {
        ...item,
        recommendedLayer,
        mergeFirst: true,
        mergeTarget: recommendMergeTarget(recommendedLayer),
      };
    });

  const effectiveRuleUsage = Array.isArray(ruleUsage)
    ? ruleUsage
    : discoverRuleUsage(resolvedRoot);

  const staleRules = effectiveRuleUsage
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

  const instructionBudgets = auditInstructionBudgets(resolvedRoot);

  return {
    briefsScanned: briefFiles.length,
    rulesScanned: effectiveRuleUsage.length,
    minRecurrence,
    staleDays,
    promoted,
    staleRules,
    instructionBudgets,
  };
}

export function formatCodificationReport(result) {
  const lines = [
    "# Weekly Request Codification Review",
    "",
    `- Briefs scanned: ${result.briefsScanned}`,
    `- Rules scanned: ${result.rulesScanned ?? 0}`,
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
        `| ${escapeTableCell(item.pattern)} | ${item.occurrences} | \`${item.recommendedLayer}\` | ${escapeTableCell(item.sources.join(", "))} |`,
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
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");
  const result = analyzeCodification();
  console.log(
    asJson
      ? JSON.stringify(result, null, 2)
      : formatCodificationReport(result).trim(),
  );
}
