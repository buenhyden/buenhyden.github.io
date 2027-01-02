import { spawnSync } from "node:child_process";
import { lstatSync, realpathSync } from "node:fs";
import path from "node:path";
import { sanitizedGitEnv } from "../../git/git-env.mjs";

const CODE = /\.(?:[cm]?[jt]s|[jt]sx)$/u;
const MAX_CONTEXT = 1500;

// A missing tool, a timeout or a broken setting answers nothing: this check only
// advises, and the commit hook and CI run the same two tools again.
// Only the root settings count: a nested one could load a plugin, and so run
// code from any folder an agent may write to.
function run(workspaceRoot, tool, args) {
  const child = spawnSync(
    process.execPath,
    [
      path.join(workspaceRoot, "node_modules", tool, "bin", tool),
      "--disable-nested-config",
      "-c",
      path.join(workspaceRoot, `.${tool}rc.json`),
      ...args,
    ],
    { cwd: workspaceRoot, encoding: "utf8", timeout: 4000 },
  );
  return child.status === 1 ? child.stdout.trim() : "";
}

// Both tools check an ignored file when it is named. If Git cannot answer, the
// file is checked.
function ignoredByGit(workspaceRoot, files) {
  const child = spawnSync("git", ["check-ignore", "-z", "--stdin"], {
    cwd: workspaceRoot,
    encoding: "utf8",
    env: sanitizedGitEnv(),
    input: files.join("\0"),
    timeout: 1500,
  });
  return new Set((child.stdout ?? "").split("\0"));
}

/**
 * What Oxfmt and Oxlint say about the files one edit wrote, or an empty string.
 * Default mode is read-only advisory (`oxfmt --check`); set `autoFormat: true`
 * or `POST_EDIT_AUTOFORMAT=1` to opt into formatting edited files in place.
 */
function isSafeWorkspaceFile(realWorkspaceRoot, candidatePath) {
  const stat = lstatSync(candidatePath, { throwIfNoEntry: false });
  if (!stat || stat.isSymbolicLink() || !stat.isFile()) return false;
  try {
    const realFile = realpathSync(candidatePath);
    const rel = path.relative(realWorkspaceRoot, realFile);
    if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) return false;
    const segments = rel.split(/[\\/]/u);
    return !segments.includes(".git");
  } catch {
    return false;
  }
}

export function postEditFindings({
  cwd,
  paths,
  workspaceRoot,
  autoFormat = process.env.POST_EDIT_AUTOFORMAT === "1",
}) {
  let realWorkspaceRoot;
  try {
    realWorkspaceRoot = realpathSync(path.resolve(workspaceRoot));
  } catch {
    return "";
  }
  const edited = paths
    .filter((file) => typeof file === "string")
    .map((file) =>
      path.relative(workspaceRoot, path.resolve(cwd ?? workspaceRoot, file)),
    )
    .filter(
      (file) =>
        file !== "" &&
        !file.startsWith("..") &&
        !path.isAbsolute(file) &&
        isSafeWorkspaceFile(realWorkspaceRoot, path.join(workspaceRoot, file)),
    )
    .map((file) => `./${file.replaceAll("\\", "/")}`);
  if (edited.length === 0) return "";
  const ignored = ignoredByGit(workspaceRoot, edited);
  const files = edited.filter((file) => !ignored.has(file));
  if (files.length === 0) return "";
  const quiet = "--no-error-on-unmatched-pattern";
  const findings = [];
  if (autoFormat) {
    const formatted = run(workspaceRoot, "oxfmt", [quiet, ...files]);
    if (formatted) {
      findings.push(`Oxfmt auto-format output:\n${formatted}`);
    }
  } else if (run(workspaceRoot, "oxfmt", ["--check", quiet, ...files])) {
    findings.push(
      `Oxfmt: ${files.join(", ")} is not formatted. Run \`npm run format\` before committing.`,
    );
  }
  const code = files.filter((file) => CODE.test(file));
  if (code.length > 0) {
    const lint = run(workspaceRoot, "oxlint", ["-f", "unix", quiet, ...code]);
    if (lint) findings.push(`Oxlint:\n${lint}`);
  }
  return findings.join("\n").slice(0, MAX_CONTEXT);
}
