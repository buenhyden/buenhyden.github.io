#!/usr/bin/env node
/**
 * Decide governed status transitions against the lifecycle graph each profile
 * declares.
 *
 * The registry has declared a transition graph per profile since the canonical
 * cutover, and `validateLifecycleTransition` has been able to decide one step
 * for as long. Neither reached a document: no caller passed a real status pair,
 * so `DCP_TRANSITION` could not fire outside its own unit test.
 *
 * Two modes, because a transition graph governs what an author may do and a
 * past commit is not something an author can still change:
 *
 * - `--staged` is the gate. It decides the step a commit is about to make, by
 *   comparing the index with its parent states, including MERGE_HEAD. That step is
 *   actionable: an author can correct it before the commit exists.
 * - `--range <base>` is the same gate for a pull request. It decides every step
 *   the commits in `<base>..HEAD` made to governed documents, each against the
 *   commit's own parents. A local hook can be bypassed; this mode lets CI decide
 *   the same graph on the candidate it checks out.
 * - the default is a report. It walks the whole recorded history and prints
 *   what it finds without failing, because an illegal step already committed
 *   cannot be made legal and a permanently failing gate is an ignored one.
 *
 * Both modes hand sequences to the same pure audit in `lifecycle-history.mjs`:
 * a change is a two-element sequence and a new document a one-element one. This module
 * performs the process work its pure core refuses to.
 */
import path from "node:path";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

import { resolveExistingDocumentProfile } from "../lib/docs/document-profile-validator.mjs";
import { parseMarkdownDocument } from "../lib/docs/governed-markdown-parsing.mjs";
import { loadFederatedRegistries } from "../lib/docs/document-registry.mjs";
import { packageValidation } from "./audit-package-coherence.mjs";
import { newEvidenceRowFindings } from "../lib/docs/package-traceability.mjs";
import { changedForecastRowFindings } from "../lib/docs/forecast.mjs";
import { packageContractAt } from "../lib/docs/package-form.mjs";
import {
  effectiveTaskExecutionState,
  auditTaskExecutionTransition,
} from "../lib/docs/task-execution-state.mjs";
import {
  auditLifecycleHistories,
  collapseStatusReadings,
  pairStagedPathsWithHistory,
  partitionAcknowledged,
} from "../lib/docs/lifecycle-history.mjs";

const repoRoot = path.resolve(import.meta.dirname, "..", "..");

// Stage 99 template scaffolds are forms, not governed documents, and hold no
// status of their own.
const TEMPLATE_SCAFFOLD_ROOT = "docs/99.templates/02.templates/";
const GOVERNED_PATHSPEC = ["docs", ".agents", ".claude", ".codex"];

function git(
  parameters,
  { allowFailure = false, input, encoding = "utf8" } = {},
) {
  try {
    return execFileSync("git", ["-C", repoRoot, ...parameters], {
      encoding,
      input,
      maxBuffer: 64 * 1024 * 1024,
      // A path a commit predates is an expected miss, not an incident, so git's
      // own message is captured rather than inherited into the report.
      stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowFailure) return "";
    throw error;
  }
}

const MISSING = Symbol("missing");

/**
 * Raw `<rev>:<path>` blob reads. `prefetch` resolves many specs in one
 * `cat-file --batch` (raw bytes, no conversion); `read` is `show` for anything
 * not prefetched. A runner that ignores `input` returns text, not a Buffer, and
 * is then read one spec at a time. A miss or a non-blob is never guessed: the
 * allowFailure caller gets "", any other caller gets the real `show` failure.
 */
function blobReader(runGit) {
  const cache = new Map();
  const prefetch = (specs) => {
    const wanted = [...new Set(specs)].filter(
      (spec) => !cache.has(spec) && !spec.includes("\n"),
    );
    for (let start = 0; start < wanted.length; start += 500) {
      const chunk = wanted.slice(start, start + 500);
      let out;
      try {
        out = runGit(["cat-file", "--batch"], {
          input: `${chunk.join("\n")}\n`,
          encoding: null,
        });
      } catch {
        // Only an optimization: every spec still has its own `show`, which
        // reports a real failure exactly as before.
        return;
      }
      if (!Buffer.isBuffer(out)) return;
      let offset = 0;
      for (const spec of chunk) {
        const eol = out.indexOf(0x0a, offset);
        if (eol < 0) throw new Error("Truncated git cat-file --batch output");
        const header = out.toString("utf8", offset, eol);
        offset = eol + 1;
        if (header.endsWith(" missing")) {
          cache.set(spec, MISSING);
          continue;
        }
        if (header.endsWith(" ambiguous")) continue;
        const match = /^[0-9a-f]{40,64} (\S+) (\d+)$/u.exec(header);
        if (!match)
          throw new Error(`Unexpected git cat-file --batch header: ${header}`);
        const end = offset + Number(match[2]);
        if (end >= out.length || out[end] !== 0x0a)
          throw new Error("Truncated git cat-file --batch object");
        if (match[1] === "blob")
          cache.set(spec, {
            oid: header.slice(0, header.indexOf(" ")),
            text: out.toString("utf8", offset, end),
          });
        offset = end + 1;
      }
      if (offset !== out.length)
        throw new Error("Unexpected trailing git cat-file --batch output");
    }
  };
  const read = (spec, { allowFailure = false } = {}) => {
    const hit = cache.get(spec);
    if (hit && hit !== MISSING) return hit.text;
    if (hit === MISSING && allowFailure) return "";
    return runGit(["show", spec], { allowFailure });
  };
  // The object id `rev-parse` would print for a blob spec.
  const oid = (spec) => {
    const hit = cache.get(spec);
    return hit && hit !== MISSING
      ? hit.oid
      : runGit(["rev-parse", spec]).trim();
  };
  return { prefetch, read, oid };
}

function governed(candidate) {
  return (
    candidate.endsWith(".md") &&
    !candidate.startsWith(TEMPLATE_SCAFFOLD_ROOT) &&
    !candidate.startsWith(".claude/skills/")
  );
}

function statusOf(text) {
  if (text === "") return null;
  try {
    const frontmatter = parseMarkdownDocument(text, "in-memory").frontmatter;
    return frontmatter.status ?? frontmatter.metadata?.status ?? null;
  } catch {
    return null;
  }
}

function executionDocument(text, filePath) {
  if (!text) return null;
  const { frontmatter } = parseMarkdownDocument(text, filePath);
  return {
    path: filePath,
    text,
    status: frontmatter.status,
    artifact_id: frontmatter.artifact_id,
  };
}

function profileIdOf(context, filePath, text) {
  const resolution = resolveExistingDocumentProfile({
    registry: context.registry,
    federatedRegistries: context.federatedRegistries,
    target: { path: filePath, text, tracked: true },
  });
  return resolution.profile?.id ?? null;
}

const REGISTRY_PATH = "docs/99.templates/registry.json";

/** Staged governed paths, each paired with the path it had at `HEAD`. */
function stagedPaths(runGit) {
  const fields = runGit([
    "diff",
    "--cached",
    "--name-status",
    "--find-renames",
    "-z",
    "--diff-filter=ACMR",
    "--",
    ...GOVERNED_PATHSPEC,
  ])
    .split("\0")
    .filter((entry) => entry !== "");
  return pairStagedPathsWithHistory(fields).filter(({ path: filePath }) =>
    governed(filePath),
  );
}

// A named candidate must be a commit in the history being judged (the head or one
// of its ancestors), not merely any object that exists in the repository.
function commitInHistory(runGit, token, head) {
  const full = runGit(
    ["rev-parse", "--verify", "--quiet", `${token}^{commit}`],
    {
      allowFailure: true,
    },
  ).trim();
  return (
    Boolean(full) &&
    runGit(["merge-base", full, head], { allowFailure: true }).trim() === full
  );
}

/** Sequences for the step each staged document is about to commit. */
// Paths this commit renames, old to new, for the evidence-row relocation rule.
let renameCache;
function stagedRenames(runGit) {
  if (renameCache) return renameCache;
  const fields = runGit([
    "diff",
    "--cached",
    "--name-status",
    "-z",
    "-M",
    "HEAD",
  ]).split("\0");
  renameCache = new Map();
  // Each entry is a status then one path, or two for a rename or copy; a path that
  // starts with "R" (README.md) is never read as a status.
  for (let index = 0; index < fields.length;) {
    const status = fields[index];
    if (!status) break;
    if (status.startsWith("R"))
      renameCache.set(fields[index + 1], fields[index + 2]);
    index += status.startsWith("R") || status.startsWith("C") ? 3 : 2;
  }
  return renameCache;
}

export function stagedHistories(context, { runGit = git } = {}) {
  const staged = stagedPaths(runGit);
  const revision = runGit(["rev-parse", "HEAD"]).trim();
  const mergeParents = runGit(["rev-parse", "--verify", "MERGE_HEAD"], {
    allowFailure: true,
  })
    .trim()
    .split(/\s+/u)
    .filter(Boolean);
  // A resolution equal to HEAD is absent from the ordinary staged diff, but
  // can still erase registered obligations from another merge parent.
  const mergePaths = new Map();
  for (const parent of mergeParents) {
    const pairs = pairStagedPathsWithHistory(
      runGit([
        "diff",
        "--cached",
        "--name-status",
        "-z",
        "-M",
        parent,
        "--",
        ...GOVERNED_PATHSPEC,
      ])
        .split("\0")
        .filter(Boolean),
    ).filter(({ path: filePath }) => governed(filePath));
    mergePaths.set(
      parent,
      new Map(
        pairs.map(({ path: filePath, headPath }) => [filePath, headPath]),
      ),
    );
    for (const { path: filePath } of pairs)
      if (!staged.some(({ path: candidate }) => candidate === filePath))
        staged.push({ path: filePath, headPath: filePath });
  }
  const histories = [];
  const blobs = blobReader(runGit);
  blobs.prefetch(
    staged.flatMap(({ path: filePath, headPath }) => [
      `:${filePath}`,
      `HEAD:${headPath}`,
      ...mergeParents.map(
        (parent) =>
          `${parent}:${mergePaths.get(parent).get(filePath) ?? filePath}`,
      ),
    ]),
  );
  // Each parent revision's Task is read with that revision's own table bindings.
  const registries = new Map();
  const registryAt = (revision) => {
    if (!registries.has(revision)) {
      const text = blobs.read(`${revision}:${REGISTRY_PATH}`, {
        allowFailure: true,
      });
      registries.set(revision, text ? JSON.parse(text) : context.registry);
    }
    return registries.get(revision);
  };
  const readMergeParent = (parent, filePath, artifactId) => {
    const text = blobs.read(
      `${parent}:${mergePaths.get(parent).get(filePath) ?? filePath}`,
      {
        allowFailure: true,
      },
    );
    if (text || !artifactId || !/\/01\.tasks\/tsk-[0-9]{4}-/u.test(filePath))
      return text;
    // Similarity can report A/D instead of R. Only an unambiguous authored
    // identity among changed Task candidates may supply the missing parent.
    const taskPaths = [...new Set(mergePaths.get(parent).values())].filter(
      (candidate) => /\/01\.tasks\/tsk-[0-9]{4}-[^/]+\.md$/u.test(candidate),
    );
    blobs.prefetch(taskPaths.map((candidate) => `${parent}:${candidate}`));
    const candidates = taskPaths
      .map((candidate) =>
        blobs.read(`${parent}:${candidate}`, { allowFailure: true }),
      )
      .filter(
        (candidate) =>
          candidate &&
          executionDocument(candidate, filePath).artifact_id === artifactId,
      );
    if (candidates.length > 1)
      throw new Error(`Ambiguous merge parent Task identity: ${artifactId}`);
    return candidates[0] ?? "";
  };
  for (const { path: filePath, headPath } of staged) {
    const indexText = blobs.read(`:${filePath}`, { allowFailure: true });
    if (indexText === "") continue;
    const profileId = profileIdOf(context, filePath, indexText);
    if (!profileId) continue;
    const headText = blobs.read(`HEAD:${headPath}`, { allowFailure: true });
    // A committed forecast stays as written; a changed scope adds a revising row.
    if (profileId === "sdlc/plan") {
      const changed = changedForecastRowFindings(
        headText,
        indexText,
        packageContractAt(context.registry, filePath).forecast,
      );
      if (changed.length) throw new Error(`${filePath}: ${changed.join("; ")}`);
    }
    const afterTask = executionDocument(indexText, filePath);
    const execution = effectiveTaskExecutionState(afterTask, context.registry);
    if (profileId === "sdlc/task") {
      const parents = [
        { revision: "HEAD", text: headText },
        ...mergeParents.map((parent) => ({
          revision: parent,
          text: readMergeParent(parent, filePath, afterTask.artifact_id),
        })),
      ];
      const candidates = parents.map(({ revision: parent, text }) =>
        auditTaskExecutionTransition(
          executionDocument(text, filePath),
          afterTask,
          context.registry,
          registryAt(parent),
        ),
      );
      const sourceFindings = candidates
        .flat()
        .filter(({ code }) => code === "execution-source");
      const findings = sourceFindings.length
        ? sourceFindings
        : (candidates.find((candidate) => candidate.length === 0) ??
          candidates[0]);
      if (findings.length)
        throw new Error(findings.map(({ reason }) => reason).join("; "));
      // A required PASS or FAIL added by this commit names the commit it checked.
      const added = newEvidenceRowFindings(
        parents.map(({ text }) => text),
        indexText,
        context.registry,
        {
          documentPath: filePath,
          renames: stagedRenames(runGit),
          isCommit: (token) => commitInHistory(runGit, token, "HEAD"),
        },
      );
      if (added.length) throw new Error(`${filePath}: ${added.join("; ")}`);
      if (execution.items.length) {
        histories.push({
          path: filePath,
          profileId,
          sequence: [execution.state],
          created: false,
        });
        continue;
      }
    }
    if (mergeParents.length) {
      const parents = [
        { revision, text: headText },
        ...mergeParents.map((parent) => ({
          revision: parent,
          text: blobs.read(
            `${parent}:${mergePaths.get(parent).get(filePath) ?? filePath}`,
            {
              allowFailure: true,
            },
          ),
        })),
      ];
      if (parents.some(({ text }) => text === indexText)) continue;
      // Resolution edits must be legal from a real parent.
      const candidates = parents
        .filter(({ text }) => text !== "")
        .map((parent) => ({
          path: filePath,
          profileId,
          sequence: collapseStatusReadings([
            statusOf(parent.text),
            statusOf(indexText),
          ]),
          created: false,
        }));
      if (candidates.length) {
        const profile = context.registry.profiles.find(
          ({ id }) => id === profileId,
        );
        const graphs = new Map([[profileId, profile.lifecycle]]);
        histories.push(
          candidates.find(
            (candidate) =>
              auditLifecycleHistories([candidate], graphs).length === 0,
          ) ?? candidates[0],
        );
        continue;
      }
    }
    const sequence = collapseStatusReadings([
      statusOf(headText),
      statusOf(indexText),
    ]);
    // No blob at HEAD under the path this document had means the commit adds
    // it, so its single reading is a creation rather than a step,
    // judged by the entry rule; a rename resolves `headPath` to where the history is.
    if (sequence.length > 0)
      histories.push({
        path: filePath,
        profileId,
        sequence,
        created: headText === "",
      });
  }
  return histories;
}

// The commit that activated the Stage 99 documentation authority. Before it no
// registry existed, so no profile declared a state or a step and there was
// nothing for a document to violate. Reading earlier commits against today's
// profiles reports the audit reaching back past its own contract, not a
// document behaving badly, so the history starts here.
const AUTHORITY_ACTIVATION = "3f9543320";

/**
 * The boundary to read from: the activation commit while it is in HEAD's history,
 * else the root of HEAD (a rewritten history whose root already holds the
 * registry). Existence is not enough: an old object can linger in a clone after
 * the rewrite, and a range from it would span the whole new history unseeded.
 */
export function historyBoundary(
  runGit = git,
  activation = AUTHORITY_ACTIVATION,
) {
  // A shallow clone's roots are only its cut-off points, not where history begins.
  if (runGit(["rev-parse", "--is-shallow-repository"]).trim() === "true")
    throw new Error(
      "Lifecycle history needs a full clone; this one is shallow.",
    );
  try {
    runGit(["merge-base", "--is-ancestor", activation, "HEAD"]);
    return activation;
  } catch (error) {
    // Exit 1 means "not an ancestor". A missing object exits 128 and is also a
    // rewritten history; anything else is a real failure.
    if (![1, 128].includes(error?.status)) throw error;
    const roots = runGit(["rev-list", "--max-parents=0", "HEAD"])
      .trim()
      .split("\n");
    if (roots.length !== 1)
      throw new Error(
        `Lifecycle history has ${roots.length} root commits; expected one.`,
        {
          cause: error,
        },
      );
    return roots[0];
  }
}

/** Paths under the governed roots that differ between two revisions, renames paired. */
function changedPaths(runGit, from, to) {
  const fields = runGit([
    "diff-tree",
    "-r",
    "-M",
    "--name-status",
    "-z",
    from,
    to,
    "--",
    ...GOVERNED_PATHSPEC,
  ]).split("\0");
  const changed = [];
  for (let index = 0; fields[index];) {
    const status = fields[index];
    const renamed = status.startsWith("R");
    const oldPath = fields[index + 1];
    const newPath = renamed ? fields[index + 2] : oldPath;
    changed.push({ status, oldPath, newPath });
    index += renamed ? 3 : 2;
  }
  return changed;
}

/** Whether a graph leads from one state to another in any number of steps. */
function reachable(lifecycle, from, to) {
  const seen = new Set([from]);
  for (const state of seen)
    for (const step of lifecycle?.transitions ?? [])
      if (step.from === state) seen.add(step.to);
  return seen.has(to);
}

/** The state a document text holds; an Execution Items table owns its Task's state. */
function stateOf(context, filePath, profileId, text) {
  if (profileId === "sdlc/task" && text) {
    const { state, items } = effectiveTaskExecutionState(
      executionDocument(text, filePath),
      context.registry,
    );
    // An unreadable table reads as blocked; the package audits report it.
    if (items.length) return { state: state ?? "blocked", items: true };
  }
  return { state: statusOf(text) ?? "(none)", items: false };
}

/**
 * One commit's step for one document, as the sequence the pure audit decides.
 *
 * `parents` holds the state in each parent, without the parents that lack the
 * document. An ordinary commit has to take one step of the graph. A merge brings
 * together steps its branches already took, so its result has to be reachable
 * from every parent, and has to equal one of them or be one step from it. A graph
 * with a way back makes an old state reachable too, so a merge that returns to
 * the state at the `fork` of its parents has undone the step of the other side.
 *
 * A parent without a status is no state to step from: the commit that lost the
 * status is reported itself, and a later one may repair it.
 *
 * The content rules judge the item steps of an ordinary commit. They see neither
 * a merge nor what a re-added Task held before, so `unseen` asks here that a
 * terminal Task stays terminal.
 */
function stepSequence(lifecycle, texts, to, { unseen, fork }) {
  // The content rules judge the items of a new Task, except in a merge.
  if (!texts.length)
    return { sequence: [to.state], created: !to.items || unseen };
  const parents = texts.filter(({ state }) => state !== "(none)");
  const direct = (from) =>
    (lifecycle.transitions ?? []).some(
      (step) => step.from === from && step.to === to.state,
    );
  const undone = parents.find(
    (from) =>
      !from.items &&
      !to.items &&
      from.state !== to.state &&
      !direct(from.state),
  );
  const broken =
    parents.find((from) =>
      from.items || to.items
        ? unseen &&
          from.state !== to.state &&
          lifecycle.semantics?.terminal?.includes(from.state)
        : !reachable(lifecycle, from.state, to.state),
    ) ??
    (to.items ||
    parents.some(
      (from) => from.items || from.state === to.state || direct(from.state),
    )
      ? undone && fork?.()?.state === to.state
        ? undone
        : undefined
      : parents[0]);
  return {
    sequence: broken ? [broken.state, to.state] : [to.state],
    created: false,
  };
}

/**
 * The step every commit in `<base>..HEAD` made to each governed document, read
 * against the commit's own parents. Commits of parallel branches are never read
 * as one line: their order in a log says nothing about which came from which.
 */
export function recordedHistories(context, base, { runGit = git } = {}) {
  const blobs = blobReader(runGit);
  const lifecycles = new Map(
    context.registry.profiles.map(({ id, lifecycle }) => [id, lifecycle]),
  );
  // A document that is deleted and added again continues from where it was.
  const removed = new Map();
  const steps = [];
  for (const line of runGit([
    "rev-list",
    "--reverse",
    "--topo-order",
    "--parents",
    `${base}..HEAD`,
  ])
    .split("\n")
    .filter(Boolean)) {
    const [commit, ...parents] = line.split(" ");
    const merge = parents.length > 1;
    const changes = parents.map(
      (parent) =>
        new Map(
          changedPaths(runGit, parent, commit).map((change) => [
            change.newPath,
            change,
          ]),
        ),
    );
    const paths = new Set(changes.flatMap((change) => [...change.keys()]));
    for (const filePath of [...paths].filter(governed)) {
      if (changes.some((change) => change.get(filePath)?.status === "D")) {
        if (!merge) removed.set(filePath, `${parents[0]}:${filePath}`);
        continue;
      }
      const after = `${commit}:${filePath}`;
      const added = changes.some(
        (change) => change.get(filePath)?.status === "A",
      );
      const readded = !merge && added && removed.has(filePath);
      steps.push({
        path: filePath,
        after,
        merge: merge && parents,
        unseen: merge || readded,
        before: readded
          ? [removed.get(filePath)]
          : changes.flatMap((change, index) => {
              const found = change.get(filePath);
              if (!found) return [after];
              return found.status === "A"
                ? []
                : [`${parents[index]}:${found.oldPath}`];
            }),
      });
    }
  }
  blobs.prefetch(steps.flatMap(({ before, after }) => [...before, after]));
  const registryCache = new Map();
  const registryAt = (commit) => {
    if (!registryCache.has(commit)) {
      const registry = blobs.read(`${commit}:${REGISTRY_PATH}`, {
        allowFailure: true,
      });
      registryCache.set(commit, registry ? JSON.parse(registry) : null);
    }
    return registryCache.get(commit);
  };
  const lifecycleAt = (commit, profileId) =>
    registryAt(commit)?.profiles?.find(({ id }) => id === profileId)?.lifecycle;
  const mergeBaseCache = new Map();
  const mergeBaseOf = (commit, parents) => {
    if (!mergeBaseCache.has(commit))
      mergeBaseCache.set(
        commit,
        runGit(["merge-base", "--octopus", ...parents], {
          allowFailure: true,
        }).trim(),
      );
    return mergeBaseCache.get(commit);
  };
  const mergeRegistryRevisionsCache = new Map();
  const mergeRegistryRevisions = (commit, parents) => {
    if (!mergeRegistryRevisionsCache.has(commit)) {
      const baseCommit = mergeBaseOf(commit, parents);
      const historyCommits = baseCommit
        ? runGit(
            ["rev-list", `${baseCommit}..${commit}`, "--", REGISTRY_PATH],
            { allowFailure: true },
          )
            .split("\n")
            .filter(Boolean)
        : parents;
      const revisions = [
        ...new Set([
          commit,
          ...historyCommits,
          ...(baseCommit ? [baseCommit] : []),
        ]),
      ];
      blobs.prefetch(
        revisions.map((revision) => `${revision}:${REGISTRY_PATH}`),
      );
      mergeRegistryRevisionsCache.set(commit, revisions);
    }
    return mergeRegistryRevisionsCache.get(commit);
  };
  const mergedLifecycleFor = (commit, parents, profileId, baseLifecycle) => {
    const graphs = mergeRegistryRevisions(commit, parents)
      .map((revision) => lifecycleAt(revision, profileId))
      .filter((graph) => graph?.allowed?.length);
    if (!graphs.length) return baseLifecycle;
    const transitions = [];
    const seen = new Set();
    const terminal = new Set(baseLifecycle.semantics?.terminal ?? []);
    for (const graph of [baseLifecycle, ...graphs]) {
      for (const step of graph?.transitions ?? []) {
        const key = `${step.from}\0${step.to}`;
        if (!seen.has(key)) {
          seen.add(key);
          transitions.push(step);
        }
      }
      for (const state of graph?.semantics?.terminal ?? []) terminal.add(state);
    }
    return {
      ...baseLifecycle,
      transitions,
      semantics: {
        ...baseLifecycle.semantics,
        terminal: [...terminal],
      },
    };
  };
  const artifactOf = (text) => /^artifact_id:.*$/mu.exec(text)?.[0];
  const histories = [];
  for (const { path: filePath, before, after, merge, unseen } of steps) {
    const commit = after.split(":", 1)[0];
    const text = blobs.read(after);
    const parentTexts = before
      .map((spec) => ({ spec, text: blobs.read(spec) }))
      // Across a whole merge, a rename can pair two documents that only look alike.
      .filter(
        (parent) =>
          !merge ||
          parent.spec.endsWith(`:${filePath}`) ||
          artifactOf(parent.text) === artifactOf(text),
      )
      .map((parent) => parent.text);
    const profileId = [text, ...parentTexts]
      .map(
        (candidate) => candidate && profileIdOf(context, filePath, candidate),
      )
      .find(Boolean);
    const read = (candidate) =>
      stateOf(context, filePath, profileId, candidate);
    // The current graph decides every state it still has. A step that touches a
    // state removed since is decided by the graph of the commit that made it.
    // On a merge whose other parent still carries a state that a merged branch
    // migrated and then retired before the merge, reachability reads the union
    // of transitions along the merged history while the merge's own graph still
    // governs the resulting state.
    const current = lifecycles.get(profileId);
    const removedState =
      current?.allowed?.length &&
      [text, ...parentTexts].some((candidate) => {
        const { state } = read(candidate);
        return state !== "(none)" && !current.allowed.includes(state);
      });
    const lifecycle =
      (removedState && lifecycleAt(commit, profileId)) || current;
    if (!lifecycle?.allowed?.length) continue;
    const stepLifecycle =
      merge &&
      parentTexts.some((candidate) => {
        const { state } = read(candidate);
        return state !== "(none)" && !lifecycle.allowed.includes(state);
      })
        ? mergedLifecycleFor(commit, merge, profileId, lifecycle)
        : lifecycle;
    const fork = () => {
      const baseCommit = mergeBaseOf(commit, merge);
      const forkText =
        baseCommit &&
        blobs.read(`${baseCommit}:${filePath}`, { allowFailure: true });
      return forkText ? read(forkText) : undefined;
    };
    histories.push({
      path: filePath,
      profileId,
      lifecycle,
      ...stepSequence(stepLifecycle, parentTexts.map(read), read(text), {
        unseen,
        fork: merge ? fork : undefined,
      }),
    });
  }
  return histories;
}

export function stagedPackageInputFindings(runGit = git) {
  const inputs = ["docs", "docs/99.templates/01.contracts"];
  const changed = runGit(["diff", "--name-only", "-z", "--", ...inputs])
    .split("\0")
    .filter(Boolean);
  const untracked = runGit([
    "ls-files",
    "--others",
    "--exclude-standard",
    "-z",
    "--",
    ...inputs,
  ])
    .split("\0")
    .filter(Boolean);
  return [...new Set([...changed, ...untracked])].map((candidate) => ({
    path: candidate,
    reason:
      "Staged lifecycle inputs must match the index before reading package evidence",
  }));
}

/** Owning Requirements are authority inputs from the same index as the change. */
export function stagedRequirementStatus(candidate, runGit = git) {
  const entries = runGit([
    "--literal-pathspecs",
    "ls-files",
    "--stage",
    "-z",
    "--",
    candidate,
  ]);
  const match =
    /^100(?:644|755) ([a-f0-9]{40}|[a-f0-9]{64}) 0\t([^\0]+)\0$/u.exec(entries);
  if (match?.[2] !== candidate) return null;
  const text = runGit(["cat-file", "blob", match[1]]);
  const parsed = parseMarkdownDocument(text, candidate);
  return parsed.findings.length ? undefined : parsed.frontmatter.status;
}

/** Scope only staged blockers; the package audit and full execution report stay intact. */
export function executionSummaryFindings(
  execution,
  { staged = false, runGit = git } = {},
) {
  const findings = [
    ...execution.summaryFindings,
    ...(execution.authorityFindings ?? []),
  ];
  if (!staged) return findings;
  const head = runGit(["rev-parse", "--verify", "HEAD^{commit}"]).trim();
  const commitPattern = /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u;
  if (!commitPattern.test(head))
    throw new Error("Staged summary impact requires a valid HEAD");
  const mergeHeadPath = runGit([
    "rev-parse",
    "--path-format=absolute",
    "--git-path",
    "MERGE_HEAD",
  ]).trim();
  if (!path.isAbsolute(mergeHeadPath))
    throw new Error(
      "Staged summary impact requires an absolute MERGE_HEAD path",
    );
  let mergeHeads = [];
  try {
    mergeHeads = readFileSync(mergeHeadPath, "utf8").trim().split(/\s+/u);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  for (const parent of mergeHeads)
    if (
      !commitPattern.test(parent) ||
      runGit(["rev-parse", "--verify", `${parent}^{commit}`]).trim() !== parent
    )
      throw new Error(
        "Staged summary impact requires every valid MERGE_HEAD parent",
      );

  const changed = new Set();
  for (const parent of new Set([head, ...mergeHeads])) {
    const raw = runGit([
      "diff",
      "--cached",
      "--name-status",
      "--find-renames",
      "--find-copies",
      "--find-copies-harder",
      "-z",
      parent,
      "--",
    ]);
    if (!raw) continue;
    const fields = raw.split("\0");
    if (fields.pop() !== "")
      throw new Error("Staged summary impact needs a complete NUL Git diff");
    for (let index = 0; index < fields.length;) {
      const status = fields[index++];
      if (!/^(?:[ADMTUXB]|[RC][0-9]+)$/u.test(status))
        throw new Error(`Invalid staged summary Git diff status: ${status}`);
      const count = /^[RC]/u.test(status) ? 2 : 1;
      for (let entry = 0; entry < count; entry++) {
        const candidate = fields[index++];
        if (!candidate)
          throw new Error("Incomplete staged summary Git diff paths");
        changed.add(candidate);
      }
    }
  }
  const within = (candidate, root) =>
    candidate === root || candidate.startsWith(`${root}/`);
  // Stage 99 owns package profiles, schemas and their bound Spec templates;
  // the federated format contracts are also shared validation authority.
  if (
    [...changed].some(
      (candidate) =>
        candidate === REGISTRY_PATH ||
        within(candidate, "docs/99.templates/01.contracts") ||
        within(candidate, "docs/99.templates/02.templates/03.specs") ||
        within(candidate, "docs/99.templates/01.contracts"),
    )
  )
    return findings;
  const affected = execution.execution
    .filter(({ package: root }) =>
      [...changed].some((candidate) => within(candidate, root)),
    )
    .map(({ package: root }) => root);
  return findings.filter(
    ({ path: candidate, targetPath }) =>
      changed.has(targetPath) ||
      affected.some((root) => within(candidate, root)),
  );
}

/**
 * The staged gate's content rules, applied to every commit of a range, so a commit
 * made with --no-verify is judged in CI as at the hook: forecast rows stay as
 * written, Task execution steps are legal, and committed Evidence rows stay as
 * recorded while a new required row names its commit. Each non-merge commit is
 * judged against its parent.
 */
// ponytail: merge commits are skipped here; the staged gate judges a merge against
// every parent, extend this when a range carries hand-made merges.
export function rangeContentFindings(context, base, { runGit = git } = {}) {
  const blobs = blobReader(runGit);
  const findings = [];

  const registryAt = (revision) => {
    const text = blobs.read(`${revision}:${REGISTRY_PATH}`, {
      allowFailure: true,
    });
    return text ? JSON.parse(text) : context.registry;
  };
  const commits = runGit([
    "rev-list",
    "--reverse",
    "--no-merges",
    `${base}..HEAD`,
  ])
    .split("\n")
    .filter(Boolean);
  for (const commit of commits) {
    const changed = changedPaths(runGit, `${commit}^`, commit);
    const renames = new Map(
      changed
        .filter(({ status }) => status.startsWith("R"))
        .map(({ oldPath, newPath }) => [oldPath, newPath]),
    );
    for (const { oldPath, newPath, status } of changed) {
      if (status === "D" || !governed(newPath)) continue;
      const text = blobs.read(`${commit}:${newPath}`, { allowFailure: true });
      if (!text) continue;
      const profileId = profileIdOf(context, newPath, text);
      if (profileId !== "sdlc/plan" && profileId !== "sdlc/task") continue;
      const parent =
        status === "A"
          ? ""
          : blobs.read(`${commit}^:${oldPath}`, { allowFailure: true });
      const reasons = [];
      if (profileId === "sdlc/plan")
        reasons.push(
          ...changedForecastRowFindings(
            parent,
            text,
            packageContractAt(context.registry, newPath).forecast,
          ),
        );
      else {
        reasons.push(
          ...auditTaskExecutionTransition(
            executionDocument(parent, newPath),
            executionDocument(text, newPath),
            context.registry,
            registryAt(`${commit}^`),
          ).map(({ reason }) => reason),
          ...newEvidenceRowFindings([parent], text, context.registry, {
            documentPath: newPath,
            renames,
            isCommit: (token) => commitInHistory(runGit, token, commit),
          }),
        );
      }
      for (const reason of reasons)
        findings.push({
          path: newPath,
          reason: `${commit.slice(0, 10)}: ${reason}`,
        });
    }
  }
  return findings;
}

function assertRangeBase(base) {
  if (!/^[a-f0-9]{40}$/u.test(base ?? ""))
    throw new Error("--range needs a full commit SHA");
  if (git(["merge-base", base, "HEAD"], { allowFailure: true }).trim() !== base)
    throw new Error(`--range base ${base} is not an ancestor of HEAD`);
}

function main() {
  const argv = process.argv.slice(2);
  const rangeAt = argv.indexOf("--range");
  const base = rangeAt >= 0 ? argv[rangeAt + 1] : undefined;
  const args = new Set(
    argv.filter((_, index) => rangeAt < 0 || index !== rangeAt + 1),
  );
  const known = new Set(["--staged", "--range", "--json"]);
  if (
    [...args].some((flag) => !known.has(flag)) ||
    (rangeAt >= 0 && !base) ||
    (args.has("--staged") && args.has("--range"))
  ) {
    console.error(
      "audit-lifecycle-transitions.mjs: usage: [--staged | --range <base-sha>] [--json]",
    );
    return 2;
  }
  const gate = args.has("--staged");
  const range = rangeAt >= 0;
  // Decide the base before any expensive read, so a wrong SHA fails at once.
  if (range) assertRangeBase(base);

  // Package evidence is read from the working tree. A staged gate may use it
  // only when these inputs are byte-equivalent to the index. Refuse mixed
  // snapshots rather than authorizing indexed state with unstaged evidence.
  if (gate) {
    const findings = stagedPackageInputFindings();
    if (findings.length) {
      if (args.has("--json"))
        console.log(
          JSON.stringify({ mode: "staged", findings, execution_summaries: [] }),
        );
      else
        for (const finding of findings)
          console.log(`DCP_TRANSITION\t${finding.path}\t${finding.reason}`);
      return 1;
    }
  }

  const federatedRegistries = loadFederatedRegistries({ repoRoot });
  const [registry] = federatedRegistries;
  const context = { registry, federatedRegistries };
  const lifecycles = new Map(
    registry.profiles.map((profile) => [profile.id, profile.lifecycle]),
  );

  // The document gate's package audit decides execution summaries on the same
  // candidate; the range mode adds only the transition graph.
  const execution =
    !range && registry.package_contract.execution_owner === "task"
      ? packageValidation(repoRoot, {
          registry,
          resolveOwningRequirement: gate ? stagedRequirementStatus : undefined,
        })
      : null;
  const histories = gate
    ? stagedHistories(context)
    : recordedHistories(context, range ? base : historyBoundary());
  const audited = auditLifecycleHistories(histories, lifecycles);
  // The ledger applies to recorded history only. A step being taken right now
  // is never acknowledged in advance; the gate decides it on its own terms.
  const { unacknowledged, acknowledged, stale } =
    gate || range
      ? { unacknowledged: audited, acknowledged: [], stale: [] }
      : partitionAcknowledged(audited);
  const findings = [
    ...unacknowledged,
    ...stale.map((key) => ({
      path: key.split("\0")[0],
      reason: `acknowledged history no longer occurs: ${key.split("\0")[1]}`,
    })),
  ];
  if (execution)
    findings.push(...executionSummaryFindings(execution, { staged: gate }));
  if (range) findings.push(...rangeContentFindings(context, base));

  if (args.has("--json")) {
    console.log(
      JSON.stringify(
        {
          mode: gate ? "staged" : range ? "range" : "recorded",
          documents: new Set(histories.map((history) => history.path)).size,
          findings,
          acknowledged,
          execution_summaries: execution?.execution ?? [],
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      `Lifecycle transitions (${gate ? "staged" : range ? `range ${base.slice(0, 10)}..HEAD` : "recorded"}): ` +
        `documents=${new Set(histories.map((history) => history.path)).size} findings=${findings.length} acknowledged=${acknowledged.length}`,
    );
    for (const { path: candidate, reason } of findings)
      console.log(`DCP_TRANSITION\t${candidate}\t${reason}`);
    for (const { path: candidate, reason, note } of acknowledged) {
      console.log(`DCP_TRANSITION_KNOWN\t${candidate}\t${reason}\t${note}`);
    }
  }
  // The recorded history is a report: an already-committed step cannot be made
  // legal, so failing on one would make this permanently red and then ignored.
  return (gate || range) && findings.length > 0 ? 1 : 0;
}

if (import.meta.main) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
