import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(file, "utf8");

describe("Runtime version pins", () => {
  it("names one Node major in every pin", () => {
    const major = read(".nvmrc").trim();
    // .codex/hook-runner.sh looks up a bare major.
    expect(major).toMatch(/^\d+$/);
    expect(read(".node-version").trim()).toBe(major);

    const { engines, packageManager } = JSON.parse(read("package.json"));
    expect(engines.node).toMatch(new RegExp(`^>=${major}\\.`));
    expect(packageManager).toMatch(
      new RegExp(`^npm@${engines.npm.replace(">=", "")}\\.`),
    );
  });

  it("lets every workflow read the Node pin", () => {
    const workflows = readdirSync(".github/workflows")
      .map((file) => read(`.github/workflows/${file}`))
      .join("\n");
    const setups = workflows.match(/uses: actions\/setup-node@/g) ?? [];
    const pins = workflows.match(/node-version-file: "\.nvmrc"/g) ?? [];
    expect(setups.length).toBeGreaterThan(0);
    expect(pins).toHaveLength(setups.length);
    expect(workflows).not.toMatch(/node-version:/);
  });
});
