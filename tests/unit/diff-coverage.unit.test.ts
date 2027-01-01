import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  evaluateDiffCoverage,
  formatDiffCoverageSummary,
  isCoverableSourcePath,
  normalizeRepoRelativePath,
  parseChangedLinesFromDiff,
  runDiffCoverageCli,
} from "../../scripts/audit/check-diff-coverage.mjs";

describe("PR diff line coverage gate", () => {
  it("parses added and modified line ranges from unified -U0 diffs", () => {
    const diff = [
      "diff --git a/src/lib/sample.ts b/src/lib/sample.ts",
      "--- a/src/lib/sample.ts",
      "+++ b/src/lib/sample.ts",
      "@@ -10,0 +11,3 @@",
      "+line 11",
      "+line 12",
      "+line 13",
      "@@ -20,2 +23,0 @@",
      "-deleted only",
      "@@ -30 +31 @@",
      "+single line",
      "+ ++ b/src/lib/spoofed.ts",
      "diff --git a/src/lib/removed.ts b/src/lib/removed.ts",
      "--- a/src/lib/removed.ts",
      "+++ /dev/null",
      "@@ -1,5 +0,0 @@",
      "-gone",
    ].join("\n");

    const parsed = parseChangedLinesFromDiff(diff);
    expect([...(parsed.get("src/lib/sample.ts") ?? [])]).toEqual([
      11, 12, 13, 31,
    ]);
    expect(parsed.has("src/lib/spoofed.ts")).toBe(false);
    expect(parsed.has("src/lib/removed.ts")).toBe(false);
  });

  it("never lets an executed enclosing compound statement mask uncovered inner branch statements", () => {
    const coverageMap = {
      "/repo/src/lib/branch.ts": {
        statementMap: {
          "0": { start: { line: 10 }, end: { line: 20 } },
          "1": { start: { line: 12 }, end: { line: 12 } },
        },
        s: { "0": 1, "1": 0 },
      },
    };
    const res = evaluateDiffCoverage({
      changedLinesByFile: new Map([["src/lib/branch.ts", new Set([10, 12])]]),
      coverageMap,
      repoRoot: "/repo",
      threshold: 80,
    });
    expect(res.passed).toBe(false);
    expect(res.pct).toBe(50);
    expect(res.fileReports[0]?.uncoveredLines).toEqual([12]);
  });

  it("filters coverable source files and excludes generated, type, and test files", () => {
    expect(isCoverableSourcePath("src/lib/seo.ts")).toBe(true);
    expect(isCoverableSourcePath("src/components/Header.tsx")).toBe(true);
    expect(isCoverableSourcePath("scripts/audit/check-diff-coverage.mjs")).toBe(
      true,
    );
    expect(isCoverableSourcePath("src/generated/image-manifest.json")).toBe(
      false,
    );
    expect(isCoverableSourcePath("src/types/global.d.ts")).toBe(false);
    expect(isCoverableSourcePath("scripts/lib/foo.test.mjs")).toBe(false);
    expect(isCoverableSourcePath("docs/00.workspace/README.md")).toBe(false);
  });

  it("passes at or above threshold, fails below threshold, and passes cleanly on 0 executable lines", () => {
    const repoRoot = "/repo";
    const coverageMap = {
      "/repo/src/lib/sample.ts": {
        statementMap: {
          "0": { start: { line: 10 }, end: { line: 10 } },
          "1": { start: { line: 11 }, end: { line: 11 } },
          "2": { start: { line: 12 }, end: { line: 12 } },
          "3": { start: { line: 13 }, end: { line: 13 } },
          "4": { start: { line: 14 }, end: { line: 14 } },
        },
        s: { "0": 1, "1": 1, "2": 1, "3": 1, "4": 0 },
      },
    };

    const passing = evaluateDiffCoverage({
      changedLinesByFile: new Map([
        ["src/lib/sample.ts", new Set([10, 11, 12, 13, 14])],
      ]),
      coverageMap,
      repoRoot,
      threshold: 80,
    });
    expect(passing.passed).toBe(true);
    expect(passing.pct).toBe(80);
    expect(passing.fileReports[0]?.uncoveredLines).toEqual([14]);

    const failing = evaluateDiffCoverage({
      changedLinesByFile: new Map([["src/lib/sample.ts", new Set([13, 14])]]),
      coverageMap,
      repoRoot,
      threshold: 80,
    });
    expect(failing.passed).toBe(false);
    expect(failing.pct).toBe(50);

    const zeroExec = evaluateDiffCoverage({
      changedLinesByFile: new Map([["src/lib/sample.ts", new Set([1, 2])]]),
      coverageMap,
      repoRoot,
      threshold: 80,
    });
    expect(zeroExec.passed).toBe(true);
    expect(zeroExec.totalExecutableLines).toBe(0);
    expect(zeroExec.pct).toBe(100);

    const summary = formatDiffCoverageSummary(failing);
    expect(summary).toContain("FAIL");
    expect(summary).toContain("src/lib/sample.ts");
    expect(summary).toContain("14");
    expect(normalizeRepoRelativePath("/repo/src/lib/sample.ts", repoRoot)).toBe(
      "src/lib/sample.ts",
    );
  });

  it("handles CLI arguments, missing reports, step summaries, and threshold failures", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "diff-cov-cli-"));
    try {
      const logs: string[] = [];
      const errors: string[] = [];
      const sha = "a".repeat(40);

      expect(
        runDiffCoverageCli({
          argv: ["--base-sha", sha],
          repoRoot: dir,
          log: (m) => logs.push(m),
          error: (m) => errors.push(m),
        }),
      ).toBe(2);

      expect(
        runDiffCoverageCli({
          argv: ["--base"],
          repoRoot: dir,
          log: (m) => logs.push(m),
          error: (m) => errors.push(m),
        }),
      ).toBe(2);

      expect(
        runDiffCoverageCli({
          argv: ["--threshold", "120"],
          repoRoot: dir,
          log: (m) => logs.push(m),
          error: (m) => errors.push(m),
        }),
      ).toBe(2);

      expect(
        runDiffCoverageCli({
          argv: ["--base", "not-a-sha"],
          repoRoot: dir,
          log: (m) => logs.push(m),
          error: (m) => errors.push(m),
        }),
      ).toBe(0);

      expect(
        runDiffCoverageCli({
          argv: ["--base", sha, "--coverage", "missing.json"],
          repoRoot: dir,
          log: (m) => logs.push(m),
          error: (m) => errors.push(m),
        }),
      ).toBe(1);

      const covFile = path.join(dir, "cov.json");
      const summaryFile = path.join(dir, "summary.md");
      writeFileSync(
        covFile,
        JSON.stringify({
          [path.join(dir, "src", "a.ts")]: {
            statementMap: {
              "0": { start: { line: 1 }, end: { line: 1 } },
              "1": { start: { line: 2 }, end: { line: 2 } },
            },
            s: { "0": 1, "1": 0 },
          },
        }),
      );
      const diff = [
        "diff --git a/src/a.ts b/src/a.ts",
        "+++ b/src/a.ts",
        "@@ -0,0 +1,2 @@",
        "diff --git a/src/untracked.ts b/src/untracked.ts",
        "+++ b/src/untracked.ts",
        "@@ -0,0 +1,1 @@",
      ].join("\n");

      expect(
        runDiffCoverageCli({
          argv: ["--base", sha, "--coverage", covFile, "--threshold", "50"],
          repoRoot: dir,
          stepSummaryPath: summaryFile,
          getDiff: () => diff,
          log: (m) => logs.push(m),
          error: (m) => errors.push(m),
        }),
      ).toBe(0);
      expect(readFileSync(summaryFile, "utf8")).toContain("src/untracked.ts");

      expect(
        runDiffCoverageCli({
          argv: ["--base", sha, "--coverage", covFile, "--threshold", "80"],
          repoRoot: dir,
          getDiff: () => diff,
          log: (m) => logs.push(m),
          error: (m) => errors.push(m),
        }),
      ).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
