/**
 * Reference-direction boundary (document lifecycle policy, A02B).
 *
 * A persistent document (docs/00.workspace, docs/05.operations, .agents) never
 * links to a file of a change package in docs/03.specs, a design included; its
 * README and AGENTS/CLAUDE entry files stay linkable for navigation.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const PERSISTENT_ROOTS = [
  "docs/00.workspace/",
  "docs/05.operations/",
  ".agents/",
];
const FORBIDDEN_TARGET_ROOT = "docs/03.specs/";
const NAVIGATION_FILE = /(?:^|\/)(?:README|AGENTS|CLAUDE)\.md$/u;

const finding = (code, file, message) => ({ code, path: file, message });

export function referenceDirectionFindings(file, text) {
  if (
    !PERSISTENT_ROOTS.some((root) => file.startsWith(root)) ||
    !file.endsWith(".md")
  )
    return [];
  const findings = [];
  for (const [, raw] of text.matchAll(/\]\(<?([^)\s>#]+)[^)]*\)/gu)) {
    if (/^[a-z][a-z0-9+.-]*:/iu.test(raw) || raw.startsWith("/")) continue;
    const target = path.posix.normalize(
      path.posix.join(path.posix.dirname(file), raw),
    );
    if (NAVIGATION_FILE.test(target) || target.endsWith("/")) continue;
    if (target.startsWith(FORBIDDEN_TARGET_ROOT))
      findings.push(
        finding(
          "DOC_REFERENCE_DIRECTION",
          file,
          `persistent document links to ${target}`,
        ),
      );
  }
  return findings;
}

export function trackedReferenceDirectionFindings({ repoRoot = "." } = {}) {
  const files = execFileSync(
    "git",
    ["-C", repoRoot, "ls-files", "-z", "--", ...PERSISTENT_ROOTS],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\0")
    .filter(
      (file) => file.endsWith(".md") && existsSync(path.join(repoRoot, file)),
    );
  return files.flatMap((file) => {
    const text = readFileSync(path.join(repoRoot, file), "utf8");
    return referenceDirectionFindings(file, text);
  });
}
