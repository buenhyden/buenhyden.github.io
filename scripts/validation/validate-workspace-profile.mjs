#!/usr/bin/env node
/**
 * Workspace Profile Validator (`scripts/validation/validate-workspace-profile.mjs`).
 *
 * Validates root `workspace-profile.yaml` (`schema_version: "2027.01.3"`)
 * against the repository's 3-dir/2-file layout, 3-folder runtime, autonomy
 * matrix, weekly periodic codification, 4-axis budgets, and R1 security policy.
 */
import fs from "node:fs";
import path from "node:path";
import { load as loadYaml } from "js-yaml";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const VALID_CADENCES = new Set(["daily", "weekly"]);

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
  if (!profile || typeof profile !== "object") {
    return {
      ok: false,
      findings: ["workspace-profile.yaml must be an object."],
    };
  }

  if (profile.schema_version !== "2027.01.3") {
    findings.push(
      `schema_version must be "2027.01.3" (got ${String(profile.schema_version)}).`,
    );
  }
  if (profile.repository?.role_purpose !== "static-site") {
    findings.push(
      `repository.role_purpose must be "static-site" (got ${String(profile.repository?.role_purpose)}).`,
    );
  }

  const allowedDirs =
    profile.agent_layout_constraints?.allowed_directories ?? [];
  if (
    JSON.stringify([...allowedDirs].sort()) !==
    JSON.stringify([".agents", ".claude", ".codex"])
  ) {
    findings.push(
      "agent_layout_constraints.allowed_directories must equal [.agents, .claude, .codex].",
    );
  }
  const allowedFiles =
    profile.agent_layout_constraints?.allowed_instruction_files ?? [];
  if (
    JSON.stringify([...allowedFiles].sort()) !==
    JSON.stringify(["AGENTS.md", "CLAUDE.md"])
  ) {
    findings.push(
      "agent_layout_constraints.allowed_instruction_files must equal [AGENTS.md, CLAUDE.md].",
    );
  }

  const threeFolder = profile.three_folder_runtime ?? {};
  if (
    threeFolder.temporary_root !== ".workspace-tmp" ||
    threeFolder.memory_root !== ".workspace-memory" ||
    threeFolder.sessions_root !== ".workspace-sessions" ||
    threeFolder.delete_tmp_on_stop !== true
  ) {
    findings.push(
      "three_folder_runtime must bind .workspace-tmp, .workspace-memory, .workspace-sessions and delete_tmp_on_stop: true.",
    );
  }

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

  const sec = profile.security_updates ?? {};
  const sevs = sec.security_min_severities ?? [];
  if (
    JSON.stringify([...sevs].sort()) !== JSON.stringify(["critical", "high"]) ||
    sec.security_automerge !== false
  ) {
    findings.push(
      "security_updates must declare security_min_severities: [high, critical] and security_automerge: false.",
    );
  }

  return { ok: findings.length === 0, findings, profile };
}

if (import.meta.main) {
  const result = validateWorkspaceProfile();
  for (const item of result.findings)
    console.error(`WORKSPACE_PROFILE\t${item}`);
  console.log(`Workspace profile: findings=${result.findings.length}`);
  process.exitCode = result.ok ? 0 : 2;
}
