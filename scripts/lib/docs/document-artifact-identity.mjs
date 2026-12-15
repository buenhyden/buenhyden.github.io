import { resolve } from "node:path";

import { loadDocumentRegistry } from "./document-registry.mjs";

const repoRoot = resolve(import.meta.dirname, "../../..");
const DEFAULT_REGISTRY = Symbol("default-document-registry");

const DATE_VALUE_RE =
  /(?<!\d)\d{10,13}(?!\d)|(?:19|20)\d{2}(?:[-_.](?:1[0-2]|0?[1-9])(?:[-_.](?:3[01]|[12]\d|0?[1-9]))?)?|(?:q[1-4]|[1-4]q)(?:[-_.](?:19|20)\d{2})?|(?:w|week[-_.]?)(?:5[0-3]|[1-4]\d|0?[1-9])(?:[-_.](?:19|20)\d{2})?/giu;

/** Rejects a year/date token even when it occurs in the middle of a segment. */
export const DATE_PATH_TOKEN_RE =
  /(?<!\d)\d{10,13}(?!\d)|(?:19|20)\d{2}|(?:^|[^a-z0-9])(?:q[1-4]|[1-4]q|w(?:5[0-3]|[1-4]\d|0?[1-9])|week[-_.]?(?:5[0-3]|[1-4]\d|0?[1-9]))(?=$|[^a-z0-9])/iu;

const GOVERNED_ROOTS = Object.freeze([
  "docs/",
  ".agents/",
  ".claude/",
  ".codex/",
  "scripts/governance/fixtures/",
]);

const APPROVED_ID_PATTERNS = Object.freeze([
  {
    semanticClass: "architecture-description",
    expression:
      /^docs\/02\.architecture\/01\.descriptions\/(ad-[a-z0-9]+-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => match[1].toUpperCase(),
  },
  {
    semanticClass: "architecture-decision",
    expression:
      /^docs\/02\.architecture\/02\.decisions\/(adr-[a-z0-9]+-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => match[1].toUpperCase(),
  },
  {
    semanticClass: "product-requirement",
    expression:
      /^docs\/01\.requirements\/(prd-[a-z0-9]+-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => match[1].toUpperCase(),
  },
  {
    semanticClass: "system-requirement",
    expression:
      /^docs\/01\.requirements\/(srs-[a-z0-9]+-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => match[1].toUpperCase(),
  },
  {
    semanticClass: "interface-requirement",
    expression:
      /^docs\/01\.requirements\/(interface-[a-z0-9]+-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => `IFR-${match[1].slice("interface-".length).toUpperCase()}`,
  },
  {
    semanticClass: "guide",
    expression:
      /^docs\/05\.operations\/01\.guides\/(guide-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => match[1].toUpperCase(),
  },
  {
    semanticClass: "policy",
    expression:
      /^docs\/05\.operations\/02\.policies\/(pol-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => match[1].toUpperCase(),
  },
  {
    semanticClass: "runbook",
    expression:
      /^docs\/05\.operations\/03\.runbooks\/(run-\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => match[1].toUpperCase(),
  },
  {
    semanticClass: "incident",
    expression:
      /^docs\/05\.operations\/04\.incidents\/(?:19|20)\d{2}\/(inc-\d{4})-[a-z0-9][a-z0-9-]*\/(incident|postmortem)\.md$/u,
    id: (match, role) =>
      `${match[1].toUpperCase()}${(role ?? match[2]) === "postmortem" ? "-POSTMORTEM" : ""}`,
  },
  {
    semanticClass: "research",
    expression:
      /^docs\/90\.references\/01\.research\/(\d{4})-[a-z0-9][a-z0-9-]*\/(m\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => `RES-${match[1]}-${match[2].toUpperCase()}`,
  },
  {
    semanticClass: "audit",
    expression:
      /^docs\/90\.references\/02\.audits\/(\d{4})-[a-z0-9][a-z0-9-]*\/(m\d{4})-[a-z0-9][a-z0-9-]*\.md$/u,
    id: (match) => `AUD-${match[1]}-${match[2].toUpperCase()}`,
  },
  {
    semanticClass: "data",
    expression:
      /^docs\/90\.references\/03\.data\/(\d{4})-[a-z0-9][a-z0-9-]*\/data\.md$/u,
    id: (match) => `DATA-${match[1]}`,
  },
  {
    semanticClass: "specification",
    expression: /^docs\/03\.specs\/(\d{4})-[a-z0-9][a-z0-9-]*\/spec\.md$/u,
    id: (match) => `SPEC-${match[1]}`,
  },
  {
    semanticClass: "specification-companion",
    expression:
      /^docs\/03\.specs\/(\d{4})-[a-z0-9][a-z0-9-]*\/(tests|design|plan|task)\.md$/u,
    id: (match, role) => `SPEC-${match[1]}-${(role ?? match[2]).toUpperCase()}`,
  },
]);

const REFERENCE_BUNDLE_PATTERNS = Object.freeze([
  {
    expression:
      /^docs\/90\.references\/01\.research\/(\d{4})-[a-z0-9][a-z0-9-]*\/m\d{4}-[a-z0-9][a-z0-9-]*\.md$/u,
    prefix: "RES",
  },
  {
    expression:
      /^docs\/90\.references\/02\.audits\/(\d{4})-[a-z0-9][a-z0-9-]*\/m\d{4}-[a-z0-9][a-z0-9-]*\.md$/u,
    prefix: "AUD",
  },
]);

function normalizePath(value) {
  return String(value ?? "")
    .replaceAll("\\", "/")
    .replace(/^\.\//u, "");
}

function isGovernedPath(filePath) {
  return GOVERNED_ROOTS.some((root) => filePath.startsWith(root));
}

function semanticClassForPath(filePath) {
  for (const pattern of APPROVED_ID_PATTERNS) {
    if (pattern.expression.test(filePath)) return pattern.semanticClass;
  }
  if (filePath.startsWith("scripts/governance/fixtures/"))
    return "governance-fixture";
  if (/^\.(?:agents|claude|codex)\//u.test(filePath)) return "agent-governance";
  if (filePath.startsWith("docs/01.requirements/")) return "requirement";
  if (filePath.startsWith("docs/02.architecture/")) return "architecture";
  if (filePath.startsWith("docs/03.specs/")) return "specification";
  if (filePath.startsWith("docs/05.operations/04.incidents/"))
    return "incident";
  if (filePath.startsWith("docs/05.operations/")) return "operations";
  if (filePath.startsWith("docs/90.references/")) return "reference";
  if (filePath.startsWith("docs/98.archive/")) return "archive";
  if (filePath.startsWith("docs/99.templates/")) return "template";
  return filePath.startsWith("docs/") ? "documentation" : null;
}

function dateMetadata(filePath) {
  const tokens = [];
  const segments = [];
  for (const segment of filePath.split("/")) {
    DATE_PATH_TOKEN_RE.lastIndex = 0;
    if (!DATE_PATH_TOKEN_RE.test(segment)) continue;
    DATE_VALUE_RE.lastIndex = 0;
    const segmentTokens = [...segment.matchAll(DATE_VALUE_RE)].map(
      (match) => match[0],
    );
    tokens.push(
      ...(segmentTokens.length > 0
        ? segmentTokens
        : [segment.match(DATE_PATH_TOKEN_RE)?.[0]]),
    );
    segments.push(segment);
  }
  return { tokens, segments };
}

export function classifyGovernedArtifactPath(inputPath) {
  const filePath = normalizePath(inputPath);
  const governed = isGovernedPath(filePath);
  const metadata = governed
    ? dateMetadata(filePath)
    : { tokens: [], segments: [] };
  const incidentYear =
    /^docs\/05\.operations\/04\.incidents\/((?:19|20)\d{2})\/(?:inc-)?\d{4}-[a-z0-9][a-z0-9-]*\/(?:incident|postmortem)\.md$/u.exec(
      filePath,
    )?.[1] ?? null;
  const effectiveMetadata =
    incidentYear === null
      ? metadata
      : {
          tokens: metadata.tokens.filter((token) => token !== incidentYear),
          segments: metadata.segments.filter(
            (segment) => segment !== incidentYear,
          ),
        };
  const findings = effectiveMetadata.segments.map((segment) => ({
    code: "DATE_PATH_TOKEN",
    path: filePath,
    expected: "date-free governed path",
    actual: segment,
  }));

  return {
    path: filePath,
    governed,
    semantic_class: governed ? semanticClassForPath(filePath) : null,
    date_metadata: effectiveMetadata,
    findings,
  };
}

function legacyExpectedArtifactId(filePath, role) {
  for (const pattern of APPROVED_ID_PATTERNS) {
    const match = pattern.expression.exec(filePath);
    if (match) return pattern.id(match, role);
  }
  return null;
}

function renderIdentityTemplate(template, groups) {
  let valid = true;
  const rendered = template.replace(
    /\{([a-z][a-z0-9_]*)\}/gu,
    (_placeholder, name) => {
      if (!Object.hasOwn(groups, name)) {
        valid = false;
        return "";
      }
      return groups[name];
    },
  );
  return valid && !/[{}]/u.test(rendered) ? rendered : null;
}

export function deriveArtifactIdentityFromProfile({
  path: inputPath,
  profile,
} = {}) {
  const filePath = normalizePath(inputPath);
  const derivation = profile?.identity?.derivation;
  if (derivation?.kind !== "path-template") return null;
  // A profile that owns a single fixed member name has no member rule to
  // declare. Requiring one would force an invented path shape into the
  // registry, so an absent rule is skipped while a malformed rule still fails.
  const declaredKinds = ["package", "member"].filter(
    (kind) => derivation[kind] != null,
  );
  if (declaredKinds.length === 0 || !declaredKinds.includes("package"))
    return null;
  const matches = [];
  for (const kind of declaredKinds) {
    const rule = derivation[kind];
    if (
      typeof rule.path_regex !== "string" ||
      typeof rule.artifact_template !== "string"
    ) {
      return null;
    }
    let match;
    try {
      match = new RegExp(rule.path_regex, "u").exec(filePath);
    } catch {
      return null;
    }
    if (!match) continue;
    const groups = match.groups ?? {};
    const artifactId = renderIdentityTemplate(rule.artifact_template, groups);
    const referenceBundleId =
      kind === "member"
        ? renderIdentityTemplate(rule.bundle_template ?? "", groups)
        : null;
    if (!artifactId || (kind === "member" && !referenceBundleId)) return null;
    let artifactPattern;
    try {
      artifactPattern = new RegExp(profile.identity.artifact_pattern, "u");
    } catch {
      return null;
    }
    if (!artifactPattern.test(artifactId)) return null;
    matches.push({ artifactId, referenceBundleId, kind });
  }
  return matches.length === 1 ? matches[0] : null;
}

function registryProfileForPath(filePath, { profile, registry } = {}) {
  if (profile !== undefined) return profile;
  const selectedRegistry =
    registry === DEFAULT_REGISTRY
      ? loadDocumentRegistry({ repoRoot })
      : registry;
  if (!Array.isArray(selectedRegistry?.profiles)) {
    throw new TypeError("document registry profiles are required");
  }
  const transitionOwnsPath = selectedRegistry.profiles.some(
    ({ transition, match }) =>
      transition &&
      match.path_regexes.some((pattern) =>
        new RegExp(pattern, "u").test(filePath),
      ),
  );
  if (transitionOwnsPath) return null;
  const profiles = selectedRegistry.profiles.filter(
    ({ transition, match }) =>
      !transition &&
      match.path_regexes.some((pattern) =>
        new RegExp(pattern, "u").test(filePath),
      ),
  );
  if (profiles.length !== 1) return null;
  return profiles[0];
}

function registryDerivedIdentity(filePath, context) {
  const profile = registryProfileForPath(filePath, context);
  if (!profile?.identity) return null;
  const explicit = deriveArtifactIdentityFromProfile({
    path: filePath,
    profile,
  });
  if (profile.identity.derivation) return explicit;
  const {
    artifact_pattern: artifactPattern,
    path_ordinal_parity: ordinalParity,
  } = profile.identity;
  if (artifactPattern === "^README$") {
    return { artifactId: "README", referenceBundleId: null, kind: "document" };
  }
  const ordinals = [
    ...filePath.matchAll(/(?<![0-9])([0-9]{4})(?![0-9])/gu),
  ].map((match) => match[1]);
  if (ordinalParity && ordinals.length > 0) {
    const requiredOrdinals = [...artifactPattern.matchAll(/\[0-9\]\{4\}/gu)]
      .length;
    const stage03Package =
      /^docs\/03\.specs\/([0-9]{4})-[^/]+\//u.exec(filePath)?.[1] ?? null;
    const stage03Task =
      /^docs\/03\.specs\/[0-9]{4}-[^/]+\/01\.tasks\/tsk-([0-9]{4})-/u.exec(
        filePath,
      )?.[1] ?? null;
    const selected = stage03Package
      ? requiredOrdinals === 1
        ? [stage03Package]
        : requiredOrdinals === 2 && stage03Task
          ? [stage03Package, stage03Task]
          : [stage03Package, ...ordinals.slice(-(requiredOrdinals - 1))]
      : requiredOrdinals === 1
        ? [ordinals.at(-1)]
        : ordinals.slice(-requiredOrdinals);
    let ordinalIndex = 0;
    const candidate = artifactPattern
      .replace(/^\^|\$$/gu, "")
      .replace(/\[0-9\]\{4\}/gu, () => selected[ordinalIndex++] ?? "")
      .replace(/\(\?:-[A-Z0-9-]\+\)\?/gu, "")
      .replace(/\[A-Z0-9-\]\+/gu, () => {
        const basename = filePath
          .split("/")
          .at(-1)
          .replace(/\.[^.]+$/u, "");
        return basename.toUpperCase().replace(/[^A-Z0-9-]+/gu, "-");
      });
    if (new RegExp(artifactPattern, "u").test(candidate)) {
      return {
        artifactId: candidate,
        referenceBundleId: null,
        kind: "document",
      };
    }
  }
  const literalPrefix = /^\^([A-Z0-9-]+)\[A-Z0-9-\]\+\$$/u.exec(
    artifactPattern,
  )?.[1];
  if (literalPrefix) {
    const segments = filePath.split("/");
    const stem = segments.at(-1).replace(/\.[^.]+$/u, "");
    const slug = stem === "skill" ? segments.at(-2) : stem;
    const candidate = `${literalPrefix}${slug.toUpperCase().replace(/[^A-Z0-9-]+/gu, "-")}`;
    if (new RegExp(artifactPattern, "u").test(candidate)) {
      return {
        artifactId: candidate,
        referenceBundleId: null,
        kind: "document",
      };
    }
  }
  return null;
}

export function expectedArtifactId({
  path: inputPath,
  role,
  compatibility,
  profile,
  registry = DEFAULT_REGISTRY,
} = {}) {
  const filePath = normalizePath(inputPath);
  const registryIdentity =
    registryDerivedIdentity(filePath, { profile, registry })?.artifactId ??
    null;
  if (registryIdentity) return registryIdentity;
  return compatibility === "source-closure"
    ? legacyExpectedArtifactId(filePath, role)
    : null;
}

export function expectedReferenceBundleId({
  path: inputPath,
  profile,
  registry = DEFAULT_REGISTRY,
} = {}) {
  const filePath = normalizePath(inputPath);
  const registryBundleId =
    registryDerivedIdentity(filePath, { profile, registry })
      ?.referenceBundleId ?? null;
  if (registryBundleId) return registryBundleId;
  if (profile !== undefined || registry !== DEFAULT_REGISTRY) return null;
  for (const { expression, prefix } of REFERENCE_BUNDLE_PATTERNS) {
    const match = expression.exec(filePath);
    if (match) return `${prefix}-${match[1]}`;
  }
  return null;
}

export function validateArtifactIdentity({
  path: inputPath,
  artifactId,
  referenceBundleId,
  role,
  compatibility,
  profile,
  registry = DEFAULT_REGISTRY,
} = {}) {
  const filePath = normalizePath(inputPath);
  const expected = expectedArtifactId({
    path: filePath,
    role,
    compatibility,
    profile,
    registry,
  });
  const expectedBundle = expectedReferenceBundleId({
    path: filePath,
    profile,
    registry,
  });
  const classification = classifyGovernedArtifactPath(filePath);
  const findings = [];
  if (!expected && artifactId == null) {
    if (
      classification.governed &&
      classification.semantic_class &&
      !filePath.endsWith("/README.md")
    ) {
      findings.push({
        code: "ARTIFACT_ID_MISSING",
        path: filePath,
        expected: "approved path-derived artifact_id",
        actual: null,
      });
    }
  } else if (!expected) {
    findings.push({
      code: "ARTIFACT_ID_UNDERIVABLE",
      path: filePath,
      expected: "approved path-derived artifact_id",
      actual: artifactId ?? null,
    });
  } else if (artifactId !== expected) {
    findings.push({
      code: artifactId == null ? "ARTIFACT_ID_MISSING" : "ARTIFACT_ID_MISMATCH",
      path: filePath,
      expected,
      actual: artifactId ?? null,
    });
  }

  if (expectedBundle && referenceBundleId !== expectedBundle) {
    findings.push({
      code:
        referenceBundleId == null
          ? "REFERENCE_BUNDLE_ID_MISSING"
          : "REFERENCE_BUNDLE_ID_MISMATCH",
      path: filePath,
      expected: expectedBundle,
      actual: referenceBundleId ?? null,
    });
  } else if (!expectedBundle && referenceBundleId != null) {
    findings.push({
      code: "REFERENCE_BUNDLE_ID_UNDERIVABLE",
      path: filePath,
      expected: "approved path-derived reference_bundle_id",
      actual: referenceBundleId,
    });
  }

  return findings;
}
