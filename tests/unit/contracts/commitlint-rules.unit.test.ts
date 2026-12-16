import lint from "@commitlint/lint";
import load from "@commitlint/load";
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
const { parser, toConventionalChangelogFormat } = createRequire(
  path.resolve("package.json"),
)("@conventional-commits/parser");
import { commitTypes as types } from "../../../scripts/lib/git/commit-message-contract.mjs";

// These cases execute Commitlint, so they belong to the web package that owns
// the configuration and resolves the engine. Vitest runs with web/ as its root.
// The repository-governance cases that only read tracked text moved to
// tests/ci/git-commit-policy.test.mjs, which the fast governance tier runs.
const commitlint = await load({}, { cwd: process.cwd() });
const validateCommit = (message: string) =>
  lint(message, commitlint.rules, {
    defaultIgnores: commitlint.defaultIgnores,
    parserOpts: commitlint.parserPreset?.parserOpts as never,
    plugins: commitlint.plugins,
  });

describe("commitlint rules", () => {
  it("uses trusted configuration despite candidate module/config shadowing", () => {
    const candidate = mkdtempSync(path.join(os.tmpdir(), "commitlint shadow "));
    try {
      writeFileSync(
        path.join(candidate, "commitlint.config.ts"),
        'throw new Error("candidate must not execute");\n',
      );
      writeFileSync(
        path.join(candidate, "node.js"),
        'throw new Error("candidate must not execute");\n',
      );
      const result = spawnSync(
        process.execPath,
        [
          path.resolve("node_modules/@commitlint/cli/cli.js"),
          "--config",
          path.resolve("commitlint.config.ts"),
        ],
        {
          cwd: candidate,
          input: "docs: explanation\n",
          encoding: "utf8",
          timeout: 10000,
        },
      );
      expect(result.error).toBeUndefined();
      expect(result.status, result.stderr).toBe(0);
    } finally {
      rmSync(candidate, { recursive: true, force: true });
    }
  });
  it("enforces a 75-character whole header, including type and scope", async () => {
    const prefix = "docs(contract): ";
    const validHeader = `${prefix}A${"a".repeat(74 - prefix.length)}`;
    const invalidHeader = `${validHeader}a`;

    expect(validHeader).toHaveLength(75);
    expect((await validateCommit(validHeader)).valid).toBe(true);
    expect(invalidHeader).toHaveLength(76);
    expect((await validateCommit(invalidHeader)).valid).toBe(false);
  });

  it("accepts language-neutral subjects and the existing release example", async () => {
    expect((await validateCommit("deps(web): Update dependencies")).valid).toBe(
      true,
    );
    expect((await validateCommit("unknown: Update dependencies")).valid).toBe(
      false,
    );
    expect((await validateCommit("docs: update commit guidance")).valid).toBe(
      true,
    );
    expect((await validateCommit("release: v0.2.9")).valid).toBe(true);
  });

  it("keeps structural Merge and Revert exceptions without default ignores", async () => {
    expect((await validateCommit("Merge branch 'dev'")).valid).toBe(true);
    expect(
      (await validateCommit('Revert "docs: Update commit guidance"')).valid,
    ).toBe(true);
  });

  const cases: [string, boolean][] = [
    ["\ufeffdocs: explanation", false],
    ["docs: " + "a".repeat(69) + "\ufeff", false],
    ["docs: \u0085", false],
    ["docs: \u0085explanation", false],
    ["docs: valid \ufeff text", true],
    ["\u0085docs: explanation\u0085", true],
    [
      "docs: explanation\n\nbody\n\nRefs: #42\nCo-authored-by: Example <example@example.invalid>",
      true,
    ],
    [
      "docs: explanation\n\nBREAKING CHANGE: first line\ncontinuation\nRefs: #42",
      true,
    ],
    ["docs: explanation\n\nbody\nRefs: #42", false],
    ["docs: explanation\n\nbody\n\nRefs: #42", true],
    ...types.map((type): [string, boolean] => [
      `${type}(web): 설명 수리`,
      true,
    ]),
    ["docs: update guidance", true],
    ["release: v0.2.9", true],
    ["feat(reader)!: change contract", true],
    ["fix(reader): change contract\n\nBREAKING CHANGE: output changes", true],
    ["docs: " + "🙂".repeat(69), true],
    ["docs: " + "🙂".repeat(70), false],
    ["docs: 설명\r\n\r\n본문\r\n", true],
    ["docs: " + "a".repeat(69) + "\r\n\r\nbody", true],
    ["docs: " + "a".repeat(70) + "\r\n\r\nbody", false],
    ["docs: explanation\r\n\r\nbody\r\n\r\nRefs: #42", true],
    ["docs: explanation\r\n\r\nbody\r\nRefs: #42", false],
    ["docs: explanation\rbody", false],
    [
      "docs: explanation\n# comment\n# ------------------------ >8 ------------------------\ndiff --git a/b b/b",
      true,
    ],
    ["docs: explanation\nbody without blank line", false],
    ["unknown: explanation", false],
    ["docs: ", false],
    ["docs: .", false],
    ["docs: explanation.", false],
    ["docs(): explanation", false],
    ["fixup! docs: explanation", false],
    ["squash! docs: explanation", false],
    ["Merge arbitrary text", false],
    ["Revert arbitrary text", false],
    ["Merge branch 'dev'", true],
    ['Revert "docs: explanation"', true],
    ["Merge pull request #123 from owner/topic", true],
    ["Merge branch '" + "x".repeat(80) + "'", true],
  ];
  it.each(cases)(
    "enforces the message contract: %s",
    async (message, expected) => {
      expect((await validateCommit(message)).valid).toBe(expected);
    },
  );

  it.each(types)(
    "release parser reads type/scope/subject: %s",
    async (type) => {
      const message = `${type}(reader): 설명 수리`;
      expect((await validateCommit(message)).valid).toBe(true);
      const result = toConventionalChangelogFormat(parser(message));
      expect(result.type).toBe(type);
      expect(result.scope).toBe("reader");
      expect(result.subject).toBe("설명 수리");
    },
  );
  it.each([
    "feat(reader)!: change output",
    "fix(reader): change output\n\nBREAKING CHANGE: output changes",
  ])("release parser preserves breaking marker: %s", (message) => {
    expect(
      toConventionalChangelogFormat(parser(message)).notes,
    ).not.toHaveLength(0);
  });
});
