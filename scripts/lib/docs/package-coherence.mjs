/** Spec approval, Plan activation and member closeout use Registry semantic sets. */
import { profileAtPath, retentionRegistry } from "./document-retention.mjs";
import {
  effectiveTaskExecutionState,
  needsParentApproval,
  packageCloseoutRequested,
  taskOwnedPackage,
  withDerivedTaskStatus,
} from "./task-execution-state.mjs";

/** A cancellation receipt is visible prose on one line, never a code/comment example. */
function hasCancellationReason(text) {
  let fence = null;
  let commentEnd = null;
  for (let line of text.replaceAll("\r\n", "\n").split("\n")) {
    if (fence) {
      const closing = /^ {0,3}(`+|~+)[ \t]*$/u.exec(line)?.[1];
      if (closing && closing[0] === fence[0] && closing.length >= fence.length)
        fence = null;
      continue;
    }
    let visible = "";
    while (line) {
      if (commentEnd) {
        const end = line.indexOf(commentEnd);
        if (end < 0) break;
        line = line.slice(end + commentEnd.length);
        commentEnd = null;
      } else {
        const opening = /<!--|%%/u.exec(line);
        if (!opening) {
          visible += line;
          break;
        }
        visible += line.slice(0, opening.index);
        line = line.slice(opening.index + opening[0].length);
        commentEnd = opening[0] === "<!--" ? "-->" : "%%";
      }
    }
    const opening = /^ {0,3}(`{3,}|~{3,})(.*)$/u.exec(visible);
    if (opening && !(opening[1][0] === "`" && opening[2].includes("`"))) {
      fence = opening[1];
      continue;
    }
    const reason = /^ {0,3}Cancellation reason:[ \t]*([^\r\n]*)$/u.exec(
      visible,
    )?.[1];
    if (reason && /[\p{L}\p{N}]/u.test(reason)) return true;
  }
  return false;
}

/** The Spec's answer to whether it needs a design; the section tree owns its presence. */
function designAnswerProblem(spec, design) {
  const section =
    /^#{3,5} Design[ \t]*\n([\s\S]*?)(?=^#{1,5} |(?![\s\S]))/mu.exec(
      (spec.text ?? "").replaceAll("\r\n", "\n"),
    );
  if (!section) return null;
  const answer = section[1].replace(/<!--[\s\S]*?-->/gu, "");
  const linked = /\]\((?:\.\/)?design\.md(?:#[^)\s]*)?\)/u.test(answer);
  if (design) return linked ? null : "Spec does not link its design.md";
  return linked ||
    /\bSPEC-[0-9]{4}-DESIGN-0001\b/u.test(answer) ||
    /^None:[ \t]*.*[\p{L}\p{N}]/mu.test(answer)
    ? null
    : "Design must link design.md, name the design of another package by its ID, or say None: with the reason";
}

/** Report lifecycle disagreements; traceability separately decides required coverage. */
export function auditPackageCoherence(
  packages,
  { registry = retentionRegistry } = {},
) {
  const findings = [];
  for (const { path: packagePath, spec, members, issuedTasks } of packages) {
    const add = (candidate, reason) =>
      findings.push({ path: candidate, reason });
    if (!spec) {
      add(packagePath, "Missing Spec contract");
      continue;
    }
    const profile = profileAtPath(registry, spec.path);
    const taskOwned = taskOwnedPackage(
      { path: packagePath, spec, members },
      registry,
    );
    const closing =
      taskOwned &&
      packageCloseoutRequested({ path: packagePath, spec, members }, registry);
    const specStates = profile.lifecycle.semantics;
    if (closing && !specStates.approved.includes(spec.status))
      add(spec.path, "Final Task requests closeout while Spec is not approved");
    const plan = members.find(
      (member) => member.path === `${packagePath}/plan.md`,
    );
    if (!plan) add(packagePath, "Missing Plan contract");
    else if (
      closing &&
      !profileAtPath(registry, plan.path).lifecycle.semantics.approved.includes(
        plan.status,
      )
    )
      add(plan.path, "Final Task requests closeout while Plan is not approved");
    const design = members.find(
      (member) => member.path === `${packagePath}/design.md`,
    );
    const answerProblem = designAnswerProblem(spec, design);
    if (answerProblem) add(spec.path, answerProblem);
    // A Task an active package's history issued and the tree no longer holds
    // was removed; a plan row that still links it is not what makes that true.
    if (packagePath.startsWith("docs/03.specs/") && issuedTasks) {
      const held = new Set(
        members
          .map(
            (member) => /\/01\.tasks\/tsk-([0-9]{4})-/u.exec(member.path)?.[1],
          )
          .filter(Boolean),
      );
      for (const ordinal of [...new Set(issuedTasks)].sort())
        if (!held.has(ordinal))
          add(
            packagePath,
            `01.tasks/tsk-${ordinal} was issued in this package's history and is absent`,
          );
    }
    const name = (candidate) =>
      candidate.startsWith(`${packagePath}/`)
        ? candidate.slice(packagePath.length + 1)
        : candidate;
    for (const document of [spec, ...members]) {
      findings.push(
        ...effectiveTaskExecutionState(document, registry).findings,
      );
      const lifecycle = profileAtPath(registry, document.path).lifecycle;
      if (
        typeof document.status !== "string" ||
        !lifecycle.allowed.includes(document.status)
      )
        add(document.path, `Invalid lifecycle status: ${document.status}`);
      if (!lifecycle.semantics)
        throw new Error(
          `${document.path}: Registry lifecycle semantics are missing`,
        );
    }
    for (const member of members) {
      const states = profileAtPath(registry, member.path).lifecycle.semantics;
      const execution = effectiveTaskExecutionState(member, registry);
      const status = execution.state;
      // The first Task or item state that an unapproved parent refuses, in words.
      const workRefusedBy = (unapprovedParent) => {
        const isTask =
          taskOwned && /\/01\.tasks\/tsk-[0-9]{4}-/u.test(member.path);
        const work = execution.items.length ? execution.items : [{ status }];
        const refused = work.find((item) =>
          isTask
            ? needsParentApproval(item.status, unapprovedParent.status)
            : states.implementing.includes(item.status),
        );
        if (!refused) return null;
        const item = refused.id ? ` ${refused.id}` : "";
        return `${name(member.path)}${item} is ${refused.status}`;
      };
      const refusedBySpec =
        !specStates.approved.includes(spec.status) &&
        !specStates.terminal.includes(spec.status) &&
        workRefusedBy(spec);
      if (refusedBySpec) {
        add(
          member.path,
          `${refusedBySpec} while ${name(spec.path)} is still ${spec.status}`,
        );
        continue;
      }
      if (
        specStates.completed.includes(spec.status) &&
        !states.completed.includes(member.status)
      ) {
        if (!states.terminal.includes(member.status))
          add(
            member.path,
            `${name(member.path)} is ${member.status} while ${name(spec.path)} declares the package completed`,
          );
        else if (
          !(
            registry.package_contract?.cancellation &&
            /\/01\.tasks\/tsk-[0-9]{4}-[^/]+\.md$/u.test(member.path)
          ) &&
          !hasCancellationReason(member.text ?? "")
        )
          add(
            member.path,
            `${name(member.path)} needs a cancellation reason for non-completed terminal work`,
          );
      }
      if (
        closing &&
        member !== plan &&
        !(
          /\/01\.tasks\/tsk-[0-9]{4}-/u.test(member.path)
            ? states.terminal
            : states.approved
        ).includes(status)
      )
        add(
          member.path,
          "Final Task requests closeout while this member is unfinished or unapproved",
        );
      if (
        specStates.terminal.includes(spec.status) &&
        !states.terminal.includes(member.status) &&
        !specStates.completed.includes(spec.status)
      )
        add(
          member.path,
          `${name(member.path)} is unfinished while ${name(spec.path)} is terminal (${spec.status})`,
        );
      if (
        !specStates.terminal.includes(spec.status) &&
        plan &&
        member !== plan
      ) {
        const planStates = profileAtPath(registry, plan.path).lifecycle
          .semantics;
        const refusedByPlan =
          !(taskOwned ? planStates.approved : planStates.implementing).includes(
            plan.status,
          ) && workRefusedBy(plan);
        if (refusedByPlan)
          add(
            member.path,
            taskOwned
              ? `${refusedByPlan} while Plan plan.md is not approved (${plan.status})`
              : `${refusedByPlan} while plan.md is not activated (${plan.status})`,
          );
      }
      if (
        !specStates.terminal.includes(spec.status) &&
        design &&
        member !== design &&
        !profileAtPath(
          registry,
          design.path,
        ).lifecycle.semantics.approved.includes(design.status)
      ) {
        const refusedByDesign = workRefusedBy(design);
        if (refusedByDesign)
          add(
            member.path,
            `${refusedByDesign} while design.md is not approved (${design.status})`,
          );
      }
    }
  }
  return findings;
}

/** Group Markdown members by Spec package. */
export function groupSpecPackages(paths, documentOf) {
  const byPackage = new Map();
  for (const filePath of new Set(paths)) {
    if (!filePath.endsWith(".md")) continue;
    if (!filePath.startsWith("docs/03.specs/")) continue;
    const rest = filePath.slice("docs/03.specs/".length);
    const slash = rest.indexOf("/");
    if (slash < 0) continue;
    const packagePath = filePath.slice(
      0,
      filePath.length - (rest.length - slash),
    );
    if (!byPackage.has(packagePath))
      byPackage.set(packagePath, {
        path: packagePath,
        spec: null,
        members: [],
      });
    const entry = byPackage.get(packagePath);
    const read = documentOf(filePath);
    const document = withDerivedTaskStatus(
      read && { ...read, path: filePath },
      retentionRegistry,
    );
    if (
      !document ||
      typeof document !== "object" ||
      typeof document.status !== "string"
    )
      throw new Error(
        `${filePath}: document reader must return a parsed status`,
      );
    if (document.findings?.length)
      throw new Error(
        `${filePath}: ${document.findings.map((finding) => finding.message).join("; ")}`,
      );
    const member = { ...document, path: filePath };
    if (rest.slice(slash + 1) === "spec.md") entry.spec = member;
    else entry.members.push(member);
  }
  return [...byPackage.values()].sort((left, right) =>
    left.path.localeCompare(right.path),
  );
}

/** Derive waiting only from this package's completed, prevalidated execution. */
export function validatedPackageCloseout(
  pkg,
  {
    registry = retentionRegistry,
    coherenceFindings,
    traceabilityFindings,
  } = {},
) {
  if (
    registry.package_contract?.completed_retention_waiting !== true ||
    !registry.package_contract.cancellation ||
    !pkg.spec ||
    !Array.isArray(coherenceFindings) ||
    !Array.isArray(traceabilityFindings)
  )
    return false;
  const belongs = (finding) =>
    finding.path === pkg.path || finding.path?.startsWith(`${pkg.path}/`);
  if (coherenceFindings.some(belongs) || traceabilityFindings.some(belongs))
    return false;
  if (!packageCloseoutRequested(pkg, registry)) return false;
  const tasks = pkg.members
    .filter((member) =>
      /\/01\.tasks\/tsk-[0-9]{4}-[^/]+\.md$/u.test(member.path),
    )
    .sort((a, b) => a.path.localeCompare(b.path));
  const plan = pkg.members.find(
    (member) => member.path === `${pkg.path}/plan.md`,
  );
  if (
    !tasks.length ||
    !plan ||
    !(
      taskOwnedPackage(pkg, registry)
        ? profileAtPath(registry, plan.path).lifecycle.semantics.approved
        : profileAtPath(registry, plan.path).lifecycle.semantics.completed
    ).includes(plan.status)
  )
    return false;
  if (
    !pkg.members.every(
      (member) =>
        member === plan ||
        (taskOwnedPackage(pkg, registry) &&
        !/\/01\.tasks\/tsk-[0-9]{4}-/u.test(member.path)
          ? profileAtPath(registry, member.path).lifecycle.semantics.approved
          : profileAtPath(registry, member.path).lifecycle.semantics.terminal
        ).includes(effectiveTaskExecutionState(member, registry).state),
    )
  )
    return false;
  const held = new Set(
    tasks.map((task) => /\/tsk-([0-9]{4})-/u.exec(task.path)[1]),
  );
  if ((pkg.issuedTasks ?? []).some((ordinal) => !held.has(ordinal)))
    return false;
  const final = tasks.at(-1);
  return profileAtPath(
    registry,
    final.path,
  ).lifecycle.semantics.completed.includes(final.status);
}

/** A validated closeout awaits disposition only in the current Stage 03. */
export function completedPackageWaiting(pkg, options) {
  return (
    pkg.path.startsWith("docs/03.specs/") &&
    validatedPackageCloseout(pkg, options)
  );
}
