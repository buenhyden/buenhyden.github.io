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
 *   the commits in `<base>..HEAD` made to the governed documents they changed,
 *   seeded with each document's state at `<base>`. A local hook can be bypassed;
 *   this mode lets CI decide the same graph on the candidate it checks out.
 * - the default is a report. It walks the whole recorded history and prints
 *   what it finds without failing, because an illegal step already committed
 *   cannot be made legal and a permanently failing gate is an ignored one.
 *
 * Both modes hand sequences to the same pure audit in `lifecycle-history.mjs`:
 * a staged change is a two-element sequence, a new document a one-element one,
 * and a full history however many distinct states it held. This module
 * performs the process work its pure core refuses to.
 */
import path from "node:path";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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
  parseFollowedRevisions,
  partitionAcknowledged,
} from "../lib/docs/lifecycle-history.mjs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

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
    candidate.endsWith(".md") && !candidate.startsWith(TEMPLATE_SCAFFOLD_ROOT)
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

/**
 * Sequences for every distinct state each governed document has held, read
 * against the current lifecycle graph. A state an older vocabulary used is
 * reported as such; the mode is a report, so that never fails it.
 */
export function recordedHistories(
  context,
  { runGit = git, authorityActivation = historyBoundary(runGit), paths } = {},
) {
  const tracked = runGit(["ls-files", "-z", ...GOVERNED_PATHSPEC])
    .split("\0")
    .filter(
      (entry) =>
        entry !== "" && governed(entry) && (!paths || paths.has(entry)),
    );
  const histories = [];
  const blobs = blobReader(runGit);
  blobs.prefetch(tracked.map((filePath) => `HEAD:${filePath}`));
  for (const filePath of tracked) {
    const text = blobs.read(`HEAD:${filePath}`, { allowFailure: true });
    if (text === "") continue;
    const profileId = profileIdOf(context, filePath, text);
    if (!profileId) continue;
    // `--follow` so a relocated document is read at the name it had at each
    // commit. Without it the history begins at the move and the entry
    // rule is applied to a body that has been in the tree for months.
    const revisions = parseFollowedRevisions(
      runGit([
        "log",
        "--follow",
        "--format=%x00%H",
        "--name-status",
        `${authorityActivation}..HEAD`,
        "--",
        filePath,
      ]),
    );
    // A document already present at the boundary did not begin there. Its state
    // at that commit seeds the sequence so the first step after it is still
    // read as a step, and `created` stays false so no entry rule is applied to
    // a creation that predates the rules. The boundary is read at the earliest
    // name the follow found, which is where the document was then. When the
    // earliest commit in the window is the move itself, that name is the one it
    // moved from, not the one it moved to.
    const boundaryPath = revisions[0]?.from ?? revisions[0]?.path ?? filePath;
    const history = blobReader(runGit);
    history.prefetch([
      `${authorityActivation}:${boundaryPath}`,
      ...revisions.map(
        ({ commit, path: revisionPath }) => `${commit}:${revisionPath}`,
      ),
    ]);
    const atBoundary = statusOf(
      history.read(`${authorityActivation}:${boundaryPath}`, {
        allowFailure: true,
      }),
    );
    const readings = revisions.map(({ commit, path: revisionPath }) =>
      statusOf(
        history.read(`${commit}:${revisionPath}`, { allowFailure: true }),
      ),
    );
    const sequence = collapseStatusReadings([atBoundary, ...readings]);
    if (sequence.length > 0)
      histories.push({
        path: filePath,
        profileId,
        sequence,
        created: atBoundary === null,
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

/** Governed paths a pull request's commits changed; the base must be an ancestor of HEAD. */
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
    const fields = runGit([
      "diff-tree",
      "--no-commit-id",
      "-r",
      "-M",
      "--name-status",
      "-z",
      `${commit}^`,
      commit,
      "--",
      ...GOVERNED_PATHSPEC,
    ]).split("\0");
    const changed = [];
    const renames = new Map();
    for (let index = 0; index < fields.length; index += 1) {
      const status = fields[index];
      if (!status) continue;
      if (status.startsWith("R") || status.startsWith("C")) {
        if (status.startsWith("R"))
          renames.set(fields[index + 1], fields[index + 2]);
        changed.push({
          oldPath: fields[index + 1],
          newPath: fields[index + 2],
          status,
        });
        index += 2;
      } else {
        changed.push({
          oldPath: fields[index + 1],
          newPath: fields[index + 1],
          status,
        });
        index += 1;
      }
    }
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

export function rangePaths(base, runGit = git) {
  if (!/^[a-f0-9]{40}$/u.test(base ?? ""))
    throw new Error("--range needs a full commit SHA");
  if (
    runGit(["merge-base", base, "HEAD"], { allowFailure: true }).trim() !== base
  )
    throw new Error(`--range base ${base} is not an ancestor of HEAD`);
  return new Set(
    runGit([
      "diff",
      "--name-only",
      "--no-renames",
      "-z",
      base,
      "HEAD",
      "--",
      ...GOVERNED_PATHSPEC,
    ])
      .split("\0")
      .filter((entry) => entry !== "" && governed(entry)),
  );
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
  const changedInRange = range ? rangePaths(base) : undefined;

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
    : range
      ? recordedHistories(context, {
          authorityActivation: base,
          paths: changedInRange,
        })
      : recordedHistories(context);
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
          documents: histories.length,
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
        `documents=${histories.length} findings=${findings.length} acknowledged=${acknowledged.length}`,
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
