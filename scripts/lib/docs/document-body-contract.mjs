/**
 * The authored document contract: does a parsed document satisfy its profile.
 *
 * `document-profile-validator.mjs` owns which profile a path resolves to and
 * what a Stage 99 template asset must physically be. This module owns the one
 * question asked of a document that was already read: are its frontmatter keys,
 * types, identity and sections what its profile requires. Reading bytes belongs
 * to `governed-markdown-parsing.mjs`; nothing here parses.
 */
import {
  everyActionHasOwner,
  incidentClosureProblems,
  isCalendarDate,
  isOffsetTimestamp,
  sectionText,
} from "./document-closure.mjs";
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { parseContractTable } from "./contract-table.mjs";
import { packageContractAt } from "./package-form.mjs";
import { validateArtifactIdentity } from "./document-artifact-identity.mjs";
import { authorizesStructuredPrefixOpaqueTail } from "./document-contract-model.mjs";
import {
  finding,
  isPlainObject,
  valuesEqual,
} from "./document-contract-primitives.mjs";
import { sortFindings } from "./document-finding-order.mjs";
import {
  extractStructuredPrefixOpaqueTail,
  parseMarkdownDocument,
} from "./governed-markdown-parsing.mjs";
import { tableBoundaryFindings } from "./markdown-table-boundary.mjs";
import { isSemanticVersion } from "./revision-freshness.mjs";
import { validateSectionTree } from "./section-tree.mjs";
import { projectSkillMetadata } from "./skill-metadata.mjs";
import {
  extractNativeTemplate,
  hasCommonEnvelope,
  projectRoleMetadata,
  projectRolePayload,
  projectRequirementRows,
  validateCommonDocument,
} from "./common-document-contract.mjs";

const moduleUrl = import.meta.url;
const moduleDirectory = moduleUrl.startsWith("file:")
  ? dirname(fileURLToPath(moduleUrl))
  : resolve(process.cwd(), "scripts/lib/docs");
const repoRoot = resolve(moduleDirectory, "../../..");
const requireBase = moduleUrl.startsWith("file:")
  ? resolve(
      repoRoot,
      existsSync(resolve(repoRoot, "node_modules"))
        ? "package.json"
        : "site/web/package.json",
    )
  : resolve(process.cwd(), "package.json");
// Section-owned keys name a Registry package_contract table, in the form the
// document's package uses.
let registryJson;
const packageContract = (sourcePath) =>
  packageContractAt(
    (registryJson ??= JSON.parse(
      readFileSync(
        resolve(repoRoot, "docs/99.templates/registry.json"),
        "utf8",
      ),
    )),
    sourcePath,
  );
const require = createRequire(requireBase);
const Ajv2020 = require("ajv/dist/2020").default;
const { unified } = require("unified");
const { default: remarkParse } = require("remark-parse");
const markdownParser = unified().use(remarkParse);
const documentFrontmatterSchema = require(
  resolve(
    repoRoot,
    "docs/99.templates/01.contracts/document-frontmatter.schema.json",
  ),
);
const validateDocumentFrontmatterSchema = new Ajv2020({
  allErrors: true,
  strict: true,
}).compile(documentFrontmatterSchema);

const isEmpty = (value) =>
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0) ||
  (isPlainObject(value) && Object.keys(value).length === 0);
// Two template dialects meet here. Stage 99 writes `{{NAME}}`; the Vault's own
// templates, and the Templater configuration that fills them, write
// `__NAME__`. Recognising only the first made every Vault template's seeded value
// look like a violation of the profile it teaches — `__STATUS__` as a status
// outside the enum, `__CREATED__` as a malformed date. This is consulted in
// template mode alone, so an authored document gains nothing from either form.
// Manual-insert forms that Templater fills write a `<% … %>` expression instead.
const isTemplatePlaceholder = (value) =>
  typeof value === "string" &&
  (/\{[^{}]+\}/u.test(value) ||
    /__[A-Z][A-Z0-9_]*__/u.test(value) ||
    /<%[^]*?%>/u.test(value));

export function validateAuthoredFrontmatterGrammar(frontmatter, sourcePath) {
  if (validateDocumentFrontmatterSchema(frontmatter)) return [];
  const details = (validateDocumentFrontmatterSchema.errors ?? [])
    .map(
      ({ instancePath, message }) =>
        `${instancePath || "(root)"} ${message ?? "is invalid"}`,
    )
    .join("; ");
  return [
    finding(
      "DCP_FRONTMATTER_SCHEMA",
      sourcePath,
      `Authored frontmatter violates document-frontmatter.schema.json: ${details}`,
    ),
  ];
}

function matchesType(value, rule) {
  if (value === null && rule.nullable === true) return true;
  switch (rule.type) {
    case "string":
      return typeof value === "string";
    case "array":
      return (
        Array.isArray(value) &&
        (!rule.items || value.every((item) => matchesType(item, rule.items)))
      );
    case "boolean":
      return typeof value === "boolean";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "integer":
      return Number.isInteger(value);
    case "object":
      return (
        value !== null && typeof value === "object" && !Array.isArray(value)
      );
    default:
      return false;
  }
}

function validateFrontmatter(parsed, sourcePath, profile, templateMode) {
  const findings = [];
  const contract = profile.frontmatter;
  const required = new Set(contract.required);
  const optional = new Set(contract.optional);
  const forbidden = new Set(contract.forbidden);
  const allowed = new Set([...required, ...optional]);

  for (const key of contract.required) {
    if (!Object.hasOwn(parsed.frontmatter, key)) {
      findings.push(
        finding(
          "DCP_KEYSET",
          sourcePath,
          `Required frontmatter key is missing: ${key}`,
        ),
      );
    }
  }
  // A section-owned key is required while its bound table is absent and forbidden
  // while it is present: the table's rows own that value.
  for (const [key, rule] of Object.entries(contract.section_owned ?? {})) {
    const present = Object.hasOwn(parsed.frontmatter, key);
    const binding = packageContract(sourcePath)[rule.table];
    const owned = parseContractTable(parsed.body ?? "", binding, {
      optional: true,
    }).present;
    if (!owned && !present)
      findings.push(
        finding(
          "DCP_SECTION_OWNED",
          sourcePath,
          `Frontmatter key ${key} is required without the ${binding.heading} table.`,
        ),
      );
    else if (owned && present)
      findings.push(
        finding(
          "DCP_SECTION_OWNED",
          sourcePath,
          `Frontmatter key ${key} is owned by the ${binding.heading} table; remove it.`,
        ),
      );
  }
  const selectedRequired =
    Object.hasOwn(parsed.frontmatter, "status") &&
    Object.hasOwn(contract.required_by_status ?? {}, parsed.frontmatter.status)
      ? contract.required_by_status[parsed.frontmatter.status]
      : [];
  for (const key of selectedRequired) {
    const value = parsed.frontmatter[key];
    if (
      value === undefined ||
      value === null ||
      (typeof value === "string" && value.trim() === "")
    )
      findings.push(
        finding(
          "DCP_CONDITIONAL_REQUIRED",
          sourcePath,
          `Status ${parsed.frontmatter.status} requires a nonempty ${key}.`,
        ),
      );
  }
  for (const key of parsed.frontmatterKeys) {
    if (!allowed.has(key) || forbidden.has(key)) {
      findings.push(
        finding(
          "DCP_KEYSET",
          sourcePath,
          `Frontmatter key is not allowed by ${profile.id}: ${key}`,
        ),
      );
    }
  }

  const expectedOrder = contract.order.filter((key) =>
    parsed.frontmatterKeys.includes(key),
  );
  if (
    JSON.stringify(expectedOrder) !== JSON.stringify(parsed.frontmatterKeys)
  ) {
    findings.push(
      finding(
        "DCP_KEY_ORDER",
        sourcePath,
        `Frontmatter keys must follow profile order: ${contract.order.join(", ")}`,
      ),
    );
  }

  if (contract.mode === "document" && !templateMode) {
    for (const [key, value] of Object.entries(parsed.frontmatter)) {
      if (!allowed.has(key) || typeof value !== "string") continue;
      const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
      const quotedScalar = new RegExp(
        `^${escapedKey}:\\s*"(?:[^"\\\\]|\\\\.)*"\\s*$`,
        "u",
      );
      if (!parsed.frontmatterLines.some((line) => quotedScalar.test(line))) {
        findings.push(
          finding(
            "DCP_STRING_QUOTE",
            sourcePath,
            `String frontmatter value must use double quotes: ${key}`,
          ),
        );
      }
    }
  }

  for (const [key, value] of Object.entries(parsed.frontmatter)) {
    const rule = contract.properties?.[key];
    if (!rule || !allowed.has(key)) {
      continue;
    }
    if (
      !["vault", "content"].includes(profile.layer) &&
      optional.has(key) &&
      isEmpty(value) &&
      !(value === null && rule.nullable === true)
    ) {
      findings.push(
        finding(
          "DCP_OPTIONAL_EMPTY",
          sourcePath,
          `Optional frontmatter key must be omitted when empty: ${key}`,
        ),
      );
      continue;
    }
    const placeholder = templateMode && isTemplatePlaceholder(value);
    if (!placeholder && !matchesType(value, rule)) {
      findings.push(
        finding(
          "DCP_VALUE_TYPE",
          sourcePath,
          `Frontmatter key ${key} must have type ${rule.type}.`,
        ),
      );
      continue;
    }
    if (placeholder) {
      continue;
    }
    if (
      Array.isArray(value) &&
      Number.isInteger(rule.minItems) &&
      value.length < rule.minItems
    ) {
      findings.push(
        finding(
          "DCP_VALUE_MIN_ITEMS",
          sourcePath,
          `Frontmatter key ${key} must contain at least ${rule.minItems} item(s).`,
        ),
      );
    }
    if (
      Array.isArray(value) &&
      rule.uniqueItems === true &&
      new Set(value.map((item) => JSON.stringify(item))).size !== value.length
    ) {
      findings.push(
        finding(
          "DCP_VALUE_UNIQUE_ITEMS",
          sourcePath,
          `Frontmatter key ${key} must contain unique items.`,
        ),
      );
    }
    if (Object.hasOwn(rule, "const") && !valuesEqual(value, rule.const)) {
      findings.push(
        finding(
          key === "type" ? "DCP_LEGACY_TYPE" : "DCP_VALUE_CONST",
          sourcePath,
          `Frontmatter key ${key} must equal ${JSON.stringify(rule.const)}.`,
        ),
      );
    }
    if (
      Array.isArray(rule.enum) &&
      !rule.enum.some((candidate) => valuesEqual(value, candidate))
    ) {
      findings.push(
        finding(
          key === "status" ? "DCP_STATUS" : "DCP_VALUE_ENUM",
          sourcePath,
          `Frontmatter key ${key} must be one of: ${rule.enum.join(", ")}`,
        ),
      );
    }
    if (
      typeof value === "string" &&
      typeof rule.pattern === "string" &&
      !new RegExp(rule.pattern, "u").test(value)
    ) {
      findings.push(
        finding(
          "DCP_VALUE_PATTERN",
          sourcePath,
          `Frontmatter key ${key} must match ${rule.pattern}.`,
        ),
      );
    }
    if (value !== null && rule.format === "date" && !isCalendarDate(value)) {
      findings.push(
        finding(
          "DCP_VALUE_FORMAT",
          sourcePath,
          `Frontmatter key ${key} must use YYYY-MM-DD.`,
        ),
      );
    }
    if (
      value !== null &&
      rule.format === "date-time" &&
      !isOffsetTimestamp(value)
    ) {
      findings.push(
        finding(
          "DCP_VALUE_FORMAT",
          sourcePath,
          `Frontmatter key ${key} must use an offset timestamp.`,
        ),
      );
    }
    if (
      value !== null &&
      rule.format === "semver" &&
      !isSemanticVersion(value)
    ) {
      findings.push(
        finding(
          "DCP_VALUE_FORMAT",
          sourcePath,
          `Frontmatter key ${key} must use MAJOR.MINOR.PATCH.`,
        ),
      );
    }
  }

  const lifecycleStatuses = profile.lifecycle?.allowed;
  if (
    Array.isArray(lifecycleStatuses) &&
    typeof parsed.frontmatter.status === "string" &&
    !Array.isArray(contract.properties?.status?.enum) &&
    !lifecycleStatuses.includes(parsed.frontmatter.status)
  ) {
    findings.push(
      finding(
        "DCP_STATUS",
        sourcePath,
        `Frontmatter key status must be one of: ${lifecycleStatuses.join(", ")}`,
      ),
    );
  }

  if (
    typeof profile.template === "string" &&
    allowed.has("template") &&
    !Array.isArray(contract.properties?.template?.enum) &&
    parsed.frontmatter.template !== profile.template
  ) {
    findings.push(
      finding(
        "DCP_TEMPLATE",
        sourcePath,
        `Template provenance must equal ${profile.template}.`,
      ),
    );
  }
  return findings;
}

// The executable registry owns the exact Stage 03 bundle-role shapes. This
// semantic guard keeps every canonical role bound to that single stage.

function validateStableArtifactIdentity({
  sourcePath,
  frontmatter,
  profile,
  templateMode,
}) {
  if (profile?.identity?.mode === "absent") return [];
  // Identity is derived from the registry. The allowlist that used to stand in
  // for profiles declaring none is gone: every profile in the docs registry
  // declares `identity`, and none of the ids the list named is published by any
  // registry, so it could not have matched a document for either reason.
  const canonicalIdentity = profile?.identity && !profile.lifecycle_model;
  const legacySourceClosure =
    !profile?.identity && profile?.id === "operation:postmortem";
  if (templateMode || (!canonicalIdentity && !legacySourceClosure)) return [];
  if (canonicalIdentity && profile.identity.path_ordinal_parity === false) {
    const artifactId = frontmatter?.artifact_id;
    return typeof artifactId === "string" &&
      new RegExp(profile.identity.artifact_pattern, "u").test(artifactId)
      ? []
      : [
          finding(
            "DCP_ARTIFACT_FORMAT",
            sourcePath,
            `Frontmatter artifact_id must match ${profile.identity.artifact_pattern}.`,
          ),
        ];
  }
  const identityFindings = validateArtifactIdentity({
    path: sourcePath,
    artifactId: frontmatter?.artifact_id,
    referenceBundleId: frontmatter?.reference_bundle_id,
    // The retained source profile predates the canonical PM-#### identity.
    // Its exact source-closure translation must continue to validate the
    // issued INC-####-POSTMORTEM identity without authorizing new documents.
    role: legacySourceClosure ? "postmortem" : undefined,
    compatibility: legacySourceClosure ? "source-closure" : undefined,
    profile,
  });
  const ownsReferenceBundleId = [
    ...(profile.frontmatter?.required ?? []),
    ...(profile.frontmatter?.optional ?? []),
  ].includes("reference_bundle_id");
  const contractFindings = ownsReferenceBundleId
    ? identityFindings
    : identityFindings.filter(
        ({ code }) => !code.startsWith("REFERENCE_BUNDLE_ID_"),
      );
  // The pinned audit-bundle README source profile owns only the hierarchical
  // reference_bundle_id. It predates the canonical common:readme artifact ID
  // and cannot inherit that new identity during source-closure validation.
  const compatibleFindings =
    !profile.identity && profile.id === "common:readme/audit-bundle"
      ? contractFindings.filter(({ code }) => !code.startsWith("ARTIFACT_ID_"))
      : contractFindings;
  return compatibleFindings.map((item) =>
    finding(
      `DCP_${item.code}`,
      sourcePath,
      `Frontmatter stable identity must equal the path-derived identity ${String(item.expected)}; found ${String(item.actual)}.`,
    ),
  );
}

function validateRuntimeAdapterIdentity({
  sourcePath,
  frontmatter,
  profile,
  templateMode,
}) {
  if (templateMode) return [];
  const prefixByProfile = {
    "common/claude-agent": "GOV-CLAUDE-ROLE-",
  };
  const prefix = prefixByProfile[profile?.id];
  if (!prefix) return [];
  const filename = sourcePath.split("/").at(-1) ?? "";
  const roleName = filename.endsWith(".md") ? filename.slice(0, -3) : filename;
  const findings = [];
  if (frontmatter?.name !== roleName) {
    findings.push(
      finding(
        "DCP_RUNTIME_NAME",
        sourcePath,
        `Frontmatter name must equal the runtime adapter filename ${roleName}.`,
      ),
    );
  }
  const expectedArtifactId = `${prefix}${roleName.toUpperCase()}`;
  if (frontmatter?.artifact_id !== expectedArtifactId) {
    findings.push(
      finding(
        "DCP_RUNTIME_ARTIFACT",
        sourcePath,
        `Frontmatter artifact_id must equal ${expectedArtifactId}.`,
      ),
    );
  }
  return findings;
}

function sectionHasSubstantiveContent(lines, templateMode) {
  const visible = lines
    .join("\n")
    .replace(/<!--[\s\S]*?-->/gu, "")
    .replace(/%%[\s\S]*?%%/gu, "")
    .split("\n");
  let fence = null;

  for (const rawLine of visible) {
    const line = rawLine.trim();
    const fenceMatch = /^(`{3,}|~{3,})(.*)$/u.exec(line);
    if (fenceMatch) {
      if (!fence) {
        fence = { marker: fenceMatch[1][0], length: fenceMatch[1].length };
      } else if (
        fenceMatch[1][0] === fence.marker &&
        fenceMatch[1].length >= fence.length &&
        fenceMatch[2].trim() === ""
      ) {
        fence = null;
      }
      continue;
    }
    if (
      line === "" ||
      /^#{1,6}(?:\s|$)/u.test(line) ||
      /^[-*_]{3,}$/u.test(line) ||
      /^[-*+]\s*$/u.test(line) ||
      /^\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/u.test(line) ||
      /^<\/?[A-Za-z][^>]*>$/u.test(line) ||
      (!templateMode && /\{[^{}\n]+\}/u.test(line))
    ) {
      continue;
    }
    return true;
  }
  return false;
}

function validateSections(
  parsed,
  sourcePath,
  profile,
  templateMode,
  opaqueTailValidated,
) {
  const findings = [];
  const h1Mode = profile.sections.h1 ?? "required";
  if (h1Mode === "required" && parsed.h1Count !== 1) {
    findings.push(
      finding(
        "DCP_H1_COUNT",
        sourcePath,
        "Document must contain exactly one H1 heading.",
      ),
    );
  } else if (h1Mode === "optional" && parsed.h1Count > 1) {
    findings.push(
      finding(
        "DCP_H1_COUNT",
        sourcePath,
        "Document may contain at most one H1 heading.",
      ),
    );
  } else if (h1Mode === "forbidden" && parsed.h1Count !== 0) {
    findings.push(
      finding(
        "DCP_H1_COUNT",
        sourcePath,
        "Document must not contain an H1 heading.",
      ),
    );
  }

  // `unbounded` widens the section vocabulary; it does not switch the section
  // contract off. A profile that says a heading is required still requires it,
  // and only the undeclared-heading check is relaxed. Returning here instead
  // made `sections.required` inert on every unbounded profile, so seven
  // profiles declared requirements no gate ever read.
  const unboundedH2 = profile.sections.h2 === "unbounded";

  const contract = profile.sections;
  const aliasToCanonical = new Map();
  for (const [canonical, aliases] of Object.entries(contract.aliases ?? {})) {
    for (const alias of aliases) {
      aliasToCanonical.set(alias, canonical);
    }
  }
  const declared = new Set([
    ...contract.required,
    ...contract.optional,
    ...contract.forbidden,
  ]);
  const h2 = parsed.headings.filter(({ level }) => level === 2);
  const canonicalHeadings = h2.map(
    ({ text }) => aliasToCanonical.get(text) ?? text,
  );
  const counts = new Map();
  for (const heading of canonicalHeadings) {
    counts.set(heading, (counts.get(heading) ?? 0) + 1);
    if (!unboundedH2 && !declared.has(heading)) {
      findings.push(
        finding(
          "DCP_SECTION_UNDECLARED",
          sourcePath,
          `H2 section is not declared by ${profile.id}: ${heading}`,
        ),
      );
    }
  }
  for (const heading of contract.required) {
    if (!counts.has(heading)) {
      findings.push(
        finding(
          "DCP_SECTION_REQUIRED",
          sourcePath,
          `Required H2 section is missing: ${heading}`,
        ),
      );
    }
  }
  for (let index = 0; index < h2.length; index += 1) {
    const heading = canonicalHeadings[index];
    if (!contract.required.includes(heading)) continue;
    const nextLine = h2[index + 1]?.line ?? Number.POSITIVE_INFINITY;
    const start = h2[index].line - parsed.bodyStartLine + 1;
    const end = Number.isFinite(nextLine)
      ? nextLine - parsed.bodyStartLine
      : parsed.body.split("\n").length;
    const sectionLines = parsed.body.split("\n").slice(start, end);
    if (
      opaqueTailValidated &&
      authorizesStructuredPrefixOpaqueTail(profile) &&
      heading === "Preserved Source"
    ) {
      continue;
    }
    if (!sectionHasSubstantiveContent(sectionLines, templateMode)) {
      findings.push(
        finding(
          "DCP_SECTION_EMPTY",
          sourcePath,
          `Required H2 section has no substantive content: ${heading}`,
        ),
      );
    }
  }
  for (const heading of contract.forbidden) {
    if (counts.has(heading)) {
      findings.push(
        finding(
          "DCP_SECTION_FORBIDDEN",
          sourcePath,
          `Forbidden H2 section is present: ${heading}`,
        ),
      );
    }
  }
  for (const [heading, count] of counts) {
    const maximum =
      contract.cardinality?.[heading] ??
      (declared.has(heading) ? 1 : Number.POSITIVE_INFINITY);
    if (count > maximum) {
      findings.push(
        finding(
          "DCP_SECTION_CARDINALITY",
          sourcePath,
          `H2 section ${heading} occurs ${count} times; maximum is ${maximum}.`,
        ),
      );
    }
  }

  // MOC headings are role-appropriate navigation choices, not a fixed reading sequence.
  const sectionOrder =
    profile.id === "vault:zk/moc" || profile.id === "vault:zk/moc-non-cs"
      ? []
      : (contract.order ?? contract.required);
  const orderIndex = new Map(
    sectionOrder.map((heading, index) => [heading, index]),
  );
  const ordered = canonicalHeadings.filter((heading) =>
    orderIndex.has(heading),
  );
  let last = -1;
  for (const heading of ordered) {
    const current = orderIndex.get(heading);
    if (current < last) {
      findings.push(
        finding(
          "DCP_SECTION_ORDER",
          sourcePath,
          `H2 sections must follow profile order: ${sectionOrder.join(", ")}`,
        ),
      );
      break;
    }
    last = current;
  }

  if (contract.tree) {
    findings.push(
      ...validateSectionTree(parsed, contract.tree, sourcePath, {
        templateMode,
        localH3: contract.local_h3,
      }),
    );
  }

  // The contract's final section is final. `unbounded` widens which headings may
  // appear; it does not say the document may continue past its own closer. A
  // section placed after the last ordered one lands below whatever ends the
  // document — for most profiles the Related Documents link list, which is past
  // the point a reader stops. The order check above cannot see it: it filters
  // every undeclared heading out and then compares only what is left.
  //
  // The closer comes from the same list that check uses. Reading it from
  // `required` instead would report twenty-one Vault documents that place their
  // optional sections exactly where their own `sections.order` puts them.
  const closer = sectionOrder.at(-1);
  const closerAt =
    closer === undefined ? -1 : canonicalHeadings.lastIndexOf(closer);
  if (closerAt !== -1 && closerAt !== canonicalHeadings.length - 1) {
    findings.push(
      finding(
        "DCP_SECTION_TRAILING",
        sourcePath,
        `H2 section follows the contract's final section ${closer}: ${canonicalHeadings
          .slice(closerAt + 1)
          .join(", ")}`,
      ),
    );
  }
  return findings;
}

export function validateDocument(input, templateMode) {
  const { text, bytes, sourcePath, profile } = input ?? {};
  if (!profile) {
    return [
      finding(
        "DCP_PROFILE",
        sourcePath ?? "",
        "A resolved document profile is required.",
      ),
    ];
  }
  if (profile.enforcement !== "semantic-enforced") {
    return [];
  }
  let structuredText = text;
  let opaqueTailValidated = false;
  const findings = [];
  if (authorizesStructuredPrefixOpaqueTail(profile) && !templateMode) {
    const extracted = extractStructuredPrefixOpaqueTail({
      bytes,
      profile,
      sourcePath,
    });
    findings.push(...extracted.findings);
    if (extracted.findings.length > 0) return sortFindings(findings);
    structuredText = extracted.structuredText;
    opaqueTailValidated = true;
  }
  let physical = {
    ...parseMarkdownDocument(structuredText, sourcePath),
    sourcePath,
  };
  if (templateMode && profile.common_document?.output === "native") {
    findings.push(
      ...validateCommonDocument(
        physical,
        {
          ...profile,
          common_document: {
            ...profile.common_document,
            lifecycle_source: "lifecycle",
          },
        },
        { templateMode },
      ),
    );
    try {
      structuredText = extractNativeTemplate(structuredText);
      physical = {
        ...parseMarkdownDocument(structuredText, sourcePath),
        sourcePath,
      };
    } catch (error) {
      return [finding("DCP_COMMON_DOCUMENT", sourcePath, error.message)];
    }
  }
  const common =
    profile.common_document?.output === "document" &&
    hasCommonEnvelope(physical);
  if (common)
    findings.push(
      ...validateCommonDocument(physical, profile, { templateMode }),
    );
  const parsed = projectSkillMetadata(
    common
      ? projectRoleMetadata(projectRolePayload(physical), profile)
      : physical,
    profile,
    sourcePath,
  );
  findings.push(...parsed.findings);
  if (parsed.findings.length > 0) {
    return sortFindings(findings);
  }
  if (!templateMode && profile.frontmatter?.mode === "document") {
    findings.push(
      ...validateAuthoredFrontmatterGrammar(parsed.frontmatter, sourcePath),
    );
    findings.push(...validateUnfilledAuthorship(parsed, sourcePath));
    findings.push(
      ...tableBoundaryFindings(parsed.body, sourcePath, parsed.bodyStartLine),
    );
  }
  if (common) structuredText = parsed.body;
  findings.push(
    ...validateFrontmatter(parsed, sourcePath, profile, templateMode),
  );
  if (
    !templateMode &&
    profile.id === "operation/incident" &&
    parsed.frontmatter.status === "resolved" &&
    profile.frontmatter.required_by_status?.resolved?.includes("resolved_at")
  ) {
    findings.push(
      ...incidentClosureProblems(parsed).map((message) =>
        finding("DCP_INCIDENT_CLOSURE", sourcePath, message),
      ),
    );
  }
  if (
    !templateMode &&
    profile.id === "operation/postmortem" &&
    parsed.frontmatter.status === "published" &&
    !everyActionHasOwner(sectionText(parsed.body, "Actions/Prevention"))
  ) {
    findings.push(
      finding(
        "DCP_POSTMORTEM_ACTIONS",
        sourcePath,
        "A published postmortem's Actions table names an Owner for every action.",
      ),
    );
  }
  if (!templateMode) {
    // A role's core table: its columns under its section path, rendered when required.
    for (const table of profile.definition?.tables ?? []) {
      const binding = {
        heading: table.section.split(" > ").join("/"),
        columns: table.columns.map(({ key }) => key),
      };
      const { errors, rows } = parseContractTable(structuredText, binding, {
        optional: table.minimum_rows === 0,
      });
      if (
        profile.id === "sdlc/requirement" &&
        table.name.startsWith("requirement.requirements")
      ) {
        try {
          projectRequirementRows(
            rows,
            table.name.endsWith(".quality") ? "quality" : "functional",
            parsed.frontmatter.interface_refs,
            profile.common_document?.issued_interface_refs,
          );
        } catch (error) {
          findings.push(
            finding("DCP_REQUIREMENT_KIND", sourcePath, error.message),
          );
        }
      }
      // A core table may be split into parts under label lines, such as a Stage README
      // index grouped by status; each part keeps the bound columns.
      findings.push(
        ...errors
          .filter((message) => !message.startsWith("Duplicate "))
          .map((message) => finding("DCP_CORE_TABLE", sourcePath, message)),
      );
    }
  }
  findings.push(
    ...validateStableArtifactIdentity({
      sourcePath,
      frontmatter: parsed.frontmatter,
      profile,
      templateMode,
    }),
  );
  findings.push(
    ...validateRuntimeAdapterIdentity({
      sourcePath,
      frontmatter: parsed.frontmatter,
      profile,
      templateMode,
    }),
  );
  findings.push(
    ...validateSections(
      parsed,
      sourcePath,
      profile,
      templateMode,
      opaqueTailValidated,
    ),
  );
  return sortFindings(findings);
}

function validateUnfilledAuthorship(parsed, sourcePath) {
  const placeholder = /\{\{[^{}\n]+\}\}/u;
  let unfilled = placeholder.test(JSON.stringify(parsed.frontmatter));
  const visit = (node) => {
    if (node.type === "code" || node.type === "inlineCode") return;
    // URLs, image alt text, definitions and raw HTML are authored content too.
    if (
      Object.values(node).some(
        (value) => typeof value === "string" && placeholder.test(value),
      )
    )
      unfilled = true;
    if (
      node.type === "html" &&
      /<!--\s*(?:Author prompt|작성 규칙):/iu.test(node.value)
    )
      unfilled = true;
    for (const child of node.children ?? []) visit(child);
  };
  visit(markdownParser.parse(parsed.body));
  return unfilled
    ? [
        finding(
          "DCP_UNFILLED_AUTHORSHIP",
          sourcePath,
          "Current authored documents must replace placeholders and remove author prompts; code examples are separate.",
        ),
      ]
    : [];
}

export function validateDocumentAgainstProfile(input) {
  return validateDocument(input, false);
}
