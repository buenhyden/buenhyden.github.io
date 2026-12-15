/**
 * Archive and reference-direction boundary (document lifecycle policy, A02B).
 *
 * - Every docs/98.archive document except a README carries `lifecycle:
 *   deprecated`, `archived_at` (YYYY-MM-DD), `archive_reason` and
 *   `superseded_by` (an artifact ID list or `none`).
 * - A persistent document (docs/00.workspace, docs/05.operations, .agents) never
 *   links to a real file in docs/02.architecture or docs/98.archive; READMEs and
 *   the AGENTS/CLAUDE entry files of those roots stay linkable for navigation.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const ARCHIVE_ROOT = "docs/98.archive/";
const PERSISTENT_ROOTS = [
  "docs/00.workspace/",
  "docs/05.operations/",
  ".agents/",
];
const FORBIDDEN_TARGET_ROOTS = ["docs/02.architecture/", ARCHIVE_ROOT];
const NAVIGATION_FILE = /(?:^|\/)(?:README|AGENTS|CLAUDE)\.md$/u;
const DATE = /^\d{4}-\d{2}-\d{2}$/u;

const finding = (code, file, message) => ({ code, path: file, message });

function frontmatterValues(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/u.exec(text);
  if (!match) return null;
  const values = new Map();
  let listKey = null;
  for (const line of match[1].split(/\r?\n/u)) {
    const item = /^\s+-\s+(.*)$/u.exec(line);
    if (item && listKey) {
      values.get(listKey).push(item[1].replace(/^["']|["']$/gu, ""));
      continue;
    }
    const pair = /^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/u.exec(line);
    if (!pair) continue;
    const raw = pair[2].trim();
    listKey = raw === "" ? pair[1] : null;
    values.set(pair[1], raw === "" ? [] : raw.replace(/^["']|["']$/gu, ""));
  }
  return values;
}

export function archiveMetadataFindings(file, text) {
  if (
    !file.startsWith(ARCHIVE_ROOT) ||
    !file.endsWith(".md") ||
    NAVIGATION_FILE.test(file)
  )
    return [];
  const values = frontmatterValues(text);
  if (!values)
    return [
      finding(
        "DOC_ARCHIVE_METADATA",
        file,
        "archived document needs frontmatter",
      ),
    ];
  const findings = [];
  const filled = (key) => {
    const value = values.get(key);
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  };
  if (values.get("lifecycle") !== "deprecated")
    findings.push(
      finding("DOC_ARCHIVE_METADATA", file, "lifecycle must be deprecated"),
    );
  if (!DATE.test(values.get("archived_at") ?? ""))
    findings.push(
      finding("DOC_ARCHIVE_METADATA", file, "archived_at must be YYYY-MM-DD"),
    );
  for (const key of ["archive_reason", "superseded_by"])
    if (!filled(key))
      findings.push(
        finding("DOC_ARCHIVE_METADATA", file, `${key} is required`),
      );
  return findings;
}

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
    if (FORBIDDEN_TARGET_ROOTS.some((root) => target.startsWith(root)))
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

export function trackedArchiveBoundaryFindings({ repoRoot = "." } = {}) {
  const files = execFileSync(
    "git",
    ["-C", repoRoot, "ls-files", "-z", "--", ARCHIVE_ROOT, ...PERSISTENT_ROOTS],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\0")
    .filter(
      (file) => file.endsWith(".md") && existsSync(path.join(repoRoot, file)),
    );
  return files.flatMap((file) => {
    const text = readFileSync(path.join(repoRoot, file), "utf8");
    return [
      ...archiveMetadataFindings(file, text),
      ...referenceDirectionFindings(file, text),
    ];
  });
}
