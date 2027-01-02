#!/usr/bin/env node
/**
 * Workspace Profile Validator (`scripts/validation/validate-workspace-profile.mjs`).
 *
 * Validates root `workspace-profile.yaml` (`schema_version: "2027.01.23"`)
 * against the repository's 3-dir/2-file layout, `.worktrees` isolation,
 * 3-folder `git-common-dir` runtime, 4-layer AI Agent sandbox, template &
 * public-contract manifests (including containment and SHA-256 digests),
 * autonomy matrix, weekly periodic codification, 4-axis budgets, and R1
 * security policy.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import { assertContainedPath } from "../lib/runtime/workspace-layout.mjs";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const VALID_CADENCES = new Set(["daily", "weekly"]);
const SHA256_HEX = /^[a-f0-9]{64}$/u;
const BUDGET_AXES = [
  "max_steps",
  "max_wall_time_sec",
  "max_tokens",
  "max_cost_usd",
];

function sha256File(absPath) {
  const bytes = fs.readFileSync(absPath);
  return createHash("sha256").update(bytes).digest("hex");
}

function resolveContainedFile(repoRoot, label, relPath, findings) {
  if (typeof relPath !== "string" || relPath.trim() === "") {
    findings.push(`${label} must be a non-empty relative path.`);
    return null;
  }
  if (path.isAbsolute(relPath)) {
    findings.push(`${label} must be a repo-relative path (got ${relPath}).`);
    return null;
  }
  const abs = path.resolve(repoRoot, relPath);
  try {
    assertContainedPath(repoRoot, abs);
  } catch (error) {
    findings.push(`${label} escapes repository root: ${error.message}`);
    return null;
  }
  const stat = fs.lstatSync(abs, { throwIfNoEntry: false });
  if (!stat || !stat.isFile() || stat.isSymbolicLink()) {
    findings.push(`${label} target must exist as a regular file: ${relPath}`);
    return null;
  }
  return abs;
}

/**
 * @param {{ repoRoot?: string }} [options]
 * @returns {{ ok: boolean, findings: string[], profile?: Record<string, any> }}
 */
export function validateWorkspaceProfile({ repoRoot = REPO_ROOT } = {}) {
  const filePath = path.join(repoRoot, "workspace-profile.yaml");
  const findings = [];
  if (!fs.existsSync(filePath)) {
    return {
      ok: false,
      findings: ["workspace-profile.yaml is missing at repository root."],
    };
  }
  let profile;
  try {
    profile = loadYaml(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return {
      ok: false,
      findings: [`workspace-profile.yaml failed to parse: ${error.message}`],
    };
  }
  if (!profile || typeof profile !== "object" || Array.isArray(profile)) {
    return {
      ok: false,
      findings: ["workspace-profile.yaml must be a YAML mapping object."],
    };
  }

  if (profile.schema_version !== "2027.01.23") {
    findings.push(
      `schema_version must be "2027.01.23" (got ${String(profile.schema_version)}).`,
    );
  }
  if (profile.template_hub !== "Project-Template") {
    findings.push(
      `template_hub must be "Project-Template" (got ${String(profile.template_hub)}).`,
    );
  }
  if (profile.repository?.role_purpose !== "static-site") {
    findings.push(
      `repository.role_purpose must be "static-site" (got ${String(profile.repository?.role_purpose)}).`,
    );
  }

  // Validate template-manifest.json (schema, containment, target existence, SHA-256)
  const templateManifestAbs = resolveContainedFile(
    repoRoot,
    "template_manifest_path",
    profile.template_manifest_path,
    findings,
  );
  if (templateManifestAbs) {
    try {
      const manifest = JSON.parse(fs.readFileSync(templateManifestAbs, "utf8"));
      if (
        manifest?.schema_version !== "2027.01.23" ||
        !Array.isArray(manifest?.common_governed_files) ||
        manifest.common_governed_files.length === 0
      ) {
        findings.push(
          "template_manifest_path must declare schema_version 2027.01.23 and non-empty common_governed_files.",
        );
      } else {
        for (const entry of manifest.common_governed_files) {
          const targetAbs = resolveContainedFile(
            repoRoot,
            `template_manifest.common_governed_files[${String(entry?.path)}]`,
            entry?.path,
            findings,
          );
          if (targetAbs && entry?.sha256 !== undefined) {
            if (
              typeof entry.sha256 !== "string" ||
              !SHA256_HEX.test(entry.sha256)
            ) {
              findings.push(
                `template_manifest sha256 for ${entry.path} must be 64-char lowercase hex.`,
              );
            } else {
              const actual = sha256File(targetAbs);
              if (actual !== entry.sha256) {
                findings.push(
                  `template_manifest sha256 drift for ${entry.path}: expected ${entry.sha256}, actual ${actual}.`,
                );
              }
            }
          }
        }
      }
    } catch (error) {
      findings.push(
        `template_manifest_path target is invalid JSON: ${error.message}`,
      );
    }
  }

  // Validate public-contracts.json (schema, containment, non-empty contracts)
  const contractsManifestAbs = resolveContainedFile(
    repoRoot,
    "repository.contracts_manifest",
    profile.repository?.contracts_manifest,
    findings,
  );
  if (contractsManifestAbs) {
    try {
      const contracts = JSON.parse(
        fs.readFileSync(contractsManifestAbs, "utf8"),
      );
      if (
        contracts?.schema_version !== "2027.01.23" ||
        !Array.isArray(contracts?.contracts) ||
        contracts.contracts.length === 0
      ) {
        findings.push(
          "repository.contracts_manifest must declare schema_version 2027.01.23 and non-empty contracts.",
        );
      }
    } catch (error) {
      findings.push(
        `repository.contracts_manifest target is invalid JSON: ${error.message}`,
      );
    }
  }

  const allowedDirs = profile.agent_layout_constraints?.allowed_directories;
  if (
    !Array.isArray(allowedDirs) ||
    JSON.stringify([...allowedDirs].sort()) !==
      JSON.stringify([".agents", ".claude", ".codex"])
  ) {
    findings.push(
      "agent_layout_constraints.allowed_directories must equal [.agents, .claude, .codex].",
    );
  }
  const allowedFiles =
    profile.agent_layout_constraints?.allowed_instruction_files;
  if (
    !Array.isArray(allowedFiles) ||
    JSON.stringify([...allowedFiles].sort()) !==
      JSON.stringify(["AGENTS.md", "CLAUDE.md"])
  ) {
    findings.push(
      "agent_layout_constraints.allowed_instruction_files must equal [AGENTS.md, CLAUDE.md].",
    );
  }
  if (profile.agent_layout_constraints?.worktree_dir !== ".worktrees") {
    findings.push(
      'agent_layout_constraints.worktree_dir must be ".worktrees".',
    );
  }

  const threeFolder = profile.three_folder_runtime ?? {};
  if (
    threeFolder.canonical_root_resolution !== "git-common-dir" ||
    threeFolder.temporary_root !== ".workspace-tmp" ||
    threeFolder.memory_root !== ".workspace-memory" ||
    threeFolder.sessions_root !== ".workspace-sessions" ||
    threeFolder.delete_tmp_on_stop !== true
  ) {
    findings.push(
      "three_folder_runtime must bind git-common-dir, .workspace-tmp, .workspace-memory, .workspace-sessions and delete_tmp_on_stop: true.",
    );
  }

  const sandbox = profile.sandbox ?? {};
  if (
    sandbox.mode !== "workspace-write-scoped" ||
    sandbox.secret_blind !== true ||
    sandbox.network_egress_policy !== "allowlist-only" ||
    sandbox.on_demand_tool_runner !== true
  ) {
    findings.push(
      "sandbox must enforce mode: workspace-write-scoped, secret_blind: true, network_egress_policy: allowlist-only, on_demand_tool_runner: true.",
    );
  }
  resolveContainedFile(
    repoRoot,
    "sandbox.env_schema_path",
    sandbox.env_schema_path,
    findings,
  );
  resolveContainedFile(
    repoRoot,
    "sandbox.runner_path",
    sandbox.runner_path,
    findings,
  );

  const codification = profile.periodic_request_codification ?? {};
  if (!VALID_CADENCES.has(codification.cadence)) {
    findings.push(
      `periodic_request_codification.cadence must be "daily" or "weekly" (got ${String(codification.cadence)}).`,
    );
  }
  if (
    !Number.isInteger(codification.min_recurrence_threshold) ||
    codification.min_recurrence_threshold < 2
  ) {
    findings.push(
      "periodic_request_codification.min_recurrence_threshold must be an integer >= 2.",
    );
  }
  if (
    !Number.isInteger(codification.stale_rule_prune_days) ||
    codification.stale_rule_prune_days < 1
  ) {
    findings.push(
      "periodic_request_codification.stale_rule_prune_days must be a positive integer.",
    );
  }

  const budgets = profile.budgets ?? {};
  if (budgets.max_parallel_agents !== 4) {
    findings.push("budgets.max_parallel_agents must be 4.");
  }
  if (
    budgets.stop_self_heal_max_retries !== 2 ||
    budgets.stop_self_heal_timeout_sec !== 15
  ) {
    findings.push(
      "budgets must enforce stop_self_heal_max_retries: 2 and stop_self_heal_timeout_sec: 15.",
    );
  }
  for (const axis of BUDGET_AXES) {
    if (typeof budgets[axis] !== "number" || budgets[axis] <= 0) {
      findings.push(`budgets.${axis} must be a positive number.`);
    }
  }

  const autonomy = profile.autonomy_policy ?? {};
  for (const key of [
    "autonomous_git_ops",
    "guarded_merge_conditions",
    "require_approval_only_for",
    "hard_deny",
  ]) {
    if (!Array.isArray(autonomy[key]) || autonomy[key].length === 0) {
      findings.push(`autonomy_policy.${key} must be a non-empty list.`);
    }
  }

  const sec = profile.security_updates ?? {};
  const sevs = sec.security_min_severities;
  if (
    !Array.isArray(sevs) ||
    JSON.stringify([...sevs].sort()) !== JSON.stringify(["critical", "high"]) ||
    sec.security_automerge !== false
  ) {
    findings.push(
      "security_updates must enforce security_min_severities: [high, critical] and security_automerge: false (R1).",
    );
  }

  return {
    ok: findings.length === 0,
    findings,
    profile,
  };
}

if (import.meta.main) {
  const result = validateWorkspaceProfile();
  for (const item of result.findings) {
    console.error(`WORKSPACE_PROFILE\t${item}`);
  }
  console.log(`Workspace profile: findings=${result.findings.length}`);
  process.exitCode = result.ok ? 0 : 2;
}
