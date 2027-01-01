import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

import { PROVIDER_NAMES } from "./provider-runtime-surface.mjs";

const REGISTRY_PATH = ".agents/roles/model-routing-registry.json";
const ROLE_DIRECTORY = ".agents/roles";
const MODEL_AUTHORITY_PATHS = [
  ".agents/README.md",
  ".agents/roles/README.md",
  "docs/00.workspace/03.process/0005-architecture.md",
  ".agents/governance/prompt.md",
];
const REGISTRY_KEYS = ["schema_version", "provider_bindings", "roles"];
// The readable projection of the Scope Matrix in
// `.agents/governance/scopes.md`. The labels live here rather than being parsed
// from that document so the runtime path carries no markdown dependency. No test
// compares the two: change this list and the table together.
const SCOPE_LABELS = [
  "Governance",
  "Product",
  "Architecture",
  "Documentation",
  "Metadata",
  "Frontend",
  "Backend",
  "QA",
  "Infrastructure",
  "Security",
  "Operations",
  "Public Content",
];
// Least privilege is no longer opt-in. The declaration is required, and `full-write` projects the bytes the
// absent declaration projected before it, so stating an authority does not
// change one. An absent declaration is now a schema violation rather than a
// silent inheritance.
const ACCESS_CLASSES = ["read-only", "scoped-write", "full-write"];
const SCOPED_WRITE = "scoped-write";
const ROLE_KEYS = ["semantic_class", "description", "scope", "access_class"];
// `write_paths` belongs to `scoped-write` alone. No native provider directive
// expresses a path-scoped write; the shared pre-edit hook decision reads it and
// enforces it where the provider reports the calling Role, which is Claude only.
const ROLE_KEYS_WITH_WRITE_PATHS = [...ROLE_KEYS, "write_paths"];
const BINDING_KEYS = ["model", "effort"];
const PROVIDERS = [...PROVIDER_NAMES];
// Validate the approved alias tiers without changing the registry projection.
const MODEL_TIERS = {
  codex: {
    planning: ["gpt-6.3-astra"],
    working: ["gpt-6.2-sol", "gpt-6.1-terra", "gpt-6-luna"],
  },
  claude: { planning: ["fable"], working: ["opus", "sonnet", "haiku"] },
  // agy lists each model as <model>-<effort>, so these hold the part before it.
  antigravity: {
    planning: ["gemini-4-neon"],
    working: ["gemini-4-carbon", "gemini-helium", "gemini-4-hydrogen"],
  },
};

const finding = (code, path, message) => ({ code, path, message });
const byFinding = (left, right) =>
  `${left.path}\0${left.code}\0${left.message}`.localeCompare(
    `${right.path}\0${right.code}\0${right.message}`,
  );
const jsonEqual = (left, right) =>
  JSON.stringify(left) === JSON.stringify(right);
const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

export async function loadModelRoutingRegistry({ repoRoot }) {
  return JSON.parse(await readFile(join(repoRoot, REGISTRY_PATH), "utf8"));
}

async function sharedRoleIds(repoRoot) {
  const entries = await readdir(join(repoRoot, ROLE_DIRECTORY), {
    withFileTypes: true,
  });
  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.endsWith(".md") &&
        entry.name !== "README.md",
    )
    .map((entry) => entry.name.slice(0, -3))
    .sort();
}

export async function validateModelAuthorityDocuments({
  repoRoot,
  registry,
  documents: suppliedDocuments,
}) {
  const { collectReadmeLinks } = await import("../docs/readme-navigation.mjs");
  const documents =
    suppliedDocuments ??
    Object.fromEntries(
      await Promise.all(
        MODEL_AUTHORITY_PATHS.map(async (relativePath) => [
          relativePath,
          await readFile(join(repoRoot, relativePath), "utf8"),
        ]),
      ),
    );
  const findings = [];
  const exactModels = new Set(
    Object.values(registry?.provider_bindings ?? {})
      .flatMap((bindings) => Object.values(bindings ?? {}))
      .map((binding) => binding?.model)
      .filter(isNonEmptyString),
  );
  const exactEffortAssignment =
    /(?:model_reasoning_effort|thinkingLevel|reasoning_effort|effort)\s*[:=]\s*["'`]?(?:minimal|low|medium|high|xhigh|max|ultra)\b/u;
  const providerNativeModel =
    /(?:\bgpt-\d+(?:\.\d+)*(?:-[a-z0-9]+)*\b|\bclaude-(?:[a-z]+-)*\d+(?:[.-]\d+)*(?:-[a-z0-9]+)*\b|\bgemini-\d+(?:\.\d+)*(?:-[a-z0-9]+)*\b|\bo[1-9](?:-[a-z0-9.]+)?\b)/iu;
  const exactEffortTableCell =
    /\|\s*(?:minimal|low|medium|high|xhigh|max|ultra)\s*\|/iu;

  for (const relativePath of MODEL_AUTHORITY_PATHS) {
    const source = documents[relativePath] ?? "";
    const target =
      relativePath === ".agents/README.md"
        ? ".agents/roles/README.md"
        : REGISTRY_PATH;
    const delegated = collectReadmeLinks({
      sourcePath: relativePath,
      text: source,
    }).links.some((link) => link.target === target);
    if (!delegated) {
      findings.push(
        finding(
          "MODEL_AUTHORITY_DELEGATION_MISSING",
          relativePath,
          "Authored model policy must delegate exact native bindings to the executable registry.",
        ),
      );
    }
    // Whole-word match: short tier names such as `pro` must not match `provider`.
    const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
    const hardcodedModel = [...exactModels].find((model) =>
      new RegExp(`(?<![\\w-])${escape(model)}(?![\\w-])`, "u").test(source),
    );
    if (
      hardcodedModel ||
      providerNativeModel.test(source) ||
      exactEffortAssignment.test(source) ||
      exactEffortTableCell.test(source)
    ) {
      findings.push(
        finding(
          "MODEL_AUTHORITY_NATIVE_BINDING_DRIFT",
          relativePath,
          "Authored policy must not redeclare exact provider model or effort bindings.",
        ),
      );
    }
  }
  return { findings: findings.sort(byFinding) };
}

export async function validateRoleCatalog({ repoRoot, registry }) {
  const findings = [];
  if (!jsonEqual(Object.keys(registry ?? {}), REGISTRY_KEYS)) {
    findings.push(
      finding(
        "REGISTRY_SHAPE_DRIFT",
        REGISTRY_PATH,
        "Registry top-level keys and order must match the closed minimal schema.",
      ),
    );
  }
  if (registry?.schema_version !== "3.0.0") {
    findings.push(
      finding(
        "REGISTRY_VERSION_DRIFT",
        REGISTRY_PATH,
        "Registry schema version must be 3.0.0.",
      ),
    );
  }

  const providerBindings = registry?.provider_bindings ?? {};
  if (!jsonEqual(Object.keys(providerBindings).sort(), [...PROVIDERS].sort())) {
    findings.push(
      finding(
        "REGISTRY_PROVIDER_SET_DRIFT",
        REGISTRY_PATH,
        "Provider bindings must match the supported native provider set.",
      ),
    );
  }
  const semanticClasses = Object.keys(
    providerBindings[PROVIDERS[0]] ?? {},
  ).sort();
  for (const provider of PROVIDERS) {
    const bindings = providerBindings[provider] ?? {};
    if (!jsonEqual(Object.keys(bindings).sort(), semanticClasses)) {
      findings.push(
        finding(
          "REGISTRY_PROVIDER_CLASS_SET_DRIFT",
          REGISTRY_PATH,
          `${provider} semantic classes must match the other provider bindings.`,
        ),
      );
    }
    for (const [semanticClass, binding] of Object.entries(bindings)) {
      const shared = providerBindings[PROVIDERS[0]]?.[semanticClass]?.effort;
      if (binding?.effort !== shared) {
        findings.push(
          finding(
            "REGISTRY_EFFORT_PARITY_DRIFT",
            REGISTRY_PATH,
            `${provider}.${semanticClass} effort must equal the ${PROVIDERS[0]} effort for the class.`,
          ),
        );
      }
      const tier = semanticClass === "planning" ? "planning" : "working";
      if (!MODEL_TIERS[provider][tier].includes(binding?.model)) {
        findings.push(
          finding(
            "REGISTRY_MODEL_TIER_INVALID",
            REGISTRY_PATH,
            `${provider}.${semanticClass} must use an approved ${tier} model alias.`,
          ),
        );
      }
      if (
        !jsonEqual(Object.keys(binding ?? {}), BINDING_KEYS) ||
        !isNonEmptyString(binding?.model) ||
        !isNonEmptyString(binding?.effort)
      ) {
        findings.push(
          finding(
            "REGISTRY_PROVIDER_BINDING_INVALID",
            REGISTRY_PATH,
            `${provider}.${semanticClass} must contain only non-empty model and effort fields.`,
          ),
        );
      }
    }
  }

  const roles = registry?.roles ?? {};
  for (const [roleId, role] of Object.entries(roles)) {
    const roleKeys = Object.keys(role ?? {});
    const scopedWrite = role?.access_class === SCOPED_WRITE;
    const expectedKeys = scopedWrite ? ROLE_KEYS_WITH_WRITE_PATHS : ROLE_KEYS;
    if (!jsonEqual(roleKeys, expectedKeys)) {
      findings.push(
        finding(
          "ROLE_SHAPE_DRIFT",
          REGISTRY_PATH,
          `${roleId} must declare exactly ${expectedKeys.join(", ")} in that order.`,
        ),
      );
    }
    if (!ACCESS_CLASSES.includes(role?.access_class)) {
      findings.push(
        finding(
          "ROLE_ACCESS_CLASS_INVALID",
          REGISTRY_PATH,
          `${roleId} must declare a supported access class.`,
        ),
      );
    }
    if (!SCOPE_LABELS.includes(role?.scope)) {
      findings.push(
        finding(
          "ROLE_SCOPE_INVALID",
          REGISTRY_PATH,
          `${roleId} must declare a scope the Scope Matrix owns.`,
        ),
      );
    }
    if (
      scopedWrite &&
      !(
        Array.isArray(role?.write_paths) &&
        role.write_paths.length > 0 &&
        role.write_paths.every(isNonEmptyString)
      )
    ) {
      findings.push(
        finding(
          "ROLE_WRITE_PATHS_INVALID",
          REGISTRY_PATH,
          `${roleId} declares scoped-write and must list non-empty write_paths.`,
        ),
      );
    }
    if (!scopedWrite && Object.hasOwn(role ?? {}, "write_paths")) {
      findings.push(
        finding(
          "ROLE_WRITE_PATHS_INVALID",
          REGISTRY_PATH,
          `${roleId} declares write_paths without the scoped-write access class.`,
        ),
      );
    }
    if (!semanticClasses.includes(role?.semantic_class)) {
      findings.push(
        finding(
          "ROLE_SEMANTIC_CLASS_INVALID",
          REGISTRY_PATH,
          `${roleId} references an unbound semantic class.`,
        ),
      );
    }
    if (!isNonEmptyString(role?.description)) {
      findings.push(
        finding(
          "ROLE_DESCRIPTION_INVALID",
          REGISTRY_PATH,
          `${roleId} description must be non-empty text.`,
        ),
      );
    }
  }

  const roleIds = Object.keys(roles).sort();
  const documents = await sharedRoleIds(repoRoot);
  if (!jsonEqual(documents, roleIds)) {
    findings.push(
      finding(
        "ROLE_DOCUMENT_SET_DRIFT",
        ROLE_DIRECTORY,
        "Role document identities must equal the live registry keys.",
      ),
    );
  }
  return { findings: findings.sort(byFinding), roleIds };
}

export function resolveProviderBinding({ registry, roleId, provider }) {
  const role = registry.roles?.[roleId];
  if (!role) throw new Error(`Unknown role: ${roleId}`);
  const providerBindings = registry.provider_bindings?.[provider];
  if (!providerBindings) throw new Error(`Unknown provider: ${provider}`);
  const binding = providerBindings[role.semantic_class];
  if (!binding) {
    throw new Error(
      `Missing ${provider} binding for semantic class ${role.semantic_class}`,
    );
  }
  return { ...binding, semanticClass: role.semantic_class };
}

export const agentRuntimeCatalogContract = {
  registryPath: REGISTRY_PATH,
  roleDirectory: ROLE_DIRECTORY,
  providers: PROVIDERS,
  accessClasses: ACCESS_CLASSES,
  scopeLabels: SCOPE_LABELS,
  semanticClasses: (registry) =>
    Object.keys(registry?.provider_bindings?.[PROVIDERS[0]] ?? {}).sort(),
};
