import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(file, "utf8");
const CHARTER = read(
  "docs/00.workspace/05.environment/0002-environment-charter.md",
);
const EXACT = /^\d+\.\d+\.\d+$/;

describe("Runtime version pins", () => {
  it("names one exact Node version in every pin", () => {
    const node = read(".nvmrc").trim();
    expect(node).toMatch(EXACT);
    expect(read(".node-version").trim()).toBe(node);
    expect(CHARTER).toContain(`| \`${node}\` (\`.nvmrc\``);

    const { engines, packageManager } = JSON.parse(read("package.json"));
    expect(engines.node).toBe(`>=${node}`);
    expect(packageManager).toMatch(
      new RegExp(`^npm@${engines.npm.replace(">=", "")}\\.`),
    );
  });

  it("names one exact Python version", () => {
    const python = read(".python-version").trim();
    expect(python).toMatch(EXACT);
    expect(CHARTER).toContain(`| \`${python}\`,`);
  });

  it("compiles and lints against one ECMAScript version", () => {
    const { target, lib } = JSON.parse(read("tsconfig.json")).compilerOptions;
    expect(target).toMatch(/^ES20\d\d$/);
    expect(lib).toContain(target.toLowerCase());
    expect(read("eslint.config.mjs")).toContain(
      `ecmaVersion: ${target.slice(2)}`,
    );
    expect(CHARTER).toContain(`\`${target}\``);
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
