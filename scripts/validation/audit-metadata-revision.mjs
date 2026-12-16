#!/usr/bin/env node
/**
 * Decide the two revision keys the repository can derive for itself.
 *
 * `0003-documentation.md` declares that `updated` is when the document last changed.
 * Compare declared metadata with Git history; required-key validation belongs
 * to the document-profile validator, not this revision audit.
 *
 * Two modes, matching the lifecycle audit:
 *
 * - the default is a report over the whole corpus. It prints what has drifted
 *   and exits zero, because the drift is a standing condition rather than
 *   something the change in hand introduced.
 * - `--staged` is the gate. A document whose content the commit changes must
 *   carry today as its `updated`, and must raise its `version` outside a merge.
 *   Explicit Registry version changes follow the same numeric step rules.
 */
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { DOCUMENT_REGISTRY_PATH } from "../lib/docs/document-registry.mjs";
import { parseMarkdownDocument } from "../lib/docs/governed-markdown-parsing.mjs";
import { pairStagedPathsWithHistory } from "../lib/docs/lifecycle-history.mjs";
import {
  auditReviewAge,
  auditRevisionFreshness,
  auditVersionOrder,
} from "../lib/docs/revision-freshness.mjs";
import { projectSkillMetadata } from "../lib/docs/skill-metadata.mjs";
import { projectFormContract } from "../lib/docs/template-definition.mjs";
import { localCalendarDate } from "../lib/workspace/dates.mjs";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const TEMPLATE_SCAFFOLD_ROOT = "docs/99.templates/02.templates/";

// `docs` is not the whole governed corpus. The Vault root READMEs declare
// `updated` under the Vault registry's own profile, and nothing read it back:
// every one of them carried a date behind its last content change. They join
// the pathspec so the staged gate holds them to the same rule as Stage 99
// documents. The rest of the Vault is deliberately out: those notes are
// authored continuously and their `updated` is not a governed claim.
const VAULT_ROOT_READMES = [
  "00_System/README.md",
  "10_Inbox/README.md",
  "20_ZK/README.md",
  "30_PARA/README.md",
  "40_Journal/README.md",
  "50_Calendar/README.md",
  "60_Assets/README.md",
];
// Hidden roots contain shared governance and provider documents. Native files
// without revision keys remain outside the pure metadata audit's claims.
const GOVERNED_PATHSPEC = [
  "docs",
  ".agents",
  ".claude",
  ".codex",
  ...VAULT_ROOT_READMES,
];

function git(parameters, { allowFailure = false } = {}) {
  try {
    return execFileSync("git", ["-C", repoRoot, ...parameters], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowFailure) return "";
    throw error;
  }
}

function governed(candidate) {
  return (
    candidate.endsWith(".md") &&
    !candidate.startsWith(TEMPLATE_SCAFFOLD_ROOT) &&
    GOVERNED_PATHSPEC.some(
      (root) => candidate === root || candidate.startsWith(`${root}/`),
    )
  );
}

function frontmatterOf(text, sourcePath) {
  if (text === "") return {};
  let parsed;
  try {
    parsed = parseMarkdownDocument(text, sourcePath);
  } catch (error) {
    if (sourcePath.endsWith("/SKILL.md")) throw error;
    return {};
  }
  if (sourcePath.endsWith("/SKILL.md") && parsed.findings.length)
    throw new Error(
      `${sourcePath}: ${parsed.findings.map((item) => item.message).join("; ")}`,
    );
  // Old Git Skill bodies remain flat; current native envelopes project through
  // the same reader as profile validation, without ignoring revision fields.
  if (
    sourcePath.endsWith("/SKILL.md") &&
    Object.hasOwn(parsed.frontmatter, "metadata")
  ) {
    const projected = projectSkillMetadata(
      parsed,
      { frontmatter: { serialization: "skill-metadata" } },
      sourcePath,
    );
    if (projected.findings.length)
      throw new Error(
        `${sourcePath}: ${projected.findings.map((item) => item.message).join("; ")}`,
      );
    return projected.frontmatter;
  }
  return parsed.frontmatter ?? {};
}

// A document can be relocated more than once. The bound keeps a cycle from
// looping; reaching it returns the date found so far, which reports drift
// rather than hiding it.
const MAX_RELOCATION_HOPS = 32;

/**
 * The identical renames a commit made, as destination -> source.
 *
 * Rename detection needs the whole commit, because pairing a destination with
 * its source requires seeing the deleted side. Filtering the diff by the path
 * under audit hides that side and reports every relocation as an addition,
 * which is how the recorded report came to read a move as a content change.
 */
function identicalRenamesIn(commit, runGit, cache) {
  if (!cache.has(commit)) {
    const renames = new Map();
    const raw = runGit([
      "show",
      "--format=",
      "--name-status",
      "--find-renames",
      "--diff-filter=R",
      commit,
    ]);
    for (const line of raw.split("\n")) {
      const [status, from, to] = line.split("\t");
      // Only an exact-similarity rename is a pure relocation. A rename that
      // also edited the document reports a lower similarity and still owes a
      // revision, so it must not be skipped.
      if (status === "R100" && from && to) renames.set(to, from);
    }
    cache.set(commit, renames);
  }
  return cache.get(commit);
}

/**
 * The day this document's content last changed, following relocations.
 *
 * A terminal document relocates, and a move that changed no body
 * line owes no revision. `stagedRows` already applied that rule; the recorded
 * report did not, so every relocated document read as stale on the day it moved.
 */
function lastContentChange(filePath, runGit, cache) {
  let ref = "HEAD";
  let current = filePath;
  let date = null;
  for (let hop = 0; hop < MAX_RELOCATION_HOPS; hop += 1) {
    const line = runGit([
      "log",
      "-1",
      "--format=%H %ad",
      "--date=short",
      ref,
      "--",
      current,
    ]).trim();
    if (line === "") return date;
    const separator = line.indexOf(" ");
    const commit = line.slice(0, separator);
    date = line.slice(separator + 1).trim() || null;
    const source = identicalRenamesIn(commit, runGit, cache).get(current);
    if (source === undefined) return date;
    current = source;
    ref = `${commit}^`;
  }
  return date;
}

export function reportRows({ runGit = git } = {}) {
  const tracked = runGit(["ls-files", "-z", ...GOVERNED_PATHSPEC])
    .split("\0")
    .filter((entry) => entry !== "" && governed(entry));
  const renameCache = new Map();
  return tracked.map((filePath) => {
    const frontmatter = frontmatterOf(
      runGit(["show", `HEAD:${filePath}`], { allowFailure: true }),
      filePath,
    );
    return {
      path: filePath,
      declared: frontmatter.updated ?? null,
      status: frontmatter.status ?? null,
      changedOn: lastContentChange(filePath, runGit, renameCache),
    };
  });
}

function registryVersionRows(indexText, parentTexts, raise) {
  const parseRegistry = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      throw new Error(`${DOCUMENT_REGISTRY_PATH}: invalid Registry JSON`);
    }
  };
  const after = parseRegistry(indexText);
  const rows = [];
  const add = (field, before, next) => {
    if (before !== next)
      rows.push({
        path: `${DOCUMENT_REGISTRY_PATH}#${field}`,
        before,
        after: next,
        raise,
      });
  };
  for (const before of parentTexts.filter(Boolean).map(parseRegistry)) {
    add("schema_version", before.schema_version, after.schema_version);
    const priorProfiles = new Map(
      (before.profiles ?? []).map((profile) => [profile.id, profile]),
    );
    for (const profile of after.profiles ?? []) {
      const prior = priorProfiles.get(profile.id);
      if (!prior) continue;
      const previous = projectFormContract(prior, before);
      const next = projectFormContract(profile, after);
      if (previous.contract_id && previous.contract_id === next.contract_id)
        add(
          `profiles/${profile.id}/contract_version`,
          previous.contract_version,
          next.contract_version,
        );
    }
  }
  return rows;
}

export function stagedRows({
  runGit = git,
  changedOn = localCalendarDate(),
} = {}) {
  // Pair renames before selecting governed destinations: a source outside the
  // governed roots must remain visible for byte-identical relocation detection.
  const fields = runGit([
    "diff",
    "--cached",
    "--name-status",
    "--find-renames",
    "--diff-filter=ACMR",
    "-z",
  ])
    .split("\0")
    .filter((entry) => entry !== "");
  const staged = pairStagedPathsWithHistory(fields).filter(
    ({ path: filePath }) =>
      governed(filePath) || filePath === DOCUMENT_REGISTRY_PATH,
  );
  const mergeParents = runGit(["rev-parse", "--verify", "MERGE_HEAD"], {
    allowFailure: true,
  })
    .trim()
    .split(/\s+/u)
    .filter(Boolean);
  const freshness = [];
  const versions = [];
  for (const { path: filePath, headPath } of staged) {
    const registry = filePath === DOCUMENT_REGISTRY_PATH;
    const indexText = runGit(["show", `:${filePath}`], {
      allowFailure: !registry,
    });
    if (indexText === "" && !registry) continue;
    // Read HEAD at the path this document had. A terminal document
    // relocates, and a relocation that changed no content owes no revision --
    // which this already said, and could not see, because a renamed path has
    // no blob at HEAD under its new name.
    const headText = runGit(["show", `HEAD:${headPath}`], {
      allowFailure: true,
    });
    const parentTexts = [
      headText,
      ...mergeParents.map((parent) =>
        runGit(["show", `${parent}:${filePath}`], { allowFailure: true }),
      ),
    ];
    if (registry) {
      versions.push(
        ...registryVersionRows(
          indexText,
          parentTexts,
          mergeParents.length === 0,
        ),
      );
      continue;
    }
    // Identical content from either parent is inherited, not a new document revision.
    if (parentTexts.includes(indexText)) continue;
    const after = frontmatterOf(indexText, filePath);
    const before = parentTexts
      .filter(Boolean)
      .map((text) => frontmatterOf(text, filePath));
    freshness.push({
      path: filePath,
      declared: after.updated ?? null,
      changedOn,
    });
    for (const parent of before.length ? before : [{}])
      versions.push({
        path: filePath,
        before: parent.version ?? null,
        after: after.version ?? null,
        raise: mergeParents.length === 0,
      });
  }
  return { freshness, versions };
}

function main() {
  const args = new Set(process.argv.slice(2));
  const known = new Set(["--staged", "--json"]);
  if ([...args].some((flag) => !known.has(flag))) {
    console.error("audit-metadata-revision.mjs: usage: [--staged] [--json]");
    return 2;
  }
  const gate = args.has("--staged");

  const { freshness, versions } = gate
    ? stagedRows()
    : { freshness: reportRows(), versions: [] };
  const findings = [
    ...auditRevisionFreshness(freshness),
    ...auditVersionOrder(versions),
  ];
  // Report mode also lists stale active operation documents; the list never fails the run.
  const reviewAge = gate
    ? []
    : auditReviewAge(freshness, { today: localCalendarDate() });
  const audited = gate
    ? freshness.length
    : freshness.filter(({ declared }) => declared !== null).length;

  if (args.has("--json")) {
    console.log(
      JSON.stringify(
        {
          mode: gate ? "staged" : "recorded",
          documents: audited,
          findings,
          reviewAge,
        },
        null,
        2,
      ),
    );
  } else {
    console.log(
      `Revision metadata (${gate ? "staged" : "recorded"}): documents=${audited} findings=${findings.length}`,
    );
    for (const { path: candidate, reason } of findings)
      console.log(`DCP_REVISION\t${candidate}\t${reason}`);
    if (!gate)
      console.log(`Review age (report only): stale=${reviewAge.length}`);
    for (const { path: candidate, reason } of reviewAge)
      console.log(`DCP_REVIEW_AGE\t${candidate}\t${reason}`);
  }
  return gate && findings.length > 0 ? 1 : 0;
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
