import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

type Lockfile = {
  packages: Record<string, { version?: string }>;
};

type PackageManifest = {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  overrides: Record<string, string | Record<string, string>>;
};

const lockfilePath = path.resolve(process.cwd(), "package-lock.json");
const lockfile = JSON.parse(fs.readFileSync(lockfilePath, "utf8")) as Lockfile;
const packageJsonPath = path.resolve(process.cwd(), "package.json");
const packageJson = JSON.parse(
  fs.readFileSync(packageJsonPath, "utf8"),
) as PackageManifest;

function parseVersion(version: string): [number, number, number] {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:\+[0-9A-Za-z.-]+)?$/.exec(version);
  if (!match) throw new Error(`Unsupported semantic version: ${version}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function isAtLeastInMajor(
  actual: string,
  floor: string,
  major: number,
): boolean {
  const actualParts = parseVersion(actual!);
  const floorParts = parseVersion(floor);
  return (
    actualParts[0] === major &&
    (actualParts[1] > floorParts[1] ||
      (actualParts[1] === floorParts[1] && actualParts[2] >= floorParts[2]))
  );
}

function expectVersionInPatchedMajor(
  packagePath: string,
  floor: string,
  major: number,
) {
  const actual = lockfile.packages[packagePath]?.version;
  expect(
    actual,
    `${packagePath} must be present in package-lock.json`,
  ).toBeTypeOf("string");
  expect(
    isAtLeastInMajor(actual!, floor, major),
    `${packagePath}@${actual} must be at least ${floor}`,
  ).toBe(true);
}

function expectDeclaredCaretFloor(
  packageName: string,
  floor: string,
  major: number,
) {
  const range = packageJson.dependencies[packageName];
  expect(range, `${packageName} must remain a direct dependency`).toMatch(
    /^\^\d+\.\d+\.\d+$/,
  );
  expect(
    isAtLeastInMajor(range.slice(1), floor, major),
    `${packageName}@${range} must declare at least ^${floor}`,
  ).toBe(true);
}

function isPatchedVitest(version: string): boolean {
  return (
    isAtLeastInMajor(version, "4.1.11", 4) ||
    isAtLeastInMajor(version, "5.0.0", 5)
  );
}

function expectDeclaredPatchedVitest(packageName: string) {
  const range = packageJson.devDependencies[packageName];
  expect(
    range,
    `${packageName} must remain a direct development dependency`,
  ).toMatch(/^\^\d+\.\d+\.\d+$/);
  expect(
    isPatchedVitest(range.slice(1)),
    `${packageName}@${range} must declare a patched stable Vitest floor`,
  ).toBe(true);
}

describe("R-001 dependency remediation floors", () => {
  it("keeps direct dependency declarations above their accepted floors", () => {
    expectDeclaredCaretFloor("js-yaml", "4.3.1", 4);
    // Mermaid 12 (first published 2026-09-10) postdates the 11.16.1 remediation; the floor
    // moves with the accepted major line instead of pinning the old one.
    expectDeclaredCaretFloor("mermaid", "12.3.0", 12);
  });

  it("keeps direct js-yaml on an accepted patched release", () => {
    expectVersionInPatchedMajor("node_modules/js-yaml", "4.3.1", 4);
  });

  it("keeps gray-matter's nested js-yaml on an accepted patched release", () => {
    expectVersionInPatchedMajor(
      "node_modules/gray-matter/node_modules/js-yaml",
      "3.15.1",
      3,
    );
  });

  it("keeps Mermaid on an accepted patched release", () => {
    expectVersionInPatchedMajor("node_modules/mermaid", "12.3.0", 12);
  });

  it("rejects vulnerable floors and prerelease lookalikes", () => {
    expect(isAtLeastInMajor("4.3.0", "4.3.1", 4)).toBe(false);
    expect(isAtLeastInMajor("3.15.0", "3.15.1", 3)).toBe(false);
    expect(isAtLeastInMajor("11.15.0", "11.16.1", 11)).toBe(false);
    expect(() => parseVersion("4.3.1-rc.0")).toThrow();
  });
});

describe("production audit remediation floors", () => {
  for (const [name, floor, major] of [
    ["source-map-js", "1.2.2", 1],
    ["postcss-selector-parser", "7.1.6", 7],
    ["katex", "0.18.2", 0],
    ["argparse", "2.0.1", 2],
  ] as const) {
    it(`keeps every ${name} resolution on its patched floor`, () => {
      const paths = Object.keys(lockfile.packages).filter((packagePath) =>
        packagePath.endsWith(`node_modules/${name}`),
      );
      expect(
        paths.length,
        `${name} must remain in the dependency graph`,
      ).toBeGreaterThan(0);
      for (const packagePath of paths) {
        expectVersionInPatchedMajor(packagePath, floor, major);
      }
    });
  }

  it("removes the unpatched sprintf-js dependency", () => {
    expect(
      Object.keys(lockfile.packages).filter((packagePath) =>
        packagePath.endsWith("node_modules/sprintf-js"),
      ),
    ).toEqual([]);
  });

  it("preserves gray-matter YAML parsing and serialization", () => {
    const require = createRequire(path.join(process.cwd(), "package.json"));
    const matter = require("gray-matter");
    const source =
      "---\ntitle: 테스트\ntags: [one, two]\nenabled: false\n---\nBody\n";
    const parsed = matter(source);
    expect(parsed.data).toEqual({
      title: "테스트",
      tags: ["one", "two"],
      enabled: false,
    });
    expect(matter(matter.stringify(parsed.content, parsed.data)).data).toEqual(
      parsed.data,
    );
  });

  it("preserves the nested js-yaml CLI with argparse's compatibility API", () => {
    const require = createRequire(path.join(process.cwd(), "package.json"));
    const matterRequire = createRequire(
      require.resolve("gray-matter/package.json"),
    );
    const yamlRoot = path.dirname(
      matterRequire.resolve("js-yaml/package.json"),
    );
    const result = spawnSync(
      process.execPath,
      [path.join(yamlRoot, "bin/js-yaml.js")],
      {
        input: "title: 테스트\ncount: 2\n",
        encoding: "utf8",
        timeout: 5000,
      },
    );
    expect(result.error).toBeUndefined();
    expect(result.status, result.stderr).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual({ title: "테스트", count: 2 });
  });
});

// CI does not run npm audit: Dependabot reads the default branch, while these
// floors guard the remediated lockfile against a future vulnerable resolution.
describe("advisory remediation floors", () => {
  it("keeps the eight Dependabot alerts above their patched floors", () => {
    expectDeclaredCaretFloor("next", "16.3.6", 16);
    for (const [name, floor, major] of [
      ["next", "16.3.6", 16],
      ["dompurify", "3.5.0", 3],
      ["fast-uri", "3.1.8", 3],
      ["brace-expansion", "5.0.12", 5],
      ["minimatch", "11.0.10", 11],
    ] as const) {
      const paths = Object.keys(lockfile.packages).filter((packagePath) =>
        packagePath.endsWith(`node_modules/${name}`),
      );
      expect(paths, `${name} must be present in the lockfile`).not.toEqual([]);
      for (const packagePath of paths) {
        expectVersionInPatchedMajor(packagePath, floor, major);
      }
    }
    for (const name of ["dompurify", "fast-uri", "brace-expansion"]) {
      expect(packageJson.dependencies).not.toHaveProperty(name);
      expect(packageJson.devDependencies).not.toHaveProperty(name);
    }
  });

  it("keeps every fflate resolution out of the ZIP64 infinite-loop range", () => {
    const offenders = Object.entries(lockfile.packages)
      .filter(([packagePath]) =>
        /(^|\/)node_modules\/fflate$/.test(packagePath),
      )
      .filter(([, entry]) => {
        const [major, minor, patch] = parseVersion(entry.version!);
        return major === 0 && minor === 7 && patch < 5;
      })
      .map(([packagePath, entry]) => `${packagePath}@${entry.version}`);
    expect(
      offenders,
      "GHSA-px8p-9vwx-vf98 affects fflate >=0.7.0 <0.7.5",
    ).toEqual([]);
  });

  it("pins the opentype.js override that produces the patched fflate", () => {
    const override = packageJson.overrides["@shuding/opentype.js"];
    expect(typeof override).toBe("object");
    expect((override as Record<string, string>).fflate).toBe("^0.7.5");
  });

  it("keeps the Vitest surfaces above the mocker path-traversal floor", () => {
    for (const name of ["vitest", "@vitest/ui", "@vitest/coverage-v8"]) {
      expectDeclaredPatchedVitest(name);
    }
    const version = lockfile.packages["node_modules/@vitest/mocker"]?.version;
    expect(version).toBeTypeOf("string");
    expect(isPatchedVitest(version!)).toBe(true);
    expect(isPatchedVitest("4.1.10")).toBe(false);
    expect(isPatchedVitest("4.1.11")).toBe(true);
    expect(isPatchedVitest("5.0.0")).toBe(true);
    expect(() => isPatchedVitest("5.0.0-beta.1")).toThrow();
  });

  it("keeps baseline-browser-mapping above its denial-of-service floor", () => {
    expectVersionInPatchedMajor(
      "node_modules/baseline-browser-mapping",
      "2.11.0",
      2,
    );
  });
});
