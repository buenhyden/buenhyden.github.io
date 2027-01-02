#!/usr/bin/env node
/**
 * 8-Field Atomic Task Linter (`scripts/validation/validate-atomic-tasks.mjs`).
 *
 * Validates atomic `## Task T-##:` blocks against the 8 mandatory fields:
 * 1. Status
 * 2. Risk Tier (`Tier 0`..`Tier 3`)
 * 3. Depends On (DAG without self-dependencies or cycles)
 * 4. Design Ref
 * 5. Context Inputs (read-only JIT list)
 * 6. Allowed Touch Paths (explicit write scope; rejects unbounded glob wildcards)
 * 7. Deterministic Verify Command
 * 8. Done Criteria
 */
import fs from "node:fs";

const VALID_STATUSES = new Set([
  "draft",
  "ready",
  "in_progress",
  "in-progress",
  "verifying",
  "done",
  "completed",
  "blocked",
  "cancelled",
]);
const VALID_RISK_TIERS = new Set(["Tier 0", "Tier 1", "Tier 2", "Tier 3"]);
const REQUIRED_FIELDS = [
  "Status",
  "Risk Tier",
  "Depends On",
  "Design Ref",
  "Context Inputs",
  "Allowed Touch Paths",
  "Deterministic Verify Command",
  "Done Criteria",
];

function stripBackticks(value) {
  return String(value ?? "")
    .trim()
    .replace(/^`|`$/gu, "")
    .trim();
}

function parseListField(raw) {
  const cleaned = stripBackticks(raw);
  if (cleaned === "[]") return [];
  if (cleaned.startsWith("[") && cleaned.endsWith("]")) {
    try {
      const parsed = JSON.parse(cleaned);
      if (Array.isArray(parsed)) return parsed.map((item) => String(item));
    } catch {
      return cleaned
        .slice(1, -1)
        .split(",")
        .map((item) => item.trim().replace(/^["']|["']$/gu, ""))
        .filter(Boolean);
    }
  }
  return cleaned
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseBlocks(markdown) {
  const lines = String(markdown ?? "").split(/\r?\n/u);
  const blocks = [];
  let current = null;
  for (const line of lines) {
    const header = /^##\s+Task\s+(T-\d+)\s*:\s*(.+)$/u.exec(line.trim());
    if (header) {
      if (current) blocks.push(current);
      current = {
        id: header[1],
        title: header[2].trim(),
        fields: new Map(),
        rawLines: [],
      };
      continue;
    }
    if (!current) continue;
    if (/^##\s+/u.test(line)) {
      blocks.push(current);
      current = null;
      continue;
    }
    current.rawLines.push(line);
    const field = /^-\s+\*\*([^*:]+?)(?:\s*\([^)]*\))?:\*\*\s*(.*)$/u.exec(
      line.trim(),
    );
    if (field) {
      const name = field[1].trim();
      const val = field[2].replace(/<!--[\s\S]*?-->/gu, "").trim();
      current.fields.set(name, val);
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

function detectCycles(graph) {
  const state = new Map();
  const cycles = [];
  const visit = (node, stack) => {
    state.set(node, 1);
    for (const dep of graph.get(node) ?? []) {
      if (!graph.has(dep)) continue;
      if (state.get(dep) === 1) {
        cycles.push([...stack, dep].join(" -> "));
      } else if (!state.has(dep)) {
        visit(dep, [...stack, dep]);
      }
    }
    state.set(node, 2);
  };
  for (const node of graph.keys()) {
    if (!state.has(node)) visit(node, [node]);
  }
  return cycles;
}

export function validateAtomicTasksMarkdown(markdown) {
  const blocks = parseBlocks(markdown);
  const findings = [];
  const graph = new Map();

  for (const block of blocks) {
    for (const fieldName of REQUIRED_FIELDS) {
      const value = block.fields.get(fieldName);
      const hasCriteriaList =
        fieldName === "Done Criteria" &&
        block.fields.has(fieldName) &&
        block.rawLines.some((line) => /^\s+\d+\.\s+\S/u.test(line));
      if (
        !block.fields.has(fieldName) ||
        (!stripBackticks(value) && !hasCriteriaList)
      ) {
        findings.push({
          taskId: block.id,
          code: "ATOMIC_TASK_MISSING_FIELD",
          message: `${block.id} is missing mandatory field "${fieldName}".`,
        });
      }
    }

    const status = stripBackticks(block.fields.get("Status"));
    if (status && !VALID_STATUSES.has(status)) {
      findings.push({
        taskId: block.id,
        code: "ATOMIC_TASK_INVALID_STATUS",
        message: `${block.id} has unsupported Status "${status}".`,
      });
    }

    const riskTier = stripBackticks(block.fields.get("Risk Tier"));
    if (riskTier && !VALID_RISK_TIERS.has(riskTier)) {
      findings.push({
        taskId: block.id,
        code: "ATOMIC_TASK_INVALID_RISK_TIER",
        message: `${block.id} has unsupported Risk Tier "${riskTier}".`,
      });
    }

    const deps = parseListField(block.fields.get("Depends On"));
    graph.set(block.id, deps);
    if (deps.includes(block.id)) {
      findings.push({
        taskId: block.id,
        code: "ATOMIC_TASK_SELF_DEPENDENCY",
        message: `${block.id} cannot depend on itself.`,
      });
    }

    const touchPaths = parseListField(block.fields.get("Allowed Touch Paths"));
    if (
      block.fields.has("Allowed Touch Paths") &&
      (touchPaths.length === 0 ||
        touchPaths.some((p) => /^(?:\*\*\/\*|\*\*|\*|\.\/?\*\*\/\*)$/u.test(p)))
    ) {
      findings.push({
        taskId: block.id,
        code: "ATOMIC_TASK_UNBOUNDED_TOUCH_PATH",
        message: `${block.id} Allowed Touch Paths must list explicit narrow paths (unbounded "**/*" or "*" is forbidden).`,
      });
    }
  }

  for (const cycle of detectCycles(graph)) {
    findings.push({
      taskId: cycle.split(" -> ")[0],
      code: "ATOMIC_TASK_DEPENDENCY_CYCLE",
      message: `Dependency cycle detected: ${cycle}`,
    });
  }

  return {
    ok: findings.length === 0,
    tasksChecked: blocks.length,
    findings,
  };
}

if (import.meta.main) {
  const files = process.argv.slice(2);
  let totalTasks = 0;
  let totalFindings = 0;
  for (const file of files) {
    const result = validateAtomicTasksMarkdown(fs.readFileSync(file, "utf8"));
    totalTasks += result.tasksChecked;
    totalFindings += result.findings.length;
    for (const item of result.findings) {
      console.error(`ATOMIC_TASK\t${file}\t${item.code}\t${item.message}`);
    }
  }
  console.log(
    `Atomic tasks: files=${files.length} tasks=${totalTasks} findings=${totalFindings}`,
  );
  process.exitCode = totalFindings === 0 ? 0 : 2;
}
