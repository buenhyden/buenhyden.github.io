import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { projectSkillMetadata } from "./skill-metadata.mjs";
import { createRequire } from "node:module";
import { relative, resolve } from "node:path";

import { REPO_ROOT, WEB_ROOT } from "../workspace/repository-layout.mjs";
import { DOCUMENT_CONTRACTS_ROOT } from "./document-contract-model.mjs";
import { isOffsetTimestamp } from "./document-closure.mjs";
import { validateStage99Registry } from "./document-contract-stage99.mjs";
import { parseMarkdownDocument } from "./governed-markdown-parsing.mjs";
import { validateSectionTree } from "./section-tree.mjs";
import {
  commonContractBinding,
  extractNativeTemplate,
  hasCommonEnvelope,
  projectRoleMetadata,
  projectRolePayload,
  validateCommonDocument,
} from "./common-document-contract.mjs";

const require = createRequire(resolve(WEB_ROOT, "package.json"));
const Ajv2020 = require("ajv/dist/2020").default;
const yaml = require("js-yaml");

export const DOCUMENT_REGISTRY_PATH = "docs/99.templates/registry.json";
export const DOCUMENT_PROFILE_SCHEMA_PATH =
  "docs/99.templates/01.contracts/document-profile.schema.json";
export const PROFILE_FRONTMATTER_POLICY_SCHEMA_PATH =
  "docs/99.templates/01.contracts/profile-frontmatter-policy.schema.json";
export const DOCUMENT_FRONTMATTER_SCHEMA_PATH =
  "docs/99.templates/01.contracts/document-frontmatter.schema.json";
const DOCUMENT_CONTRACTS_PATH = relative(
  REPO_ROOT,
  DOCUMENT_CONTRACTS_ROOT,
).replaceAll("\\", "/");
export const PROFILE_REGISTRY_PATH =
  "config/contracts/document-profile-registry.json";
export const EXTERNAL_REGISTRY_PATHS = Object.freeze([
  `${DOCUMENT_CONTRACTS_PATH}/format-profile-registry.json`,
  PROFILE_REGISTRY_PATH,
]);

const FINAL_TEMPLATE_ROOT = "docs/99.templates/02.templates/";

function readJson(repoRoot, path) {
  return JSON.parse(readFileSync(resolve(repoRoot, path), "utf8"));
}

/** The Vault and content profile registry as committed JSON, without validation. */
export function readProfileRegistry(root = REPO_ROOT) {
  return readJson(root, PROFILE_REGISTRY_PATH);
}

function registryValidator(repoRoot) {
  const profileFrontmatterPolicySchema = readJson(
    repoRoot,
    PROFILE_FRONTMATTER_POLICY_SCHEMA_PATH,
  );
  const documentFrontmatterSchema = readJson(
    repoRoot,
    DOCUMENT_FRONTMATTER_SCHEMA_PATH,
  );
  const profileSchema = readJson(repoRoot, DOCUMENT_PROFILE_SCHEMA_PATH);
  const ajv = new Ajv2020({ allErrors: true, strict: true });
  ajv.addSchema(profileFrontmatterPolicySchema);
  ajv.addSchema(documentFrontmatterSchema);
  ajv.addSchema(profileSchema);
  return {
    validate: ajv.compile({
      $ref: "document-profile.schema.json#/$defs/registry",
    }),
    documentFrontmatterSchema,
  };
}

function schemaError(errors) {
  return (errors ?? [])
    .map(
      (error) =>
        `${error.instancePath || "registry"} ${error.message ?? "schema validation failed"}`,
    )
    .join("; ");
}

function templateFinding(code, path, message) {
  return { code, path, message };
}

function compareFindings(left, right) {
  return Buffer.from(`${left.path}\0${left.code}\0${left.message}`).compare(
    Buffer.from(`${right.path}\0${right.code}\0${right.message}`),
  );
}

function listFiles(root) {
  const files = [];
  function visit(directory) {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = resolve(directory, entry.name);
      if (entry.isDirectory()) visit(path);
      else if (entry.isFile() || entry.isSymbolicLink()) files.push(path);
    }
  }
  visit(root);
  return files;
}

function artifactMarker(profile, artifactId) {
  const prefix = profile.format === "proto" ? "//" : "#";
  return `${prefix} Artifact-Id: ${artifactId}`;
}

function matchesPropertyRule(value, rule, documentVersionPattern) {
  if (value === null && rule.nullable === true) return true;
  const typeMatches = (() => {
    if (rule.type === "string") return typeof value === "string";
    if (rule.type === "array") {
      if (!Array.isArray(value)) return false;
      if (Number.isInteger(rule.minItems) && value.length < rule.minItems)
        return false;
      if (
        rule.uniqueItems === true &&
        new Set(value.map((item) => JSON.stringify(item))).size !== value.length
      )
        return false;
      return value.every((item) =>
        matchesPropertyRule(item, rule.items, documentVersionPattern),
      );
    }
    if (rule.type === "boolean") return typeof value === "boolean";
    if (rule.type === "number")
      return typeof value === "number" && Number.isFinite(value);
    if (rule.type === "integer") return Number.isInteger(value);
    if (rule.type === "object")
      return (
        value !== null && typeof value === "object" && !Array.isArray(value)
      );
    return false;
  })();
  if (!typeMatches) return false;
  if (
    Object.hasOwn(rule, "const") &&
    JSON.stringify(value) !== JSON.stringify(rule.const)
  )
    return false;
  if (
    Array.isArray(rule.enum) &&
    !rule.enum.some((item) => JSON.stringify(item) === JSON.stringify(value))
  )
    return false;
  if (rule.format === "date") {
    if (!/^\d{4}-\d{2}-\d{2}$/u.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    if (
      Number.isNaN(date.valueOf()) ||
      date.toISOString().slice(0, 10) !== value
    )
      return false;
  }
  if (rule.format === "date-time" && !isOffsetTimestamp(value)) return false;
  if (
    rule.format === "semver" &&
    (typeof value !== "string" || !documentVersionPattern.test(value))
  )
    return false;
  return true;
}

function parseTemplateMarkdown(text, path) {
  const findings = [];
  const lines = text.replaceAll("\r\n", "\n").split("\n");
  if (lines[0] !== "---") {
    return {
      findings: [
        templateFinding(
          "STAGE99_TEMPLATE_FRONTMATTER",
          path,
          "Markdown templates must start with YAML frontmatter.",
        ),
      ],
    };
  }
  const closing = lines.indexOf("---", 1);
  if (closing === -1) {
    return {
      findings: [
        templateFinding(
          "STAGE99_TEMPLATE_FRONTMATTER",
          path,
          "YAML frontmatter must be closed.",
        ),
      ],
    };
  }
  const keys = [];
  const seen = new Set();
  for (const line of lines.slice(1, closing)) {
    const match = /^([A-Za-z_][A-Za-z0-9_-]*):/u.exec(line);
    if (!match) continue;
    keys.push(match[1]);
    if (seen.has(match[1])) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_FRONTMATTER",
          path,
          `Duplicate frontmatter key: ${match[1]}`,
        ),
      );
    }
    seen.add(match[1]);
  }
  let frontmatter = null;
  try {
    frontmatter = yaml.load(lines.slice(1, closing).join("\n"), {
      schema: yaml.JSON_SCHEMA,
    });
  } catch {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_FRONTMATTER",
        path,
        "Frontmatter must be valid YAML.",
      ),
    );
  }
  return { findings, frontmatter, keys };
}

function validateMarkdownTemplate({
  profile,
  path,
  text,
  documentVersionPattern,
}) {
  const physical = { ...parseMarkdownDocument(text, path), sourcePath: path };
  const commonFindings = [];
  if (profile.common_document) {
    if (!hasCommonEnvelope(physical))
      commonFindings.push(
        templateFinding(
          "STAGE99_COMMON_DOCUMENT",
          path,
          "Template definition requires the common envelope.",
        ),
      );
    commonFindings.push(
      ...validateCommonDocument(
        physical,
        profile.common_document.output === "native"
          ? {
              ...profile,
              common_document: {
                ...profile.common_document,
                lifecycle_source: "lifecycle",
              },
            }
          : profile,
        { templateMode: true },
      ),
    );
    if (profile.common_document.output === "native") {
      try {
        text = extractNativeTemplate(text);
      } catch (error) {
        return [
          ...commonFindings,
          templateFinding("STAGE99_COMMON_DOCUMENT", path, error.message),
        ];
      }
    }
  }
  let raw = parseTemplateMarkdown(text, path);
  const common =
    profile.common_document?.output === "document" &&
    hasCommonEnvelope(physical);
  const document = common
    ? projectRolePayload(physical)
    : parseMarkdownDocument(text, path);
  if (common && raw.frontmatter) {
    const role = projectRoleMetadata(
      { ...raw, frontmatterKeys: raw.keys },
      profile,
    );
    raw = { ...raw, frontmatter: role.frontmatter, keys: role.frontmatterKeys };
  }
  const semantic = projectSkillMetadata(
    {
      ...raw,
      frontmatterKeys: raw.keys,
      frontmatterLines: text
        .split("\n")
        .slice(1, text.split("\n").indexOf("---", 1)),
    },
    profile,
    path,
  );
  const parsed = {
    ...semantic,
    keys: semantic.frontmatterKeys,
    h1Count: document.h1Count,
    headings: document.headings
      .filter(({ level }) => level === 2)
      .map(({ text }) => text),
  };
  const findings = [...commonFindings, ...parsed.findings];
  if (
    !parsed.frontmatter ||
    typeof parsed.frontmatter !== "object" ||
    Array.isArray(parsed.frontmatter)
  ) {
    return findings.length > 0
      ? findings
      : [
          templateFinding(
            "STAGE99_TEMPLATE_FRONTMATTER",
            path,
            "Frontmatter must be a mapping.",
          ),
        ];
  }
  const contract = profile.frontmatter;
  const allowedKeys = [...contract.required, ...contract.optional];
  for (const key of contract.required) {
    if (!Object.hasOwn(parsed.frontmatter, key)) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_KEYSET",
          path,
          `Missing required frontmatter key: ${key}`,
        ),
      );
    }
  }
  // Templates seed a single-work document, so a section-owned key is required.
  for (const key of Object.keys(contract.section_owned ?? {})) {
    if (!Object.hasOwn(parsed.frontmatter, key))
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_KEYSET",
          path,
          `Missing section-owned key: ${key}`,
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
        templateFinding(
          "STAGE99_TEMPLATE_CONDITIONAL_REQUIRED",
          path,
          `Status ${parsed.frontmatter.status} requires a nonempty ${key}.`,
        ),
      );
  }
  for (const key of parsed.keys) {
    if (!allowedKeys.includes(key) || contract.forbidden.includes(key)) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_KEYSET",
          path,
          `Forbidden or undeclared frontmatter key: ${key}`,
        ),
      );
      continue;
    }
    const rule = contract.properties[key];
    // A template declares placeholders; value rules bind the authored document.
    // A template marks every replaceable value, so a `{{NAME}}` placeholder is
    // the expected content of a template field rather than a violation of it.
    const value = parsed.frontmatter[key];
    const isPlaceholder =
      typeof value === "string" && /^\{\{[A-Z][A-Z0-9_]*\}\}$/u.test(value);
    if (
      !rule ||
      (!isPlaceholder &&
        !matchesPropertyRule(value, rule, documentVersionPattern))
    ) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_VALUE",
          path,
          `Frontmatter value violates ${key}.`,
        ),
      );
    }
  }
  for (const [key, rule] of Object.entries(contract.properties)) {
    if (
      Object.hasOwn(rule, "default") &&
      parsed.frontmatter[key] !== rule.default
    ) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_DEFAULT",
          path,
          `Template ${key} must equal its Registry default.`,
        ),
      );
    }
  }
  const expectedOrder = contract.order.filter((key) =>
    Object.hasOwn(parsed.frontmatter, key),
  );
  if (JSON.stringify(parsed.keys) !== JSON.stringify(expectedOrder)) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_KEY_ORDER",
        path,
        "Frontmatter keys must follow the canonical profile order.",
      ),
    );
  }
  const artifactId = parsed.frontmatter.artifact_id;
  const expectedIdentity =
    profile.identity.mode === "stable" ? "{{ARTIFACT_ID}}" : undefined;
  if (artifactId !== expectedIdentity) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_IDENTITY",
        path,
        `Template artifact_id must be ${expectedIdentity ?? "absent"}.`,
      ),
    );
  }
  // A template seeds a document's first status, so the value it carries has to
  // be one the profile admits at creation, not merely one it admits somewhere.
  // That is the entry set; seeding a mid-graph state produced ten
  // operation documents whose declared start nothing had ever performed.
  if (
    typeof parsed.frontmatter.status === "string" &&
    !profile.lifecycle.entry.includes(parsed.frontmatter.status)
  ) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_LIFECYCLE",
        path,
        "Template status must be an entry state of the canonical lifecycle.",
      ),
    );
  }
  if (parsed.h1Count !== 1) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_H1",
        path,
        "Markdown templates require exactly one H1.",
      ),
    );
  }
  const declaredSections = [
    ...profile.sections.required,
    ...profile.sections.optional,
  ];
  for (const heading of profile.sections.required) {
    if (
      parsed.headings.filter((candidate) => candidate === heading).length !== 1
    ) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_SECTION",
          path,
          `Required H2 must occur exactly once: ${heading}`,
        ),
      );
    }
  }
  for (const heading of parsed.headings) {
    if (
      !declaredSections.includes(heading) ||
      profile.sections.forbidden.includes(heading)
    ) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_SECTION",
          path,
          `Forbidden or undeclared H2: ${heading}`,
        ),
      );
    }
  }
  // An adopted role's template shows every H2 and H3 of its tree, in order, so
  // an author starts from the whole form.
  if (profile.sections.tree) {
    for (const item of validateSectionTree(
      document,
      profile.sections.tree,
      path,
      {
        templateMode: true,
        requireAll: true,
      },
    ))
      findings.push(
        templateFinding("STAGE99_TEMPLATE_SECTION", path, item.message),
      );
  }
  const orderedRequired = parsed.headings.filter((heading) =>
    profile.sections.required.includes(heading),
  );
  if (
    JSON.stringify(orderedRequired) !==
    JSON.stringify(profile.sections.required)
  ) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_SECTION_ORDER",
        path,
        "Required H2 sections must follow canonical order.",
      ),
    );
  }
  return findings;
}

function validateArtifactTemplate({ profile, path, text }) {
  const findings = [];
  const artifactLine = text.replaceAll("\r\n", "\n").split("\n")[0];
  const prefix =
    profile.format === "proto" ? "// Artifact-Id: " : "# Artifact-Id: ";
  const artifactId = artifactLine?.startsWith(prefix)
    ? artifactLine.slice(prefix.length)
    : null;
  const expectedIdentity =
    profile.identity.mode === "stable" ? "__ARTIFACT_ID__" : null;
  if (
    artifactId !== expectedIdentity ||
    (artifactId !== null &&
      artifactLine !== artifactMarker(profile, artifactId))
  ) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_IDENTITY",
        path,
        `Artifact template Artifact-Id must be ${expectedIdentity ?? "absent"}.`,
      ),
    );
  }
  const nativePlaceholderResidue = text.replace(/__[A-Z][A-Z0-9_]*__/gu, "");
  if (
    nativePlaceholderResidue.includes("__") ||
    /\{\{[^{}\r\n]*\}\}/u.test(text)
  ) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_PLACEHOLDER",
        path,
        "Native templates permit only __UPPER_SNAKE_CASE__ placeholders.",
      ),
    );
  }
  if (profile.format === "yaml") {
    try {
      yaml.load(text, { schema: yaml.JSON_SCHEMA });
    } catch {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_FORMAT",
          path,
          "YAML artifact template must parse.",
        ),
      );
    }
  }
  return findings;
}

function validateCanonicalTemplate({
  profile,
  path,
  text,
  documentVersionPattern,
}) {
  const findings = [];
  if (/Document-Profile:/u.test(text)) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_MARKER",
        path,
        "Registry binding is canonical; templates must not repeat Document-Profile markers.",
      ),
    );
  }
  if (/Target:/u.test(text)) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_TARGET",
        path,
        "Canonical templates must not contain Target markers.",
      ),
    );
  }
  if (!text.endsWith("\n")) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_NEWLINE",
        path,
        "Canonical templates require one final newline.",
      ),
    );
  }
  findings.push(
    ...(profile.format === "markdown"
      ? validateMarkdownTemplate({
          profile,
          path,
          text,
          documentVersionPattern,
        })
      : validateArtifactTemplate({ profile, path, text })),
  );
  return findings;
}

export function validateCanonicalTemplateSet({
  repoRoot,
  registry,
  documentFrontmatterSchema = readJson(
    REPO_ROOT,
    DOCUMENT_FRONTMATTER_SCHEMA_PATH,
  ),
}) {
  // Partial template fixtures use the installed schema. Loading a complete
  // Registry supplies the candidate's schema. Public profile reads need neither.
  const documentVersionPattern = new RegExp(
    documentFrontmatterSchema.$defs.documentVersion.pattern,
    "u",
  );
  const findings = [];
  const profiles = registry.profiles.filter(({ transition }) => !transition);
  const expectedPaths = profiles.map(({ template }) => template);
  const definitionPaths = profiles
    .map((profile) => profile.common_document?.definition)
    .filter((path) => path && !expectedPaths.includes(path));
  if (new Set(expectedPaths).size !== expectedPaths.length) {
    findings.push(
      templateFinding(
        "STAGE99_TEMPLATE_ENUMERATION",
        "registry.profiles",
        "Canonical template targets must be unique.",
      ),
    );
  }
  if (lstatSync(resolve(repoRoot, FINAL_TEMPLATE_ROOT)).isSymbolicLink()) {
    return [
      templateFinding(
        "STAGE99_TEMPLATE_SYMLINK",
        FINAL_TEMPLATE_ROOT,
        "Template authority cannot be supplied through a symbolic link.",
      ),
    ];
  }
  const actualPaths = listFiles(resolve(repoRoot, FINAL_TEMPLATE_ROOT)).map(
    (path) => relative(repoRoot, path).replaceAll("\\", "/"),
  );
  for (const path of actualPaths) {
    if (lstatSync(resolve(repoRoot, path)).isSymbolicLink()) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_SYMLINK",
          path,
          "Template authority cannot be supplied through a symbolic link.",
        ),
      );
    } else if (
      !expectedPaths.includes(path) &&
      !definitionPaths.includes(path) &&
      path !== `${FINAL_TEMPLATE_ROOT}README.md`
    ) {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_UNBOUND",
          path,
          "Every template-tree file must be bound by the Registry or be the sole root catalog.",
        ),
      );
    }
  }
  if (findings.some(({ code }) => code === "STAGE99_TEMPLATE_SYMLINK")) {
    return findings.sort(compareFindings);
  }
  for (const [index, profile] of profiles.entries()) {
    const path = expectedPaths[index];
    let text;
    try {
      text = readFileSync(resolve(repoRoot, path), "utf8");
    } catch {
      findings.push(
        templateFinding(
          "STAGE99_TEMPLATE_MISSING",
          path,
          "Canonical template bytes are missing.",
        ),
      );
      continue;
    }
    findings.push(
      ...validateCanonicalTemplate({
        profile,
        path,
        text,
        documentVersionPattern,
      }),
    );
    if (
      profile.common_document?.definition &&
      profile.common_document.definition !== path
    ) {
      const definitionPath = profile.common_document.definition;
      try {
        const definition = {
          ...parseMarkdownDocument(
            readFileSync(resolve(repoRoot, definitionPath), "utf8"),
            definitionPath,
          ),
          sourcePath: definitionPath,
        };
        if (!hasCommonEnvelope(definition))
          throw new Error(
            "Native asset definition requires the common envelope",
          );
        findings.push(
          ...validateCommonDocument(
            definition,
            {
              ...profile,
              common_document: {
                ...profile.common_document,
                lifecycle_source: "lifecycle",
              },
            },
            { templateMode: true },
          ),
        );
      } catch (error) {
        findings.push(
          templateFinding(
            "STAGE99_COMMON_DOCUMENT",
            definitionPath,
            error.message,
          ),
        );
      }
    }
  }
  return findings.sort(compareFindings);
}

/**
 * Load the single active Stage 99 documentation authority.
 */
export function loadDocumentRegistry({ repoRoot }) {
  const registry = readJson(repoRoot, DOCUMENT_REGISTRY_PATH);
  const { validate, documentFrontmatterSchema } = registryValidator(repoRoot);
  if (!validate(registry)) {
    throw new Error(
      `invalid Stage 99 registry schema: ${schemaError(validate.errors)}`,
    );
  }
  if (registry.common_document_contract) {
    const binding = registry.common_document_contract;
    const actual = commonContractBinding(
      readFileSync(resolve(repoRoot, binding.path), "utf8"),
    );
    if (Object.entries(actual).some(([key, value]) => binding[key] !== value))
      throw new Error(
        "Common document contract identity, version or digest is stale",
      );
  }
  const findings = validateStage99Registry({ registry });
  if (findings.length > 0) {
    throw new AggregateError(findings, "invalid Stage 99 registry semantics");
  }
  const templateFindings = validateCanonicalTemplateSet({
    repoRoot,
    registry,
    documentFrontmatterSchema,
  });
  if (templateFindings.length > 0) {
    throw new AggregateError(
      templateFindings,
      "invalid Stage 99 canonical templates",
    );
  }
  return structuredClone(registry);
}

export function loadFederatedRegistries({ repoRoot }) {
  return [
    loadDocumentRegistry({ repoRoot }),
    ...EXTERNAL_REGISTRY_PATHS.map((path) => readJson(repoRoot, path)),
  ];
}
