import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The coverage gate measures a hand-curated file list. A pattern that matches
// no file contributes no statements, so it cannot lower a percentage and a
// threshold never notices it going stale; a module nothing imports raises the
// percentage without any production path being covered. Both defects are
// invisible to the gate itself, which is why they are asserted here.
//
// One boundary this deliberately does not cross: the 31 files under src/app/**
// are Next.js route entrypoints, entered by the framework and imported by
// nothing. The include list does not name that tree today, and the second rule
// below would report every one of them if it did. Adding src/app/** to the
// coverage gate therefore needs the requirement to gain a framework-entrypoint
// clause first; it is not something to work around here.

const webRoot = process.cwd();

/** Existing tracked sources: deleted worktree files and untracked scratch files cannot satisfy a rule. */
function trackedSourceFiles(): string[] {
  return execFileSync("git", ["ls-files", "-z", "src"], {
    cwd: webRoot,
    encoding: "utf8",
  })
    .split("\0")
    .filter(
      (file) =>
        /\.tsx?$/u.test(file) && fs.existsSync(path.join(webRoot, file)),
    );
}

/** The string literals of one array key in the `coverage` block. */
function coverageArray(key: "include" | "exclude"): string[] {
  const config = fs.readFileSync(
    path.join(webRoot, "vitest.config.ts"),
    "utf8",
  );
  const coverage = config.slice(config.indexOf("coverage: {"));
  const start = coverage.indexOf(`${key}: [`);
  if (start < 0)
    throw new Error(`vitest.config.ts has no coverage.${key} array`);
  const open = coverage.indexOf("[", start);
  const close = coverage.indexOf("]", open);
  return [...coverage.slice(open, close).matchAll(/"([^"]+)"/gu)].map(
    (match) => match[1],
  );
}

/** Expand `{ts,tsx}` alternations, which glob syntax in this matcher does not. */
function expandBraces(pattern: string): string[] {
  const brace = /\{([^}]*)\}/u.exec(pattern);
  if (!brace) return [pattern];
  return brace[1]
    .split(",")
    .flatMap((option) =>
      expandBraces(
        pattern.slice(0, brace.index) +
          option +
          pattern.slice(brace.index + brace[0].length),
      ),
    );
}

function toRegExp(pattern: string): RegExp {
  const source = expandBraces(pattern)
    .map((form) =>
      form
        .replace(/[.+^${}()|[\]\\]/gu, "\\$&")
        .replace(/\*\*\//gu, "(?:.*/)?")
        .replace(/\*/gu, "[^/]*"),
    )
    .join("|");
  return new RegExp(`^(?:${source})$`, "u");
}

function matches(patterns: string[], file: string): boolean {
  return patterns.some((pattern) => toRegExp(pattern).test(file));
}

describe("coverage include contract", () => {
  const tracked = trackedSourceFiles();
  const include = coverageArray("include");
  const exclude = coverageArray("exclude");

  it("names no pattern that matches nothing", () => {
    const empty = include.filter(
      (pattern) => !tracked.some((file) => toRegExp(pattern).test(file)),
    );
    expect(empty).toEqual([]);
  });

  it("measures only modules a production file imports", () => {
    const measured = tracked.filter(
      (file) => matches(include, file) && !matches(exclude, file),
    );
    expect(measured.length).toBeGreaterThan(0);

    const sources = new Map(
      tracked.map((file) => [
        file,
        fs.readFileSync(path.join(webRoot, file), "utf8"),
      ]),
    );
    // A specifier may or may not carry its extension, so match the basename
    // with an optional one. src/lib/media/image-optimization.ts is imported
    // three times as "./media/image-optimization.ts" and a bare-basename
    // matcher reports it as unused.
    const unimported = measured.filter((file) => {
      const base = path.basename(file).replace(/\.tsx?$/u, "");
      const specifier = new RegExp(`["'][^"']*/${base}(?:\\.tsx?)?["']`, "u");
      return ![...sources].some(
        ([other, text]) => other !== file && specifier.test(text),
      );
    });
    expect(unimported).toEqual([]);
  });
});
