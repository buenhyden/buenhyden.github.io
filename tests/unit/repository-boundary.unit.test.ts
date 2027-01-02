import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { auditRepositoryBoundary } from "../../scripts/validation/validate-repository-boundary.mjs";

function initRepo(dir: string) {
  execFileSync("git", ["init", "-q"], { cwd: dir });
  execFileSync("git", ["config", "user.email", "test@example.com"], {
    cwd: dir,
  });
  execFileSync("git", ["config", "user.name", "Test"], { cwd: dir });
}

function stageSymlink(dir: string, repoPath: string, target: string) {
  const hash = execFileSync("git", ["hash-object", "-w", "--stdin"], {
    cwd: dir,
    input: target,
    encoding: "utf8",
  }).trim();
  execFileSync(
    "git",
    ["update-index", "--add", "--cacheinfo", `120000,${hash},${repoPath}`],
    { cwd: dir },
  );
}

describe("repository boundary validator", () => {
  it("flags tracked dangling symlinks under forbidden roots and symlinks under governed docs", () => {
    const repoRoot = mkdtempSync(join(tmpdir(), "boundary-test-"));
    try {
      initRepo(repoRoot);
      mkdirSync(join(repoRoot, "docs"), { recursive: true });
      writeFileSync(join(repoRoot, "docs", "clean.md"), "# Clean\n");
      execFileSync("git", ["add", "docs/clean.md"], { cwd: repoRoot });

      // Dangling symlinks tracked in git index under forbidden roots and symlinks under governed docs must be caught.
      stageSymlink(repoRoot, "00_System/leak.md", "/nonexistent/target");
      stageSymlink(repoRoot, "api/worker.ts", "/nonexistent/worker");
      stageSymlink(repoRoot, "docs/leak.md", "../../outside.md");

      const first = auditRepositoryBoundary({ repoRoot });
      expect(first.findings).toEqual(
        expect.arrayContaining([
          expect.stringContaining("00_System/leak.md"),
          expect.stringContaining("api/worker.ts"),
          expect.stringContaining("docs/leak.md\tsymbolic link is forbidden"),
        ]),
      );

      // A real symlink (or symlink entry when materialized) under docs/ is refused if present.
      const cleanRoot = mkdtempSync(join(tmpdir(), "boundary-clean-"));
      try {
        initRepo(cleanRoot);
        mkdirSync(join(cleanRoot, "docs"), { recursive: true });
        writeFileSync(join(cleanRoot, "docs", "ok.md"), "# OK\n");
        execFileSync("git", ["add", "docs/ok.md"], { cwd: cleanRoot });
        expect(
          auditRepositoryBoundary({ repoRoot: cleanRoot }).findings,
        ).toEqual([]);
      } finally {
        rmSync(cleanRoot, { recursive: true, force: true });
      }
    } finally {
      rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it("blocks forbidden legacy agent directories and non-allowed instruction markdown files without duplicate findings", () => {
    const repoRoot = mkdtempSync(join(tmpdir(), "boundary-agent-layout-"));
    try {
      initRepo(repoRoot);
      mkdirSync(join(repoRoot, ".agent", "rules"), { recursive: true });
      mkdirSync(join(repoRoot, "src", ".cursor", "rules"), { recursive: true });
      mkdirSync(join(repoRoot, "src", "CODEX.md"), { recursive: true });
      mkdirSync(join(repoRoot, "docs", "00.workspace", "02.architecture"), {
        recursive: true,
      });
      mkdirSync(join(repoRoot, ".agents", "agents"), { recursive: true });
      writeFileSync(join(repoRoot, ".agent", "rules", "old.md"), "# Old\n");
      writeFileSync(
        join(repoRoot, "src", ".cursor", "rules", "r.mdc"),
        "# Cursor\n",
      );
      writeFileSync(
        join(repoRoot, "src", "CODEX.md", "notes.md"),
        "# Nested\n",
      );
      writeFileSync(join(repoRoot, "GEMINI.md"), "# Legacy\n");
      writeFileSync(
        join(repoRoot, "src", "AGENTS.override.md"),
        "# Override\n",
      );
      writeFileSync(join(repoRoot, "CLAUDE.local.md"), "# Local\n");
      writeFileSync(join(repoRoot, "AGENTS.md"), "# Allowed\n");
      writeFileSync(join(repoRoot, "CLAUDE.md"), "@AGENTS.md\n");
      writeFileSync(
        join(repoRoot, "docs", "00.workspace", "02.architecture", "README.md"),
        "# Allowed Nested Arch\n",
      );
      writeFileSync(
        join(repoRoot, ".agents", "agents", "code-reviewer.md"),
        "# Allowed Role\n",
      );
      execFileSync(
        "git",
        [
          "add",
          "GEMINI.md",
          "src/AGENTS.override.md",
          "src/CODEX.md/notes.md",
          "AGENTS.md",
          "CLAUDE.md",
          "docs/00.workspace/02.architecture/README.md",
          ".agents/agents/code-reviewer.md",
        ],
        { cwd: repoRoot },
      );
      // Index-only staged symlink at exact forbidden directory path (no trailing slash).
      stageSymlink(repoRoot, ".windsurf", "/nonexistent/windsurf");
      stageSymlink(repoRoot, "docs/02.architecture", "/nonexistent/arch");

      const result = auditRepositoryBoundary({ repoRoot });
      expect(result.findings).toEqual(
        expect.arrayContaining([
          expect.stringContaining(".agent\tretired or forbidden agent surface"),
          expect.stringContaining(
            "src/.cursor\tretired or forbidden agent surface",
          ),
          expect.stringContaining(
            "src/CODEX.md\tretired or forbidden agent surface",
          ),
          expect.stringContaining(
            "GEMINI.md\tretired or forbidden agent surface",
          ),
          expect.stringContaining(
            "CLAUDE.local.md\tretired or forbidden agent surface",
          ),
          expect.stringContaining(
            "src/AGENTS.override.md\tretired or forbidden agent surface",
          ),
          expect.stringContaining(
            ".windsurf\tretired or forbidden agent surface",
          ),
          expect.stringContaining(
            "docs/02.architecture\tretired or forbidden agent surface",
          ),
        ]),
      );
      // Tracked + on-disk root GEMINI.md must emit only once.
      expect(
        result.findings.filter((line) => line.startsWith("GEMINI.md\t")),
      ).toHaveLength(1);
      // Allowed paths must never be flagged.
      for (const allowed of [
        "AGENTS.md",
        "CLAUDE.md",
        "docs/00.workspace/02.architecture/README.md",
        ".agents/agents/code-reviewer.md",
      ]) {
        expect(
          result.findings.some((line) => line.startsWith(`${allowed}\t`)),
        ).toBe(false);
      }
    } finally {
      rmSync(repoRoot, { recursive: true, force: true });
    }
  });
});
