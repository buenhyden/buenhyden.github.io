import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, posix, relative, sep } from "node:path";
import { execFileSync } from "node:child_process";

export const RETIRED_REFERENCE_REASONS = Object.freeze([
  "negative-fixture",
  "historical-provenance",
  "provider-native-exception",
  "contract/test-self-reference",
]);

const REASON_SET = new Set(RETIRED_REFERENCE_REASONS);
const FINDING_PRIORITY = new Map([
  ["RETIRED_REFERENCE_CLASSIFICATION_SHAPE", 10],
  ["RETIRED_REFERENCE_DUPLICATE_CLASSIFICATION", 20],
  ["RETIRED_REFERENCE_UNKNOWN_REASON", 30],
  ["RETIRED_REFERENCE_CANDIDATE_STAT_ERROR", 35],
  ["RETIRED_REFERENCE_CANDIDATE_SYMLINK", 36],
  ["RETIRED_REFERENCE_CANDIDATE_OUTSIDE_ROOT", 37],
  ["RETIRED_REFERENCE_CANDIDATE_READ_ERROR", 38],
  ["RETIRED_REFERENCE_PATH_DIRECTORY", 40],
  ["RETIRED_REFERENCE_PATH_SYMLINK", 45],
  ["RETIRED_REFERENCE_PATH_OUTSIDE_ROOT", 46],
  ["RETIRED_REFERENCE_PATH_PATTERN", 50],
  ["RETIRED_REFERENCE_PATH_MISSING", 60],
  ["RETIRED_REFERENCE_PATH_NOT_CANDIDATE", 70],
  ["RETIRED_REFERENCE_STALE_CLASSIFICATION", 80],
  ["RETIRED_REFERENCE_UNCLASSIFIED_MATCH", 90],
  ["PROVIDER_MAINTENANCE_DOCUMENT_SHAPE", 100],
  ["PROVIDER_MAINTENANCE_RETIRED_RUNTIME", 110],
]);
export const PROVIDER_MAINTENANCE_DOCUMENT_PATHS = Object.freeze([
  ".claude/README.md",
  ".claude/provider.md",
  ".claude/agents/README.md",
  ".claude/hooks/README.md",
  ".codex/README.md",
  ".codex/provider.md",
  ".codex/agents/README.md",
  ".codex/hooks/README.md",
  ".agents/skills/README.md",
  ".agents/roles/multi-agent-systems-architect.md",
]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function finding(code, path, message) {
  return { code, path, message };
}

export function validateProviderMaintenanceDocumentation({ documents }) {
  if (!isRecord(documents)) {
    throw new TypeError("documents must be a path-to-source record");
  }

  const findings = [];
  for (const [documentPath, source] of Object.entries(documents)) {
    if (typeof source !== "string") {
      findings.push(
        finding(
          "PROVIDER_MAINTENANCE_DOCUMENT_SHAPE",
          documentPath,
          "Provider-maintenance document source must be a string.",
        ),
      );
      continue;
    }

    if (
      /\.gemini\/|GEMINI\.md|Gemini wrapper|Antigravity \(Gemini\)|\.agents\/hooks|runtime-coverage-matrix\.md/u.test(
        source,
      )
    ) {
      findings.push(
        finding(
          "PROVIDER_MAINTENANCE_RETIRED_RUNTIME",
          documentPath,
          "Provider-maintenance documents must not restore retired Gemini or portable hook authority.",
        ),
      );
    }
  }

  return { findings: sortFindings(findings) };
}

function listCandidates(repoRoot) {
  const output = execFileSync(
    "git",
    [
      "-C",
      repoRoot,
      "ls-files",
      "--cached",
      "--others",
      "--exclude-standard",
      "-z",
    ],
    {
      encoding: "buffer",
      maxBuffer: 128 * 1024 * 1024,
    },
  );
  return output.toString("utf8").split("\0").filter(Boolean).sort();
}

function isConfined(rootRealPath, targetRealPath) {
  const relation = relative(rootRealPath, targetRealPath);
  return (
    relation === "" ||
    (relation !== ".." &&
      !relation.startsWith(`..${sep}`) &&
      !isAbsolute(relation))
  );
}

function decodeCommonSourceEscapes(source) {
  let decoded = "";
  for (let index = 0; index < source.length;) {
    if (source[index] !== "\\") {
      decoded += source[index];
      index += 1;
      continue;
    }

    let slashEnd = index;
    while (source[slashEnd] === "\\") slashEnd += 1;
    const slashCount = slashEnd - index;
    if (slashCount % 2 === 0) {
      decoded += source.slice(index, slashEnd);
      index = slashEnd;
      continue;
    }

    const escapeSource = source.slice(slashEnd);
    const bracedUnicode = /^u\{([0-9a-f]{1,6})\}/iu.exec(escapeSource);
    const fixedUnicode = /^u([0-9a-f]{4})/iu.exec(escapeSource);
    const fixedHex = /^x([0-9a-f]{2})/iu.exec(escapeSource);
    const match = bracedUnicode ?? fixedUnicode ?? fixedHex;
    const codePoint =
      match === null ? Number.NaN : Number.parseInt(match[1], 16);
    if (
      match === null ||
      codePoint > 0x10ffff ||
      (codePoint >= 0xd800 && codePoint <= 0xdfff)
    ) {
      decoded += source.slice(index, slashEnd);
      index = slashEnd;
      continue;
    }

    decoded += "\\".repeat(slashCount - 1);
    decoded += String.fromCodePoint(codePoint);
    index = slashEnd + match[0].length;
  }
  return decoded;
}

function joinAdjacentStringLiterals(source) {
  let joined = source;
  let previous;
  do {
    previous = joined;
    joined = joined.replace(/(["'`])\s*\+\s*(["'`])/gu, "");
  } while (joined !== previous);
  return joined;
}

function inspectCandidateSource(repoRoot, rootRealPath, relativePath) {
  const absolutePath = join(repoRoot, relativePath);
  let stats;
  try {
    stats = lstatSync(absolutePath);
  } catch (error) {
    return {
      content: null,
      finding: finding(
        "RETIRED_REFERENCE_CANDIDATE_STAT_ERROR",
        relativePath,
        `Candidate could not be inspected without following links (${error.code ?? "UNKNOWN"}).`,
      ),
    };
  }
  if (stats.isSymbolicLink()) {
    return {
      content: null,
      finding: finding(
        "RETIRED_REFERENCE_CANDIDATE_SYMLINK",
        relativePath,
        "Candidate symlinks are never followed.",
      ),
    };
  }
  if (!stats.isFile()) {
    return {
      content: null,
      finding: finding(
        "RETIRED_REFERENCE_CANDIDATE_STAT_ERROR",
        relativePath,
        "Candidate is not a regular file.",
      ),
    };
  }
  if ((stats.mode & 0o444) === 0) {
    return {
      content: null,
      finding: finding(
        "RETIRED_REFERENCE_CANDIDATE_READ_ERROR",
        relativePath,
        "Candidate has no readable permission bits.",
      ),
    };
  }

  let realPath;
  try {
    realPath = realpathSync(absolutePath);
  } catch (error) {
    return {
      content: null,
      finding: finding(
        "RETIRED_REFERENCE_CANDIDATE_STAT_ERROR",
        relativePath,
        `Candidate real path could not be resolved (${error.code ?? "UNKNOWN"}).`,
      ),
    };
  }
  if (!isConfined(rootRealPath, realPath)) {
    return {
      content: null,
      finding: finding(
        "RETIRED_REFERENCE_CANDIDATE_OUTSIDE_ROOT",
        relativePath,
        "Candidate resolves outside the audited repository.",
      ),
    };
  }
  try {
    return {
      content: readFileSync(realPath),
      finding: null,
    };
  } catch (error) {
    return {
      content: null,
      finding: finding(
        "RETIRED_REFERENCE_CANDIDATE_READ_ERROR",
        relativePath,
        `Candidate could not be read (${error.code ?? "UNKNOWN"}).`,
      ),
    };
  }
}

function isPatternPath(value) {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    isAbsolute(value) ||
    value.endsWith("/") ||
    value.includes("\\") ||
    /[*?[\]{}]/u.test(value)
  ) {
    return true;
  }
  // Classification rows are repo-relative with "/" on every platform.
  const normalized = posix.normalize(value);
  return (
    normalized === ".." || normalized.startsWith("../") || normalized !== value
  );
}

function sortFindings(findings) {
  return findings.sort((left, right) => {
    const priority =
      FINDING_PRIORITY.get(left.code) - FINDING_PRIORITY.get(right.code);
    if (priority !== 0) return priority;
    const pathOrder = left.path.localeCompare(right.path);
    if (pathOrder !== 0) return pathOrder;
    return left.message.localeCompare(right.message);
  });
}

function validateRetiredRuntimeReferenceAudit({
  repoRoot,
  literal,
  classifications,
}) {
  if (typeof repoRoot !== "string" || repoRoot.length === 0) {
    throw new TypeError("repoRoot must be a non-empty path");
  }
  if (typeof literal !== "string" || literal.length === 0) {
    throw new TypeError("literal must be a non-empty exact string");
  }
  if (!Array.isArray(classifications)) {
    throw new TypeError("classifications must be an array");
  }
}

function buildRetiredRuntimeReferenceAudit({
  repoRoot,
  classifications,
  candidates,
  rootRealPath,
  candidateInspections,
}) {
  const candidateSet = new Set(candidates);
  const matches = candidateInspections
    .filter(({ match }) => match)
    .map(({ relativePath }) => relativePath);
  const matchSet = new Set(matches);
  const classified = new Map();
  const findings = candidateInspections
    .map(({ finding: candidateFinding }) => candidateFinding)
    .filter(Boolean);
  const seenPaths = new Set();

  for (const row of classifications) {
    const keys = isRecord(row) ? Object.keys(row).sort() : [];
    const rowPath = typeof row?.path === "string" ? row.path : "<invalid>";
    if (
      !isRecord(row) ||
      keys.length !== 2 ||
      keys[0] !== "path" ||
      keys[1] !== "reason" ||
      typeof row.path !== "string" ||
      typeof row.reason !== "string"
    ) {
      findings.push(
        finding(
          "RETIRED_REFERENCE_CLASSIFICATION_SHAPE",
          rowPath,
          "Classification rows must contain exactly { path, reason } string fields.",
        ),
      );
      continue;
    }

    if (seenPaths.has(row.path)) {
      findings.push(
        finding(
          "RETIRED_REFERENCE_DUPLICATE_CLASSIFICATION",
          row.path,
          "Classification paths must be unique.",
        ),
      );
      continue;
    }
    seenPaths.add(row.path);

    let valid = true;
    if (!REASON_SET.has(row.reason)) {
      findings.push(
        finding(
          "RETIRED_REFERENCE_UNKNOWN_REASON",
          row.path,
          `Unknown classification reason: ${row.reason}`,
        ),
      );
      valid = false;
    }

    if (isPatternPath(row.path)) {
      findings.push(
        finding(
          "RETIRED_REFERENCE_PATH_PATTERN",
          row.path,
          "Classification paths must be exact repo-relative file paths.",
        ),
      );
      valid = false;
    } else {
      const absolutePath = join(repoRoot, row.path);
      let stats;
      try {
        stats = lstatSync(absolutePath);
      } catch {
        findings.push(
          finding(
            "RETIRED_REFERENCE_PATH_MISSING",
            row.path,
            "Classification path does not exist.",
          ),
        );
        valid = false;
      }
      if (stats?.isSymbolicLink()) {
        findings.push(
          finding(
            "RETIRED_REFERENCE_PATH_SYMLINK",
            row.path,
            "Classification paths cannot name symlinks.",
          ),
        );
        valid = false;
      } else if (stats?.isDirectory()) {
        findings.push(
          finding(
            "RETIRED_REFERENCE_PATH_DIRECTORY",
            row.path,
            "Classification paths cannot name directories or prefixes.",
          ),
        );
        valid = false;
      } else if (stats?.isFile()) {
        let realPath;
        try {
          realPath = realpathSync(absolutePath);
        } catch {
          realPath = null;
        }
        if (!realPath || !isConfined(rootRealPath, realPath)) {
          findings.push(
            finding(
              "RETIRED_REFERENCE_PATH_OUTSIDE_ROOT",
              row.path,
              "Classification path must resolve inside the audited repository.",
            ),
          );
          valid = false;
        }
      }
      if (stats && !stats.isSymbolicLink() && !candidateSet.has(row.path)) {
        findings.push(
          finding(
            "RETIRED_REFERENCE_PATH_NOT_CANDIDATE",
            row.path,
            "Classification path is ignored or outside the Git candidate set.",
          ),
        );
        valid = false;
      }
    }

    if (!valid) continue;
    if (!matchSet.has(row.path)) {
      findings.push(
        finding(
          "RETIRED_REFERENCE_STALE_CLASSIFICATION",
          row.path,
          "Classification path does not contain the exact literal.",
        ),
      );
      continue;
    }
    classified.set(row.path, { path: row.path, reason: row.reason });
  }

  for (const relativePath of matches) {
    if (!classified.has(relativePath)) {
      findings.push(
        finding(
          "RETIRED_REFERENCE_UNCLASSIFIED_MATCH",
          relativePath,
          "Exact literal match has no exact classification row.",
        ),
      );
    }
  }

  return {
    candidates,
    matches,
    classifiedMatches: [...classified.values()].sort((left, right) =>
      left.path.localeCompare(right.path),
    ),
    findings: sortFindings(findings),
  };
}

export function auditRetiredRuntimeReferenceSet({ repoRoot, audits }) {
  if (!Array.isArray(audits) || audits.length === 0) {
    throw new TypeError("audits must be a non-empty array");
  }
  for (const audit of audits) {
    validateRetiredRuntimeReferenceAudit({ repoRoot, ...audit });
  }

  const candidates = listCandidates(repoRoot);
  const rootRealPath = realpathSync(repoRoot);
  const descriptors = audits.map(({ literal }) => ({
    literal,
    literalBuffer: Buffer.from(literal),
  }));
  const inspectionGroups = audits.map(() => []);

  for (const relativePath of candidates) {
    const { content, finding: candidateFinding } = inspectCandidateSource(
      repoRoot,
      rootRealPath,
      relativePath,
    );
    if (candidateFinding !== null) {
      for (const inspections of inspectionGroups) {
        inspections.push({
          relativePath,
          match: false,
          finding: candidateFinding,
        });
      }
      continue;
    }

    const rawMatches = descriptors.map(
      ({ literalBuffer }) => content.indexOf(literalBuffer) !== -1,
    );
    let normalizedSource = null;
    if (rawMatches.some((match) => !match)) {
      const source = content.toString("utf8");
      if (Buffer.from(source, "utf8").equals(content)) {
        normalizedSource = joinAdjacentStringLiterals(
          decodeCommonSourceEscapes(source),
        );
      }
    }
    descriptors.forEach(({ literal }, index) => {
      inspectionGroups[index].push({
        relativePath,
        match:
          rawMatches[index] || normalizedSource?.includes(literal) || false,
        finding: null,
      });
    });
  }

  return {
    candidatePasses: 1,
    audits: audits.map(({ literal, classifications }, index) => ({
      literal,
      result: buildRetiredRuntimeReferenceAudit({
        repoRoot,
        literal,
        classifications,
        candidates,
        rootRealPath,
        candidateInspections: inspectionGroups[index],
      }),
    })),
  };
}

export function auditRetiredRuntimeReferences({
  repoRoot,
  literal,
  classifications,
}) {
  return auditRetiredRuntimeReferenceSet({
    repoRoot,
    audits: [{ literal, classifications }],
  }).audits[0].result;
}
