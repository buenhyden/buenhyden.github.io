/**
 * The governed document-contract family: what a Registry declares, and which
 * profile a document resolves to.
 *
 * Registry and profile shape, schema-version rules, matcher compilation and
 * profile resolution are the one family this module owns. The Stage 99 profile
 * declaration rules moved to `document-contract-stage99.mjs` under the module size
 * limit, because two families in one module is what put this file over the limit.
 */
import { join, matchesGlob, relative } from "node:path";

import { REPO_ROOT } from "../workspace/repository-layout.mjs";
import { finding, isPlainObject } from "./document-contract-primitives.mjs";

// Owned here, not in the shared layout module: a regression that imports the
// layout for a site or content root does not depend on the document contracts.
export const DOCUMENT_CONTRACTS_ROOT = join(
  REPO_ROOT,
  "docs/99.templates/01.contracts",
);

export const REGISTRY_SCHEMA_VERSIONS = Object.freeze(["1.0.0", "2.0.0"]);
export const REGISTRY_SCHEMA_VERSION = REGISTRY_SCHEMA_VERSIONS[0];

// Repository evidence is serialized with ECMAScript UTF-16 code-unit order.
// Keep this locale-independent so every producer and validator agrees byte-for-byte.
export function compareRepositoryPaths(left, right) {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

const GIT_GLOB_PATHSPEC_PREFIX = ":(glob)";

export function pathWithinScopeRoots(filePath, scopeRoots) {
  return [...(scopeRoots ?? [])].some((scopeRoot) => {
    if (scopeRoot.startsWith(GIT_GLOB_PATHSPEC_PREFIX)) {
      return matchesGlob(
        filePath,
        scopeRoot.slice(GIT_GLOB_PATHSPEC_PREFIX.length),
      );
    }
    return filePath === scopeRoot || filePath.startsWith(`${scopeRoot}/`);
  });
}

const REGISTRY_SCHEMA_PATH = `${relative(
  REPO_ROOT,
  DOCUMENT_CONTRACTS_ROOT,
).replaceAll("\\", "/")}/document-contract-registry.schema.json`;
const APPROVED_LAYERS = new Set([
  "sdlc",
  "common",
  "vault",
  "content",
  "runtime",
  "historical",
]);
const APPROVED_LIFECYCLES = new Set([
  "active",
  "historical",
  "archived",
  "generated",
  "example",
  "local-only",
]);
const APPROVED_AUTHORITY_ROLES = new Set([
  "archive-metadata",
  "canonical-owner",
  "router",
  "consumer",
  "evidence",
  "tombstone",
]);
const REGISTRY_REQUIRED_KEYS = [
  "$schema",
  "schema_version",
  "registry_id",
  "authority",
  "scope_roots",
  "profiles",
];
const REGISTRY_ALLOWED_KEYS = new Set([
  ...REGISTRY_REQUIRED_KEYS,
  "sdlc_types",
  "readme_profiles",
  "evidence_types",
  "canonical_types",
  "compatibility_types",
  "format_ids",
  "root_files",
]);
const REGISTRY_ARRAY_KEYS = [
  "scope_roots",
  "sdlc_types",
  "readme_profiles",
  "evidence_types",
  "canonical_types",
  "compatibility_types",
  "format_ids",
  "root_files",
];
const PROFILE_REQUIRED_KEYS = [
  "id",
  "priority",
  "layer",
  "format",
  "lifecycle",
  "authority_role",
  "contract_owner",
  "validator",
  "match",
  "frontmatter",
  "sections",
];
const PROFILE_V2_REQUIRED_KEYS = [...PROFILE_REQUIRED_KEYS, "enforcement"];
const PROFILE_V2_SEMANTIC_REQUIRED_KEYS = [
  ...PROFILE_V2_REQUIRED_KEYS,
  "template",
  "lifecycle_model",
];
const PROFILE_V2_SEMANTIC_ALLOWED_KEYS = [
  ...PROFILE_V2_SEMANTIC_REQUIRED_KEYS,
  "producer_bindings",
  "body_policy",
  "validation_mode",
  "opaque_tail",
  "navigation",
  "language",
  "template_anchors",
];
// This repository receives published copies by publication pull request and
// produces none, so no content profile names a producer here.
const CONTENT_PROFILE_OWNERSHIP_IDS = new Set();
const PRODUCER_BINDING_OPERATIONS = new Set([
  "create",
  "derive",
  "normalize",
  "synchronize",
]);
const PRODUCER_BINDING_KEYS = ["path", "operations"];
const BODY_POLICY_KEYS = ["normalization", "generation"];
const APPROVED_ENFORCEMENT_STATES = new Set([
  "classification-only",
  "semantic-enforced",
]);
const MATCH_KEYS = ["path_regexes", "frontmatter_types", "readme_profiles"];
const MATCH_ALLOWED_KEYS = [
  ...MATCH_KEYS,
  "frontmatter_required_keys",
  "frontmatter_forbidden_keys",
];
const FRONTMATTER_KEYS = ["required", "optional", "forbidden", "order"];
const FRONTMATTER_V2_KEYS = [...FRONTMATTER_KEYS, "properties"];
const SECTION_KEYS = ["required", "optional", "forbidden"];
const SECTION_V2_KEYS = [...SECTION_KEYS, "order", "aliases", "cardinality"];
const SECTION_V2_ALLOWED_KEYS = [...SECTION_V2_KEYS, "h1", "h2"];
const SECTION_H1_MODES = new Set([
  "required",
  "optional",
  "forbidden",
  "unbounded",
]);
const LIFECYCLE_MODEL_KEYS = ["statuses", "transitions"];
const PROPERTY_RULE_TYPES = new Set([
  "string",
  "array",
  "boolean",
  "number",
  "integer",
  "object",
]);
const STANDARD_FRONTMATTER_KEY = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const OPAQUE_FRONTMATTER_MODE = "opaque-controlled-negative-fixture";
const OPAQUE_FRONTMATTER_PROFILE_ID =
  "runtime:document-profile-negative-fixture";
const OPAQUE_FRONTMATTER_PRIORITY = 210;
const OPAQUE_FRONTMATTER_PATH_REGEXES = Object.freeze([
  "^tests/docs/fixtures/document-profile-registry/invalid-[^/]+\\.md$",
  "^tests/runtime/fixtures/retired-runtime-references/[^/]+-negative\\.md$",
]);
const sortFindings = (items) =>
  items.sort((a, b) =>
    [a.code, a.path, a.message]
      .join("\0")
      .localeCompare([b.code, b.path, b.message].join("\0")),
  );
const isNonEmptyString = (value) =>
  typeof value === "string" && value.length > 0;
const isStringArray = (value) =>
  Array.isArray(value) && value.every((item) => typeof item === "string");
const isUniqueStringArray = (value) =>
  isStringArray(value) && new Set(value).size === value.length;
const hasExactKeys = (value, requiredKeys, allowedKeys = requiredKeys) =>
  isPlainObject(value) &&
  requiredKeys.every((key) => Object.hasOwn(value, key)) &&
  Object.keys(value).every((key) => allowedKeys.includes(key));
const hasStringArrayFields = (value, fields) =>
  isPlainObject(value) &&
  fields.every((field) => isUniqueStringArray(value[field]));

function isSafeRepositoryPath(value) {
  return (
    isNonEmptyString(value) &&
    !value.startsWith("/") &&
    !/^[A-Za-z]:[\\/]/u.test(value) &&
    !value.includes("\\") &&
    !value
      .split("/")
      .some(
        (segment) =>
          segment === ".." || segment === "." || segment.length === 0,
      )
  );
}

const matchesPropertyType = (value, type) => {
  switch (type) {
    case "string":
      return typeof value === "string";
    case "boolean":
      return typeof value === "boolean";
    case "number":
      return typeof value === "number" && Number.isFinite(value);
    case "integer":
      return Number.isInteger(value);
    case "object":
      return isPlainObject(value);
    default:
      return false;
  }
};

const isValidPropertyRule = (rule) => {
  if (!isPlainObject(rule)) {
    return false;
  }
  if (!Object.hasOwn(rule, "type") || !PROPERTY_RULE_TYPES.has(rule.type)) {
    return false;
  }
  const allowed =
    rule.type === "array"
      ? ["type", "items", "minItems", "uniqueItems", "nullable"]
      : rule.type === "string"
        ? ["type", "const", "enum", "format", "pattern", "nullable"]
        : ["type", "const", "enum", "nullable"];
  if (Object.keys(rule).some((key) => !allowed.includes(key))) {
    return false;
  }
  if (Object.hasOwn(rule, "nullable") && rule.nullable !== true) {
    return false;
  }
  if (
    Object.hasOwn(rule, "const") &&
    !matchesPropertyType(rule.const, rule.type)
  ) {
    return false;
  }
  if (
    Object.hasOwn(rule, "enum") &&
    (!Array.isArray(rule.enum) ||
      rule.enum.length === 0 ||
      rule.enum.some((value) => !matchesPropertyType(value, rule.type)) ||
      new Set(rule.enum.map(JSON.stringify)).size !== rule.enum.length)
  ) {
    return false;
  }
  if (
    Object.hasOwn(rule, "format") &&
    (rule.type !== "string" || rule.format !== "date")
  ) {
    return false;
  }
  if (Object.hasOwn(rule, "pattern")) {
    if (typeof rule.pattern !== "string") return false;
    try {
      new RegExp(rule.pattern, "u");
    } catch {
      return false;
    }
  }
  if (rule.type === "array") {
    return (
      (!Object.hasOwn(rule, "minItems") ||
        (Number.isInteger(rule.minItems) && rule.minItems >= 1)) &&
      (!Object.hasOwn(rule, "uniqueItems") || rule.uniqueItems === true) &&
      isPlainObject(rule.items) &&
      hasExactKeys(rule.items, ["type"]) &&
      PROPERTY_RULE_TYPES.has(rule.items.type) &&
      rule.items.type !== "array"
    );
  }
  return !Object.hasOwn(rule, "items");
};

const isValidClassificationProfileContract = (profile) => {
  if (!Object.hasOwn(profile, "inventory_frontmatter")) {
    return true;
  }
  return (
    profile.inventory_frontmatter === OPAQUE_FRONTMATTER_MODE &&
    profile.id === OPAQUE_FRONTMATTER_PROFILE_ID &&
    profile.priority === OPAQUE_FRONTMATTER_PRIORITY &&
    profile.layer === "runtime" &&
    profile.format === "markdown" &&
    profile.lifecycle === "example" &&
    profile.authority_role === "evidence" &&
    JSON.stringify(profile.match.path_regexes) ===
      JSON.stringify(OPAQUE_FRONTMATTER_PATH_REGEXES) &&
    profile.match.frontmatter_types.length === 0 &&
    profile.match.readme_profiles.length === 0
  );
};

export function authorizesOpaqueFrontmatter(profile) {
  return (
    isPlainObject(profile) &&
    Object.hasOwn(profile, "inventory_frontmatter") &&
    isValidClassificationProfileContract(profile)
  );
}

// `structured-prefix-opaque-tail` is unreachable. It authorized one document
// class, byte-preserved archive sources, and required a specific validator to
// own the opaque bytes. That validator is retired, and nothing else can own
// them: the registry declares the mode on no profile and no `.source.md`
// body is tracked. The predicate stays because its callers are the profile
// engine, but it now refuses every profile rather than naming a script that no
// longer exists. Restoring the mode means restoring an owner for the bytes,
// which is a decision, not an edit here.
export function authorizesStructuredPrefixOpaqueTail(profile) {
  void profile;
  return false;
}

const isValidLifecycleModel = (value) => {
  if (
    !hasExactKeys(value, LIFECYCLE_MODEL_KEYS) ||
    !isUniqueStringArray(value.statuses) ||
    !Array.isArray(value.transitions)
  ) {
    return false;
  }
  const statuses = new Set(value.statuses);
  const transitionKeys = new Set();
  for (const transition of value.transitions) {
    if (
      !hasExactKeys(transition, ["from", "to"]) ||
      !statuses.has(transition.from) ||
      !statuses.has(transition.to)
    ) {
      return false;
    }
    const key = `${transition.from}\0${transition.to}`;
    if (transitionKeys.has(key) || transition.from === transition.to) {
      return false;
    }
    transitionKeys.add(key);
  }
  return true;
};

const isValidProducerBindings = (value) => {
  if (!Array.isArray(value) || value.length === 0) return false;
  const paths = new Set();
  for (const binding of value) {
    if (
      !hasExactKeys(binding, PRODUCER_BINDING_KEYS) ||
      !isSafeRepositoryPath(binding.path) ||
      !isUniqueStringArray(binding.operations) ||
      binding.operations.length === 0 ||
      binding.operations.some(
        (operation) => !PRODUCER_BINDING_OPERATIONS.has(operation),
      ) ||
      paths.has(binding.path)
    ) {
      return false;
    }
    paths.add(binding.path);
  }
  return true;
};

const isValidBodyPolicy = (value) => {
  return (
    hasExactKeys(value, BODY_POLICY_KEYS) &&
    value.normalization === "preserve-authored-body" &&
    value.generation === "producer-owned-body-template"
  );
};

const isValidSemanticProfileContract = (profile) => {
  if (
    Object.hasOwn(profile, "validation_mode") &&
    !["structured-markdown", "structured-prefix-opaque-tail"].includes(
      profile.validation_mode,
    )
  ) {
    return false;
  }
  if (
    profile.validation_mode === "structured-prefix-opaque-tail" &&
    !authorizesStructuredPrefixOpaqueTail(profile)
  ) {
    return false;
  }
  if (
    profile.validation_mode !== "structured-prefix-opaque-tail" &&
    Object.hasOwn(profile, "opaque_tail")
  ) {
    return false;
  }
  if (
    profile.template !== null &&
    (typeof profile.template !== "string" || profile.template.length === 0)
  ) {
    return false;
  }
  // template_anchors lists the bound template's H1-H3 heading lines in order.
  if (
    Object.hasOwn(profile, "template_anchors") &&
    (typeof profile.template !== "string" ||
      !Array.isArray(profile.template_anchors) ||
      profile.template_anchors.length === 0 ||
      !profile.template_anchors.every(
        (line) => typeof line === "string" && /^#{1,3} \S/u.test(line),
      ))
  ) {
    return false;
  }
  const requiresContentOwnership = CONTENT_PROFILE_OWNERSHIP_IDS.has(
    profile.id,
  );
  if (
    requiresContentOwnership !==
      (Object.hasOwn(profile, "producer_bindings") &&
        Object.hasOwn(profile, "body_policy")) ||
    (Object.hasOwn(profile, "producer_bindings") &&
      !isValidProducerBindings(profile.producer_bindings)) ||
    (Object.hasOwn(profile, "body_policy") &&
      !isValidBodyPolicy(profile.body_policy))
  ) {
    return false;
  }
  if (
    !hasExactKeys(profile.frontmatter, FRONTMATTER_V2_KEYS) ||
    !hasStringArrayFields(profile.frontmatter, FRONTMATTER_KEYS) ||
    !isPlainObject(profile.frontmatter.properties)
  ) {
    return false;
  }
  const requiredAndOptional = [
    ...profile.frontmatter.required,
    ...profile.frontmatter.optional,
  ];
  if (
    new Set(requiredAndOptional).size !== requiredAndOptional.length ||
    profile.frontmatter.order.length !== requiredAndOptional.length ||
    !requiredAndOptional.every((key) =>
      profile.frontmatter.order.includes(key),
    ) ||
    !requiredAndOptional.every((key) =>
      Object.hasOwn(profile.frontmatter.properties, key),
    ) ||
    Object.keys(profile.frontmatter.properties).some(
      (key) => !STANDARD_FRONTMATTER_KEY.test(key),
    ) ||
    Object.keys(profile.frontmatter.properties).some(
      (key) => !requiredAndOptional.includes(key),
    ) ||
    Object.values(profile.frontmatter.properties).some(
      (rule) => !isValidPropertyRule(rule),
    )
  ) {
    return false;
  }
  if (
    !hasExactKeys(profile.sections, SECTION_V2_KEYS, SECTION_V2_ALLOWED_KEYS) ||
    !hasStringArrayFields(profile.sections, [...SECTION_KEYS, "order"]) ||
    !isPlainObject(profile.sections.aliases) ||
    !isPlainObject(profile.sections.cardinality) ||
    (Object.hasOwn(profile.sections, "h1") &&
      !SECTION_H1_MODES.has(profile.sections.h1)) ||
    (Object.hasOwn(profile.sections, "h2") &&
      profile.sections.h2 !== "unbounded")
  ) {
    return false;
  }
  const declaredSections = [
    ...profile.sections.required,
    ...profile.sections.optional,
    ...profile.sections.forbidden,
  ];
  if (
    new Set(declaredSections).size !== declaredSections.length ||
    profile.sections.order.length !==
      profile.sections.required.length + profile.sections.optional.length ||
    !profile.sections.order.every(
      (heading) =>
        profile.sections.required.includes(heading) ||
        profile.sections.optional.includes(heading),
    ) ||
    Object.entries(profile.sections.aliases).some(
      ([heading, aliases]) =>
        !declaredSections.includes(heading) || !isUniqueStringArray(aliases),
    ) ||
    Object.entries(profile.sections.cardinality).some(
      ([heading, maximum]) =>
        !declaredSections.includes(heading) ||
        !Number.isInteger(maximum) ||
        maximum < 1,
    )
  ) {
    return false;
  }
  return isValidLifecycleModel(profile.lifecycle_model);
};

const isAnchoredCompilableRegex = (pattern) => {
  if (
    typeof pattern !== "string" ||
    !pattern.startsWith("^") ||
    !pattern.endsWith("$")
  ) {
    return false;
  }
  let terminalBackslashes = 0;
  for (
    let index = pattern.length - 2;
    index >= 0 && pattern[index] === "\\";
    index -= 1
  ) {
    terminalBackslashes += 1;
  }
  if (terminalBackslashes % 2 === 1) {
    return false;
  }
  try {
    new RegExp(pattern);
    return true;
  } catch {
    return false;
  }
};

const isValidProfileDefinition = (
  profile,
  schemaVersion,
  trackedPaths = null,
) => {
  const semanticV2 =
    schemaVersion === "2.0.0" && profile?.enforcement === "semantic-enforced";
  const classificationV2 =
    schemaVersion === "2.0.0" && profile?.enforcement === "classification-only";
  const requiredKeys = semanticV2
    ? PROFILE_V2_SEMANTIC_REQUIRED_KEYS
    : schemaVersion === "2.0.0"
      ? PROFILE_V2_REQUIRED_KEYS
      : PROFILE_REQUIRED_KEYS;
  const allowedKeys = classificationV2
    ? [...requiredKeys, "inventory_frontmatter"]
    : semanticV2
      ? PROFILE_V2_SEMANTIC_ALLOWED_KEYS
      : requiredKeys;
  return (
    hasExactKeys(profile, requiredKeys, allowedKeys) &&
    (!Object.hasOwn(profile, "navigation") ||
      (hasExactKeys(profile.navigation, ["mode", "ignored_names"]) &&
        profile.navigation.mode === "immediate-children" &&
        isUniqueStringArray(profile.navigation.ignored_names) &&
        profile.navigation.ignored_names.every(
          (name) => name === ".gitkeep",
        ))) &&
    (!Object.hasOwn(profile, "language") ||
      (hasExactKeys(profile.language, ["prose"]) &&
        ["ko", "en"].includes(profile.language.prose))) &&
    isNonEmptyString(profile.id) &&
    Number.isInteger(profile.priority) &&
    APPROVED_LAYERS.has(profile.layer) &&
    isNonEmptyString(profile.format) &&
    APPROVED_LIFECYCLES.has(profile.lifecycle) &&
    APPROVED_AUTHORITY_ROLES.has(profile.authority_role) &&
    isNonEmptyString(profile.contract_owner) &&
    (!trackedPaths || trackedPaths.has(profile.contract_owner)) &&
    isNonEmptyString(profile.validator) &&
    (!trackedPaths || trackedPaths.has(profile.validator)) &&
    hasExactKeys(profile.match, MATCH_KEYS, MATCH_ALLOWED_KEYS) &&
    isUniqueStringArray(profile.match.path_regexes) &&
    profile.match.path_regexes.every(isAnchoredCompilableRegex) &&
    isUniqueStringArray(profile.match.frontmatter_types) &&
    isUniqueStringArray(profile.match.readme_profiles) &&
    (!Object.hasOwn(profile.match, "frontmatter_required_keys") ||
      isUniqueStringArray(profile.match.frontmatter_required_keys)) &&
    (!Object.hasOwn(profile.match, "frontmatter_forbidden_keys") ||
      isUniqueStringArray(profile.match.frontmatter_forbidden_keys)) &&
    (semanticV2 ||
      (hasExactKeys(profile.frontmatter, FRONTMATTER_KEYS) &&
        hasStringArrayFields(profile.frontmatter, [
          "required",
          "optional",
          "forbidden",
          "order",
        ]) &&
        hasExactKeys(profile.sections, SECTION_KEYS) &&
        hasStringArrayFields(profile.sections, [
          "required",
          "optional",
          "forbidden",
        ]))) &&
    (schemaVersion !== "2.0.0" ||
      APPROVED_ENFORCEMENT_STATES.has(profile.enforcement)) &&
    (!classificationV2 || isValidClassificationProfileContract(profile)) &&
    (!semanticV2 ||
      !Object.hasOwn(profile, "producer_bindings") ||
      !trackedPaths ||
      profile.producer_bindings.every((binding) =>
        trackedPaths.has(binding.path),
      )) &&
    (!semanticV2 || isValidSemanticProfileContract(profile))
  );
};

export function validateRegistryFamily(
  registry,
  sourcePath,
  trackedPaths = null,
) {
  const findings = [];
  if (!REGISTRY_SCHEMA_VERSIONS.includes(registry?.schema_version)) {
    findings.push(
      finding(
        "DCCP_SCHEMA_VERSION",
        sourcePath,
        `Registry schema_version must be one of: ${REGISTRY_SCHEMA_VERSIONS.join(", ")}.`,
      ),
    );
    return sortFindings(findings);
  }
  if (
    typeof registry?.registry_id !== "string" ||
    registry.registry_id.length === 0
  ) {
    findings.push(
      finding(
        "DCCP_REGISTRY_ID",
        sourcePath,
        "Registry registry_id is required.",
      ),
    );
  }
  if (
    typeof registry?.authority !== "string" ||
    registry.authority.length === 0 ||
    (trackedPaths && !trackedPaths.has(registry.authority))
  ) {
    findings.push(
      finding(
        "DCCP_REGISTRY_AUTHORITY",
        sourcePath,
        "Registry authority is required.",
      ),
    );
  }
  if (!isPlainObject(registry)) {
    findings.push(
      finding(
        "DCCP_PROFILE_DEFINITION",
        sourcePath,
        "Registry must be a closed object.",
      ),
    );
    return sortFindings(findings);
  }
  if (registry.$schema !== REGISTRY_SCHEMA_PATH) {
    findings.push(
      finding(
        "DCCP_PROFILE_DEFINITION",
        sourcePath,
        `Registry $schema must be ${REGISTRY_SCHEMA_PATH}.`,
      ),
    );
  }
  for (const requiredKey of REGISTRY_REQUIRED_KEYS) {
    if (!Object.hasOwn(registry, requiredKey)) {
      findings.push(
        finding(
          requiredKey === "scope_roots"
            ? "DCCP_SCOPE_ROOT"
            : "DCCP_PROFILE_DEFINITION",
          sourcePath,
          `Registry property is required: ${requiredKey}`,
        ),
      );
    }
  }
  for (const key of Object.keys(registry)) {
    if (!REGISTRY_ALLOWED_KEYS.has(key)) {
      findings.push(
        finding(
          "DCCP_PROFILE_DEFINITION",
          sourcePath,
          `Registry property is not allowed: ${key}`,
        ),
      );
    }
  }
  for (const key of REGISTRY_ARRAY_KEYS) {
    if (Object.hasOwn(registry, key) && !isUniqueStringArray(registry[key])) {
      findings.push(
        finding(
          key === "scope_roots" ? "DCCP_SCOPE_ROOT" : "DCCP_PROFILE_DEFINITION",
          sourcePath,
          `Registry ${key} must be an array of unique strings.`,
        ),
      );
    }
  }
  if (!Array.isArray(registry.profiles)) {
    findings.push(
      finding(
        "DCCP_PROFILE_DEFINITION",
        sourcePath,
        "Registry profiles must be an array.",
      ),
    );
  }
  const ids = new Set();
  for (const [index, profile] of (Array.isArray(registry?.profiles)
    ? registry.profiles
    : []
  ).entries()) {
    const profileId = isNonEmptyString(profile?.id)
      ? profile.id
      : `profiles[${index}]`;
    if (isNonEmptyString(profile?.id) && ids.has(profile.id)) {
      findings.push(
        finding(
          "DCCP_PROFILE_DUPLICATE",
          sourcePath,
          `Duplicate profile id: ${profile.id}`,
        ),
      );
    }
    if (isNonEmptyString(profile?.id)) {
      ids.add(profile.id);
    }
    if (
      !isValidProfileDefinition(profile, registry.schema_version, trackedPaths)
    ) {
      findings.push(
        finding(
          "DCCP_PROFILE_DEFINITION",
          sourcePath,
          `Profile definition is invalid: ${profileId}`,
        ),
      );
    }
  }
  return sortFindings(findings);
}

export function validateRegistrySet(registries, trackedPaths = null) {
  const families = Array.isArray(registries) ? registries : [];
  const findings = [];

  for (const [index, registry] of families.entries()) {
    const sourcePath = registry?.registry_id || `registry[${index}]`;
    findings.push(
      ...validateRegistryFamily(registry, sourcePath, trackedPaths),
    );
  }

  const registryIds = new Set();
  for (const [index, registry] of families.entries()) {
    const sourcePath = registry?.registry_id || `registry[${index}]`;
    if (registryIds.has(registry?.registry_id)) {
      findings.push(
        finding(
          "DCCP_REGISTRY_ID",
          sourcePath,
          `Duplicate registry id: ${registry.registry_id}`,
        ),
      );
    }
    registryIds.add(registry?.registry_id);
  }

  const profileOwners = new Set();
  for (const [index, registry] of families.entries()) {
    const sourcePath = registry?.registry_id || `registry[${index}]`;
    const familyProfileIds = new Set();
    for (const profile of Array.isArray(registry?.profiles)
      ? registry.profiles
      : []) {
      if (!isNonEmptyString(profile?.id)) {
        continue;
      }
      if (!familyProfileIds.has(profile.id) && profileOwners.has(profile.id)) {
        findings.push(
          finding(
            "DCCP_PROFILE_DUPLICATE",
            sourcePath,
            `Duplicate profile id: ${profile.id}`,
          ),
        );
      }
      familyProfileIds.add(profile.id);
    }
    for (const profileId of familyProfileIds) {
      profileOwners.add(profileId);
    }
  }

  return sortFindings(findings);
}

export function compileProfileMatchers(registries) {
  const scopeRoots = new Set();
  const formatIds = new Set();
  const profiles = [];

  for (const registry of Array.isArray(registries) ? registries : []) {
    const registryId = registry.registry_id ?? "stage99-document-registry";
    for (const scopeRoot of Array.isArray(registry?.scope_roots)
      ? registry.scope_roots
      : []) {
      scopeRoots.add(scopeRoot);
    }
    for (const formatId of Array.isArray(registry?.format_ids)
      ? registry.format_ids
      : []) {
      formatIds.add(formatId);
    }
    for (const profile of Array.isArray(registry?.profiles)
      ? registry.profiles
      : []) {
      if (
        !Object.hasOwn(registry, "format_ids") &&
        typeof profile.format === "string"
      ) {
        formatIds.add(profile.format);
      }
      profiles.push({
        registry_id: registryId,
        profile,
        path_regexes: profile.match.path_regexes.map(
          (pattern) => new RegExp(pattern),
        ),
      });
    }
  }

  profiles.sort(
    (a, b) =>
      b.profile.priority - a.profile.priority ||
      a.profile.id.localeCompare(b.profile.id) ||
      a.registry_id.localeCompare(b.registry_id),
  );

  return { formatIds, profiles, scopeRoots };
}

export function resolveDocumentProfile(file, compiledMatchers) {
  const path = file?.path ?? "";

  if (!pathWithinScopeRoots(path, compiledMatchers.scopeRoots)) {
    return {
      profile: null,
      findings: [
        finding(
          "DCCP_SCOPE_ROOT",
          path,
          "Tracked path is outside every registered scope root.",
        ),
      ],
    };
  }

  if (!compiledMatchers.formatIds.has(file?.format)) {
    return {
      profile: null,
      findings: [
        finding(
          "DCCP_FORMAT_UNCLASSIFIED",
          path,
          `Tracked file format is not registered: ${file?.format}`,
        ),
      ],
    };
  }

  const suppliedFrontmatterKeys = new Set(file?.frontmatter_keys ?? []);
  const matchDomainAndRequiredKeys = ({
    profile,
    path_regexes: pathRegexes,
  }) => {
    const pathMatches =
      pathRegexes.length === 0 || pathRegexes.some((regex) => regex.test(path));
    const formatMatches = !profile.format || profile.format === file?.format;
    const frontmatterMatches =
      profile.match.frontmatter_types.length === 0 ||
      profile.match.frontmatter_types.includes(file?.frontmatter_type);
    const readmeMatches =
      profile.match.readme_profiles.length === 0 ||
      profile.match.readme_profiles.includes(file?.readme_profile);
    const requiredFrontmatterKeys =
      profile.match.frontmatter_required_keys ?? [];
    return (
      pathMatches &&
      formatMatches &&
      frontmatterMatches &&
      readmeMatches &&
      requiredFrontmatterKeys.every((key) => suppliedFrontmatterKeys.has(key))
    );
  };
  const forbiddenKeyConflicts = compiledMatchers.profiles.filter(
    (candidate) =>
      matchDomainAndRequiredKeys(candidate) &&
      (candidate.profile.match.frontmatter_forbidden_keys ?? []).some((key) =>
        suppliedFrontmatterKeys.has(key),
      ),
  );
  if (forbiddenKeyConflicts.length > 0) {
    return {
      profile: null,
      findings: [
        finding(
          "DCCP_PROFILE_MATCH",
          path,
          "Tracked file contains a profile-forbidden matching key.",
        ),
      ],
    };
  }

  const matches = compiledMatchers.profiles.filter((candidate) =>
    matchDomainAndRequiredKeys(candidate),
  );

  if (matches.length === 0) {
    return {
      profile: null,
      findings: [
        finding(
          "DCCP_PROFILE_MATCH",
          path,
          "Tracked file has no matching document profile.",
        ),
      ],
    };
  }

  const highestPriority = matches[0].profile.priority;
  const highestPriorityMatches = matches.filter(
    ({ profile }) => profile.priority === highestPriority,
  );
  if (highestPriorityMatches.length !== 1) {
    return {
      profile: null,
      findings: [
        finding(
          "DCCP_PROFILE_AMBIGUOUS",
          path,
          `Tracked file matches multiple priority ${highestPriority} profiles: ${highestPriorityMatches.map(({ profile }) => profile.id).join(", ")}`,
        ),
      ],
    };
  }

  return { profile: highestPriorityMatches[0].profile, findings: [] };
}
