import { parseContractTable } from "./contract-table.mjs";
import { canonicalRows, packageContractAt } from "./package-form.mjs";

const taskPath = /\/01\.tasks\/tsk-[0-9]{4}-[^/]+\.md$/u;

/** Current Task item rows own execution. */
export function effectiveTaskExecutionState(
  task,
  registry,
  { allowSummaryMismatch = false } = {},
) {
  const findings = [];
  const add = (reason) => findings.push({ path: task.path, reason });
  const binding = registry.package_contract
    ? packageContractAt(registry, task.path)?.execution_items
    : undefined;
  // A summary filled in by a reader is not an authored frontmatter value.
  const authored = task.statusDerived ? undefined : task.status;
  if (!binding || !taskPath.test(task.path))
    return { state: task.status, items: [], findings };
  const text = task.text ?? "";
  const parsed = parseContractTable(text, binding, {
    optional: true,
  });
  for (const error of parsed.errors) add(error);
  if (!parsed.present && authored === undefined)
    add(`Task needs frontmatter status or the ${binding.heading} table`);
  if (!parsed.present && !findings.length)
    return { state: task.status, items: [], findings };
  const ids = new Set();
  const items = canonicalRows("execution_items", binding, parsed.rows).map(
    (row) => {
      const [id, unit, status, blocker, evidence] = row;
      if (!/^ITEM-[0-9]+$/u.test(id) || ids.has(id))
        add(`Invalid or duplicate execution item ${id}`);
      ids.add(id);
      if (!binding.states.includes(status))
        add(`Invalid execution item status ${status}`);
      if (!blocker || (status === "blocked" && blocker === "none"))
        add(
          `Execution item ${id} requires a Blocker; blocked items cannot use none`,
        );
      // The current form names an Owner and leaves evidence to the Task's rows.
      if (row.cells) {
        if (!row.cells.Owner) add(`Execution item ${id} requires an Owner`);
      } else if (!evidence)
        add(`Execution item ${id} requires Evidence or none`);
      return { id, unit, status, blocker, evidence };
    },
  );
  const remaining = items.filter(
    ({ status }) => !["completed", "cancelled"].includes(status),
  );
  const state = remaining.length
    ? binding.priority.find((status) =>
        remaining.some((item) => item.status === status),
      )
    : items.length && items.every(({ status }) => status === "cancelled")
      ? "cancelled"
      : "completed";
  // Items own the state. Only a prior-generation closed Task still carries the
  // summary it was closed with, and that value must still agree with its items.
  if (authored === undefined) {
    if (items.length < 2)
      add(
        `${binding.heading} needs two or more items; single work uses frontmatter status`,
      );
  } else if (!allowSummaryMismatch && state !== authored)
    add(`Task status must equal derived ${state}, received ${authored}`);
  return { state: findings.length ? null : state, items, findings };
}

/** Readers that compare member states see a multi-item Task's computed summary. */
export function withDerivedTaskStatus(document, registry) {
  if (document?.status !== undefined || !taskPath.test(document?.path ?? ""))
    return document;
  const { state } = effectiveTaskExecutionState(document, registry);
  // An unreadable item table reads as blocked; the package audits report its findings.
  return { ...document, status: state ?? "blocked", statusDerived: true };
}

function specProfile(pkg, registry) {
  return registry.profiles.find((profile) =>
    profile.match.path_regexes.some((pattern) =>
      new RegExp(pattern, "u").test(pkg.spec?.path ?? ""),
    ),
  );
}

export function taskOwnedPackage(pkg, registry) {
  return registry.package_contract?.execution_owner === "task";
}

/** Whether a Task or item state is refused under a Spec or Plan that is not approved.
 * A document back in review keeps stopped and earlier finished work; starting or
 * continuing waits for the new approval.
 * ponytail: one revision cannot show a Task finished during the review; the
 * closeout check still refuses the final Task. Compare revisions if that matters. */
export function needsParentApproval(state, parentStatus) {
  return (
    ["ready", "in-progress"].includes(state) ||
    (["blocked", "completed"].includes(state) && parentStatus !== "in-review")
  );
}

/** Derive the read-only package view; Spec and Plan files author approval only. */
export function derivePackageExecutionSummary(
  pkg,
  registry,
  { closeoutValid = false, allowSummaryMismatch = false } = {},
) {
  const findings = [];
  const add = (document, reason) =>
    findings.push({ path: document.path, reason });
  const plan = pkg.members.find(
    (document) => document.path === `${pkg.path}/plan.md`,
  );
  const tasks = pkg.members.filter((document) => taskPath.test(document.path));
  if (!pkg.spec || !plan)
    return {
      state: null,
      findings: [{ path: pkg.path, reason: "Missing direct Spec/Plan owner" }],
    };
  const design = pkg.members.find(
    (document) => document.path === `${pkg.path}/design.md`,
  );
  const documents = [pkg.spec, ...(design ? [design] : []), plan, ...tasks];
  const ids = new Set();
  for (const document of documents) {
    if (!document.artifact_id || ids.has(document.artifact_id))
      add(document, "Missing or duplicate relationship identity");
    ids.add(document.artifact_id);
    if (document === pkg.spec) continue;
    const owner = [design, plan].includes(document) ? pkg.spec : plan;
    if (
      !Array.isArray(document.parent_ids) ||
      document.parent_ids.length !== 1 ||
      document.parent_ids[0] !== owner.artifact_id
    )
      add(
        document,
        "Exactly one correctly typed direct parent is required; cycle/duplicate/wrong owner rejected",
      );
  }
  const executions = tasks.map((task) =>
    effectiveTaskExecutionState(task, registry, { allowSummaryMismatch }),
  );
  findings.push(...executions.flatMap((execution) => execution.findings));
  const states = executions.flatMap((execution) =>
    execution.items.length
      ? execution.items.map((item) => item.status)
      : [execution.state],
  );
  const cancelledTrace = tasks.some((task, index) => {
    const cancelled =
      executions[index].items.some((item) => item.status === "cancelled") ||
      executions[index].state === "cancelled";
    if (cancelled && typeof task.executionStarted !== "boolean")
      add(
        task,
        "Cancelled execution requires observed Task history before deriving progress",
      );
    return cancelled && task.executionStarted === true;
  });
  const approved = registry.profiles.find(
    (profile) => profile.id === "sdlc/spec",
  ).lifecycle.semantics.approved;
  const planApproved = registry.profiles.find(
    (profile) => profile.id === "sdlc/plan",
  ).lifecycle.semantics.approved;
  const designApproved = registry.profiles.find(
    (profile) => profile.id === "sdlc/design",
  )?.lifecycle.semantics.approved;
  const unapproved = [
    ...(approved.includes(pkg.spec.status) ? [] : [pkg.spec.status]),
    ...(!design || designApproved?.includes(design.status)
      ? []
      : [design.status]),
    ...(planApproved.includes(plan.status) ? [] : [plan.status]),
  ];
  const authorized = !unapproved.length;
  if (
    unapproved.some((parentStatus) =>
      states.some((state) => needsParentApproval(state, parentStatus)),
    )
  )
    add(
      pkg.spec,
      "Task execution requires existing Spec, design and Plan approval",
    );
  let state;
  if (!authorized) state = pkg.spec.status;
  else if (
    states.includes("blocked") ||
    executions.some((execution) => execution.findings.length)
  )
    state = "blocked";
  else if (
    states.length &&
    states.every((status) => ["completed", "cancelled"].includes(status))
  ) {
    state = closeoutValid ? "completed" : "blocked";
    if (!closeoutValid)
      add(
        pkg.spec,
        "Terminal work requires valid acceptance, review, cancellation and promotion before completion",
      );
  } else if (
    cancelledTrace ||
    states.some((status) => ["in-progress", "completed"].includes(status))
  )
    state = "in-progress";
  else state = "approved";
  return { state, findings };
}

/** The final Task requests closeout; the package audits decide whether it is valid. */
export function packageCloseoutRequested(pkg, registry) {
  if (!taskOwnedPackage(pkg, registry)) {
    const profile = specProfile(pkg, registry);
    return profile.lifecycle.semantics.completed.includes(pkg.spec?.status);
  }
  const tasks = pkg.members
    .filter(({ path }) => taskPath.test(path))
    .sort((a, b) => a.path.localeCompare(b.path));
  const final = tasks.at(-1);
  return Boolean(
    final && effectiveTaskExecutionState(final, registry).state === "completed",
  );
}

/** Item transitions, rather than a materialized summary, own multi-work progress. The
 * earlier revision is read with the Registry of that revision, so a moved table binding
 * still finds its items. */
export function auditTaskExecutionTransition(
  before,
  after,
  registry,
  beforeRegistry = registry,
) {
  const previous = before
    ? effectiveTaskExecutionState(before, beforeRegistry)
    : { items: [], findings: [] };
  const current = effectiveTaskExecutionState(after, registry);
  const findings = [...previous.findings, ...current.findings];
  const add = (reason, code) =>
    findings.push({ path: after.path, reason, ...(code ? { code } : {}) });
  const graph = registry.profiles.find(
    ({ id }) => id === "sdlc/task",
  ).lifecycle;
  if (
    before &&
    ["completed", "cancelled"].includes(previous.state) &&
    (current.state !== previous.state ||
      current.items.some(
        ({ id }) => !previous.items.some((item) => item.id === id),
      ))
  )
    add(
      "Terminal Task execution cannot be reopened or acquire new items",
      "execution-source",
    );
  for (const item of previous.items)
    if (!current.items.some(({ id }) => id === item.id))
      add(
        `Execution item ${item.id} disappeared from its authored source`,
        "execution-source",
      );
  for (const item of current.items) {
    const prior = previous.items.find(({ id }) => id === item.id);
    if (prior && prior.unit !== item.unit)
      add(
        `Execution item ${item.id} cannot change its assigned Unit`,
        "execution-source",
      );
    const from =
      prior?.status ?? (!previous.items.length ? before?.status : undefined);
    if (
      from === undefined
        ? !graph.entry.includes(item.status)
        : from !== item.status &&
          !graph.transitions.some(
            (edge) => edge.from === from && edge.to === item.status,
          )
    )
      add(
        `Execution item ${item.id} transition ${from ?? "entry"} -> ${item.status} is not permitted`,
      );
  }
  return findings;
}
