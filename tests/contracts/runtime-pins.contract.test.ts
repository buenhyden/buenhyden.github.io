import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (file: string) => readFileSync(file, "utf8");
const CHARTER = read(
  "docs/00.workspace/05.environment/0002-environment-charter.md",
);

describe("Runtime version pins", () => {
  it("names one Node major in every pin", () => {
    const node = read(".nvmrc").trim();
    // .codex/hook-runner.sh looks up a bare major.
    expect(node).toMatch(/^\d+$/);
    expect(read(".node-version").trim()).toBe(node);
    expect(CHARTER).toContain(`| \`${node}\` (\`.nvmrc\``);

    const { engines, packageManager } = JSON.parse(read("package.json"));
    expect(engines.node).toBe(`${node}.x`);
    // Scripts run through import.meta.main, which older releases leave undefined.
    expect(Number(node)).toBeGreaterThanOrEqual(26);
    const major = (range: string) => /(\d+)/.exec(range)?.[1];
    expect(packageManager).toMatch(/^npm@\d+\.\d+\.\d+$/);
    expect(major(packageManager)).toBe(major(engines.npm));
  });

  it("names one Python minor", () => {
    const python = read(".python-version").trim();
    expect(python).toMatch(/^3\.\d+$/);
    expect(CHARTER).toContain(`| \`${python}\`,`);
  });

  it("compiles and lints against one ECMAScript version", () => {
    const { target, lib } = JSON.parse(read("tsconfig.json")).compilerOptions;
    expect(target).toMatch(/^ES20\d\d$/);
    expect(lib.filter((name: string) => /^es/i.test(name))).toEqual([
      target.toLowerCase(),
    ]);
    expect(JSON.parse(read(".oxlintrc.json")).env[target.toLowerCase()]).toBe(
      true,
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
