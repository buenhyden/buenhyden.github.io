import { spawnSync } from "node:child_process";
import { statSync } from "node:fs";
import path from "node:path";

const CODE = /\.(?:[cm]?[jt]s|[jt]sx)$/u;
const MAX_CONTEXT = 1500;

// A missing tool, a timeout or a broken setting answers nothing: this check only
// advises, and the commit hook and CI run the same two tools again.
function run(workspaceRoot, tool, args) {
  const child = spawnSync(
    process.execPath,
    [path.join(workspaceRoot, "node_modules", tool, "bin", tool), ...args],
    { cwd: workspaceRoot, encoding: "utf8", timeout: 4000 },
  );
  return child.status === 1 ? child.stdout.trim() : "";
}

/** What Oxfmt and Oxlint say about the files one edit wrote, or an empty string. */
export function postEditFindings({ cwd, paths, workspaceRoot }) {
  const files = paths
    .filter((file) => typeof file === "string")
    .map((file) =>
      path.relative(workspaceRoot, path.resolve(cwd ?? workspaceRoot, file)),
    )
    .filter(
      (file) =>
        file !== "" &&
        !file.startsWith("..") &&
        !path.isAbsolute(file) &&
        statSync(path.join(workspaceRoot, file), {
          throwIfNoEntry: false,
        })?.isFile(),
    )
    .map((file) => `./${file.replaceAll("\\", "/")}`);
  if (files.length === 0) return "";
  const quiet = "--no-error-on-unmatched-pattern";
  const findings = [];
  if (run(workspaceRoot, "oxfmt", ["--check", quiet, ...files]))
    findings.push(
      `Oxfmt: ${files.join(", ")} is not formatted. Run \`npm run format\` before committing.`,
    );
  const code = files.filter((file) => CODE.test(file));
  if (code.length > 0) {
    const lint = run(workspaceRoot, "oxlint", ["-f", "unix", quiet, ...code]);
    if (lint) findings.push(`Oxlint:\n${lint}`);
  }
  return findings.join("\n").slice(0, MAX_CONTEXT);
}
