#!/usr/bin/env node

import { execFileSync, spawnSync } from "node:child_process";
import { parseReadmeGitEntries } from "../lib/docs/readme-navigation.mjs";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  authorizesStructuredPrefixOpaqueTail,
  compileProfileMatchers,
  resolveDocumentProfile,
  validateRegistryFamily,
} from "../lib/docs/document-contract-model.mjs";
import { HISTORY_OWNERS, historyRows } from "../lib/docs/history-citations.mjs";
import { validateProfileTargets } from "../lib/docs/document-profile-validator.mjs";
import {
  extractGovernedMarkdown,
  parseMarkdownDocument,
  splitMarkdownFrontmatter,
} from "../lib/docs/governed-markdown-parsing.mjs";
import { expectedArtifactId } from "../lib/docs/document-artifact-identity.mjs";
import {
  DOCUMENT_REGISTRY_PATH,
  EXTERNAL_REGISTRY_PATHS,
  PROFILE_REGISTRY_PATH,
  loadDocumentRegistry,
} from "../lib/docs/document-registry.mjs";
import { existingWorktreePaths } from "../lib/docs/worktree-paths.mjs";
import { selectDocumentClosure } from "../lib/qa/document-closure.mjs";
import { parseRepositoryIdentity } from "../lib/docs/document-link-targets.mjs";
import { fieldTypeFindings } from "../lib/docs/field-registry-types.mjs";
import { packageValidation } from "./audit-package-coherence.mjs";
import { trackedGovernanceOwnershipFindings } from "../lib/docs/governance-ownership.mjs";
import { trackedArchiveBoundaryFindings } from "../lib/docs/archive-boundary.mjs";

const REGISTRY_PATH = DOCUMENT_REGISTRY_PATH;
const FEDERATED_REGISTRY_PATHS = [
  EXTERNAL_REGISTRY_PATHS[0],
  REGISTRY_PATH,
  EXTERNAL_REGISTRY_PATHS[1],
];
const REGISTRY_PATH_BY_ID = new Map([
  ["sdlc-common", REGISTRY_PATH],
  ["site-content", PROFILE_REGISTRY_PATH],
]);
const USAGE =
  "Usage: node scripts/validation/validate-document-profiles.mjs [--registry sdlc-common|site-content] --check|--report|--json";
const OPERATIONS_ROOT = "docs/05.operations";
const APPROVED_OPERATIONS_MEMBERS = Object.freeze([
  "01.guides",
  "02.policies",
  "03.runbooks",
  "04.incidents",
  "README.md",
]);
const STAGE_00_ROOT = ".agents";
const STAGE_00_BLOCKING_CODES = new Set([
  "DCP_AMBIGUOUS_PROFILE",
  "DCP_DUPLICATE_KEY",
  "DCP_FRONTMATTER",
  "DCP_PROFILE",
  "DCP_SCOPE_ROOT",
  "DCP_UNCLASSIFIED",
  "DCP_YAML",
]);
function parseCli(args) {
  const values = [...args];
  let registryId = "sdlc-common";
  const registryFlag = values.indexOf("--registry");
  if (registryFlag !== -1) {
    registryId = values[registryFlag + 1];
    values.splice(registryFlag, 2);
  }
  if (
    values.length !== 1 ||
    !["--check", "--report", "--json"].includes(values[0]) ||
    !REGISTRY_PATH_BY_ID.has(registryId)
  ) {
    process.stderr.write(`${USAGE}\n`);
    process.exitCode = 2;
    return null;
  }
  return {
    mode: values[0],
    registryId,
    registryPath: REGISTRY_PATH_BY_ID.get(registryId),
  };
}

/**
 * Paths the repository's own committed `.gitignore` files exclude.
 *
 * The filesystem walk exists to catch a governed document that was never added
 * to Git, and it must keep doing that. But `.claude/*.local.md` operator
 * guardrail specs are documented as ignored local files, so on a machine that
 * has them the walk would fail the gate for documents no clone can contain.
 *
 * Only a committed `.gitignore` says that. `--exclude-standard` would also
 * honour `$GIT_DIR/info/exclude` and `core.excludesFile`, which are per-clone
 * and in this repository machine-written, so an operator exclude could silently
 * drop a governed document that CI still governs. Each match is therefore
 * accepted only when its source is a tracked `.gitignore`.
 */
function committedGitignoreMatches(repoRoot, candidatePaths) {
  if (candidatePaths.length === 0) return new Set();
  let raw;
  try {
    raw = execFileSync(
      "git",
      ["-C", repoRoot, "check-ignore", "--verbose", "-z", "--stdin"],
      {
        input: `${candidatePaths.join("\0")}\0`,
        encoding: "utf8",
        maxBuffer: 256 * 1024 * 1024,
      },
    );
  } catch (error) {
    // check-ignore exits 1 when no candidate is ignored, which is not an error.
    if (error?.status !== 1) throw error;
    return new Set();
  }
  const fields = raw.split("\0");
  const ignored = new Set();
  for (let index = 0; index + 3 < fields.length; index += 4) {
    const source = fields[index];
    if (source === ".gitignore" || source.endsWith("/.gitignore")) {
      ignored.add(fields[index + 3]);
    }
  }
  return ignored;
}

// A profile's `format` names the bytes it governs, so the extensions worth
// collecting are whatever the active profiles declare. Hardcoding `.md` here
// meant a non-Markdown profile could be registered, bound to a template, and
// still never see a document: the target list could not contain one.
const FORMAT_EXTENSIONS = Object.freeze({
  markdown: [".md"],
  yaml: [".yaml", ".yml"],
  graphql: [".graphql"],
  proto: [".proto"],
  toml: [".toml"],
});

function governedExtensions(registry) {
  const formats = new Set(
    (registry?.profiles ?? []).map(({ format }) => format),
  );
  const extensions = new Set([".md"]);
  for (const format of formats) {
    for (const extension of FORMAT_EXTENSIONS[format] ?? [])
      extensions.add(extension);
  }
  return extensions;
}

export function trackedDocumentTargets(options = {}) {
  const repoRoot = options.repoRoot ?? ".";
  const extensions = governedExtensions(options.registry);
  const governed = (filePath) =>
    [...extensions].some((suffix) => filePath.endsWith(suffix));
  const pathspecs =
    options.registryId === "site-content"
      ? (options.registry?.scope_roots ?? [])
      : [
          ...(options.registry?.scope_roots ?? ["docs"]),
          ".github/repository-surface.md",
        ];
  const trackedPaths =
    options.paths ??
    execFileSync(
      "git",
      ["-C", repoRoot, "ls-files", "-z", "--", ...pathspecs],
      {
        encoding: "utf8",
      },
    )
      .split("\0")
      .filter((filePath) => filePath !== "" && governed(filePath));
  const trackedSet = new Set(trackedPaths);
  const walk = (rootPath) => {
    const absolute = join(repoRoot, rootPath);
    if (!existsSync(absolute)) return [];
    const rows = [];
    for (const entry of readdirSync(absolute, { withFileTypes: true })) {
      const relativePath = `${rootPath}/${entry.name}`.replace(/^\.\//u, "");
      if (entry.isDirectory()) rows.push(...walk(relativePath));
      else if (entry.isFile() && governed(relativePath))
        rows.push(relativePath);
    }
    return rows;
  };
  const walked = options.paths
    ? []
    : pathspecs
        .filter((pathspec) => !pathspec.startsWith(":"))
        .flatMap((pathspec) =>
          governed(pathspec) ? [pathspec] : walk(pathspec),
        );
  const committedIgnores = committedGitignoreMatches(repoRoot, walked);
  const filesystemPaths = walked.filter(
    (filePath) => !committedIgnores.has(filePath),
  );
  // Every canonical template is excluded, not only the Markdown ones. A
  // template is validated by the Stage 99 canonical-template checks; letting it
  // also enter the document target set would judge a placeholder document
  // against the profile it teaches.
  //
  // This used to apply to `sdlc-common` alone, which left the Vault registry
  // doing exactly what the paragraph above rules out: sixty of its profiles name
  // a template under `00_System/Templates/`, and those files were graded as
  // documents, so `__TITLE__` and an unset `domain:` were reported as a bad
  // status and a non-string value. A declared template is a template in either
  // registry.
  const canonicalTemplates = new Set(
    (options.registry?.profiles ?? [])
      .filter((profile) => !profile.transition)
      .flatMap(({ template, common_document: common }) =>
        [template, common?.definition].filter(Boolean),
      ),
  );
  // Three Vault capture templates are declared by no profile: one document type
  // has a template per capture channel and the contract names one of them. Those
  // files were graded as documents, which reported `__STATUS__` as an invalid
  // status and an unset `domain:` as a non-string value.
  //
  // A template names itself in the `template` provenance field; an instance names
  // the template it came from. That separates cleanly across all 2156 Vault
  // documents — 36 name themselves, and every one of those sits in a directory
  // that already holds a declared template. Requiring that directory keeps a
  // stray self-reference in a content root from exempting itself from validation.
  // Reusable instruction templates under the template root, such as Research
  // prompts, have no declaring profile since the managed prompt root retired.
  const templateDirectories = new Set(
    [...canonicalTemplates].filter(Boolean).map(dirname),
  );
  const namesItselfAsTemplate = (filePath) => {
    if (!templateDirectories.has(dirname(filePath))) return false;
    let text;
    try {
      text = readFileSync(join(repoRoot, filePath), "utf8");
    } catch {
      return false;
    }
    const lines = text.split("\n");
    if (lines[0] !== "---") return false;
    const closing = lines.indexOf("---", 1);
    if (closing === -1) return false;
    const declaration = lines
      .slice(1, closing)
      .find((candidate) => candidate.startsWith("template:"));
    if (!declaration) return false;
    const value = declaration
      .slice("template:".length)
      .replace(/\s+#.*$/u, "")
      .trim()
      .replace(/^"|"$/gu, "");
    return value === filePath;
  };

  // A working-root CLAUDE.md is a one-line `@AGENTS.md` import shim, not a
  // document; validate-agent-imports.mjs pins its location and exact bytes.
  const isClaudeEntryShim = (filePath) =>
    /(?:^|\/)CLAUDE\.md$/u.test(filePath) && filePath !== ".claude/CLAUDE.md";
  const selected = [...new Set([...trackedPaths, ...filesystemPaths])].filter(
    (filePath) =>
      !canonicalTemplates.has(filePath) &&
      !namesItselfAsTemplate(filePath) &&
      !isClaudeEntryShim(filePath),
  );
  const paths = (
    options.paths ? selected : existingWorktreePaths(repoRoot, selected)
  ).sort();
  const readText =
    options.readText ??
    ((filePath) => readFileSync(join(repoRoot, filePath), "utf8"));
  const readBuffer =
    options.readBuffer ??
    ((filePath) => readFileSync(join(repoRoot, filePath)));
  const compiledMatchers = compileProfileMatchers(
    options.federatedRegistries ?? [],
  );
  return paths.map((filePath) => {
    const structuredTailCandidate = compiledMatchers.profiles.some(
      ({ profile, path_regexes: pathRegexes }) =>
        authorizesStructuredPrefixOpaqueTail(profile) &&
        pathRegexes.some((regex) => regex.test(filePath)),
    );
    return structuredTailCandidate
      ? {
          path: filePath,
          bytes: readBuffer(filePath),
          tracked: trackedSet.has(filePath),
        }
      : {
          path: filePath,
          text: readText(filePath),
          tracked: trackedSet.has(filePath),
        };
  });
}

export function validateOperationsCategories({ paths } = {}) {
  if (!Array.isArray(paths)) throw new TypeError("paths must be an array");
  const members = new Set();
  for (const inputPath of paths) {
    const filePath = String(inputPath)
      .replaceAll("\\", "/")
      .replace(/^\.\//u, "");
    if (filePath === `${OPERATIONS_ROOT}/README.md`) {
      members.add("README.md");
      continue;
    }
    if (!filePath.startsWith(`${OPERATIONS_ROOT}/`)) continue;
    const [member] = filePath.slice(`${OPERATIONS_ROOT}/`.length).split("/");
    if (member && member !== "AGENTS.md" && member !== "CLAUDE.md")
      members.add(member);
  }
  const actual = [...members].sort();
  const expected = [...APPROVED_OPERATIONS_MEMBERS].sort();
  if (
    actual.length === expected.length &&
    actual.every((member, index) => member === expected[index])
  ) {
    return [];
  }
  return [
    {
      code: "DCP_OPERATIONS_CATEGORY_SET",
      path: OPERATIONS_ROOT,
      expected: expected.join(", "),
      actual: actual.join(", "),
      message: `Expected exactly ${expected.join(", ")}; found ${actual.join(", ") || "none"}.`,
    },
  ];
}

export function trackedOperationsPaths(options = {}) {
  const repoRoot = options.repoRoot ?? ".";
  return (
    options.paths ??
    execFileSync(
      "git",
      ["-C", repoRoot, "ls-files", "-z", "--", OPERATIONS_ROOT],
      {
        encoding: "utf8",
      },
    )
      .split("\0")
      .filter(Boolean)
  );
}

export function validateTrackedOperationsCategories(options = {}) {
  return validateOperationsCategories({
    paths: trackedOperationsPaths(options),
  });
}

export function validateIncidentBundles({ targets } = {}) {
  if (!Array.isArray(targets)) throw new TypeError("targets must be an array");
  const incidentRoot = `${OPERATIONS_ROOT}/04.incidents/`;
  const pattern = new RegExp(
    `^${incidentRoot.replaceAll(".", "\\.")}((?:19|20)\\d{2})/(\\d{4}-[a-z0-9][a-z0-9-]*)/(incident|postmortem)\\.md$`,
    "u",
  );
  const findings = [];
  const bundles = new Map();
  for (const target of targets) {
    const filePath = String(target?.path ?? "")
      .replaceAll("\\", "/")
      .replace(/^\.\//u, "");
    if (
      !filePath.startsWith(incidentRoot) ||
      filePath === `${incidentRoot}README.md`
    )
      continue;
    const match = pattern.exec(filePath);
    if (!match) {
      findings.push({
        code: "DCP_INCIDENT_PATH",
        path: filePath,
        expected:
          "docs/05.operations/04.incidents/<YYYY>/<NNNN>-<slug>/{incident,postmortem}.md",
        actual: filePath,
        message:
          "Incident paths require an exact year partition, four-digit ordinal, and approved leaf.",
      });
      continue;
    }
    const [, year, bundleName, role] = match;
    const bundlePath = `${incidentRoot}${year}/${bundleName}`;
    const roles = bundles.get(bundlePath) ?? [];
    roles.push(role);
    bundles.set(bundlePath, roles);
    if (typeof target.text === "string") {
      const occurredAt = parseMarkdownDocument(target.text, filePath)
        .frontmatter.occurred_at;
      const occurredYear =
        /^(\d{4})-\d{2}-\d{2}(?:T|$)/u.exec(occurredAt ?? "")?.[1] ?? null;
      if (occurredYear !== year)
        findings.push({
          code: "DCP_INCIDENT_YEAR",
          path: filePath,
          expected: year,
          actual: occurredYear,
          message:
            "Incident path year must equal frontmatter occurred_at year.",
        });
    }
  }
  for (const [bundlePath, roles] of bundles) {
    const actual = [...roles].sort();
    const expected = ["incident", "postmortem"];
    if (
      actual.length !== expected.length ||
      actual.some((role, index) => role !== expected[index])
    ) {
      findings.push({
        code: "DCP_INCIDENT_BUNDLE_LEAVES",
        path: bundlePath,
        expected: expected.join(", "),
        actual: actual.join(", "),
        message:
          "Every Incident bundle requires exactly incident.md and postmortem.md.",
      });
    }
  }
  return findings.sort((left, right) =>
    Buffer.from(`${left.path}\0${left.code}`).compare(
      Buffer.from(`${right.path}\0${right.code}`),
    ),
  );
}

function artifactIdIn(blob, filePath, registry, compiledMatchers, parsed) {
  if (!blob) return null;
  const format = Object.entries(FORMAT_EXTENSIONS).find(([, extensions]) =>
    extensions.some((extension) => filePath.endsWith(extension)),
  )?.[0];
  let value;
  let profile;
  if (format === "markdown") {
    // The identity lives in frontmatter, which is read only up to its closing
    // fence; parsing that prefix skips the CommonMark parse of every history body.
    const text = blob.toString("utf8").replaceAll("\r\n", "\n");
    const fence = splitMarkdownFrontmatter(text, {
      allowAdjacentClosing: true,
    });
    const prefix = fence
      ? text
          .split("\n")
          .slice(0, fence.closingLineIndex + 1)
          .join("\n")
      : "";
    const frontmatter = (parsed ?? parseMarkdownDocument(prefix, filePath))
      .frontmatter;
    value =
      frontmatter.artifact_id ??
      (filePath.endsWith("/SKILL.md")
        ? frontmatter.metadata?.artifact_id
        : undefined);
  } else {
    profile = resolveDocumentProfile(
      { path: filePath, format, frontmatter_keys: [] },
      compiledMatchers,
    ).profile;
    if (profile?.identity?.no_reuse !== true) return null;
    const marker =
      format === "proto"
        ? /^\/\/ Artifact-Id: (.+)\r?$/u
        : /^# Artifact-Id: (.+)\r?$/u;
    value = marker.exec(blob.toString("utf8").split("\n", 1)[0])?.[1];
  }
  if (typeof value !== "string") return null;
  const identity = value.trim();
  if (identity === "" || /^(?:\{\{|__|<%)/u.test(identity)) return null;
  const expected = expectedArtifactId({
    path: filePath,
    profile,
    registry,
    compatibility: "source-closure",
  });
  return identity === expected ? identity : null;
}

// A retired identity stays reserved only while a current history owner
// (`HISTORY_OWNERS`) records it; Git history is never read to reserve one.
/** Identity → owner path for each retired identity a current history owner records. */
export function retiredIdentityHolders({
  repoRoot = ".",
  owners = HISTORY_OWNERS,
} = {}) {
  const holders = new Map();
  for (const { file, column } of owners) {
    // A missing owner is an error, so renaming one never silently frees its IDs.
    const text = readFileSync(join(repoRoot, file), "utf8");
    for (const { id } of historyRows(text, column)) {
      // The first cell may be padded, quoted in backticks or linked.
      const identity = /\b((?:(?:WS|PROD)-)?[A-Z]+-\d{4})\b/u.exec(id)?.[1];
      if (identity && !holders.has(identity)) holders.set(identity, file);
    }
  }
  return holders;
}

const sortReuseFindings = (findings) =>
  findings.sort((left, right) =>
    Buffer.from(`${left.path}\0${left.code}`).compare(
      Buffer.from(`${right.path}\0${right.code}`),
    ),
  );

function validateArtifactIdReuseResult({
  targets,
  registry,
  retiredHolders = new Map(),
} = {}) {
  if (!Array.isArray(targets)) throw new TypeError("targets must be an array");
  const claims = new Map();
  const identityMatchers = registry ? compileProfileMatchers([registry]) : null;
  for (const target of targets) {
    const filePath = String(target?.path ?? "")
      .replaceAll("\\", "/")
      .replace(/^\.\//u, "");
    const bytes =
      target?.bytes ??
      (typeof target?.text === "string" ? Buffer.from(target.text) : null);
    let identity = registry
      ? artifactIdIn(bytes, filePath, registry, identityMatchers, target.parsed)
      : parseMarkdownDocument(
          target?.text ?? "",
          filePath,
        ).frontmatter?.artifact_id?.trim();
    // An unrendered canonical template is not a competing claim.
    if (
      typeof identity !== "string" ||
      identity.length === 0 ||
      /^(?:\{\{|__|<%)/u.test(identity)
    )
      continue;
    const paths = claims.get(identity) ?? [];
    paths.push(filePath);
    claims.set(identity, paths);
  }
  const findings = [];
  const duplicateIdentities = new Set();
  for (const [identity, paths] of claims) {
    if (paths.length < 2) continue;
    duplicateIdentities.add(identity);
    const sorted = [...paths].sort();
    findings.push({
      code: "DCP_ARTIFACT_ID_REUSE",
      path: sorted[0],
      expected: "one document per governed artifact_id",
      actual: sorted.join(", "),
      message: `Governed artifact_id ${identity} is claimed by more than one document.`,
    });
  }

  // A retired identity stays reserved while a current history owner records it;
  // once no current owner holds it, the namespace may issue it again.
  for (const [identity, paths] of claims) {
    const owner = retiredHolders.get(identity);
    if (!owner || duplicateIdentities.has(identity)) continue;
    findings.push({
      code: "DCP_ARTIFACT_ID_REUSE",
      path: [...paths].sort()[0],
      expected: "an identity no current history owner records as retired",
      actual: `${identity} is recorded as retired in ${owner}`,
      message: `Governed artifact_id ${identity} is still held by the retired history in ${owner}.`,
    });
  }
  return { findings: sortReuseFindings(findings) };
}

export function validateArtifactIdReuse(options = {}) {
  return validateArtifactIdReuseResult(options).findings;
}

export function validateStage00Frontmatter(options = {}) {
  const repoRoot = options.repoRoot ?? ".";
  const federatedRegistries =
    options.federatedRegistries ??
    FEDERATED_REGISTRY_PATHS.map((filePath) =>
      JSON.parse(readFileSync(join(repoRoot, filePath), "utf8")),
    );
  const profileRegistry = options.registry ?? federatedRegistries[1];
  const paths =
    options.paths ??
    execFileSync(
      "git",
      ["-C", repoRoot, "ls-files", "-z", "--", STAGE_00_ROOT],
      {
        encoding: "utf8",
      },
    )
      .split("\0")
      .filter((filePath) => filePath.endsWith(".md"));
  const readText =
    options.readText ??
    ((filePath) => readFileSync(join(repoRoot, filePath), "utf8"));
  const targets =
    options.targets ??
    paths.map((filePath) => ({
      path: filePath,
      text: readText(filePath),
    }));
  const result = validateProfileTargets({
    registry: profileRegistry,
    federatedRegistries,
    targets,
  });
  // The stage-path parity branch that stood here read `frontmatter.stage` on
  // `common:governance`. Neither survives: `stage` is forbidden by every
  // profile, so the forbidden-key check fires first, and no registry has
  // published that profile since the Stage 00 split.
  const profileFindings = [...result.findings];
  const findings = profileFindings.filter(({ code }) =>
    STAGE_00_BLOCKING_CODES.has(code),
  );
  return {
    targets,
    rows: result.rows,
    findings,
    profileFindings,
  };
}

export function textReport(payload) {
  const { counts, findings } = payload;
  const lines = [
    `Document profiles: targets=${counts.targets} resolved=${counts.resolved} semantic=${counts.semantic_enforced} classification=${counts.classification_only} findings=${counts.findings}`,
  ];
  for (const item of findings) {
    lines.push(`${item.code}\t${item.path}\t${item.message}`);
  }
  return `${lines.join("\n")}\n`;
}

export function main(args = process.argv.slice(2)) {
  const cli = parseCli(args);
  if (!cli) return;
  try {
    const prepared = prepareDocumentProfiles({ registryId: cli.registryId });
    const result = validateProfileTargets(prepared);
    const payload = documentProfilePayload(prepared, result, cli.mode.slice(2));
    if (prepared.fieldRegistryTypes) {
      payload.field_registry_types = prepared.fieldRegistryTypes;
      payload.findings.push(...fieldTypeFindings(prepared.fieldRegistryTypes));
      payload.counts.findings = payload.findings.length;
    }
    process.stdout.write(
      cli.mode === "--json"
        ? `${JSON.stringify(payload, null, 2)}\n`
        : textReport(payload) +
            (prepared.fieldRegistryTypes
              ? `Field Registry type reconciliation (conflicts fail --check): ${JSON.stringify(prepared.fieldRegistryTypes.counts)}\n`
              : ""),
    );
    if (cli.mode === "--check" && payload.findings.length > 0)
      process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Document profile engine failure: ${error.message}\n`);
    process.exitCode = 2;
  }
}

export function prepareDocumentProfiles({
  registryId = "sdlc-common",
  repoRoot = ".",
  impact,
} = {}) {
  const federatedRegistries = [
    JSON.parse(
      readFileSync(join(repoRoot, FEDERATED_REGISTRY_PATHS[0]), "utf8"),
    ),
    loadDocumentRegistry({ repoRoot }),
    JSON.parse(
      readFileSync(join(repoRoot, FEDERATED_REGISTRY_PATHS[2]), "utf8"),
    ),
  ];
  const registryIndex = FEDERATED_REGISTRY_PATHS.indexOf(
    REGISTRY_PATH_BY_ID.get(registryId),
  );
  const registry = federatedRegistries[registryIndex];
  const registryFindings = federatedRegistries.flatMap((candidate, index) =>
    index === 1
      ? []
      : validateRegistryFamily(candidate, FEDERATED_REGISTRY_PATHS[index]),
  );
  if (registryFindings.length > 0) {
    throw new Error(
      `Registry contract failed: ${JSON.stringify(registryFindings)}`,
    );
  }
  const allTargets = trackedDocumentTargets({
    federatedRegistries,
    registry,
    registryId,
    repoRoot,
  }).map((target) =>
    target.bytes
      ? {
          ...target,
          text: extractGovernedMarkdown({
            bytes: target.bytes,
            sourcePath: target.path,
            compiledMatchers: compileProfileMatchers(federatedRegistries),
          }).text,
        }
      : target,
  );
  const origin =
    impact?.mode === "docs"
      ? spawnSync(
          "git",
          ["-C", repoRoot, "config", "--get", "remote.origin.url"],
          {
            encoding: "utf8",
          },
        )
      : null;
  if (origin && (origin.error || ![0, 1].includes(origin.status)))
    throw new Error("Document repository identity lookup failed", {
      cause: origin.error,
    });
  const closure =
    impact?.mode === "docs"
      ? selectDocumentClosure({
          changes: impact.changes,
          sourceChanges: impact.sourceChanges,
          repository: parseRepositoryIdentity(origin?.stdout?.trim() ?? ""),
          targets: allTargets,
          readBefore: (file) =>
            execFileSync(
              "git",
              ["-C", repoRoot, "show", `${impact.base ?? "HEAD"}:${file}`],
              {
                encoding: "utf8",
              },
            ),
        })
      : null;
  const selected = closure ? new Set(closure.paths) : null;
  if (selected?.has("docs/03.specs/README.md"))
    for (const { path } of allTargets)
      if (path.startsWith("docs/03.specs/")) selected.add(path);
  const targets = selected
    ? allTargets
        .filter(({ path }) => selected.has(path))
        .map((target) => ({
          ...target,
          parsed: closure.parsed.get(target.path),
        }))
    : allTargets;
  const retiredHolders =
    registryId === "sdlc-common" ? retiredIdentityHolders({ repoRoot }) : null;
  const trackedEntries = parseReadmeGitEntries(
    execFileSync("git", ["-C", repoRoot, "ls-files", "--stage", "-z"], {
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    }),
  );
  return {
    registry,
    federatedRegistries,
    targets,
    identityTargets: closure
      ? allTargets.map((target) => ({
          ...target,
          parsed: closure.parsed.get(target.path),
        }))
      : allTargets,
    registryId,
    repoRoot,
    retiredHolders,
    trackedEntries,
  };
}

export function documentProfilePayload(
  prepared,
  result,
  mode = "check",
  packageAudit,
) {
  const { targets, registry, registryId, repoRoot, retiredHolders } = prepared;
  const operationsFindings =
    registryId === "sdlc-common"
      ? validateTrackedOperationsCategories({ repoRoot })
      : [];
  const incidentFindings =
    registryId === "sdlc-common" ? validateIncidentBundles({ targets }) : [];
  const reuseResult =
    registryId === "sdlc-common"
      ? validateArtifactIdReuseResult({
          targets: prepared.identityTargets ?? targets,
          registry,
          retiredHolders: retiredHolders ?? new Map(),
        })
      : { findings: [] };
  const ownershipFindings =
    registryId === "sdlc-common"
      ? trackedGovernanceOwnershipFindings({ repoRoot })
      : [];
  const archiveFindings =
    registryId === "sdlc-common"
      ? trackedArchiveBoundaryFindings({ repoRoot })
      : [];
  const findings = [
    ...result.findings,
    ...operationsFindings,
    ...incidentFindings,
    ...reuseResult.findings,
    ...ownershipFindings,
    ...archiveFindings,
  ];
  const execution =
    registryId === "sdlc-common" &&
    registry.package_contract.execution_owner === "task"
      ? (packageAudit ?? packageValidation(repoRoot, { registry }))
      : null;
  if (execution)
    findings.push(
      ...execution.summaryFindings.map((item) => ({
        ...item,
        code: "DCP_EXECUTION_SUMMARY",
        message: item.reason,
      })),
    );
  return {
    registry: REGISTRY_PATH_BY_ID.get(registryId),
    mode,
    counts: {
      targets: targets.length,
      resolved: result.rows.length,
      semantic_enforced: result.rows.filter(
        ({ enforcement }) => enforcement === "semantic-enforced",
      ).length,
      classification_only: result.rows.filter(
        ({ enforcement }) => enforcement === "classification-only",
      ).length,
      findings: findings.length,
    },
    rows: result.rows,
    findings,
    execution_summaries: execution?.execution ?? [],
  };
}

if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main();
}
