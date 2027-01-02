#!/usr/bin/env node
/**
 * 8-Field Atomic Task Linter (`scripts/validation/validate-atomic-tasks.mjs`).
 *
 * Validates BOTH multi-task `## Task T-##:` bullet blocks AND single-task
 * `task.template.md` Markdown table blocks (`| Field | Value |`) against the
 * 8 mandatory fields:
 * 1. Status
 * 2. Risk Tier (`Tier 0`..`Tier 3`)
 * 3. Depends On (DAG without self-dependencies, dangling IDs, or cycles)
 * 4. Design Ref
 * 5. Context Inputs (read-only JIT list)
 * 6. Allowed Touch Paths (explicit narrow write scope; rejects unbounded globs)
 * 7. Deterministic Verify Command
 * 8. Done Criteria
 *
 * Fails closed (`ATOMIC_TASK_NONE_FOUND`, exit `2`) when an input document
 * contains zero recognized task blocks.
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
const REQUIRED_FIELD_SET = new Set(REQUIRED_FIELDS);
const UNBOUNDED_TOUCH_PATH =
  /^(?:\*\*\/\*|\*\*|\*|\.\/?\*\*\/\*|\.\/?\*\*|\.\.\/\*\*|\/\*\*|\/|\.|(?:\.\/))$/u;

function stripBackticks(value) {
  return String(value ?? "")
    .trim()
    .replace(/^`|`$/gu, "")
    .trim();
}

function parseListField(raw) {
  const cleaned = stripBackticks(raw);
  if (cleaned === "[]" || cleaned.toLowerCase() === "none") return [];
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

function parseBulletBlocks(lines) {
  const blocks = [];
  let current = null;
  let inDoneCriteria = false;
  for (const line of lines) {
    const header = /^##\s+Task\s+(T-\d+)\s*:\s*(.+)$/u.exec(line.trim());
    if (header) {
      if (current) blocks.push(current);
      current = {
        id: header[1],
        title: header[2].trim(),
        fields: new Map(),
        doneCriteriaItems: [],
      };
      inDoneCriteria = false;
      continue;
    }
    if (!current) continue;
    if (/^##\s+/u.test(line)) {
      blocks.push(current);
      current = null;
      inDoneCriteria = false;
      continue;
    }
    const field = /^-\s+\*\*([^*:]+?)(?:\s*\([^)]*\))?:\*\*\s*(.*)$/u.exec(
      line.trim(),
    );
    if (field) {
      const name = field[1].trim();
      const val = field[2].replace(/<!--[\s\S]*?-->/gu, "").trim();
      current.fields.set(name, val);
      inDoneCriteria = name === "Done Criteria";
      continue;
    }
    if (inDoneCriteria && /^\s+\d+\.\s+\S/u.test(line)) {
      current.doneCriteriaItems.push(line.trim());
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

function parseTemplateTableBlock(markdown, lines) {
  const artifactMatch = /^artifact_id:\s*["']?([^"'\r\n]+)["']?/mu.exec(
    markdown,
  );
  const taskId = artifactMatch ? artifactMatch[1].trim() : "TASK-TABLE";
  const fields = new Map();
  let inTable = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^\|\s*Field\s*\|\s*Value\s*\|$/iu.test(trimmed)) {
      inTable = true;
      continue;
    }
    if (!inTable) continue;
    if (!trimmed.startsWith("|")) {
      if (fields.size > 0) break;
      continue;
    }
    if (/^\|[\s:-]+\|[\s:-]+\|$/u.test(trimmed)) continue;
    const cells = trimmed
      .slice(1, -1)
      .split("|")
      .map((cell) => cell.trim());
    if (cells.length >= 2 && REQUIRED_FIELD_SET.has(cells[0])) {
      fields.set(cells[0], cells[1]);
    }
  }
  if (fields.size === 0) return [];
  return [
    {
      id: taskId,
      title: taskId,
      fields,
      doneCriteriaItems: [],
      singleTaskTable: true,
    },
  ];
}

function parseBlocks(markdown) {
  const text = String(markdown ?? "");
  const lines = text.split(/\r?\n/u);
  const bulletBlocks = parseBulletBlocks(lines);
  if (bulletBlocks.length > 0) return bulletBlocks;
  return parseTemplateTableBlock(text, lines);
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
  if (blocks.length === 0) {
    return {
      ok: false,
      tasksChecked: 0,
      findings: [
        {
          taskId: "NONE",
          code: "ATOMIC_TASK_NONE_FOUND",
          message:
            "No recognized atomic task block (`## Task T-##:` or `| Field | Value |` contract table) found.",
        },
      ],
    };
  }

  const graph = new Map();
  const knownIds = new Set(blocks.map((block) => block.id));
  const isMultiTask = !blocks[0].singleTaskTable;

  for (const block of blocks) {
    for (const fieldName of REQUIRED_FIELDS) {
      const value = block.fields.get(fieldName);
      const hasCriteriaList =
        fieldName === "Done Criteria" &&
        block.fields.has(fieldName) &&
        block.doneCriteriaItems.length > 0;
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
    if (isMultiTask) {
      for (const dep of deps) {
        if (!knownIds.has(dep)) {
          findings.push({
            taskId: block.id,
            code: "ATOMIC_TASK_UNKNOWN_DEPENDENCY",
            message: `${block.id} depends on unknown task "${dep}".`,
          });
        }
      }
    }

    const touchPaths = parseListField(block.fields.get("Allowed Touch Paths"));
    if (
      block.fields.has("Allowed Touch Paths") &&
      (touchPaths.length === 0 ||
        touchPaths.some((p) => UNBOUNDED_TOUCH_PATH.test(p)))
    ) {
      findings.push({
        taskId: block.id,
        code: "ATOMIC_TASK_UNBOUNDED_TOUCH_PATH",
        message: `${block.id} Allowed Touch Paths must list explicit narrow paths (unbounded wildcards or root paths are forbidden).`,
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
