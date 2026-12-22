// TemplateDefinition projection: one record per Registry profile.
//
// The Registry authors each profile's `definition` block, its frontmatter,
// sections, lifecycle and language. This module derives the exported record.
import { isSemanticVersion } from "./revision-freshness.mjs";
import { commonDocumentContract } from "./common-document-contract.mjs";

const SECTION_VALIDATION = [
  "DCP_SECTION_REQUIRED",
  "DCP_SECTION_EMPTY",
  "DCP_SECTION_ORDER",
];

function slug(text) {
  return text
    .toLowerCase()
    .replace(/&/gu, "and")
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-|-$/gu, "");
}

function flatHeadings(profile) {
  const sections = profile.sections ?? {};
  const titles = sections.order ?? [
    ...(sections.required ?? []),
    ...(sections.optional ?? []),
  ];
  return titles.map((title, index) => {
    const required = (sections.required ?? []).includes(title);
    return {
      section_id: `${slug(profile.id)}-${slug(title)}`,
      level: 2,
      parent_id: null,
      title,
      order: index + 1,
      requiredness: required ? "required" : "optional",
      condition: required ? "always" : "when the author has content for it",
      content: `The ${title} section of the current ${profile.id} form.`,
      required_content: [
        required
          ? "Substantive content; an empty required section fails DCP_SECTION_EMPTY."
          : "Substantive content when present.",
      ],
      prohibited_content: [
        "A heading inside a code fence or comment does not count as this section.",
      ],
      empty_policy: required
        ? "explain_none_or_not_applicable"
        : "omit_when_condition_false",
      validation_ids: SECTION_VALIDATION,
      children: [],
    };
  });
}

function metadataRecords(profile, keys) {
  const frontmatter = profile.frontmatter ?? {};
  const rows = [];
  for (const [requiredness, list, condition] of [
    ["required", frontmatter.required, "always"],
    ["optional", frontmatter.optional, "when it applies"],
    ["forbidden", frontmatter.forbidden, "never"],
  ]) {
    for (const name of list ?? []) {
      const key = keys[name];
      if (!key)
        throw new Error(
          `${profile.id}: metadata key ${name} has no metadata_keys entry`,
        );
      rows.push({
        name,
        meaning: key.meaning,
        data_type:
          frontmatter.properties?.[name]?.type ??
          (requiredness === "forbidden" ? "none" : "string"),
        requiredness,
        condition,
        writer: key.writer,
        consumers: key.consumers,
      });
    }
  }
  if (profile.common_document) {
    const binding = profile.common_document;
    for (const row of rows) {
      if (row.name === "type")
        row.meaning = `Stored profile identity; common kind is ${binding.kind}.`;
      if (row.name === "layer")
        row.meaning = "Documentation stage; never the common subject layer.";
      if (row.name === "status")
        row.meaning =
          binding.lifecycle_source === "status"
            ? "Stored lifecycle value mapped explicitly by common_document.lifecycle_map; null mappings are rejected."
            : "Role execution or workflow state; not document lifecycle or user acceptance.";
    }
    for (const name of commonDocumentContract.required_metadata_meanings) {
      const stored =
        name === "kind" &&
        binding.output === "document" &&
        rows.some((row) => row.name === "type")
          ? "type"
          : name === "lifecycle" &&
              binding.lifecycle_source === "status" &&
              binding.output === "document"
            ? "status"
            : name;
      if (rows.some((row) => row.name === stored)) continue;
      rows.push({
        name: stored,
        meaning: commonDocumentContract.metadata[name].rule,
        data_type: commonDocumentContract.metadata[name].type,
        requiredness: "required",
        condition:
          binding.output === "native"
            ? "Common template definition only; never inserted into native output."
            : "Common-envelope documents only; legacy authored documents retain their profile view.",
        writer: "Document author",
        consumers: ["scripts/lib/docs/common-document-contract.mjs"],
      });
    }
  }
  return rows;
}

function lifecycleText(profile) {
  if (profile.common_document) {
    const binding = profile.common_document;
    return `Document lifecycle is draft, active or deprecated, read from ${binding.lifecycle_source} through the explicit common_document.lifecycle_map. Null mappings are rejected. Active requires adoption evidence. Execution, verification and acceptance states remain separate; native output keeps its original syntax.`;
  }
  const lifecycle = profile.lifecycle ?? {};
  const allowed = lifecycle.allowed ?? [];
  if (allowed.length === 0)
    return "No lifecycle status; the file has no status key.";
  return `Statuses ${allowed.join(", ")}; a document starts in ${(lifecycle.entry ?? []).join(" or ")} and moves only along the Registry transitions.`;
}

function languageText(profile) {
  const prose = profile.language?.prose;
  if (!prose) return "No prose language rule; the format's own syntax applies.";
  return `Prose in ${prose === "en" ? "English" : "Korean"}; code, identifiers, quotations and native keys stay as written.`;
}

function derivedValidation(profile) {
  const semantic = profile.enforcement === "semantic-enforced";
  return {
    positive: [
      `Every current ${profile.id} document passes validate-document-profiles --check.`,
    ],
    negative: semantic
      ? [
          "A missing required frontmatter key or section is rejected.",
          "A forbidden or undeclared frontmatter key is rejected.",
        ]
      : ["A file outside the path rules is not classified as this profile."],
    regression: [
      "audit-metadata-revision reports a version regression or an invalid revision step.",
    ],
  };
}

// The Registry binds each package table once; a role's definition projects those it carries.
const PROFILE_TABLES = {
  "sdlc/spec": ["acceptance", "spec_checks"],
  "sdlc/plan": ["plan", "plan_checks", "promotion_plan"],
  "sdlc/task": [
    "evidence",
    "criterion_acceptance",
    "execution_items",
    "cancellation",
    "promotion",
  ],
};
const REQUIRED_TABLES = new Set([
  "acceptance",
  "spec_checks",
  "plan",
  "plan_checks",
  "promotion_plan",
  "evidence",
]);

function derivedTables(profile, registry) {
  return (PROFILE_TABLES[profile.id] ?? [])
    .map((name) => [name, registry.package_contract?.[name]])
    .filter(([, binding]) => binding?.heading && Array.isArray(binding.columns))
    .map(([name, binding]) => ({
      name,
      section: binding.heading.split("/").join(" > "),
      columns: binding.columns.map((key) => ({
        key,
        meaning: `${key} cell of the ${name} table`,
        data_type: "text",
        required: true,
      })),
      minimum_rows: REQUIRED_TABLES.has(name) ? 1 : 0,
      row_identity: binding.columns[0],
    }));
}

function derivedMigration(profile) {
  if (profile.common_document) {
    return {
      meaning_map:
        "P04 wraps template definitions in the common document envelope. The original role H2/H3 payload becomes H4/H5 under 내용 계약 > 본문과 규칙; Registry sections and package table bindings retain their semantic identities. Existing authored documents are migrated separately in P05, not implicitly by this projection.",
      retained_history:
        "Issued IDs, existing decisions and earlier adoption evidence remain unchanged. Native payload syntax is preserved. The prior 0160 role-section adoption remains historical evidence, not P04 completion evidence.",
      rollback: "Revert the P04 template and consumer changes together.",
    };
  }
  if (profile.sections?.tree) {
    return {
      meaning_map:
        "Each old section's meaning is mapped to its new H2 and H3 in the adopting package's mapping table and its batch Tasks' heading maps, whose current record is the role template adoption row in `docs/01.requirements/0008-retired-package-history.md`.",
      retained_history:
        "Earlier forms remain in Git history; recorded hashes of migrated files stay observations of their time.",
      rollback: "Revert the role's migration commit.",
    };
  }
  return {
    meaning_map: "No section migration; the profile keeps its current form.",
    retained_history: "Earlier forms remain in Git history.",
    rollback: "Revert the Registry commit that changed the profile.",
  };
}

export function projectFormContract(profile, registry) {
  if (profile.common_document) {
    return {
      contract_id: commonDocumentContract.contract_id,
      contract_version: commonDocumentContract.version,
    };
  }
  const sections = profile.sections;
  return {
    contract_id: sections?.tree ? sections.contract_id : profile.id,
    contract_version: sections?.tree
      ? sections.contract_version
      : (sections?.contract_version ?? registry.default_form_version),
  };
}

function commonHeadings(profile) {
  const payload =
    commonDocumentContract.payload_profiles[profile.common_document.kind];
  if (!payload) throw new Error(`${profile.id}: unknown common document kind`);
  const node = (title, sectionId, level, parentId, order, children = []) => ({
    section_id: sectionId,
    level,
    parent_id: parentId,
    title,
    order,
    requiredness: "required",
    condition: "always",
    // A common H3 carries its shared purpose and exclusions from section_rules;
    // the role payload adds the kind's own required content under 본문과 규칙.
    content:
      title === "본문과 규칙"
        ? `${commonDocumentContract.section_rules[title]} ${payload.required_content.join("; ")}`
        : level === 3
          ? commonDocumentContract.section_rules[title]
          : `${title}: substantive ${profile.common_document.kind} document content.`,
    required_content:
      title === "본문과 규칙"
        ? payload.required_content
        : ["State the applicable content, or explain why it does not apply."],
    prohibited_content: [
      "Unfilled placeholders, writer-rule comments and fabricated evidence in authored output.",
    ],
    empty_policy: "explain_none_or_not_applicable",
    validation_ids: SECTION_VALIDATION,
    children,
  });
  return Object.entries(commonDocumentContract.headings).map(
    ([title, children], index) => {
      const id = `common-section-${index + 1}`;
      return node(
        title,
        id,
        2,
        null,
        index + 1,
        children.map((child, childIndex) =>
          node(child, `${id}-${childIndex + 1}`, 3, id, childIndex + 1),
        ),
      );
    },
  );
}

function commonExtensions(profile, definition) {
  if (!profile.common_document) return definition.extensions ?? [];
  return [
    ...(definition.extensions ?? []),
    {
      condition: "The profile has a common_document binding.",
      owner: "docs/99.templates/registry.json",
      delta: `The semantic role payload is projected from Registry profiles[id=${profile.id}].sections under 내용 계약 > 본문과 규칙. Original H2/H3 become H4/H5, preserving the complete 13-field role nodes in sections.tree (or required/optional/order when flat). Existing TemplateDefinition tables retain their original semantic heading paths and columns; consumers resolve those paths against the extracted role payload. Native profiles use common_document.definition and preserve their native payload instead of adding document fields to the output.`,
      validation:
        "validate-document-profiles checks the common envelope and the extracted role payload; native materializers extract native-payload before rendering.",
      expiry_or_review:
        "Review at P05 authored-document migration and P17 final cutover; do not renumber issued IDs in P04.",
    },
  ];
}

/** The TemplateDefinition record of one Registry profile. */
export function projectTemplateDefinition(profile, registry) {
  const definition = profile.definition;
  if (!definition)
    throw new Error(`${profile.id}: Registry profile has no definition block`);
  const contract = projectFormContract(profile, registry);
  if (!contract.contract_id || !isSemanticVersion(contract.contract_version))
    throw new Error(
      `${profile.id}: missing or invalid form contract identity or version`,
    );
  return {
    template_id: profile.id,
    ...contract,
    role: definition.role,
    purpose: definition.purpose,
    responsibility: definition.responsibility,
    non_goals: definition.non_goals,
    policy_refs: definition.policy_refs,
    vocabulary_refs: definition.vocabulary_refs,
    applicability: definition.applicability,
    metadata: metadataRecords(profile, registry.metadata_keys ?? {}),
    headings: profile.common_document
      ? commonHeadings(profile)
      : (profile.sections?.tree ?? flatHeadings(profile)),
    tables: definition.tables ?? derivedTables(profile, registry),
    relationships: definition.relationships,
    lifecycle: lifecycleText(profile),
    language: languageText(profile),
    consumer_paths: definition.consumer_paths,
    validation: definition.validation ?? derivedValidation(profile),
    migration: profile.common_document
      ? derivedMigration(profile)
      : (definition.migration ?? derivedMigration(profile)),
    extensions: commonExtensions(profile, definition),
    ...(!profile.common_document && profile.sections?.local_h3
      ? { local_h3: profile.sections.local_h3 }
      : {}),
  };
}

export function projectTemplateDefinitions(registry) {
  return registry.profiles.map((profile) =>
    projectTemplateDefinition(profile, registry),
  );
}
