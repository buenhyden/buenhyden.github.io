/**
 * The Stage 99 contract family: what a Registry profile must declare.
 *
 * `document-contract-model.mjs` owns the governed contract vocabulary and how a
 * document resolves to a profile. This module owns a different question — is a
 * Stage 99 profile's own declaration coherent — and it is the only rule family
 * here. Frontmatter rule language, lifecycle model, anchored regexes and
 * identity derivation are the four rules it applies; nothing outside Stage 99
 * belongs in this file.
 *
 * The split is the module size limit taken as an ownership question rather
 * than a line count: the model was 1,095 lines because it held two families.
 */
import { finding, isPlainObject } from "./document-contract-primitives.mjs";
import { sectionTreeRegistryFindings } from "./section-tree.mjs";

const STAGE99_TRANSITION_ONLY_KEYS = Object.freeze([
  "source_profile_id",
  "source_match",
  "validator",
  "contract_owner",
  "layer",
  "authority_role",
  "lifecycle_model",
  "source_template",
  "inventory_frontmatter",
]);

function stage99ScalarMatches(type, value) {
  if (type === "integer") return Number.isInteger(value);
  if (type === "number")
    return typeof value === "number" && Number.isFinite(value);
  if (type === "object") return isPlainObject(value);
  return typeof value === type;
}

/**
 * Validate semantic constraints that JSON Schema cannot express for the Stage
 * 99 frontmatter rule language. Profile membership and lifecycle choices belong
 * to the Registry; this layer checks the integrity of those declarations.
 */
export function validateStage99FrontmatterContract(
  contract,
  path = "frontmatter",
) {
  const findings = [];
  if (!isPlainObject(contract)) {
    return [
      finding(
        "STAGE99_FRONTMATTER",
        path,
        "Frontmatter contract must be an object.",
      ),
    ];
  }
  const lists = ["required", "optional", "forbidden", "order"];
  if (
    lists.some((key) => !Array.isArray(contract[key])) ||
    !isPlainObject(contract.properties)
  ) {
    return [
      finding(
        "STAGE99_FRONTMATTER",
        path,
        "Frontmatter contract is incomplete.",
      ),
    ];
  }
  const declared = [
    ...contract.required,
    ...contract.optional,
    ...contract.forbidden,
  ];
  if (new Set(declared).size !== declared.length) {
    findings.push(
      finding(
        "STAGE99_FRONTMATTER_OVERLAP",
        path,
        "Frontmatter field sets must be disjoint.",
      ),
    );
  }
  const ordered = [...contract.required, ...contract.optional];
  if (
    contract.order.length !== ordered.length ||
    !ordered.every((key) => contract.order.includes(key))
  ) {
    findings.push(
      finding(
        "STAGE99_FRONTMATTER_ORDER",
        path,
        "Order must contain every required and optional field exactly once.",
      ),
    );
  }
  for (const [key, rule] of Object.entries(contract.properties)) {
    if (!declared.includes(key)) {
      findings.push(
        finding(
          "STAGE99_FRONTMATTER_PROPERTY",
          `${path}.properties.${key}`,
          "Property is absent from the declared field sets.",
        ),
      );
      continue;
    }
    if (!isPlainObject(rule) || typeof rule.type !== "string") continue;
    if (
      Object.hasOwn(rule, "const") &&
      !stage99ScalarMatches(rule.type, rule.const)
    ) {
      findings.push(
        finding(
          "STAGE99_FRONTMATTER_CONST",
          `${path}.properties.${key}`,
          "Const value does not match its declared type.",
        ),
      );
    }
    if (
      Array.isArray(rule.enum) &&
      rule.enum.some((value) => !stage99ScalarMatches(rule.type, value))
    ) {
      findings.push(
        finding(
          "STAGE99_FRONTMATTER_ENUM",
          `${path}.properties.${key}`,
          "Enum value does not match its declared type.",
        ),
      );
    }
  }
  return findings;
}

function validateStage99Lifecycle(profile, profilePath) {
  const findings = [];
  const allowed = profile.lifecycle?.allowed ?? [];
  const transitions = profile.lifecycle?.transitions ?? [];
  // A profile declares where a document may start. Entry is stated,
  // never read off the edges, because a profile can admit both a circulated
  // draft and a document that is authored complete, and inference yields one.
  const entry = profile.lifecycle?.entry;
  if (!Array.isArray(entry)) {
    findings.push(
      finding(
        "STAGE99_LIFECYCLE_ENTRY",
        profilePath,
        "Lifecycle must declare its entry states.",
      ),
    );
  } else {
    if (entry.some((status) => !allowed.includes(status))) {
      findings.push(
        finding(
          "STAGE99_LIFECYCLE_ENTRY",
          profilePath,
          "Every entry state must be an allowed state.",
        ),
      );
    }
    if (new Set(entry).size !== entry.length) {
      findings.push(
        finding(
          "STAGE99_LIFECYCLE_ENTRY",
          profilePath,
          "Duplicate entry states are forbidden.",
        ),
      );
    }
    if ((entry.length === 0) !== (allowed.length === 0)) {
      findings.push(
        finding(
          "STAGE99_LIFECYCLE_ENTRY",
          profilePath,
          "A profile declares entry states exactly when it declares allowed states.",
        ),
      );
    }
  }
  const edgeKeys = transitions.map(({ from, to }) => `${from}\0${to}`);
  for (const { from, to } of transitions) {
    if (!allowed.includes(from) || !allowed.includes(to)) {
      findings.push(
        finding(
          "STAGE99_LIFECYCLE_ENDPOINT",
          profilePath,
          "Every transition endpoint must be allowed.",
        ),
      );
    }
    if (from === to) {
      findings.push(
        finding(
          "STAGE99_LIFECYCLE_SELF_EDGE",
          profilePath,
          "Lifecycle self-edges are forbidden.",
        ),
      );
    }
  }
  if (new Set(edgeKeys).size !== edgeKeys.length) {
    findings.push(
      finding(
        "STAGE99_LIFECYCLE_DUPLICATE",
        profilePath,
        "Duplicate lifecycle edges are forbidden.",
      ),
    );
  }
  return findings;
}

function validateStage99Regexes(profile, profilePath) {
  const findings = [];
  const patterns = [
    ...(profile.match?.path_regexes ?? []).map((pattern, index) => [
      `${profilePath}.match.path_regexes[${index}]`,
      pattern,
    ]),
    ...(profile.source_match?.path_regexes ?? []).map((pattern, index) => [
      `${profilePath}.source_match.path_regexes[${index}]`,
      pattern,
    ]),
    [
      `${profilePath}.identity.artifact_pattern`,
      profile.identity?.artifact_pattern,
    ],
    ...(profile.identity?.member_patterns ?? []).map((pattern, index) => [
      `${profilePath}.identity.member_patterns[${index}]`,
      pattern,
    ]),
    [
      `${profilePath}.identity.derivation.package.path_regex`,
      profile.identity?.derivation?.package?.path_regex,
    ],
    [
      `${profilePath}.identity.derivation.member.path_regex`,
      profile.identity?.derivation?.member?.path_regex,
    ],
  ];
  for (const [path, pattern] of patterns) {
    if (typeof pattern !== "string") continue;
    try {
      new RegExp(pattern, "u");
    } catch {
      findings.push(
        finding(
          "STAGE99_REGEX",
          path,
          "Registry regex must compile in Unicode mode.",
        ),
      );
    }
  }
  return findings;
}

function validateStage99IdentityDerivation(profile, profilePath) {
  if (!profile.id.startsWith("reference/")) return [];
  const findings = [];
  const derivation = profile.identity?.derivation;
  const reject = (path, message) =>
    findings.push(finding("STAGE99_IDENTITY_DERIVATION", path, message));
  if (derivation?.kind !== "path-template") {
    reject(
      `${profilePath}.identity.derivation`,
      "Canonical reference profiles require path-template identity derivation.",
    );
    return findings;
  }
  const packageRule = derivation.package;
  const memberRule = derivation.member;
  if (
    !packageRule?.path_regex?.includes("(?<package>") ||
    !packageRule?.artifact_template?.includes("{package}") ||
    packageRule?.artifact_template?.includes("{member}")
  ) {
    reject(
      `${profilePath}.identity.derivation.package`,
      "Package derivation must bind only the package ordinal.",
    );
  }
  if (
    !memberRule?.path_regex?.includes("(?<package>") ||
    !memberRule?.path_regex?.includes("(?<member>") ||
    !memberRule?.artifact_template?.includes("{package}") ||
    !memberRule?.artifact_template?.includes("{member}") ||
    !memberRule?.bundle_template?.includes("{package}") ||
    memberRule?.bundle_template?.includes("{member}")
  ) {
    reject(
      `${profilePath}.identity.derivation.member`,
      "Member derivation must bind package and member ordinals with a package-only bundle ID.",
    );
  }
  return findings;
}

/** Validate the canonical-only Stage 99 contract. */
export function validateStage99Registry({ registry } = {}) {
  const findings = [];
  if (!isPlainObject(registry) || !Array.isArray(registry.profiles)) {
    return [
      finding(
        "STAGE99_REGISTRY",
        "registry",
        "Registry must contain a profiles array.",
      ),
    ];
  }
  const ids = registry.profiles.map(({ id }) => id);
  if (new Set(ids).size !== ids.length) {
    findings.push(
      finding(
        "STAGE99_PROFILE_ID",
        "registry.profiles",
        "Profile IDs must be unique.",
      ),
    );
  }
  if (Object.hasOwn(registry, "retained_source_semantics")) {
    findings.push(
      finding(
        "STAGE99_RETAINED_FORBIDDEN",
        "registry.retained_source_semantics",
        "Historical retained semantics cannot authorize current documents.",
      ),
    );
  }
  for (const [index, profile] of registry.profiles.entries()) {
    const profilePath = `registry.profiles[${index}]`;
    findings.push(
      ...sectionTreeRegistryFindings(profile, `${profilePath}.sections`),
    );
    // A status that ends a document's life (no outgoing transition, not an
    // entry state) needs a disposition, so its retirement path is never implied.
    const lifecycle = profile.lifecycle ?? {};
    for (const status of lifecycle.allowed ?? []) {
      const terminal =
        !(lifecycle.transitions ?? []).some(({ from }) => from === status) &&
        !(lifecycle.entry ?? []).includes(status);
      if (
        terminal &&
        !Object.hasOwn(profile.retention?.dispositions ?? {}, status)
      )
        findings.push(
          finding(
            "STAGE99_RETENTION_DISPOSITION",
            `${profilePath}.retention.dispositions`,
            `${profile.id}: terminal status ${status} has no disposition.`,
          ),
        );
    }
    // The Release document role was removed from the common role set; release
    // facts live with Git tags, Release Please, the changelog and Task evidence.
    if (
      /(?:^|[/:])release(?=$|[ /:_-])/iu.test(profile.id) ||
      /\/release[^/]*\.template\./iu.test(profile.template ?? "") ||
      /(?:^|[^a-z0-9])release(?![a-z0-9])/iu.test(
        profile.definition?.role ?? "",
      )
    )
      findings.push(
        finding(
          "STAGE99_RELEASE_ROLE",
          profilePath,
          "A Release document profile cannot be registered.",
        ),
      );
    if (profile.template === null) {
      findings.push(
        finding(
          "STAGE99_TEMPLATE_REQUIRED",
          profilePath,
          "Current profiles require their canonical template.",
        ),
      );
    }
    for (const [key, rule] of Object.entries(
      profile.frontmatter?.section_owned ?? {},
    )) {
      const contract = profile.frontmatter;
      if (
        !contract.optional.includes(key) ||
        !Object.hasOwn(contract.properties, key) ||
        typeof registry.package_contract?.[rule?.table]?.heading !== "string" ||
        !Array.isArray(registry.package_contract[rule.table].columns)
      ) {
        findings.push(
          finding(
            "STAGE99_SECTION_OWNED",
            `${profilePath}.frontmatter.section_owned`,
            "A section-owned key must be optional and declared, owned by a package_contract table",
          ),
        );
      }
    }
    for (const [status, keys] of Object.entries(
      profile.frontmatter?.required_by_status ?? {},
    )) {
      const contract = profile.frontmatter;
      if (
        !profile.lifecycle.allowed.includes(status) ||
        keys.some(
          (key) =>
            ![...contract.required, ...contract.optional].includes(key) ||
            contract.forbidden.includes(key) ||
            !Object.hasOwn(contract.properties, key),
        )
      ) {
        findings.push(
          finding(
            "STAGE99_CONDITIONAL_REQUIRED",
            `${profilePath}.frontmatter.required_by_status`,
            "Status conditional requirements must reference allowed states and declared, permitted keys.",
          ),
        );
      }
    }
    for (const values of Object.values(profile.lifecycle?.semantics ?? {})) {
      if (values.some((value) => !profile.lifecycle.allowed.includes(value))) {
        findings.push(
          finding(
            "STAGE99_LIFECYCLE_SEMANTICS",
            profilePath,
            "Lifecycle semantic sets must refer to allowed states.",
          ),
        );
      }
    }
    findings.push(
      ...validateStage99FrontmatterContract(
        profile.frontmatter,
        `${profilePath}.frontmatter`,
      ),
    );
    findings.push(...validateStage99Lifecycle(profile, profilePath));
    findings.push(...validateStage99Regexes(profile, profilePath));
    findings.push(...validateStage99IdentityDerivation(profile, profilePath));
    for (const key of ["transition", ...STAGE99_TRANSITION_ONLY_KEYS]) {
      if (Object.hasOwn(profile, key)) {
        findings.push(
          finding(
            "STAGE99_COMPATIBILITY_LEAK",
            `${profilePath}.${key}`,
            "Transition compatibility field is forbidden on canonical profiles.",
          ),
        );
      }
    }
    if (
      Object.hasOwn(profile.match, "frontmatter_required_keys") ||
      Object.hasOwn(profile.match, "frontmatter_forbidden_keys")
    ) {
      findings.push(
        finding(
          "STAGE99_MATCHER_COMPATIBILITY_LEAK",
          profilePath,
          "Legacy matcher compatibility keys are forbidden on canonical profiles.",
        ),
      );
    }
  }
  return findings;
}
