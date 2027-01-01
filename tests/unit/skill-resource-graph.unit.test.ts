import {
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  renderClaudeSkillMirrorFile,
  validateCodexSkillInterface,
  validateGovernanceSkillLayout,
} from "../../scripts/lib/runtime/governance-skill-contract.mjs";
import { validateSkillResourceGraph } from "../../scripts/lib/runtime/skill-resource-graph.mjs";
import { materializeSkillProviderLinks } from "../../scripts/setup/materialize-skill-provider-links.mjs";

describe("skill resource graph and provider mirrors", () => {
  it("follows every way a Skill script can load a file", async () => {
    const repoRoot = mkdtempSync(join(tmpdir(), "skill-graph-"));
    try {
      const scripts = join(repoRoot, "skill", "scripts");
      mkdirSync(scripts, { recursive: true });
      writeFileSync(
        join(repoRoot, "skill", "SKILL.md"),
        "[run](scripts/a.mjs)",
      );
      for (const load of [
        'import "./gone.mjs";',
        'export * from "./gone.mjs";',
        'await import("./gone.mjs");',
        'require("./gone.mjs");',
        'new URL("./gone.mjs", import.meta.url);',
      ]) {
        writeFileSync(join(scripts, "a.mjs"), load);
        const { findings } = await validateSkillResourceGraph({
          repoRoot,
          skillRoot: "skill",
        });
        expect(
          findings.map(({ code, path }) => `${code} ${path}`),
          load,
        ).toEqual(["SKILL_RESOURCE_MISSING scripts/gone.mjs"]);
      }
    } finally {
      rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it("admits agents/openai.yaml without flagging SKILL_RESOURCE_ORPHAN", async () => {
    const repoRoot = mkdtempSync(join(tmpdir(), "skill-codex-meta-"));
    try {
      mkdirSync(join(repoRoot, "skill", "agents"), { recursive: true });
      writeFileSync(join(repoRoot, "skill", "SKILL.md"), "# Skill\n");
      writeFileSync(
        join(repoRoot, "skill", "agents", "openai.yaml"),
        'interface:\n  display_name: "Skill"\n  short_description: "Test skill"\n  default_prompt: "Use $skill"\npolicy:\n  allow_implicit_invocation: true\n',
      );
      const { findings } = await validateSkillResourceGraph({
        repoRoot,
        skillRoot: "skill",
      });
      expect(findings).toEqual([]);
    } finally {
      rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it("validates Codex agents/openai.yaml schema strictly", () => {
    const valid = [
      "interface:",
      '  display_name: "Sample Skill"',
      '  short_description: "Validates sample contracts."',
      '  default_prompt: "Use $sample-skill to validate contracts."',
      "policy:",
      "  allow_implicit_invocation: true",
    ].join("\n");
    expect(
      validateCodexSkillInterface({ text: valid, skillName: "sample-skill" }),
    ).toEqual([]);

    const wrongPrompt = valid.replace("$sample-skill", "$other-skill");
    expect(
      validateCodexSkillInterface({
        text: wrongPrompt,
        skillName: "sample-skill",
      }).map(({ code }) => code),
    ).toEqual(["SKILL_CODEX_INTERFACE"]);

    const badPolicy = valid.replace("true", '"yes"');
    expect(
      validateCodexSkillInterface({
        text: badPolicy,
        skillName: "sample-skill",
      }).map(({ code }) => code),
    ).toEqual(["SKILL_CODEX_INTERFACE"]);
  });

  it("materializes regular-file Claude mirrors and detects drift", async () => {
    const repoRoot = mkdtempSync(join(tmpdir(), "skill-mirror-"));
    try {
      const skillDir = join(repoRoot, ".agents", "skills", "demo-skill");
      mkdirSync(join(skillDir, "agents"), { recursive: true });
      mkdirSync(join(repoRoot, ".agents", "governance"), { recursive: true });
      mkdirSync(join(repoRoot, ".claude", "skills"), { recursive: true });
      writeFileSync(
        join(repoRoot, ".agents", "governance", "agent-operation.md"),
        "# Agent Operation\n",
      );
      writeFileSync(
        join(skillDir, "SKILL.md"),
        "# Demo\n\nSee [Op](../../governance/agent-operation.md#rule).\n",
      );
      writeFileSync(
        join(skillDir, "agents", "openai.yaml"),
        [
          "interface:",
          '  display_name: "Demo Skill"',
          '  short_description: "Demo skill for mirror tests."',
          '  default_prompt: "Use $demo-skill for testing."',
          "policy:",
          "  allow_implicit_invocation: true",
        ].join("\n") + "\n",
      );
      // Simulate a plain-text Windows symlink checkout stub in .claude/skills/demo-skill.
      writeFileSync(
        join(repoRoot, ".claude", "skills", "demo-skill"),
        "../../.agents/skills/demo-skill",
      );

      const before = await materializeSkillProviderLinks({
        repoRoot,
        write: false,
      });
      expect(before.exitCode).toBe(1);

      const written = await materializeSkillProviderLinks({
        repoRoot,
        write: true,
      });
      expect(written.exitCode).toBe(0);
      expect(
        lstatSync(
          join(repoRoot, ".claude", "skills", "demo-skill"),
        ).isDirectory(),
      ).toBe(true);
      expect(
        lstatSync(
          join(repoRoot, ".claude", "skills", "demo-skill"),
        ).isSymbolicLink(),
      ).toBe(false);

      const layoutOk = await validateGovernanceSkillLayout({ repoRoot });
      expect(layoutOk.findings).toEqual([]);
      expect(
        readFileSync(
          join(repoRoot, ".claude", "skills", "demo-skill", "SKILL.md"),
          "utf8",
        ),
      ).toContain("[Op](../../../.agents/governance/agent-operation.md#rule)");

      // Introduce an extra empty subdirectory and verify drift detection & cleanup.
      mkdirSync(
        join(repoRoot, ".claude", "skills", "demo-skill", "stale-empty"),
        { recursive: true },
      );
      const extraDirLayout = await validateGovernanceSkillLayout({ repoRoot });
      expect(extraDirLayout.findings.map(({ code }) => code)).toEqual([
        "SKILL_PROVIDER_LINK",
      ]);
      const extraDirCheck = await materializeSkillProviderLinks({
        repoRoot,
        write: false,
      });
      expect(extraDirCheck.exitCode).toBe(1);
      const extraDirRepaired = await materializeSkillProviderLinks({
        repoRoot,
        write: true,
      });
      expect(extraDirRepaired.exitCode).toBe(0);

      // Introduce byte drift in the mirror and verify detection.
      writeFileSync(
        join(repoRoot, ".claude", "skills", "demo-skill", "SKILL.md"),
        "# Drifted\n",
      );
      const drifted = await validateGovernanceSkillLayout({ repoRoot });
      expect(drifted.findings.map(({ code }) => code)).toEqual([
        "SKILL_PROVIDER_LINK",
      ]);
    } finally {
      rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it("handles angle-bracket destinations, exact root boundaries, fences, and inline code in Claude mirrors", () => {
    const input = [
      "See [Scopes](<../../governance/scopes.md#s>) and [Agents](../..).",
      "Keep [Self](.) and inline `[NotRewritten](../../governance/scopes.md)`.",
      "Inline triple ```code``` followed by [Real](../../roles/README.md).",
      "````md",
      "```",
      "[InsideFourFence](../../governance/scopes.md)",
      "```",
      "````",
      "After fence [After](../../governance/harness.md).",
    ].join("\n");
    const output = renderClaudeSkillMirrorFile({
      skillName: "demo-skill",
      relativePath: "SKILL.md",
      bytes: Buffer.from(input, "utf8"),
    }).toString("utf8");

    expect(output).toContain(
      "[Scopes](<../../../.agents/governance/scopes.md#s>)",
    );
    expect(output).toContain("[Agents](../../../.agents)");
    expect(output).toContain("[Self](.)");
    expect(output).toContain("`[NotRewritten](../../governance/scopes.md)`");
    expect(output).toContain(
      "Inline triple ```code``` followed by [Real](../../../.agents/roles/README.md).",
    );
    expect(output).toContain("[InsideFourFence](../../governance/scopes.md)");
    expect(output).toContain(
      "[After](../../../.agents/governance/harness.md).",
    );

    const nested = renderClaudeSkillMirrorFile({
      skillName: "demo-skill",
      relativePath: "references/guide.md",
      bytes: Buffer.from("[SkillRoot](..)", "utf8"),
    }).toString("utf8");
    expect(nested).toBe("[SkillRoot](..)");
  });
});
