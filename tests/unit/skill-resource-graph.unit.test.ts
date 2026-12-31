import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { validateSkillResourceGraph } from "../../scripts/lib/runtime/skill-resource-graph.mjs";

it("follows every way a Skill script can load a file", async () => {
  const repoRoot = mkdtempSync(join(tmpdir(), "skill-graph-"));
  try {
    const scripts = join(repoRoot, "skill", "scripts");
    mkdirSync(scripts, { recursive: true });
    writeFileSync(join(repoRoot, "skill", "SKILL.md"), "[run](scripts/a.mjs)");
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
