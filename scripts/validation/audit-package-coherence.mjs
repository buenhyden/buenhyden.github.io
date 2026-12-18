#!/usr/bin/env node
/** Working-tree package selection and Registry-bound lifecycle/traceability gate. */
import path from "node:path";
import { readFileSync, realpathSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseMarkdownDocument } from "../lib/docs/governed-markdown-parsing.mjs";
import { retentionRegistry } from "../lib/docs/document-retention.mjs";
import { loadDocumentRegistry } from "../lib/docs/document-registry.mjs";
import {
  auditPackageCoherence,
  groupSpecPackages,
  completedPackageWaiting,
  validatedPackageCloseout,
} from "../lib/docs/package-coherence.mjs";
import {
  auditPackageTraceability,
  hasEvidenceAnchor,
} from "../lib/docs/package-traceability.mjs";

import {
  createAcceptanceResolver,
  createCancellationResolver,
} from "../lib/docs/acceptance-records.mjs";

import { parseContractTable } from "../lib/docs/contract-table.mjs";
import { canonicalRows, packageContractAt } from "../lib/docs/package-form.mjs";
import {
  derivePackageExecutionSummary,
  effectiveTaskExecutionState,
} from "../lib/docs/task-execution-state.mjs";
import { existingWorktreePaths } from "../lib/docs/worktree-paths.mjs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const gitOptions = { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 };

/**
 * The Task ordinals each package's committed history issued, keyed by the
 * package's stage path, so a relocated package is read under the path it had.
 * HEAD history, not `--all`: an ordinal issued only on a sibling branch has not
 * been removed from this one.
 */
export function issuedTaskOrdinals(logOutput) {
  const issued = new Map();
  for (const line of logOutput.split("\n")) {
    const match =
      /^(docs\/03\.specs\/[0-9]{4}-[^/]+)\/(?:01\.)?tasks\/tsk-([0-9]{4})-/u.exec(
        line.trim(),
      );
    if (!match) continue;
    if (!issued.has(match[1])) issued.set(match[1], new Set());
    issued.get(match[1]).add(match[2]);
  }
  return new Map(
    [...issued].map(([packagePath, ordinals]) => [packagePath, [...ordinals]]),
  );
}

function registryAt(root, commit, runGit) {
  try {
    const revision = JSON.parse(
      runGit(
        "git",
        ["-C", root, "show", commit + ":docs/99.templates/registry.json"],
        gitOptions,
      ),
    );
    const own = revision.package_contract?.execution_items;
    // That revision's own package forms decide which binding its Task used.
    const earlier = revision.legacy_forms?.package_contract?.execution_items;
    if (own)
      return {
        ...retentionRegistry,
        package_contract: { execution_items: own },
        legacy_forms: earlier
          ? {
              ...revision.legacy_forms,
              package_contract: { execution_items: earlier },
            }
          : undefined,
      };
  } catch {
    // A revision before the Registry existed keeps the current binding.
  }
  return retentionRegistry;
}

/**
 * One `git log -M --name-status` over `docs` per parent, shared by every Task of
 * a run. Walking it newest first and following each rename gives the same
 * revisions as `git log --follow --name-only` for one file (checked 2026-11-25
 * on all 25 cancelled Tasks), at one subprocess instead of one per Task.
 * ponytail: renames into `docs` from outside it are not followed; widen the
 * pathspec if a Task ever moves in from another root.
 */
function followedRevisions(root, parent, file, runGit, logsAt) {
  if (!logsAt.has(parent))
    logsAt.set(
      parent,
      runGit(
        "git",
        [
          "-C",
          root,
          "log",
          parent,
          "-M",
          "--name-status",
          "--format=%x00%H",
          "--",
          "docs",
        ],
        gitOptions,
      )
        .split("\0")
        .map((record) =>
          record.split(/\r?\n/u).filter((line) => line.trim() !== ""),
        )
        .filter((lines) => lines.length)
        .map(([commit, ...entries]) => ({
          commit: commit.trim(),
          entries: entries.map((entry) => entry.split("\t")),
        })),
    );
  const revisions = [];
  let current = file;
  for (const { commit, entries } of logsAt.get(parent)) {
    const entry = entries.find((fields) => fields.at(-1) === current);
    if (!entry) continue;
    revisions.push({ commit, path: current });
    if (entry.length === 3 && /^[RC]/u.test(entry[0])) current = entry[1];
    else if (entry[0] === "A") break;
  }
  return revisions;
}

export function observedTaskExecutionHistory(
  root,
  document,
  runGit = execFileSync,
  registriesAt = new Map(),
  logsAt = new Map(),
) {
  const identity = /^SPEC-([0-9]{4})-TSK-([0-9]{4})$/u.exec(
    document.artifact_id,
  );
  if (!identity)
    throw new Error("Task execution history requires issued identity");
  const parents = ["HEAD"];
  try {
    const merge = runGit(
      "git",
      ["-C", root, "rev-parse", "--verify", "--quiet", "MERGE_HEAD"],
      gitOptions,
    ).trim();
    if (merge) {
      const revisions = merge.split(/\s+/u);
      if (revisions.some((revision) => !/^[a-f0-9]{40}$/u.test(revision)))
        throw new Error("Invalid merge execution source");
      parents.push(...revisions);
    }
  } catch (error) {
    if (error.status !== 1) throw error;
  }
  const named = new RegExp(
    "^docs/03\\.specs/" +
      identity[1] +
      "-[^/]+/01.tasks/tsk-" +
      identity[2] +
      "-[^/]+\\.md$",
    "u",
  );
  for (const parent of parents) {
    const candidates = runGit(
      "git",
      [
        "-C",
        root,
        "ls-tree",
        "-r",
        "--name-only",
        parent,
        "--",
        "docs/03.specs/",
      ],
      gitOptions,
    )
      .split(/\r?\n/u)
      .filter((file) => named.test(file));
    const owners = candidates.filter(
      (file) =>
        parseMarkdownDocument(
          runGit("git", ["-C", root, "show", parent + ":" + file], gitOptions),
          file,
        ).frontmatter.artifact_id === document.artifact_id,
    );
    if (owners.length > 1)
      throw new Error("Ambiguous Task execution history identity");
    if (!owners.length) continue;
    const history = followedRevisions(root, parent, owners[0], runGit, logsAt);
    if (
      history.some(({ commit, path: original }) => {
        const text = runGit(
          "git",
          ["-C", root, "show", commit + ":" + original],
          gitOptions,
        );
        const parsed = parseMarkdownDocument(text, original);
        if (parsed.findings.length)
          throw new Error("Ambiguous historical Task execution input");
        const started = (status) =>
          ["in-progress", "blocked", "completed"].includes(status);
        if (parsed.frontmatter.artifact_id !== document.artifact_id)
          return false;
        // Each revision is read with the item-table binding of its own Registry.
        // A commit is immutable, and cancelled Tasks of one run share commits.
        if (!registriesAt.has(commit))
          registriesAt.set(commit, registryAt(root, commit, runGit));
        const registry = registriesAt.get(commit);
        // A multi-item Task records progress in its item rows, not its frontmatter.
        return (
          started(parsed.frontmatter.status) ||
          effectiveTaskExecutionState(
            { path: original, text, status: parsed.frontmatter.status },
            registry,
          ).items.some((item) => started(item.status))
        );
      })
    )
      return true;
  }
  return false;
}

/** Tracked and untracked names use one NUL protocol; subprocess failures propagate. */
export function collectPackages(
  root,
  {
    registry = retentionRegistry,
    runGit = execFileSync,
    read = readFileSync,
    targets,
    packagePaths,
  } = {},
) {
  const files = targets
    ? targets.map(({ path }) => path)
    : existingWorktreePaths(
        root,
        runGit(
          "git",
          [
            "-C",
            root,
            "ls-files",
            "--cached",
            "--others",
            "--exclude-standard",
            "-z",
            "--",
            "docs",
          ],
          gitOptions,
        )
          .split("\0")
          .filter(Boolean),
      );
  const issued = issuedTaskOrdinals(
    runGit(
      "git",
      [
        "-C",
        root,
        "log",
        "HEAD",
        "--no-renames",
        "--name-only",
        "--format=",
        "--",
        ...(packagePaths ?? ["docs"]),
      ],
      gitOptions,
    ),
  );
  const indexed = new Map(
    targets?.map((target) => [target.path, target]) ?? [],
  );
  const registriesAt = new Map();
  const logsAt = new Map();
  const packages = groupSpecPackages(files, (filePath) => {
    const source = read(path.join(root, filePath));
    const bytes = Buffer.isBuffer(source)
      ? source
      : Buffer.from(source, "utf8");
    const text = bytes.toString("utf8");
    const parsed =
      indexed.get(filePath)?.parsed ?? parseMarkdownDocument(text, filePath);
    if (parsed.findings.length)
      throw new Error(
        `${filePath}: ${parsed.findings.map(({ message }) => message).join("; ")}`,
      );
    const document = {
      status: parsed.frontmatter.status,
      artifact_id: parsed.frontmatter.artifact_id,
      parent_ids: parsed.frontmatter.parent_ids,
      text,
    };
    if (
      registry.package_contract.execution_owner === "task" &&
      filePath.startsWith("docs/03.specs/") &&
      /\/01\.tasks\/tsk-[0-9]{4}-/u.test(filePath)
    ) {
      // The item table is read in the form the Task's package uses; Status is the
      // third cell of the earlier column order.
      const binding = packageContractAt(registry, filePath).execution_items;
      const items = parseContractTable(text, binding, { optional: true });
      const cancelledItem = canonicalRows(
        "execution_items",
        binding,
        items.rows,
      ).some((row) => row[2] === "cancelled");
      if (document.status === "cancelled" || cancelledItem) {
        // Cancellation does not erase execution already recorded by the Task.
        // Read the selected repository's Task history; this is not approval.
        document.executionStarted = observedTaskExecutionHistory(
          root,
          { ...document, path: filePath },
          runGit,
          registriesAt,
          logsAt,
        );
      }
    }
    return document;
  });
  return packages.map((entry) => ({
    ...entry,
    issuedTasks: issued.get(entry.path) ?? [],
  }));
}

export function resolveEvidencePath(root, candidate, anchor) {
  try {
    const absolute = path.join(root, candidate);
    if (!statSync(absolute).isFile()) return false;
    // A symlink, or a path through one, may lead outside the repository.
    if (
      realpathSync(absolute) !==
      path.join(realpathSync(root), path.normalize(candidate))
    )
      return false;
    return (
      anchor === undefined ||
      hasEvidenceAnchor(readFileSync(absolute, "utf8"), anchor)
    );
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return false;
    throw error;
  }
}

/** One collector and pair of audits own both coherence findings and waiting eligibility. */
export function packageValidation(
  root,
  {
    registry = retentionRegistry,
    packages = collectPackages(root, { registry }),
    resolveCancellationDecision,
    resolveCriterionAcceptance,
    resolveOwningRequirement,
  } = {},
) {
  resolveCancellationDecision ??= createCancellationResolver(root);
  resolveCriterionAcceptance ??= createAcceptanceResolver(root);
  const coherenceFindings = auditPackageCoherence(packages, { registry });
  const ownerRoot = realpathSync(root);
  const traceabilityFindings = auditPackageTraceability(packages, {
    registry,
    resolvePath: (candidate, anchor) =>
      resolveEvidencePath(root, candidate, anchor),
    // A promotion owner's own status decides whether it still carries current meaning.
    resolveOwnerStatus: (candidate) => {
      if (!candidate?.endsWith(".md")) return undefined;
      try {
        const absolute = path.join(ownerRoot, candidate);
        if (realpathSync(absolute) !== absolute || !statSync(absolute).isFile())
          return undefined;
        const text = readFileSync(absolute, "utf8");
        return parseMarkdownDocument(text, candidate).frontmatter.status;
      } catch {
        return undefined;
      }
    },
    // Recorded rows decide; the operator's pull-request merge is the review.
    resolveCancellationDecision,
    resolveCriterionAcceptance,
    resolveOwningRequirement,
  });
  const execution =
    registry.package_contract.execution_owner === "task"
      ? packages
          .filter((pkg) => pkg.path.startsWith("docs/03.specs/"))
          .map((pkg) => ({
            package: pkg.path,
            ...derivePackageExecutionSummary(pkg, registry, {
              closeoutValid: completedPackageWaiting(pkg, {
                registry,
                coherenceFindings,
                traceabilityFindings,
              }),
            }),
          }))
      : [];
  // The derived state is a read-only view; authored Spec/Plan status is approval only.
  const summaryFindings = execution.flatMap((result) => result.findings);
  return {
    packages,
    execution,
    coherenceFindings,
    traceabilityFindings,
    summaryFindings,
    authorityFindings: traceabilityFindings.filter(
      ({ code }) => code === "owning-requirement",
    ),
    findings: [
      ...coherenceFindings,
      ...traceabilityFindings,
      ...summaryFindings,
    ],
    waitingPackages: new Set(
      packages
        .filter((pkg) =>
          completedPackageWaiting(pkg, {
            registry,
            coherenceFindings,
            traceabilityFindings,
          }),
        )
        .map((pkg) => pkg.path),
    ),
    completedPackages: new Set(
      packages
        .filter((pkg) =>
          validatedPackageCloseout(pkg, {
            registry,
            coherenceFindings,
            traceabilityFindings,
          }),
        )
        .map((pkg) => pkg.path),
    ),
  };
}

export function reportPackageAudit({ packages, findings }, json = false) {
  if (json)
    console.log(
      JSON.stringify({ packages: packages.length, findings }, null, 2),
    );
  else {
    console.log(
      `Package coherence: packages=${packages.length} findings=${findings.length}`,
    );
    for (const { path: candidate, reason } of findings)
      console.log(`DCP_PACKAGE\t${candidate}\t${reason}`);
  }
  return findings.length === 0 ? 0 : 1;
}

export function main(argv = process.argv.slice(2)) {
  const args = new Set(argv);
  const known = new Set(["--check", "--json"]);
  if ([...args].some((flag) => !known.has(flag))) {
    console.error("audit-package-coherence.mjs: usage: [--check] [--json]");
    return 2;
  }
  const registry = loadDocumentRegistry({ repoRoot });
  return reportPackageAudit(
    packageValidation(repoRoot, { registry }),
    args.has("--json"),
  );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
