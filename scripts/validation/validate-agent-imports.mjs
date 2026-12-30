#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { lstat, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  ADAPTER_TRANSPORT_TIMEOUT_MS,
  HOOK_CAPABILITY_REGISTRY_PATH,
  compileHookCapabilityRegistry,
  loadHookCapabilityRegistry,
  validateHookCapabilityRegistry,
} from "../lib/runtime/hook-capability-registry.mjs";
import {
  PROVIDER_NAMES,
  PROVIDER_RUNTIME_MANIFEST_MEMBERS,
  codexWindowsHookCommand,
  validateSharedAuthoritySurface,
} from "../lib/runtime/provider-runtime-surface.mjs";

import {
  agentRuntimeCatalogContract,
  loadModelRoutingRegistry,
  validateRoleCatalog,
} from "../lib/runtime/agent-runtime-catalog.mjs";
import {
  compileGovernanceSkillRuntimeContract,
  validateGovernanceSkillLayout,
  validateGovernanceSkillRuntimeSource,
} from "../lib/runtime/governance-skill-contract.mjs";
import { loadDocumentRegistry } from "../lib/docs/document-registry.mjs";
import {
  PROVIDER_MAINTENANCE_DOCUMENT_PATHS,
  validateProviderMaintenanceDocumentation,
} from "../lib/runtime/retired-runtime-reference-audit.mjs";
import {
  materializeProviderAdapters,
  validateProviderCoverage,
} from "../setup/materialize-agent-provider-adapters.mjs";

const REPO_ROOT = resolve(import.meta.dirname, "../..");
const PROVIDERS = PROVIDER_NAMES;
const SKILL_ROOT = ".agents/skills";
const ROOT_SHIMS = Object.freeze({
  "AGENTS.md": [
    ".agents/README.md",
    ".codex/provider.md",
    ".agents/skills/README.md",
    ".agents/knowledge/glossary.md",
  ],
  "CLAUDE.md": ["AGENTS.md", ".agents/README.md", ".claude/provider.md"],
});
const RUNTIME_ENTRY_CONTRACT = ".agents/governance/runtime-entry.md";
const NESTED_CLAUDE_SHIM = "@AGENTS.md\n";
// Claude and Codex both document hook `timeout` in seconds. A millisecond value
// therefore reads as hours, so a hung hook stalls the session instead of
// failing. The upper bound is generous for a gate but rejects that mistake.
const MAX_HOOK_TIMEOUT_SECONDS = 60;
const isGovernedHookTimeout = (value) =>
  Number.isInteger(value) && value >= 1 && value <= MAX_HOOK_TIMEOUT_SECONDS;

const finding = (code, path, message) => ({ code, path, message });
const byFinding = (left, right) =>
  `${left.path}\0${left.code}\0${left.message}`.localeCompare(
    `${right.path}\0${right.code}\0${right.message}`,
  );
const uniqueFindings = (findings) => [
  ...new Map(
    findings.map((item) => [
      `${item.path}\0${item.code}\0${item.message}`,
      item,
    ]),
  ).values(),
];

async function entryExists(repoRoot, relativePath) {
  try {
    await lstat(join(repoRoot, relativePath));
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

// Claude follows an `@path` token anywhere in an imported file, outside code. A nested
// AGENTS.md is imported through its CLAUDE.md shim, so a token mid-line counts too.
export function hasClaudeImport(text) {
  const prose = text
    .replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[^\n]*$/gmu, "")
    .replace(/`[^`\n]*`/gu, "");
  return /(?:^|\s)@[^\s`]+/mu.test(prose);
}

async function regularFileExists(repoRoot, relativePath) {
  try {
    return (await lstat(join(repoRoot, relativePath))).isFile();
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}

async function validateCatalogAndAdapters() {
  const registry = await loadModelRoutingRegistry({ repoRoot: REPO_ROOT });
  const findings = [
    ...(await validateRoleCatalog({ repoRoot: REPO_ROOT, registry })).findings,
  ];

  for (const provider of PROVIDERS) {
    const result = await materializeProviderAdapters({
      repoRoot: REPO_ROOT,
      provider,
      check: true,
    });
    findings.push(...result.findings);
  }

  const coverage = await validateProviderCoverage({ repoRoot: REPO_ROOT });
  const actualProviders = Object.keys(coverage.providers).sort();
  if (
    JSON.stringify(actualProviders) !== JSON.stringify([...PROVIDERS].sort())
  ) {
    findings.push(
      finding(
        "PROVIDER_SET_DRIFT",
        agentRuntimeCatalogContract.registryPath,
        `Expected only ${PROVIDERS.join(", ")}; found ${actualProviders.join(", ")}.`,
      ),
    );
  }
  if (
    coverage.counts.totalOutputs !==
    coverage.counts.roles * PROVIDERS.length
  ) {
    findings.push(
      finding(
        "PROVIDER_OUTPUT_COUNT_DRIFT",
        agentRuntimeCatalogContract.registryPath,
        "Native adapter output count must equal live Roles by supported providers.",
      ),
    );
  }

  return { findings, registry };
}

async function validateGovernanceSkills() {
  const contract = compileGovernanceSkillRuntimeContract(
    loadDocumentRegistry({ repoRoot: REPO_ROOT }),
  );
  const { findings, skillNames } = await validateGovernanceSkillLayout({
    repoRoot: REPO_ROOT,
  });
  if (findings.length > 0) return findings;
  for (const name of skillNames) {
    const sourcePath = `${SKILL_ROOT}/${name}/SKILL.md`;
    const source = await readFile(join(REPO_ROOT, sourcePath), "utf8");
    for (const item of validateGovernanceSkillRuntimeSource({
      contract,
      folderName: name,
      text: source,
      sourcePath,
    })) {
      findings.push(finding(item.code, sourcePath, item.message));
    }
  }
  return findings;
}

// The working-root list in the runtime entry contract is the authority: each
// listed root holds an AGENTS.md and a CLAUDE.md shim whose only content is the
// Claude import of its sibling, and no other folder holds either file.
export async function validateWorkingRootEntries({
  repoRoot = REPO_ROOT,
} = {}) {
  const findings = [];
  let contract;
  try {
    contract = await readFile(join(repoRoot, RUNTIME_ENTRY_CONTRACT), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const listing = contract?.match(
    /(?:^|\n)Working roots with an `AGENTS\.md`:([\s\S]*?)(?:\n\s*\n|$)/u,
  );
  if (!listing) {
    return [
      finding(
        "WORKING_ROOT_LIST_MISSING",
        RUNTIME_ENTRY_CONTRACT,
        "The runtime entry contract must list the working roots that hold an AGENTS.md.",
      ),
    ];
  }
  const listed = new Set(
    [...listing[1].matchAll(/`([^`]+)\/`/gu)].map(([, root]) => root),
  );
  const inventory = spawnSync(
    "git",
    [
      "ls-files",
      "-z",
      "-co",
      "--exclude-standard",
      "--",
      "*AGENTS.md",
      "*CLAUDE.md",
    ],
    { cwd: repoRoot, encoding: "utf8" },
  );
  if (inventory.status !== 0) {
    return [
      finding(
        "WORKING_ROOT_INVENTORY_UNAVAILABLE",
        ".",
        "Tracked and untracked AGENTS.md and CLAUDE.md files must be listable with git.",
      ),
    ];
  }
  const entries = { "AGENTS.md": new Set(), "CLAUDE.md": new Set() };
  for (const path of new Set(inventory.stdout.split("\0").filter(Boolean))) {
    const name = path.split("/").at(-1);
    const folder = path.slice(0, -name.length - 1);
    if (!(name in entries) || folder === "" || path === ".claude/CLAUDE.md")
      continue;
    if (await regularFileExists(repoRoot, path)) entries[name].add(folder);
    else if (await entryExists(repoRoot, path)) {
      // A symbolic link or other non-file entry would load content from elsewhere, so it is
      // reported rather than skipped.
      findings.push(
        finding(
          "WORKING_ROOT_ENTRY_NOT_REGULAR",
          path,
          `${name} in a working root must be a regular file, not a link or other entry.`,
        ),
      );
    }
  }
  for (const [name, folders] of Object.entries(entries)) {
    for (const folder of folders) {
      if (!listed.has(folder)) {
        findings.push(
          finding(
            "WORKING_ROOT_ENTRY_UNLISTED",
            `${folder}/${name}`,
            `Only the working roots listed in ${RUNTIME_ENTRY_CONTRACT} may hold ${name}.`,
          ),
        );
      }
    }
    for (const folder of listed) {
      if (!folders.has(folder)) {
        findings.push(
          finding(
            "WORKING_ROOT_ENTRY_MISSING",
            `${folder}/${name}`,
            `Every listed working root must hold ${name}.`,
          ),
        );
      }
    }
  }
  for (const folder of entries["CLAUDE.md"]) {
    const path = `${folder}/CLAUDE.md`;
    if ((await readFile(join(repoRoot, path), "utf8")) !== NESTED_CLAUDE_SHIM) {
      findings.push(
        finding(
          "NESTED_CLAUDE_SHIM_DRIFT",
          path,
          "A working-root CLAUDE.md must contain exactly `@AGENTS.md` and a newline.",
        ),
      );
    }
  }
  for (const folder of entries["AGENTS.md"]) {
    const path = `${folder}/AGENTS.md`;
    if (hasClaudeImport(await readFile(join(repoRoot, path), "utf8"))) {
      findings.push(
        finding(
          "CODEX_IMPORT_SYNTAX",
          path,
          "A working-root AGENTS.md uses Markdown links; Claude-style @ imports belong only in its CLAUDE.md shim.",
        ),
      );
    }
  }
  return findings;
}

export async function validateProviderRetirementAndShims({
  repoRoot = REPO_ROOT,
} = {}) {
  const findings = await validateSharedAuthoritySurface({ repoRoot });
  for (const [relativePath, requiredImports] of Object.entries(ROOT_SHIMS)) {
    const source = await readFile(join(repoRoot, relativePath), "utf8");
    if (relativePath === "AGENTS.md" && /^\s*@\S+/mu.test(source)) {
      findings.push(
        finding(
          "CODEX_IMPORT_SYNTAX",
          relativePath,
          "Use explicit read instructions; Claude-style @ imports are not a Codex loading contract.",
        ),
      );
    }
    for (const requiredImport of requiredImports) {
      if (!source.includes(requiredImport)) {
        findings.push(
          finding(
            "ROOT_SHIM_IMPORT_DRIFT",
            relativePath,
            `Root shim must reference ${requiredImport}.`,
          ),
        );
      }
    }
  }
  findings.push(...(await validateWorkingRootEntries({ repoRoot })));
  const maintenanceDocuments = {};
  for (const relativePath of PROVIDER_MAINTENANCE_DOCUMENT_PATHS) {
    if (await regularFileExists(repoRoot, relativePath)) {
      maintenanceDocuments[relativePath] = await readFile(
        join(repoRoot, relativePath),
        "utf8",
      );
    }
  }
  findings.push(
    ...validateProviderMaintenanceDocumentation({
      documents: maintenanceDocuments,
    }).findings,
  );
  return findings;
}

// Antigravity keeps hooks in named groups, each mapping events to handler arrays.
// Flatten them to the per-event shape the other providers use; a disabled group
// is not a governed binding, so it is refused rather than skipped.
const FLAT_ANTIGRAVITY_EVENTS = new Set([
  "SessionStart",
  "PreInvocation",
  "PostInvocation",
  "Stop",
]);

function antigravityHookEvents(document) {
  if (!document || typeof document !== "object" || Array.isArray(document))
    throw new Error("hooks.json must be an object of named hook groups");
  const events = {};
  for (const [name, group] of Object.entries(document)) {
    if (!group || typeof group !== "object" || Array.isArray(group))
      throw new Error(`Hook group ${name} must be an object`);
    if (group.enabled !== true)
      throw new Error(`Hook group ${name} must set enabled: true`);
    for (const [event, handlers] of Object.entries(group)) {
      if (event === "enabled") continue;
      if (!Array.isArray(handlers))
        throw new Error(`Hook group ${name}.${event} must be an array`);
      // SessionStart, PreInvocation, PostInvocation and Stop take a flat
      // handler array and ignore matchers; read them as one "*" group.
      const groups = FLAT_ANTIGRAVITY_EVENTS.has(event)
        ? [{ matcher: "*", hooks: handlers }]
        : handlers;
      events[event] = [...(events[event] ?? []), ...groups];
    }
  }
  return events;
}

export async function validateRuntimeManifestSurfaces({ repoRoot }) {
  const findings = [];
  const hookEvents = {};
  let hookContract;
  try {
    const hookRegistry = await loadHookCapabilityRegistry({ repoRoot });
    const registryFindings = validateHookCapabilityRegistry({
      registry: hookRegistry,
    }).findings;
    findings.push(...registryFindings);
    if (registryFindings.length === 0) {
      hookContract = compileHookCapabilityRegistry({ registry: hookRegistry });
    }
  } catch {
    findings.push(
      finding(
        "HOOK_CAPABILITY_REGISTRY_UNAVAILABLE",
        HOOK_CAPABILITY_REGISTRY_PATH,
        "Hook capability registry must exist and contain valid JSON.",
      ),
    );
  }
  for (const provider of PROVIDERS) {
    for (const member of PROVIDER_RUNTIME_MANIFEST_MEMBERS[provider]) {
      if (!(await regularFileExists(repoRoot, member))) {
        findings.push(
          finding(
            "RUNTIME_MANIFEST_MEMBER_MISSING",
            member,
            "Runtime manifest member must exist as a regular file.",
          ),
        );
      }
    }
    const hookPath =
      provider === "claude"
        ? ".claude/settings.json"
        : provider === "antigravity"
          ? ".agents/hooks.json"
          : ".codex/hooks.json";
    try {
      const parsed = JSON.parse(
        await readFile(join(repoRoot, hookPath), "utf8"),
      );
      const hooks =
        provider === "antigravity"
          ? antigravityHookEvents(parsed)
          : parsed.hooks;
      if (!hooks || typeof hooks !== "object" || Array.isArray(hooks)) {
        throw new Error("hooks must be an object");
      }
      const actualEvents = Object.keys(hooks);
      const expectedBindings = hookContract?.bindings[provider] ?? [];
      const expectedEvents = [
        ...new Set(expectedBindings.map(({ event }) => event)),
      ];
      if (
        hookContract !== undefined &&
        JSON.stringify([...actualEvents].sort()) !==
          JSON.stringify([...expectedEvents].sort())
      ) {
        findings.push(
          finding(
            "NATIVE_HOOK_EVENT_SET_DRIFT",
            hookPath,
            "Native hook events must equal the registry-derived provider event set.",
          ),
        );
      }
      const blockingClaudeEvents = new Set(
        (hookContract?.bindings?.claude ?? [])
          .filter((binding) => binding?.blocking === true)
          .map((binding) => binding?.event)
          .filter((event) => typeof event === "string"),
      );
      const declaredRows = [];
      hookEvents[provider] = Object.fromEntries(
        Object.entries(hooks).map(([event, groups]) => {
          if (
            !Array.isArray(groups) ||
            groups.some((group) => !Array.isArray(group?.hooks))
          ) {
            throw new Error(`Invalid hook groups for ${event}`);
          }
          for (const group of groups) {
            for (const hook of group.hooks) {
              if (
                hook?.timeout !== undefined &&
                !isGovernedHookTimeout(hook.timeout)
              ) {
                findings.push(
                  finding(
                    "NATIVE_HOOK_TIMEOUT_OUT_OF_RANGE",
                    hookPath,
                    `Native hook timeout must be whole seconds from 1 to ${MAX_HOOK_TIMEOUT_SECONDS}.`,
                  ),
                );
              }
              // A blocking capability fails closed only because the Claude
              // adapter's transport bound expires first and converts the
              // failure into a deny. A native timeout at or below that bound
              // expires first instead, and a timed-out hook is discarded while
              // the tool call proceeds, so the ordering is the guarantee.
              if (
                provider === "claude" &&
                blockingClaudeEvents.has(event) &&
                isGovernedHookTimeout(hook?.timeout) &&
                hook.timeout * 1000 <= ADAPTER_TRANSPORT_TIMEOUT_MS
              ) {
                findings.push(
                  finding(
                    "NATIVE_HOOK_TIMEOUT_BELOW_TRANSPORT_BOUND",
                    hookPath,
                    `A blocking capability's native timeout must exceed the ${ADAPTER_TRANSPORT_TIMEOUT_MS / 1000}s adapter transport bound so the deny path can run.`,
                  ),
                );
              }
              // A blocking Claude hook that cannot start or times out natively
              // otherwise lets the tool call proceed. `onFailure: "block"`
              // (Claude Code 2.1.295+) turns that failure into the event's
              // block; a non-blocking binding must not stop work on failure.
              if (
                provider === "claude" &&
                (blockingClaudeEvents.has(event)
                  ? hook?.onFailure !== "block"
                  : hook?.onFailure !== undefined)
              ) {
                findings.push(
                  finding(
                    "NATIVE_HOOK_FAILURE_MODE",
                    hookPath,
                    blockingClaudeEvents.has(event)
                      ? `${event} is a blocking capability and must set onFailure: "block".`
                      : `${event} is not a blocking capability and must leave onFailure unset.`,
                  ),
                );
              }
              // The registry owns each binding's native timeout; a provider
              // file that omits or changes it drifts from that owner.
              const named = String(hook?.command).split(" ").at(-1);
              const owned =
                expectedBindings.find(
                  (binding) =>
                    binding.event === event && binding.capability === named,
                ) ??
                expectedBindings.find((binding) => binding.event === event);
              // Only observation runs in the background, where the provider
              // ignores a decision; a decision or context hook must be awaited.
              // Antigravity runs every hook synchronously and has no async field.
              if (
                owned &&
                provider !== "antigravity" &&
                (hook?.async === true) !==
                  (owned.delivery === "observation_async")
              ) {
                findings.push(
                  finding(
                    "NATIVE_HOOK_DELIVERY_DRIFT",
                    hookPath,
                    `${event} hook async must be true exactly when the registry delivery is observation_async (${owned.delivery}).`,
                  ),
                );
              }
              if (owned && hook?.timeout !== owned.native_timeout_s) {
                findings.push(
                  finding(
                    "NATIVE_HOOK_TIMEOUT_REGISTRY_DRIFT",
                    hookPath,
                    `${event} hook timeout must equal the registry native_timeout_s (${owned.native_timeout_s}s).`,
                  ),
                );
              }
              const command =
                typeof hook?.command === "string" ? hook.command : "";
              const match =
                provider === "antigravity"
                  ? command.match(
                      /^node \.\.\/scripts\/ops\/antigravity-hook\.mjs ([A-Za-z]+) ([a-z]+(?:-[a-z]+)*)$/u,
                    )
                  : provider === "claude"
                    ? command.match(
                        /^node "\$CLAUDE_PROJECT_DIR\/\.claude\/hooks\/runtime-adapter\.mjs" ([A-Za-z]+) ([a-z]+(?:-[a-z]+)*)$/u,
                      )
                    : command.match(
                        /^bash "\$\(git rev-parse --show-toplevel\)\/\.codex\/hook-runner\.sh" ([A-Za-z]+) ([a-z]+(?:-[a-z]+)*)$/u,
                      );
              // Codex on Windows runs a hook through cmd.exe or the session
              // shell, where the POSIX substitution above is not expanded; the
              // override must start the same event and capability.
              if (provider === "codex" && hook?.commandWindows !== undefined) {
                const windowsMatch =
                  typeof hook.commandWindows === "string"
                    ? (hook.commandWindows.match(
                        /^bash -c 'cd "\$\(git rev-parse --show-toplevel\)"; exec bash \.codex\/hook-runner\.sh ([A-Za-z]+) ([a-z]+(?:-[a-z]+)*)'$/u,
                      ) ??
                      hook.commandWindows.match(
                        /^node \.codex\/hook-runner\.mjs ([A-Za-z]+) ([a-z]+(?:-[a-z]+)*)$/u,
                      ))
                    : null;
                const canonicalWindowsMatch =
                  match &&
                  hook.commandWindows ===
                    codexWindowsHookCommand(match[1], match[2]);
                const parsedWindowsMatch =
                  windowsMatch?.[1] === match?.[1] &&
                  windowsMatch?.[2] === match?.[2];
                if (!match || (!canonicalWindowsMatch && !parsedWindowsMatch)) {
                  findings.push(
                    finding(
                      "NATIVE_HOOK_WINDOWS_COMMAND_DRIFT",
                      hookPath,
                      "A Codex commandWindows override must start the same transport event and capability as its command.",
                    ),
                  );
                }
              }
              declaredRows.push([event, group.matcher, match?.[1], match?.[2]]);
            }
          }
          return [
            event,
            groups.reduce((count, group) => count + group.hooks.length, 0),
          ];
        }),
      );
      const expectedRows = expectedBindings.map(
        ({ event, matcher, capability }) => [event, matcher, event, capability],
      );
      const rowKeys = declaredRows.map((row) => JSON.stringify(row));
      const expectedRowKeys = expectedRows.map((row) => JSON.stringify(row));
      if (
        hookContract !== undefined &&
        (new Set(rowKeys).size !== rowKeys.length ||
          JSON.stringify([...rowKeys].sort()) !==
            JSON.stringify([...expectedRowKeys].sort()))
      ) {
        findings.push(
          finding(
            "NATIVE_HOOK_CAPABILITY_SET_DRIFT",
            hookPath,
            "Native hook rows must close exactly over registry-derived event, matcher, transport event, and capability bindings.",
          ),
        );
      }
    } catch (error) {
      findings.push(
        finding("NATIVE_HOOK_MANIFEST_INVALID", hookPath, error.message),
      );
    }
  }
  return { findings, hookEvents };
}

async function main() {
  if (process.argv.slice(2).some((arg) => arg !== "--json")) {
    throw new Error(
      `Unsupported argument(s): ${process.argv.slice(2).join(" ")}`,
    );
  }
  const entryFindings = await validateProviderRetirementAndShims();
  const unsafeAuthority = entryFindings.some(
    ({ code }) =>
      code.startsWith("SHARED_AUTHORITY_") ||
      code === "RETIRED_PROVIDER_SURFACE",
  );
  const { findings: catalogFindings, registry } = unsafeAuthority
    ? { findings: [], registry: { roles: {} } }
    : await validateCatalogAndAdapters();
  const runtime = unsafeAuthority
    ? { findings: [], hookEvents: {} }
    : await validateRuntimeManifestSurfaces({ repoRoot: REPO_ROOT });
  const findings = uniqueFindings([
    ...catalogFindings,
    ...runtime.findings,
    ...(unsafeAuthority ? [] : await validateGovernanceSkills()),
    ...entryFindings,
  ]).sort(byFinding);

  if (process.argv.includes("--json")) {
    console.log(
      JSON.stringify(
        {
          summary: {
            provider_count: PROVIDERS.length,
            role_count: Object.keys(registry.roles).length,
            failure_count: findings.length,
          },
          findings,
          providers: PROVIDERS,
          hook_events: runtime.hookEvents,
        },
        null,
        2,
      ),
    );
    process.exitCode = findings.length > 0 ? 1 : 0;
    return;
  }
  if (findings.length > 0) {
    console.error("Agent runtime contract validation failed:");
    for (const item of findings) {
      console.error(`- [${item.code}] ${item.path}: ${item.message}`);
    }
    process.exitCode = 1;
    return;
  }
  console.log("Agent runtime contract validation passed.");
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    console.error(`Agent runtime contract validation failed: ${error.message}`);
    process.exitCode = 1;
  }
}

export { ADAPTER_TRANSPORT_TIMEOUT_MS };
