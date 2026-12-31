import path from "node:path";
import { expectedArtifactId } from "./document-artifact-identity.mjs";
import {
  parseGovernedMarkdownBody,
  parseMarkdownDocument,
} from "./governed-markdown-parsing.mjs";
import { profileAtPath, retentionRegistry } from "./document-retention.mjs";

import {
  effectiveTaskExecutionState,
  packageCloseoutRequested,
} from "./task-execution-state.mjs";

import { parseContractTable } from "./contract-table.mjs";
import { sectionText } from "./document-closure.mjs";
import {
  canonicalRows,
  isCurrentForm,
  packageContractAt,
  registryAt,
} from "./package-form.mjs";
import { forecastFindings } from "./forecast.mjs";
import { projectRolePayload } from "./common-document-contract.mjs";
export { parseContractTable } from "./contract-table.mjs";

function references(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function escapeExpression(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function identifierRule(binding, documents) {
  const { owner, prefix, ordinal_pattern: ordinalPattern } = binding.identifier;
  const parent = documents[owner]?.artifact_id;
  const expected = `${String(parent)}-${prefix}-<${ordinalPattern}>`;
  if (typeof parent !== "string" || !parent)
    return {
      matches: () => false,
      expected: `${owner} artifact_id-${prefix}-<${ordinalPattern}>`,
    };
  const expression = new RegExp(
    `^${escapeExpression(parent)}-${escapeExpression(prefix)}-(?:${ordinalPattern})$`,
    "u",
  );
  return { matches: (value) => expression.test(value), expected };
}

// A promotion owner in one of these states no longer carries current meaning.
const RETIRED_OWNER_STATES = new Set([
  "superseded",
  "retired",
  "cancelled",
  "deprecated",
]);

function linkTargets(value) {
  const links = [
    ...value.matchAll(/\[[^\]]*\]\(([^)]+)\)|\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/gu),
  ].map(
    // A Markdown link target may be followed by a quoted title; keep only the target.
    (match) => (match[1] ?? match[2]).trim().split(/\s+/u)[0],
  );
  return links.length ? links : [value];
}
function localTarget(source, target) {
  const file = target.split("#")[0];
  if (!file) return source;
  if (
    /^[a-z][a-z0-9+.-]*:/iu.test(file) ||
    file.startsWith("/") ||
    file.includes("\\")
  )
    return null;
  const resolved =
    file.startsWith("docs/") ||
    file.startsWith("scripts/") ||
    file.startsWith("tests/")
      ? path.posix.normalize(file)
      : path.posix.join(path.posix.dirname(source), file);
  return resolved.startsWith("../") ? null : resolved;
}

function owningRequirementTargets(
  document,
  owningTitle = "Owning Requirements",
) {
  const { body } = projectRolePayload(
    parseMarkdownDocument(document.text ?? "", document.path),
  );
  const { blocks, headings } = parseGovernedMarkdownBody(body);
  const definitions = new Map(
    blocks
      .filter(({ type }) => type === "definition")
      .map(({ identifier, url }) => [identifier, url]),
  );
  const targets = new Set();
  const visit = (node) => {
    if (node.type === "blockquote") return;
    if (node.type === "link") targets.add(node.url);
    if (node.type === "linkReference")
      targets.add(definitions.get(node.identifier));
    for (const child of node.children ?? []) visit(child);
  };
  let overview = false;
  let owning = false;
  for (const block of blocks) {
    const heading = headings.get(block.position.start.line);
    if (heading && heading.level <= 2) {
      overview = heading.level === 2 && heading.text === "Overview";
      owning = false;
    } else if (heading?.level === 3) {
      owning = overview && heading.text === owningTitle;
    } else if (owning) visit(block);
  }
  return [...targets].filter(Boolean);
}

/** Match visible Markdown headings; examples/comments cannot supply evidence anchors. */
export function hasEvidenceAnchor(text, anchor) {
  if (!anchor) return false;
  return parseMarkdownDocument(text, "evidence.md").headings.some(
    ({ text: heading }) =>
      heading
        .toLowerCase()
        .replace(/[^\p{L}\p{N} _-]/gu, "")
        .replaceAll(" ", "-") === anchor,
  );
}
function hasLocation(
  document,
  value,
  resolvePath,
  { currentOwner = false, ownerRoots = [] } = {},
) {
  if (
    !value ||
    /^(?:none|pending|defer|n\/a)$/iu.test(value) ||
    /\{\{/u.test(value)
  )
    return false;
  return linkTargets(value).every((target) => {
    if (/^https?:\/\/[^\s]+$/u.test(target)) return !currentOwner;
    const candidate = localTarget(document.path, target);
    if (
      !candidate ||
      (currentOwner &&
        (!target.split("#")[0] ||
          !ownerRoots.some((root) => candidate.startsWith(root))))
    )
      return false;
    const anchor = target.includes("#")
      ? target.slice(target.indexOf("#") + 1)
      : undefined;
    if (candidate === document.path && anchor !== undefined)
      return hasEvidenceAnchor(document.text, anchor);
    return resolvePath(candidate, anchor);
  });
}

/** Required PASS or FAIL Evidence rows that `after` adds to every earlier text, whose Input
 * names no candidate commit. Rows already committed keep their bytes and are not judged. */
export function newEvidenceRowFindings(
  beforeTexts,
  after,
  registry = retentionRegistry,
  { isCommit = () => true, documentPath, renames = new Map() } = {},
) {
  const binding = registry.package_contract
    ? (documentPath
        ? packageContractAt(registry, documentPath)
        : registry.package_contract
      )?.evidence
    : undefined;
  if (!binding) return [];
  // A row is already committed only when the same bytes exist in a parent; a row that
  // keeps its ID but changes is judged like a new one. The one exception: a link whose
  // target file was renamed in this commit may follow it. Each relative link is resolved
  // from the document and an old path is mapped to its new one, so a row that differs
  // only by that relocation matches its committed form; any other difference does not.
  const relocated = (row) =>
    !documentPath || !renames.size
      ? JSON.stringify(row)
      : JSON.stringify(
          row.map((cell) =>
            cell.replace(
              /\]\(([^)#\s]+)(#[^)\s]*)?\)/gu,
              (link, target, anchor = "") => {
                if (/^(?:[a-z][a-z0-9+.-]*:|\/)/iu.test(target)) return link;
                const resolved = path.posix.normalize(
                  path.posix.join(path.posix.dirname(documentPath), target),
                );
                return `](/${renames.get(resolved) ?? resolved}${anchor})`;
              },
            ),
          ),
        );
  const committed = beforeTexts.flatMap(
    (text) => parseContractTable(text ?? "", binding, { optional: true }).rows,
  );
  const known = new Set(committed.map((row) => JSON.stringify(row)));
  const knownRelocated = new Set(committed.map(relocated));
  // Identity compares every cell as written; the checks read the earlier column order.
  const rows = parseContractTable(after ?? "", binding, {
    optional: true,
  }).rows;
  // A committed row stays as recorded: each parent's rows must survive unchanged and
  // in their order, so no failure is deleted or rewritten and no earlier PASS is moved
  // below a failure to count as later. New rows may go anywhere.
  const kept = [];
  const afterKeys = rows.map(relocated);
  for (const text of beforeTexts) {
    let cursor = 0;
    for (const row of parseContractTable(text ?? "", binding, {
      optional: true,
    }).rows) {
      const found = afterKeys.indexOf(relocated(row), cursor);
      if (found < 0)
        kept.push(
          `Evidence ${row[0]} was committed and must stay unchanged and in order`,
        );
      else cursor = found + 1;
    }
  }
  return [...new Set(kept)].concat(
    canonicalRows("evidence", binding, rows)
      .filter(
        (row, index) =>
          !known.has(JSON.stringify(rows[index])) &&
          !knownRelocated.has(relocated(rows[index])) &&
          row[7] === "yes" &&
          ["PASS", "FAIL"].includes(row[5]) &&
          // Hex-looking words and dates are not commits; the caller confirms each token.
          !(row[4].match(/\b[0-9a-f]{7,40}\b/gu) ?? []).some((token) =>
            isCommit(token),
          ),
      )
      .map(
        ([id]) =>
          `Evidence ${id} is new and its Input must name the candidate commit`,
      ),
  );
}

/** Pure package linkage validation; resolvePath verifies local evidence/owner existence. */
export function auditPackageTraceability(
  packages,
  {
    registry = retentionRegistry,
    resolvePath,
    resolveCancellationDecision = () => ({ verified: false }),
    resolveCriterionAcceptance = () => ({ verified: false }),
    // Reads an owner document's status; undefined means unknown and is not judged here.
    resolveOwnerStatus = () => undefined,
    resolveOwningRequirement = (candidate) =>
      resolvePath(candidate) ? resolveOwnerStatus(candidate) : null,
  } = {},
) {
  if (typeof resolvePath !== "function")
    throw new TypeError("resolvePath is required");
  const findings = [];
  for (const pkg of packages) {
    if (!pkg.spec) continue;
    // A package opened before the current form keeps its own tables and headings.
    const contract = packageContractAt(registry, pkg.spec.path);
    const currentForm = isCurrentForm("plan", contract.plan);
    const add = (document, reason) =>
      findings.push({ path: document.path, reason });
    const semantics = profileAtPath(registry, pkg.spec.path).lifecycle
      .semantics;
    if (semantics.approved.includes(pkg.spec.status)) {
      for (const target of owningRequirementTargets(
        pkg.spec,
        currentForm ? "Goal" : "Owning Requirements",
      )) {
        const candidate = localTarget(pkg.spec.path, target);
        const reportOwner = (reason) =>
          findings.push({
            path: pkg.spec.path,
            code: "owning-requirement",
            targetPath: candidate,
            reason,
          });
        if (!candidate) {
          reportOwner(
            `Owning requirement ${target} needs a local current owner`,
          );
          continue;
        }
        let profile;
        try {
          profile = profileAtPath(registry, candidate);
        } catch {
          // Ungoverned or ambiguously classified files cannot own a requirement.
        }
        if (!profile || profile.id.startsWith("reference/")) {
          reportOwner(
            `Owning requirement ${target} lacks a current approved contract`,
          );
          continue;
        }
        const ownerStatus = resolveOwningRequirement(candidate);
        if (ownerStatus === null)
          reportOwner(
            `Owning requirement ${target} does not resolve to a current document`,
          );
        else if (!profile.lifecycle.semantics.approved.includes(ownerStatus))
          reportOwner(
            `Owning requirement ${target} lacks a current approved contract`,
          );
      }
    }
    // An open Spec cites only current documents as normative; a retired one is history.
    if (!["superseded", "cancelled"].includes(pkg.spec.status)) {
      const normative = sectionText(
        pkg.spec.text ?? "",
        currentForm ? "Overview/Goal" : "References/Normative and Evidence",
      );
      for (const target of linkTargets(normative).filter(
        (value) => value !== normative,
      )) {
        const status = resolveOwnerStatus(localTarget(pkg.spec.path, target));
        if (RETIRED_OWNER_STATES.has(status))
          add(
            pkg.spec,
            currentForm
              ? `Normative reference ${target} is ${status}; link its current owner instead`
              : `Normative reference ${target} is ${status}; cite it under Historical and Navigation`,
          );
      }
    }
    const checkArtifactIdentity = (document) => {
      const expected = expectedArtifactId({ path: document.path, registry });
      const actual = document.artifact_id;
      if (actual !== expected)
        add(
          document,
          `Frontmatter artifact_id must equal path-derived ${String(expected)}; found ${String(actual)}`,
        );
    };
    const read = (document, kind, optional = false) => {
      if (typeof document.text !== "string") {
        add(document, "Missing document text");
        return { rows: [], present: false };
      }
      const binding = contract[kind];
      let parsed = parseContractTable(document.text, binding, {
        optional,
      });
      for (const error of parsed.errors) add(document, error);
      parsed = { ...parsed, rows: canonicalRows(kind, binding, parsed.rows) };
      if (
        !parsed.errors.length &&
        kind === "plan" &&
        binding.columns[0] === "Work Unit"
      )
        parsed = {
          ...parsed,
          rows: parsed.rows.map((row) => {
            const [id, criteria, work, dependencies, task, verification] = row;
            if (!dependencies || !verification)
              add(
                document,
                `Work unit ${id} needs Dependencies and Verification`,
              );
            return Object.assign([id, criteria, work, task], {
              dependencies,
              verification,
              cells: row.cells,
            });
          }),
        };
      if (
        !parsed.errors.length &&
        kind === "evidence" &&
        binding.columns[1] === "Criteria"
      )
        parsed = {
          ...parsed,
          rows: parsed.rows.map((row) => {
            const [id, criteria, unit, ...rest] = row;
            return Object.assign([id, unit, criteria, ...rest], {
              cells: row.cells,
            });
          }),
        };
      return parsed;
    };
    const complete = packageCloseoutRequested(pkg, registry);
    checkArtifactIdentity(pkg.spec);
    const plan = pkg.members.find(
      (member) => member.path === `${pkg.path}/plan.md`,
    );
    if (!plan) {
      add(pkg.spec, "Missing Plan for acceptance coverage");
      continue;
    }
    checkArtifactIdentity(plan);
    const design = pkg.members.find(
      (member) => member.path === `${pkg.path}/design.md`,
    );
    if (design) checkArtifactIdentity(design);
    for (const document of [pkg.spec, plan])
      if (read(document, "promotion", true).present)
        add(document, "Only the final Task may own promotion receipts");
    const criteria = new Map();
    const units = new Map();
    const evidenceIds = new Set();
    const planned = new Set();
    const passed = new Set();
    const blocked = new Set();
    const passedByTask = new Map();
    const acceptanceDecisions = new Map();
    // Every observation row in the package, for cross-Task failure resolution.
    const packageEvidence = new Map();
    const failures = [];
    const acceptedRows = [];
    const decisionOwners = new Map();
    const parents = { spec: pkg.spec, plan };
    const acceptanceBinding = contract.acceptance;
    const criterionRule = identifierRule(acceptanceBinding, parents);
    for (const [rawId, outcome, required] of read(pkg.spec, "acceptance")
      .rows) {
      const id = rawId;
      if (!criterionRule.matches(id) || criteria.has(id))
        add(
          pkg.spec,
          `Invalid or duplicate criterion ${id}; expected ${criterionRule.expected}`,
        );
      if (!outcome || !["yes", "no", "true", "false"].includes(required))
        add(pkg.spec, `Invalid criterion ${id} outcome/Required`);
      criteria.set(id, required === "yes" || required === "true");
    }
    const tasks = pkg.members
      .filter((member) =>
        /\/01\.tasks\/tsk-\d{4}-[^/]+\.md$/u.test(member.path),
      )
      .sort((a, b) => a.path.localeCompare(b.path));
    const taskPaths = new Set(tasks.map((task) => task.path));
    const checkRefs = (document, value) => {
      const refs = references(value);
      if (!refs.length || new Set(refs).size !== refs.length)
        add(document, "Missing or duplicate criterion references");
      for (const ref of refs)
        if (!criteria.has(ref))
          add(
            document,
            `Reference to unknown criterion ${ref}; expected a declared ${criterionRule.expected}`,
          );
      return refs;
    };
    const planBinding = contract.plan;
    const unitRule = identifierRule(planBinding, parents);
    // The current form declares each check once, in the Spec or the Plan, and a
    // work unit selects the checks it runs by their IDs.
    const checkIds = new Set();
    if (currentForm)
      for (const [kind, document] of [
        ["spec_checks", pkg.spec],
        ["plan_checks", plan],
      ]) {
        const checkRule = identifierRule(contract[kind], parents);
        for (const row of read(document, kind).rows) {
          const [checkId] = row;
          if (!checkRule.matches(checkId) || checkIds.has(checkId))
            add(
              document,
              `Invalid or duplicate check ${checkId}; expected ${checkRule.expected}`,
            );
          if (row.some((cell) => !cell))
            add(document, `Check ${checkId} needs every cell`);
          checkIds.add(checkId);
        }
      }
    const unitShape = new RegExp(
      `(?<![A-Za-z0-9-])${escapeExpression(String(plan.artifact_id))}-${escapeExpression(planBinding.identifier.prefix)}-(?:${planBinding.identifier.ordinal_pattern})(?![0-9])`,
      "gu",
    );
    const dependsOn = new Map();
    for (const row of read(plan, "plan").rows) {
      const [rawId, value, work, taskLinks] = row;
      const id = rawId;
      if (!unitRule.matches(id) || units.has(id))
        add(
          plan,
          `Invalid or duplicate work unit ${id}; expected ${unitRule.expected}`,
        );
      const refs = checkRefs(plan, value);
      if (!work) add(plan, `Work unit ${id} has no work description`);
      const linked = linkTargets(taskLinks).map((target) =>
        localTarget(plan.path, target),
      );
      if (!linked.length || linked.some((target) => !taskPaths.has(target)))
        add(plan, `Work unit ${id} has an unresolved Task reference`);
      units.set(id, { refs, tasks: linked });
      for (const ref of refs) planned.add(ref);
      // The earlier form's Dependencies cell is prose that may name units; the
      // current Depends On cell is `none` or a list of this Plan's units.
      const dependencies = row.dependencies ?? "";
      if (
        currentForm &&
        dependencies !== "none" &&
        references(dependencies).some((ref) => !unitRule.matches(ref))
      )
        add(
          plan,
          `Work unit ${id} Depends On must be none or this Plan's work units`,
        );
      dependsOn.set(id, [...new Set(dependencies.match(unitShape) ?? [])]);
      if (currentForm) {
        const { "Write Scope": writeScope, Checks: checks } = row.cells;
        if (!writeScope || writeScope === "none")
          add(plan, `Work unit ${id} needs a Write Scope`);
        const selected = !checks || checks === "none" ? [] : references(checks);
        if (!selected.length) add(plan, `Work unit ${id} needs Checks`);
        for (const ref of selected)
          if (!checkIds.has(ref))
            add(plan, `Work unit ${id} names undeclared check ${ref}`);
      }
    }
    // Work units form a directed acyclic graph: every edge names a declared unit,
    // no unit waits for itself, and no chain returns to where it started.
    for (const [id, targets] of dependsOn)
      for (const target of targets)
        if (target === id) add(plan, `Work unit ${id} depends on itself`);
        else if (!dependsOn.has(target))
          add(plan, `Work unit ${id} depends on unknown unit ${target}`);
    const visited = new Set();
    const visit = (id, trail) => {
      if (trail.includes(id)) {
        const cycle = [...trail.slice(trail.indexOf(id)), id];
        add(plan, `Work unit dependencies form a cycle: ${cycle.join(" -> ")}`);
        return;
      }
      if (visited.has(id)) return;
      for (const target of dependsOn.get(id) ?? [])
        if (target !== id && dependsOn.has(target))
          visit(target, [...trail, id]);
      visited.add(id);
    };
    for (const id of dependsOn.keys()) visit(id, []);
    // Prior forecasts in the Plan and their observations in the Tasks (D09).
    if (contract.forecast)
      findings.push(
        ...forecastFindings({
          plan,
          tasks,
          contract,
          unitIds: new Set(units.keys()),
          unitRule: identifierRule(contract.forecast, parents).matches,
        }),
      );
    const started =
      semantics.approved.includes(pkg.spec.status) ||
      pkg.members.some((member) =>
        profileAtPath(
          registry,
          member.path,
        ).lifecycle.semantics.implementing.includes(member.status),
      );
    if (started)
      for (const [id, required] of criteria)
        if (required && !planned.has(id))
          add(plan, `Required criterion ${id} has no planned coverage`);
    // Fixed-width Task ordinals make the lexically last Task the single final receipt owner.
    const finalTask = tasks.at(-1);
    for (const task of tasks) {
      checkArtifactIdentity(task);
      const execution = effectiveTaskExecutionState(
        task,
        registryAt(registry, task.path),
      );
      findings.push(...execution.findings);
      const taskSemantics = profileAtPath(registry, task.path).lifecycle
        .semantics;
      const taskComplete = taskSemantics.completed.includes(execution.state);
      const cancelled =
        Boolean(contract.cancellation) && task.status === "cancelled";
      passedByTask.set(task.path, new Set());
      const taskParents = { ...parents, task };
      const evidenceBinding = contract.evidence;
      const evidenceRule = identifierRule(evidenceBinding, taskParents);
      const ownEvidence = new Map();
      const evidence = read(task, "evidence");
      const evidencePath = resolvePath;
      for (const row of evidence.rows) {
        const [
          id,
          unitId,
          value,
          command,
          scope,
          result,
          location,
          requiredCell,
          resolvesCell,
        ] = row;
        if (row.cells) {
          // The current form records how the observation was made and how it ended.
          const { Method: method, Exit: exit, Required: required } = row.cells;
          const tool = row.cells["Tool and Config"];
          if (!["true", "false"].includes(required))
            add(task, `Evidence ${id} Required must be true or false`);
          if (!["automated", "review", "observation"].includes(method))
            add(
              task,
              `Evidence ${id} Method must be automated, review or observation`,
            );
          if (exit !== "none" && !/^-?[0-9]+$/u.test(exit ?? ""))
            add(task, `Evidence ${id} Exit must be an exit status or none`);
          // A check that did not run has no exit status; 0 would read as a pass.
          if (
            ["NOT_RUN", "CANCELLED", "DEFER", "NOT_APPLICABLE"].includes(
              result,
            ) &&
            exit !== "none"
          )
            add(
              task,
              `Evidence ${id} ${result} has no exit status; Exit must be none`,
            );
          if (
            method === "automated" &&
            (row.cells.Command ?? "none") === "none"
          )
            add(task, `Evidence ${id} automated Method needs its Command`);
          // A command that ran and was judged has an exit status to record.
          if (
            method === "automated" &&
            ["PASS", "FAIL"].includes(result) &&
            exit === "none"
          )
            add(task, `Evidence ${id} automated ${result} needs its Exit`);
          if (!tool)
            add(task, `Evidence ${id} requires Tool and Config or none`);
        } else if (!["yes", "no"].includes(requiredCell))
          add(task, `Evidence ${id} Required must be yes or no`);
        if (!resolvesCell)
          add(task, `Evidence ${id} requires Resolves or none`);
        const rowRequired = requiredCell !== "no";
        const resolves =
          resolvesCell && resolvesCell !== "none"
            ? references(resolvesCell)
            : [];
        if (!evidenceRule.matches(id) || evidenceIds.has(id))
          add(
            task,
            `Invalid or duplicate evidence ${id}; expected ${evidenceRule.expected}`,
          );
        evidenceIds.add(id);
        const refs = checkRefs(task, value);
        const [state] = result.split(":");
        const linked =
          state === "PASS" && hasLocation(task, location, evidencePath);
        ownEvidence.set(id, { unitId, result, location, refs, scope, linked });
        // Insertion order is Task ordinal, then row order: what "later" means for Resolves.
        packageEvidence.set(id, {
          task,
          state,
          unitId,
          refs,
          linked,
          resolves,
          cancelled,
          order: packageEvidence.size,
        });
        // A recorded failure of a required criterion cannot be waived by marking it optional.
        if (
          !rowRequired &&
          ["FAIL", "ERROR", "CANCELLED", "DEFER", "NOT_RUN"].includes(state) &&
          refs.some((ref) => criteria.get(ref))
        )
          add(
            task,
            `Evidence ${id} fails a required criterion, so Required must be yes`,
          );
        const unit = units.get(unitId);
        if (!unit)
          add(
            task,
            `Evidence ${id} references unknown unit ${unitId}; expected a declared ${unitRule.expected}`,
          );
        else {
          if (!unit.tasks.includes(task.path))
            add(task, `Evidence ${id} Task is not assigned to ${unitId}`);
          for (const ref of refs)
            if (!unit.refs.includes(ref))
              add(
                task,
                `Evidence ${id} criterion ${ref} is outside unit ${unitId}`,
              );
        }
        if (
          !contract.evidence.result_states.includes(state) ||
          result.includes(":")
        )
          add(task, `Evidence ${id} has invalid Result ${result}`);
        if (!command || !scope || !location)
          add(task, `Evidence ${id} requires command, scope and Location`);
        // Shared memory is decision context; evidence cites the original record.
        if (
          /\.workspace-memory|\bmem-[0-9a-f]{8}-/u.test(
            `${command} ${scope} ${location}`,
          )
        )
          add(
            task,
            `Evidence ${id} cannot cite shared memory; record the original source`,
          );
        // .workspace content is ignored scratch: it exists only on the machine that made it.
        const scratch = (target) =>
          [target, localTarget(task.path, target) ?? ""].some((value) =>
            /^(?:\.\/)?\.workspace\//u.test(value),
          );
        if (linkTargets(location).some(scratch))
          add(
            task,
            `Evidence ${id} Location cannot be .workspace scratch; move the record to the Task`,
          );
        if (state === "PASS" && !linked)
          add(
            task,
            `Evidence ${id} PASS Location must resolve to actual evidence`,
          );
        // A required NOT_RUN is a failure; the resolution check below owns it.
        if (taskComplete && state === "NOT_RUN" && !rowRequired)
          add(task, `Completed Task has unobserved evidence ${id}`);
        for (const ref of refs) {
          if (
            !cancelled &&
            linked &&
            unit?.refs.includes(ref) &&
            unit.tasks.includes(task.path)
          ) {
            passed.add(ref);
            passedByTask.get(task.path).add(ref);
          }
          // A failure blocks until a later linked PASS resolves it.
          const failing = [
            "FAIL",
            "ERROR",
            "CANCELLED",
            "DEFER",
            "NOT_RUN",
          ].includes(state);
          if (!cancelled && rowRequired && failing)
            failures.push({ id, ref, task, taskComplete });
          if (
            taskComplete &&
            criteria.get(ref) &&
            rowRequired &&
            state === "NOT_APPLICABLE"
          )
            add(
              task,
              `Required criterion ${ref} needs PASS before Task completion`,
            );
        }
      }
      const decisions = contract.criterion_acceptance
        ? parseContractTable(task.text ?? "", contract.criterion_acceptance, {
            optional: true,
          })
        : { rows: [], errors: [], present: false };
      for (const error of decisions.errors) add(task, error);
      for (const row of canonicalRows(
        "criterion_acceptance",
        contract.criterion_acceptance,
        decisions.rows,
      )) {
        const [rawCriterion, acceptance, cited, basis] = row;
        const criterion = rawCriterion;
        if (row.cells) {
          // The operator's intent and the decision agree; a decision names who made it.
          const { Intent: intent } = row.cells;
          const agreeing = {
            accepted: "accept",
            rejected: "reject",
            "not-required": "not-required",
          };
          if (
            !["accept", "reject", "not-required", "undecided"].includes(intent)
          )
            add(
              task,
              `Acceptance of ${criterion} has invalid Intent ${intent}`,
            );
          else if (agreeing[acceptance] && agreeing[acceptance] !== intent)
            add(
              task,
              `Acceptance of ${criterion} is ${acceptance} but Intent is ${intent}`,
            );
          if (
            ["accepted", "rejected", "not-required"].includes(acceptance) &&
            [basis, row.cells["Accepted By"]].some(
              (cell) => !cell || cell === "none",
            )
          )
            add(
              task,
              `Acceptance of ${criterion} ${acceptance} needs its Decision and Accepted By`,
            );
          if (!row.cells["Current Owner"])
            add(task, `Acceptance of ${criterion} requires a Current Owner`);
          if (!row.cells["Reassigned To"])
            add(
              task,
              `Acceptance of ${criterion} requires Reassigned To or none`,
            );
        }
        if (!criteria.has(criterion))
          add(task, `Acceptance names unknown criterion ${criterion}`);
        // A cancelled Task's decision no longer owns the criterion it handed on. A later Task
        // that records a regression may take a completed Task's decision over; the completed
        // Task's row stays as recorded and the latest row is the current decision.
        if (!cancelled) {
          const owner = decisionOwners.get(criterion);
          if (owner && !owner.complete)
            add(
              task,
              `Criterion ${criterion} already has an acceptance decision in ${owner.path}`,
            );
          else if (owner) {
            acceptanceDecisions.set(criterion, []);
            for (let index = acceptedRows.length - 1; index >= 0; index -= 1)
              if (acceptedRows[index].criterion === criterion)
                acceptedRows.splice(index, 1);
          }
          decisionOwners.set(criterion, {
            path: task.path,
            complete: taskComplete,
          });
        }
        if (!contract.evidence.acceptance_states.includes(acceptance))
          add(
            task,
            `Acceptance of ${criterion} has invalid state ${acceptance}`,
          );
        if (!basis) add(task, `Acceptance of ${criterion} requires a Basis`);
        const refs = cited === "none" ? [] : references(cited);
        for (const ref of refs)
          if (!ownEvidence.get(ref)?.refs.includes(criterion))
            add(
              task,
              `Acceptance of ${criterion} cites ${ref}, not this Task's evidence for it`,
            );
        const support = refs
          .map((ref) => [ref, ownEvidence.get(ref)])
          .find(
            ([, observed]) =>
              observed?.linked && observed.refs.includes(criterion),
          );
        if (acceptance === "accepted" && !support)
          add(
            task,
            `Accepted ${criterion} needs this Task's linked PASS evidence`,
          );
        if (acceptance === "accepted" && !cancelled)
          acceptedRows.push({ task, criterion, closed: taskComplete });
        if (taskComplete && ["pending", "rejected"].includes(acceptance))
          add(task, `Completed Task cannot leave ${criterion} ${acceptance}`);
        if (
          !cancelled &&
          acceptance !== "accepted" &&
          acceptance !== "not-required"
        )
          blocked.add(criterion);
        if (complete && criteria.get(criterion) && !cancelled) {
          const recorded = acceptanceDecisions.get(criterion) ?? [];
          let verified = false;
          if (acceptance === "accepted" && support) {
            const [evidenceId, observed] = support;
            try {
              const observation = resolveCriterionAcceptance({
                criterionId: criterion,
                taskPath: task.path,
                evidenceId,
                unitId: observed.unitId,
                input: observed.scope,
                location: observed.location,
              });
              if (typeof observation?.then === "function") {
                void Promise.resolve(observation).catch(() => {});
                add(
                  task,
                  `Criterion ${criterion} requires a synchronous verified acceptance source`,
                );
              } else verified = observation?.verified === true;
            } catch {
              add(
                task,
                `Criterion ${criterion} acceptance source could not be verified`,
              );
            }
          }
          recorded.push({ verified });
          acceptanceDecisions.set(criterion, recorded);
        }
      }
      for (const item of execution.items) {
        const unit = units.get(item.unit);
        if (!unit?.tasks.includes(task.path))
          add(
            task,
            `Execution item ${item.id} needs an assigned Plan unit ${item.unit}`,
          );
        // The current form has no Evidence column: an item's evidence is this
        // Task's rows for its unit, and a completed item needs one linked PASS.
        if (item.evidence === undefined) {
          const derived = [...ownEvidence.values()].filter(
            (observed) => observed.unitId === item.unit,
          );
          if (
            item.status === "completed" &&
            !derived.some(
              (observed) => observed.result === "PASS" && observed.linked,
            )
          )
            add(
              task,
              `Completed execution item ${item.id} needs a linked PASS for ${item.unit}`,
            );
          if (item.status === "cancelled" && execution.state !== "cancelled")
            add(
              task,
              `Cancelled execution item ${item.id} requires whole-Task cancellation and reassignment authority`,
            );
          continue;
        }
        const refs = item.evidence === "none" ? [] : references(item.evidence);
        if (new Set(refs).size !== refs.length)
          add(task, `Execution item ${item.id} repeats Evidence`);
        for (const ref of refs) {
          const observed = ownEvidence.get(ref);
          if (!observed || observed.unitId !== item.unit)
            add(
              task,
              `Execution item ${item.id} Evidence ${ref} must belong to its Task and Unit`,
            );
          else if (
            item.status === "completed" &&
            (observed.result !== "PASS" ||
              !hasLocation(task, observed.location, resolvePath))
          )
            add(
              task,
              `Completed execution item ${item.id} needs accepted PASS Evidence`,
            );
        }
        if (item.status === "completed" && !refs.length)
          add(task, `Completed execution item ${item.id} requires Evidence`);
        // The existing authenticated cancellation contract owns a whole Task.
        // An item cannot shrink that scope or bypass required reassignment.
        if (item.status === "cancelled" && execution.state !== "cancelled")
          add(
            task,
            `Cancelled execution item ${item.id} requires whole-Task cancellation and reassignment authority`,
          );
      }
      const promotion = read(
        task,
        "promotion",
        !(complete && task === finalTask),
      );
      if (promotion.present && task !== finalTask)
        add(task, "Only the final Task may own promotion receipts");
      const meanings = new Set();
      for (const [
        meaning,
        owner,
        disposition,
        target,
        consumers,
        verification,
        acceptedBy,
        residual,
      ] of promotion.rows) {
        if (!meaning || meanings.has(meaning))
          add(task, "Missing or duplicate promotion Meaning");
        meanings.add(meaning);
        // A promoted meaning names what carries it, the check that confirmed it and the
        // acceptance it rests on; consumers and residual may be none but are stated.
        if (
          disposition === "promoted" &&
          [target, verification, acceptedBy].some(
            (cell) => !cell || /^none$/iu.test(cell),
          )
        )
          add(
            task,
            `Promotion of ${meaning} needs its Target, Verification and Accepted By`,
          );
        if (consumers === "" || residual === "")
          add(
            task,
            `Promotion of ${meaning} states Consumer Update and Residual, or none`,
          );
        if (disposition === "none") {
          if (meaning !== "execution-only" || owner !== "none")
            add(
              task,
              "Promotion none is limited to execution-only meaning and Owner none",
            );
        } else if (
          disposition !== "promoted" ||
          !hasLocation(task, owner, resolvePath, {
            currentOwner: true,
            ownerRoots: contract.promotion.owner_roots,
          })
        )
          add(
            task,
            "Promotion Owner must resolve to a current durable path with disposition promoted",
          );
        else
          for (const target of linkTargets(owner)) {
            const status = resolveOwnerStatus(localTarget(task.path, target));
            if (RETIRED_OWNER_STATES.has(status))
              add(
                task,
                `Promotion Owner ${target} is ${status}, so it is not a current owner`,
              );
          }
      }
      // The Plan plans each durable meaning; the final receipt closes it at the same owner.
      if (complete && task === finalTask && contract.promotion_plan) {
        const planned = parseContractTable(
          plan?.text ?? "",
          contract.promotion_plan,
          {
            optional: true,
          },
        );
        for (const error of planned.errors) add(plan ?? task, error);
        if (!planned.present)
          add(plan ?? task, "Completed package needs the Plan promotion table");
        const owners = (document, value) =>
          value.toLowerCase() === "none"
            ? ["none"]
            : linkTargets(value)
                .map((target) =>
                  localTarget(document.path, target.split("#")[0]),
                )
                .sort();
        for (const [meaning, owner] of planned.rows) {
          const receipt = promotion.rows.find(([closed]) => closed === meaning);
          if (!receipt)
            add(task, `Promotion receipt omits planned meaning ${meaning}`);
          else if (
            JSON.stringify(owners(plan, owner)) !==
            JSON.stringify(owners(task, receipt[1]))
          )
            add(
              task,
              `Promotion receipt closes ${meaning} at a different owner than the Plan`,
            );
        }
      }
    }
    const resolvedBy = new Map();
    const failureIds = new Set(failures.map((failure) => failure.id));
    for (const [id, row] of packageEvidence)
      for (const target of row.resolves) {
        const failed = packageEvidence.get(target);
        if (
          !failed ||
          !failureIds.has(target) ||
          !row.linked ||
          row.cancelled ||
          row.order <= failed.order ||
          // A PASS repeats the failed check only within the same work unit.
          row.unitId !== failed.unitId ||
          failed.refs.some((ref) => !row.refs.includes(ref)) ||
          resolvedBy.has(target)
        )
          add(
            row.task,
            `Evidence ${id} cannot resolve ${target}; it must be a later linked PASS of an open Task in the same work unit for the same criteria as an unresolved required failure`,
          );
        else resolvedBy.set(target, id);
      }
    // An operator's intent to accept is kept as `pending` until the failure is resolved. A
    // regression recorded by a later Task against a completed Task's acceptance is answered
    // in that later Task: it takes the decision over as `pending`.
    for (const { task, criterion, closed } of acceptedRows) {
      const open = failures.find(
        (failure) => failure.ref === criterion && !resolvedBy.has(failure.id),
      );
      if (open && closed && open.task !== task)
        add(
          open.task,
          `Required failure ${open.id} reopens ${criterion}, accepted in ${task.path}; record a pending decision for ${criterion} in this Task`,
        );
      else if (open)
        add(
          task,
          `Accepted ${criterion} has unresolved required failure ${open.id}; keep it pending until a later PASS resolves it`,
        );
    }
    for (const failure of failures) {
      if (resolvedBy.has(failure.id)) continue;
      blocked.add(failure.ref);
      if (failure.taskComplete && criteria.get(failure.ref))
        add(
          failure.task,
          `Required criterion ${failure.ref} needs PASS before Task completion`,
        );
    }
    if (contract.cancellation) {
      for (const task of tasks) {
        const cancelled = task.status === "cancelled";
        const table = parseContractTable(
          task.text ?? "",
          contract.cancellation,
          {
            optional: !cancelled,
          },
        );
        for (const error of table.errors) add(task, error);
        if (!cancelled) {
          // A decision row may be recorded before the status change it authorizes,
          // but a completed Task cannot also carry one.
          if (table.present && task.status === "completed")
            add(task, "A completed Task cannot own a cancellation decision");
          continue;
        }
        if (table.rows.length !== 1) {
          add(
            task,
            "Cancelled Task needs exactly one owned cancellation decision",
          );
          continue;
        }
        const [owner, reason, decision, declared, reassigned] = table.rows[0];
        if (owner !== task.artifact_id || !reason.trim() || !decision.trim())
          add(
            task,
            "Cancellation requires its own Task identity, reason and decision",
          );
        const required = [
          ...new Set(
            [...units.values()]
              .filter((unit) => unit.tasks.includes(task.path))
              .flatMap((unit) => unit.refs)
              .filter((ref) => criteria.get(ref)),
          ),
        ].sort();
        const claimed = declared === "none" ? [] : references(declared).sort();
        if (JSON.stringify(required) !== JSON.stringify(claimed))
          add(
            task,
            "Cancellation Required Criteria must equal its planned required criteria",
          );
        const targets = tasks.filter(
          (candidate) => candidate.artifact_id === reassigned,
        );
        const target = targets.length === 1 ? targets[0] : null;
        if (
          required.length &&
          (!target || target === task || target.status === "cancelled")
        )
          add(
            task,
            "Cancellation reassignment needs a distinct noncancelled Task in this package",
          );
        if (!required.length && reassigned !== "none")
          add(
            task,
            "Cancellation without required criteria uses Reassigned To none",
          );
        for (const ref of required) {
          if (
            !target ||
            ![...units.values()].some(
              (unit) =>
                unit.refs.includes(ref) && unit.tasks.includes(target.path),
            )
          )
            add(
              task,
              `Cancellation reassignment of ${ref} must match the Plan`,
            );
          if (complete && !passedByTask.get(target?.path)?.has(ref))
            add(
              task,
              `Cancellation reassignment of ${ref} needs the target Task's PASS`,
            );
        }
        for (const action of [
          "cancel-task",
          ...required.map((ref) => `reassign:${reassigned}:${ref}`),
        ]) {
          if (
            resolveCancellationDecision({ decision }, task.path, action)
              ?.verified !== true
          )
            add(task, `Cancellation requires verified ${action} authority`);
        }
      }
    }
    if (complete) {
      if (!finalTask)
        add(
          pkg.spec,
          "Completed package requires a final Task promotion receipt",
        );
      for (const [id, required] of criteria)
        if (required && (!passed.has(id) || blocked.has(id)))
          add(
            pkg.spec,
            `Required criterion ${id} needs PASS evidence without unresolved FAIL, ERROR, CANCELLED, DEFER or NOT_RUN`,
          );
      if (contract.criterion_acceptance)
        for (const [id, required] of criteria) {
          const decisions = acceptanceDecisions.get(id) ?? [];
          if (required && (decisions.length !== 1 || !decisions[0].verified))
            add(
              pkg.spec,
              `Required criterion ${id} needs a unique verified accepted decision for its verification input`,
            );
        }
    }
  }
  return findings;
}
