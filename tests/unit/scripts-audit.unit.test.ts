import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import {
  compareExportTrees,
  publicIdentity,
} from "../../scripts/validate/export/compare-export-trees.mjs";
import { gitInvocationBlocked } from "../../scripts/lib/runtime/agent-hook-runtime/command-rules.mjs";
import {
  ShellEnvironment,
  lexShellCommand,
} from "../../scripts/lib/runtime/agent-hook-runtime/shell-lexer.mjs";

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe("compare-export-trees.mjs", () => {
  it("treats two static export trees as equivalent when only volatile head meta or _next chunks differ", () => {
    const first = makeTempDir("export-a-");
    const second = makeTempDir("export-b-");

    const baseHtml = (sha: string, chunk: string) =>
      `<!doctype html><html lang="ko"><head><title>Hyun's Archive</title>` +
      `<meta name="blog-source-sha" content="${sha}" />` +
      `<meta name="description" content="Editorial notebook" />` +
      `<link rel="canonical" href="https://buenhyden.github.io/ko/" />` +
      `<script type="application/ld+json">{"@type":"WebSite"}</script>` +
      `<script src="/_next/static/chunks/${chunk}.js"></script></head><body>OK</body></html>`;

    fs.mkdirSync(path.join(first, "_next/static/chunks"), { recursive: true });
    fs.mkdirSync(path.join(second, "_next/static/chunks"), { recursive: true });
    fs.writeFileSync(
      path.join(first, "index.html"),
      baseHtml("aaa111", "chunk-a"),
    );
    fs.writeFileSync(
      path.join(second, "index.html"),
      baseHtml("bbb222", "chunk-b"),
    );
    fs.writeFileSync(
      path.join(first, "robots.txt"),
      "User-agent: *\nAllow: /\n",
    );
    fs.writeFileSync(
      path.join(second, "robots.txt"),
      "User-agent: *\nAllow: /\n",
    );

    const result = compareExportTrees(first, second);
    expect(result.violations).toEqual([]);
    expect(result.compared).toBe(2);
    expect(publicIdentity(baseHtml("aaa111", "chunk-a"))).toBe(
      publicIdentity(baseHtml("bbb222", "chunk-b")),
    );
  });

  it("reports violations when canonical or JSON-LD public identity differs", () => {
    const first = makeTempDir("export-diff-a-");
    const second = makeTempDir("export-diff-b-");

    fs.writeFileSync(
      path.join(first, "index.html"),
      `<html><head><title>A</title><link rel="canonical" href="https://buenhyden.github.io/ko/" /></head></html>`,
    );
    fs.writeFileSync(
      path.join(second, "index.html"),
      `<html><head><title>B</title><link rel="canonical" href="https://buenhyden.github.io/en/" /></head></html>`,
    );

    const result = compareExportTrees(first, second);
    expect(result.violations).toContain("public identity differs: index.html");
  });
});

describe("validate-structure.mjs", () => {
  it("passes on canonical storage roots and fails when retired folders hold files", () => {
    const validContent = makeTempDir("content-valid-");
    fs.mkdirSync(path.join(validContent, "entries"), { recursive: true });
    fs.mkdirSync(path.join(validContent, "topics"), { recursive: true });
    fs.mkdirSync(path.join(validContent, "pages"), { recursive: true });

    const out = execFileSync(
      process.execPath,
      [
        path.resolve("scripts/validate/content/validate-structure.mjs"),
        validContent,
      ],
      { encoding: "utf8" },
    );
    expect(out).toContain("PASSED");

    const invalidContent = makeTempDir("content-invalid-");
    fs.mkdirSync(path.join(invalidContent, "collections"), { recursive: true });
    fs.writeFileSync(
      path.join(invalidContent, "collections", "legacy.md"),
      "# legacy",
    );

    expect(() =>
      execFileSync(
        process.execPath,
        [
          path.resolve("scripts/validate/content/validate-structure.mjs"),
          invalidContent,
        ],
        { encoding: "utf8", stdio: "pipe" },
      ),
    ).toThrow();
  });
});

describe("verify-static-export.mjs", () => {
  it("detects missing required root artifacts and broken internal links on a synthetic export", () => {
    const badOut = makeTempDir("bad-export-");
    fs.writeFileSync(
      path.join(badOut, "index.html"),
      `<!doctype html><html><body><a href="/ko/missing-page/">Broken</a></body></html>`,
    );

    expect(() =>
      execFileSync(
        process.execPath,
        [
          path.resolve("scripts/audit/verify-static-export.mjs"),
          "--out-dir",
          badOut,
        ],
        { encoding: "utf8", stdio: "pipe" },
      ),
    ).toThrow();
  });
});

describe("command-rules.mjs protected branch push guard", () => {
  const isBlocked = (command: string) => {
    const tokens = lexShellCommand(command) ?? [];
    return gitInvocationBlocked(
      tokens,
      0,
      tokens.length,
      new ShellEnvironment(),
    );
  };

  it("blocks direct pushes to protected main and dev branches while allowing feature and hotfix branches", () => {
    expect(isBlocked("git push origin main")).toBe(true);
    expect(isBlocked("git push origin dev")).toBe(true);
    expect(isBlocked("git push origin HEAD:dev")).toBe(true);
    expect(isBlocked("git push --force origin feature/demo")).toBe(true);
    expect(isBlocked("git push -u origin feature/git-flow-ci-tiers")).toBe(
      false,
    );
    expect(isBlocked("git push origin hotfix/urgent-fix")).toBe(false);
  });
});
