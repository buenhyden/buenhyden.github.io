#!/usr/bin/env node

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import {
  agentRuntimeCatalogContract,
  loadModelRoutingRegistry,
  resolveProviderBinding,
  validateRoleCatalog,
} from "../lib/runtime/agent-runtime-catalog.mjs";
import { loadDocumentRegistry } from "../lib/docs/document-registry.mjs";
import { extractNativeTemplate } from "../lib/docs/common-document-contract.mjs";
import {
  PROVIDER_ADAPTER_ROOTS,
  validateSharedAuthoritySurface,
} from "../lib/runtime/provider-runtime-surface.mjs";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const REPO_ROOT = resolve(dirname(SCRIPT_PATH), "../..");
const PROVIDER_PATHS = {
  claude: {
    directory: `${PROVIDER_ADAPTER_ROOTS.claude}/agents`,
    extension: ".md",
  },
  codex: {
    directory: `${PROVIDER_ADAPTER_ROOTS.codex}/agents`,
    extension: ".toml",
  },
  antigravity: {
    directory: `${PROVIDER_ADAPTER_ROOTS.antigravity}/agents`,
    extension: ".md",
  },
};
const CLAUDE_PROFILE_ID = "common/claude-agent";
const CODEX_PROFILE_ID = "common/codex-agent";
const ANTIGRAVITY_PROFILE_ID = "common/antigravity-agent";
// Antigravity tools by access class. Only documented names: a misspelled tool
// name can hang an Antigravity subagent.
const ANTIGRAVITY_TOOLS = Object.freeze({
  "read-only": ["read_file"],
  // Antigravity sends no role identity, so a scoped-write role's write_paths
  // cannot be enforced; it stays read-only until an identity can be proven.
  "scoped-write": ["read_file"],
  "full-write": ["read_file", "write_file", "edit_file", "run_command"],
});
// The agent file's `model` field takes a tier (inherit, flash or pro), never a
// model ID. inherit follows the session model; the file body names the exact ID.
const ANTIGRAVITY_TIERS = Object.freeze({
  planning: "inherit",
  frontier: "inherit",
  balanced: "flash",
  fast: "flash",
});
// Runtime projections are templated from the runtime template root. They used to
// sit beside the shared role contract under governance/, which conflated the
// authority with the three surfaces that project it.
const RUNTIME_TEMPLATE_PATH =
  /^docs\/99\.templates\/02\.templates\/92\.runtime\/[a-z0-9-]+\.template\.(?:md|toml)$/u;
const SAFE_UNQUOTED_YAML_TOKEN = /^[a-z][a-z0-9]*(?:[.-][a-z0-9]+)*$/u;
const YAML_IMPLICIT_NON_STRING_TOKENS = new Set([
  "false",
  "n",
  "no",
  "null",
  "off",
  "on",
  "true",
  "y",
  "yes",
]);
const ACCESS_DIRECTIVES = Object.freeze({
  "read-only": Object.freeze({
    // A write-tool denylist alone still inherits shell and MCP tools. This
    // confines model tools; hooks and process isolation remain separate.
    claude:
      "tools: Read, Glob, Grep\ndisallowedTools: Write, Edit, MultiEdit, NotebookEdit, Bash, Agent\n",
    // Custom agents cannot narrow the parent's permissions in Codex 0.169.
    codex:
      "\n# Permissions are inherited; review requires a read-only parent session.",
  }),
  // Neither native Role binding enforces path-scoped writes; Codex inherits
  // parent permissions, so this class removes no write tool.
  // Its boundary is Claude's pre-edit decision, which reads `write_paths` from the registry; each contract says how far that
  // reaches rather than letting the class read as the same protection as read-only.
  "scoped-write": Object.freeze({
    // That decision knows only registered Role names, so a subagent this Role
    // started would write under an undeclared name. Removing delegation keeps
    // the writes under the name the declaration binds.
    claude: "disallowedTools: Agent\n",
    // Codex exposes no per-agent directive that removes delegation, so nothing
    // is projected; Codex also sends no identity for the pre-edit decision.
    codex: "",
  }),
  // The bytes an absent `access_class` projected before the declaration became
  // required. Stating the authority does not change it.
  "full-write": Object.freeze({ claude: "", codex: "" }),
});

const accessDirective = ({ role, provider }) => {
  const accessClass = role?.access_class;
  // An absent declaration is a schema violation, so it fails
  // closed here instead of silently projecting the inherited authority.
  const directive = ACCESS_DIRECTIVES[accessClass];
  if (!directive) throw new Error(`Unknown access class: ${accessClass}`);
  return directive[provider];
};

const finding = (code, path, message) => ({ code, path, message });
const byFinding = (left, right) =>
  `${left.path}\0${left.code}\0${left.message}`.localeCompare(
    `${right.path}\0${right.code}\0${right.message}`,
  );
const yamlScalar = (value) => JSON.stringify(String(value));
const tomlString = (value) =>
  JSON.stringify(String(value)).replace(/\u2028|\u2029/g, "");

const expectedOutput = ({ provider, roleId }) => {
  const providerPath = PROVIDER_PATHS[provider];
  return `${providerPath.directory}/${roleId}${providerPath.extension}`;
};

function renderClosedTemplate({ template, replacements, label }) {
  if (typeof template !== "string" || template.length === 0) {
    throw new TypeError(`${label} template must be non-empty text.`);
  }
  const mustache = [...template.matchAll(/\{\{([A-Z][A-Z0-9_]*)\}\}/gu)].map(
    (match) => match[1],
  );
  const native = [...template.matchAll(/__([A-Z][A-Z0-9_]*)__/gu)].map(
    (match) => match[1],
  );
  const placeholders = [...mustache, ...native];
  for (const placeholder of placeholders) {
    if (!Object.hasOwn(replacements, placeholder)) {
      throw new Error(`Unknown ${label} template placeholder: ${placeholder}`);
    }
  }
  for (const placeholder of Object.keys(replacements)) {
    const occurrences = placeholders.filter(
      (candidate) => candidate === placeholder,
    ).length;
    if (occurrences !== 1) {
      throw new Error(
        `${label} template placeholder ${placeholder} must occur exactly once.`,
      );
    }
  }
  const templateSyntaxResidue = template
    .replace(/\{\{[A-Z][A-Z0-9_]*\}\}/gu, "")
    .replace(/__[A-Z][A-Z0-9_]*__/gu, "");
  if (
    /[{}]/u.test(templateSyntaxResidue) ||
    templateSyntaxResidue.includes("__")
  ) {
    throw new Error(`${label} template contains an unresolved placeholder.`);
  }
  let rendered = template;
  for (const [placeholder, value] of Object.entries(replacements)) {
    rendered = rendered
      .replace(`{{${placeholder}}}`, String(value))
      .replace(`__${placeholder}__`, String(value));
  }
  return rendered;
}

function requireSafeUnquotedYamlToken({ label, value }) {
  if (
    !SAFE_UNQUOTED_YAML_TOKEN.test(value) ||
    YAML_IMPLICIT_NON_STRING_TOKENS.has(value)
  ) {
    throw new Error(`${label} must be a safe unquoted YAML token.`);
  }
}

async function loadRuntimeAgentTemplate({ repoRoot, profileId }) {
  const documentRegistry = loadDocumentRegistry({ repoRoot });
  const profiles = documentRegistry.profiles.filter(
    ({ id }) => id === profileId,
  );
  if (profiles.length !== 1) {
    throw new Error(`Stage 99 must register exactly one ${profileId} profile.`);
  }
  const templatePath = profiles[0].template;
  if (
    typeof templatePath !== "string" ||
    !RUNTIME_TEMPLATE_PATH.test(templatePath)
  ) {
    throw new Error(
      `${profileId} template must remain in the Stage 99 runtime template root.`,
    );
  }
  const template = await readFile(join(repoRoot, templatePath), "utf8");
  return profiles[0].common_document?.output === "native" &&
    profiles[0].format === "markdown"
    ? extractNativeTemplate(template)
    : template;
}

export async function loadClaudeAgentTemplate({ repoRoot = REPO_ROOT }) {
  return loadRuntimeAgentTemplate({ repoRoot, profileId: CLAUDE_PROFILE_ID });
}

export async function loadCodexAgentTemplate({ repoRoot = REPO_ROOT }) {
  return loadRuntimeAgentTemplate({ repoRoot, profileId: CODEX_PROFILE_ID });
}

export async function loadAntigravityAgentTemplate({ repoRoot = REPO_ROOT }) {
  return loadRuntimeAgentTemplate({
    repoRoot,
    profileId: ANTIGRAVITY_PROFILE_ID,
  });
}

export function renderProviderOutput({ registry, roleId, provider, template }) {
  const role = registry.roles[roleId];
  if (!role) throw new Error(`Unknown role: ${roleId}`);
  const binding = resolveProviderBinding({ registry, roleId, provider });
  const sharedImport = `.agents/roles/${roleId}.md`;
  const scopeImport = ".agents/governance/scopes.md";

  if (provider === "antigravity") {
    const tools = ANTIGRAVITY_TOOLS[role.access_class];
    if (!tools) throw new Error(`Unknown access class: ${role.access_class}`);
    const tier = ANTIGRAVITY_TIERS[role.semantic_class];
    if (!tier) throw new Error(`No Antigravity tier: ${role.semantic_class}`);
    requireSafeUnquotedYamlToken({
      label: "Antigravity role name",
      value: roleId,
    });
    requireSafeUnquotedYamlToken({
      label: "Antigravity model",
      value: binding.model,
    });
    return renderClosedTemplate({
      template,
      label: "Antigravity agent",
      replacements: {
        ROLE_NAME: roleId,
        DESCRIPTION: yamlScalar(role.description).slice(1, -1),
        MODEL_TIER: tier,
        MODEL_ID: `${binding.model}-${binding.effort}`,
        // Fills the quoted list item, so the result is ["read_file", "write_file", ...].
        TOOLS: tools.join(`", "`),
        ARTIFACT_ID: `GOV-ANTIGRAVITY-ROLE-${roleId.toUpperCase()}`,
        HEADING_ROLE_NAME: roleId,
        SHARED_IMPORT: sharedImport,
        SCOPE_IMPORT: scopeImport,
      },
    });
  }
  if (provider === "codex") {
    // Rendered from the Stage 99 TOML template rather than assembled here, so
    // the Codex projection is template-driven like the other two. The governed
    // identity is carried by the `# Artifact-Id:` comment because the native
    // agent-role deserializer rejects any key it does not know: Codex 0.153.4
    // discards a whole manifest that declares `artifact_id` as a live key.
    return renderClosedTemplate({
      template,
      label: "Codex agent",
      replacements: {
        ROLE_NAME: roleId,
        DESCRIPTION: tomlString(role.description).slice(1, -1),
        SHARED_IMPORT: sharedImport,
        ARTIFACT_ID: `GOV-CODEX-ROLE-${roleId.toUpperCase()}`,
        MODEL: binding.model,
        MODEL_REASONING_EFFORT: binding.effort,
        ACCESS_DIRECTIVE: accessDirective({ role, provider }),
        SCOPE_IMPORT: scopeImport,
      },
    });
  }
  requireSafeUnquotedYamlToken({ label: "Claude role name", value: roleId });
  requireSafeUnquotedYamlToken({ label: "Claude model", value: binding.model });
  requireSafeUnquotedYamlToken({
    label: "Claude effort",
    value: binding.effort,
  });

  return renderClosedTemplate({
    template,
    label: "Claude agent",
    replacements: {
      ROLE_NAME: roleId,
      DESCRIPTION: yamlScalar(role.description).slice(1, -1),
      MODEL: binding.model,
      EFFORT: binding.effort,
      ARTIFACT_ID: `GOV-CLAUDE-ROLE-${roleId.toUpperCase()}`,
      HEADING_ROLE_NAME: roleId,
      SHARED_IMPORT: sharedImport,
      SCOPE_IMPORT: scopeImport,
    },
  })
    .replace(`name: "${roleId}"`, `name: ${roleId}`)
    .replace(`model: "${binding.model}"`, `model: ${binding.model}`)
    .replace(`effort: "${binding.effort}"`, `effort: ${binding.effort}`)
    .replace(
      `artifact_id: "GOV-CLAUDE-ROLE-${roleId.toUpperCase()}"`,
      `artifact_id: GOV-CLAUDE-ROLE-${roleId.toUpperCase()}`,
    )
    .replace(
      `effort: ${binding.effort}\n`,
      `effort: ${binding.effort}\n${accessDirective({ role, provider })}`,
    );
}

export async function validateProviderCoverage({ repoRoot = REPO_ROOT }) {
  const registry = await loadModelRoutingRegistry({ repoRoot });
  const roleIds = Object.keys(registry.roles);
  const providers = Object.fromEntries(
    agentRuntimeCatalogContract.providers.map((provider) => [
      provider,
      {
        configRoot: PROVIDER_ADAPTER_ROOTS[provider],
        agents: roleIds.length,
      },
    ]),
  );
  return {
    providers,
    counts: {
      roles: roleIds.length,
      totalOutputs:
        roleIds.length * agentRuntimeCatalogContract.providers.length,
    },
  };
}

export async function validateProviderOutputDiscovery({
  repoRoot,
  provider,
  expectedPaths = new Set(),
}) {
  const providerPath = PROVIDER_PATHS[provider];
  if (!providerPath) throw new Error(`Unknown provider: ${provider}`);
  const findings = [];
  const discovered = [];
  const root = join(repoRoot, providerPath.directory);
  const auxiliaryFiles = new Set(["README.md"]);

  const visitNested = async (directory, relativeDirectory) => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const relativePath = `${providerPath.directory}/${relativeDirectory}/${entry.name}`;
      if (entry.isSymbolicLink()) {
        findings.push(
          finding(
            "ADAPTER_DISCOVERY_SYMLINK",
            relativePath,
            "Provider output discovery rejects symbolic links.",
          ),
        );
      } else if (entry.isDirectory()) {
        await visitNested(
          join(directory, entry.name),
          `${relativeDirectory}/${entry.name}`,
        );
      } else if (entry.isFile()) {
        findings.push(
          finding(
            "ADAPTER_DISCOVERY_NESTED_FILE",
            relativePath,
            "Provider output candidates must not be nested below the flat adapter directory.",
          ),
        );
      } else {
        findings.push(
          finding(
            "ADAPTER_DISCOVERY_NON_REGULAR",
            relativePath,
            "Provider output discovery rejects non-regular filesystem members.",
          ),
        );
      }
    }
  };

  try {
    for (const entry of await readdir(root, { withFileTypes: true })) {
      const relativePath = `${providerPath.directory}/${entry.name}`;
      if (entry.isSymbolicLink()) {
        findings.push(
          finding(
            "ADAPTER_DISCOVERY_SYMLINK",
            relativePath,
            "Provider output discovery rejects symbolic links.",
          ),
        );
      } else if (entry.isDirectory()) {
        findings.push(
          finding(
            "ADAPTER_DISCOVERY_NESTED_DIRECTORY",
            relativePath,
            "Provider output directories must remain flat.",
          ),
        );
        await visitNested(join(root, entry.name), entry.name);
      } else if (!entry.isFile()) {
        findings.push(
          finding(
            "ADAPTER_DISCOVERY_NON_REGULAR",
            relativePath,
            "Provider output discovery rejects non-regular filesystem members.",
          ),
        );
      } else if (!auxiliaryFiles.has(entry.name)) {
        discovered.push(relativePath);
        if (!expectedPaths.has(relativePath)) {
          findings.push(
            finding(
              "ADAPTER_DISCOVERED_OUTPUT_UNEXPECTED",
              relativePath,
              "Discovered provider output is absent from the live Role projection.",
            ),
          );
        }
      }
    }
  } catch (error) {
    if (error.code === "ENOENT") return { discovered: [], findings: [] };
    throw error;
  }
  for (const expectedPath of expectedPaths) {
    if (!discovered.includes(expectedPath)) {
      findings.push(
        finding(
          "ADAPTER_EXPECTED_OUTPUT_MISSING",
          expectedPath,
          "Live Role projection output is missing.",
        ),
      );
    }
  }
  return { discovered: discovered.sort(), findings: findings.sort(byFinding) };
}

export async function materializeProviderAdapters({
  repoRoot = REPO_ROOT,
  provider,
  check = false,
}) {
  if (!PROVIDER_PATHS[provider]) {
    throw new Error(
      `--provider must be one of ${Object.keys(PROVIDER_PATHS).join("|")}`,
    );
  }
  const authorityFindings = await validateSharedAuthoritySurface({ repoRoot });
  if (authorityFindings.length > 0)
    return { provider, outputs: 0, findings: authorityFindings };
  const registry = await loadModelRoutingRegistry({ repoRoot });
  // Every provider projection is now template-driven, so each one loads the
  // Stage 99 template its own profile registers.
  const template =
    provider === "claude"
      ? await loadClaudeAgentTemplate({ repoRoot })
      : provider === "antigravity"
        ? await loadAntigravityAgentTemplate({ repoRoot })
        : await loadCodexAgentTemplate({ repoRoot });
  const roleIds = Object.keys(registry.roles).sort();
  const outputs = roleIds.map((roleId) => ({
    roleId,
    path: expectedOutput({ provider, roleId }),
  }));
  const expectedPaths = new Set(outputs.map(({ path }) => path));
  const discovery = await validateProviderOutputDiscovery({
    repoRoot,
    provider,
    expectedPaths,
  });
  const findings = [
    ...(await validateRoleCatalog({ repoRoot, registry })).findings,
    ...discovery.findings.filter(
      ({ code }) => check || code !== "ADAPTER_EXPECTED_OUTPUT_MISSING",
    ),
  ];
  if (findings.length > 0)
    return { provider, outputs: outputs.length, findings };

  for (const output of outputs) {
    const rendered = renderProviderOutput({
      registry,
      roleId: output.roleId,
      provider,
      template,
    });
    const absolutePath = join(repoRoot, output.path);
    if (check) {
      let current = null;
      try {
        current = await readFile(absolutePath, "utf8");
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
      if (current !== rendered) {
        findings.push(
          finding(
            "ADAPTER_OUTPUT_DRIFT",
            output.path,
            "Generated provider output differs from the live Role projection.",
          ),
        );
      }
    } else {
      if (relative(repoRoot, absolutePath).startsWith("..")) {
        throw new Error(`Refusing output outside repository: ${output.path}`);
      }
      await mkdir(dirname(absolutePath), { recursive: true });
      await writeFile(absolutePath, rendered);
    }
  }
  return {
    provider,
    outputs: outputs.length,
    findings: findings.sort(byFinding),
  };
}

function parseArgs(argv) {
  const result = { check: false, provider: null };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === "--check") result.check = true;
    else if (argv[index] === "--provider") {
      // One run materializes one provider. A repeated flag used to overwrite the
      // first silently, so `--provider claude --provider codex` regenerated only
      // codex and left the Claude surface stale without saying so. It fails
      // closed instead; call the script once per provider.
      if (result.provider !== null) {
        throw new Error(
          "Repeated --provider: run the script once per provider.",
        );
      }
      result.provider = argv[index + 1] ?? null;
      index += 1;
    } else throw new Error(`Unknown argument: ${argv[index]}`);
  }
  return result;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const result = await materializeProviderAdapters(args);
  if (result.findings.length > 0) {
    for (const item of result.findings) {
      console.error(`${item.code}\t${item.path}\t${item.message}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log(
    `${args.check ? "checked" : "wrote"} ${result.outputs} ${result.provider} agent adapters`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  await main();
}
