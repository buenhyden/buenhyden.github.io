/** Criterion acceptance and Task cancellation are read from the recorded row as it
 * stands. The approval checkpoint is the
 * operator's review and merge of the pull request that carries the row; the validators
 * check the row's shape and cross-references, not who wrote it.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../workspace/repository-layout.mjs";
import { parseContractTable } from "./contract-table.mjs";
import { canonicalRows } from "./package-form.mjs";

const cells = (line) =>
  line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim().replace(/\s+/gu, " "));

const normalize = (value) => value?.trim().replace(/\s+/gu, " ");
const list = (cell) => cell.split(",").map((value) => value.trim());

/** The table row whose first cell is `evidenceId`, as trimmed cells, or null. */
export function evidenceRow(text, evidenceId) {
  if (typeof text !== "string") return null;
  for (const line of text.split(/\r?\n/u)) {
    if (!line.startsWith("|")) continue;
    const row = cells(line);
    if (row[0] === evidenceId) return row;
  }
  return null;
}

// The Registry binding names where each table lives (an H2 or an H2/H3 path),
// so these readers follow the adopted Task form without naming its headings.
// A package opened before the current form keeps the earlier columns, so the row
// is read in whichever form the Task holds and returned in the earlier order.
let registry;
function bindings(name) {
  registry ??= JSON.parse(
    readFileSync(
      path.join(REPO_ROOT, "docs/99.templates/registry.json"),
      "utf8",
    ),
  );
  const legacy = registry.legacy_forms?.package_contract?.[name];
  return [registry.package_contract[name], ...(legacy ? [legacy] : [])];
}

function boundRow(text, name, id) {
  // Both forms may start with the same column, so the form is the one whose columns
  // match; when neither matches, the first table found is read as before.
  const found = bindings(name)
    .map((bound) => [
      bound,
      parseContractTable(text, bound, { optional: true }),
    ])
    .filter(([, parsed]) => parsed.present);
  const [bound, parsed] =
    found.find(([, candidate]) => !candidate.errors.length) ?? found[0] ?? [];
  if (!parsed) return null;
  const row = canonicalRows(name, bound, parsed.rows).find(
    (cellsOfRow) => normalize(cellsOfRow[0]) === id,
  );
  return row ? row.map(normalize) : null;
}

/** The Task's own row in its Registry-bound cancellation table, as trimmed cells, or null. */
export function cancellationRow(text) {
  if (typeof text !== "string") return null;
  const taskId = /^artifact_id:\s*"?([^"\r\n]+?)"?\s*$/mu.exec(text)?.[1];
  return taskId ? boundRow(text, "cancellation", taskId) : null;
}

/** The criterion's row in the Registry-bound criterion acceptance table, or null. */
export function criterionAcceptanceRow(text, criterionId) {
  if (typeof text !== "string") return null;
  return boundRow(text, "criterion_acceptance", criterionId);
}

// Each resolver reads a file once; an unreadable file decides nothing.
function fileReader(root, readFile) {
  const read =
    readFile ?? ((file) => readFileSync(path.join(root, file), "utf8"));
  const cache = new Map();
  return (file) => {
    if (!cache.has(file)) {
      try {
        cache.set(file, String(read(file)));
      } catch {
        cache.set(file, null);
      }
    }
    return cache.get(file);
  };
}

/** Same call shape as package traceability's resolveCriterionAcceptance. */
export function createAcceptanceResolver(root, { readFile } = {}) {
  const read = fileReader(root, readFile);
  return ({ criterionId, taskPath, evidenceId }) => {
    const text = read(taskPath);
    const row = criterionAcceptanceRow(text, criterionId);
    return {
      verified: Boolean(
        row?.[1] === "accepted" &&
        list(row[2]).includes(evidenceId) &&
        evidenceRow(text, evidenceId),
      ),
    };
  };
}

/** Same call shape as package traceability's resolveCancellationDecision. The row
 * authorizes `cancel-task` and one `reassign:<target>:<criterion>` per listed criterion. */
export function createCancellationResolver(root, { readFile } = {}) {
  const read = fileReader(root, readFile);
  return (candidate, taskPath, action) => {
    const row = cancellationRow(read(taskPath));
    if (!row || normalize(candidate?.decision) !== row[2])
      return { verified: false };
    const [, , , required, reassigned] = row;
    const criteria = required === "none" ? [] : list(required);
    const allowed = [
      "cancel-task",
      ...criteria.map((criterion) => `reassign:${reassigned}:${criterion}`),
    ];
    return { verified: allowed.includes(action) };
  };
}
