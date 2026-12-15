import { Buffer } from "node:buffer";
import process from "node:process";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { safePath, ValidationError } from "./receipt-contract.mjs";

const digest = (text) => createHash("sha256").update(text).digest("hex");
function contained(root, target) {
  const relative = path.relative(root, target);
  return (
    relative === "" ||
    (!path.isAbsolute(relative) &&
      relative !== ".." &&
      !relative.startsWith(`..${path.sep}`))
  );
}
function fileHash(root, relative) {
  let cursor = root;
  for (const part of relative.split("/")) {
    cursor = path.join(cursor, part);
    try {
      fs.lstatSync(cursor);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw new ValidationError("FILE_ACCESS");
    }
    try {
      cursor = fs.realpathSync(cursor);
    } catch {
      throw new ValidationError("FILE_ACCESS");
    }
    if (!contained(root, cursor))
      throw new ValidationError("EXTERNAL_SYMLINK", "BLOCKED");
    const rel = path.relative(root, cursor).split(path.sep).join("/");
    if (rel && !safePath(rel))
      throw new ValidationError("PRIVATE_OR_UNSAFE_PATH", "BLOCKED");
  }
  let fd;
  try {
    fd = fs.openSync(
      cursor,
      fs.constants.O_RDONLY | fs.constants.O_NONBLOCK | fs.constants.O_NOFOLLOW,
    );
    if (!fs.fstatSync(fd).isFile()) throw new ValidationError("FILE_KIND");
    const hash = createHash("sha256");
    const buffer = Buffer.alloc(65536);
    for (;;) {
      const size = fs.readSync(fd, buffer, 0, buffer.length, null);
      if (!size) break;
      hash.update(buffer.subarray(0, size));
    }
    return hash.digest("hex");
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError("FILE_ACCESS");
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}
function pinnedGitExecutable(pin, repoRoot) {
  if (
    !pin ||
    typeof pin !== "object" ||
    Array.isArray(pin) ||
    Object.keys(pin).sort().join(",") !== "path,sha256"
  )
    throw new ValidationError("GIT_EXECUTABLE_PIN");
  const gitPath = pin.path;
  const expectedHash = pin.sha256;
  if (typeof expectedHash !== "string" || !/^[a-f0-9]{64}$/u.test(expectedHash))
    throw new ValidationError("GIT_EXECUTABLE_PIN");
  if (typeof gitPath !== "string" || !path.isAbsolute(gitPath))
    throw new ValidationError("GIT_EXECUTABLE_PATH", "BLOCKED");
  const rootPart = path.parse(gitPath).root;
  const tail = gitPath.slice(rootPart.length).split(/[\\/]/u).join("/");
  if (
    !safePath(tail) ||
    (process.platform !== "win32" && gitPath.includes("\\")) ||
    (process.platform === "win32" &&
      (!/^[A-Za-z]:[\\/]$/u.test(rootPart) ||
        /[<>:"|?*]/u.test(tail) ||
        tail
          .split("/")
          .some(
            (part) =>
              /[. ]$/u.test(part) ||
              /^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])(?:\.|$)/iu.test(
                part,
              ),
          ))) ||
    (process.platform !== "win32" && gitPath.startsWith("/dev/")) ||
    path.basename(gitPath).toLowerCase() !==
      (process.platform === "win32" ? "git.exe" : "git")
  )
    throw new ValidationError("GIT_EXECUTABLE_PATH", "BLOCKED");
  let worktree;
  try {
    const requestedRoot = path.resolve(repoRoot);
    worktree = fs.realpathSync(requestedRoot);
    const gitEntry = fs.lstatSync(path.join(worktree, ".git"));
    if (
      path.relative(requestedRoot, worktree) !== "" ||
      gitEntry.isSymbolicLink() ||
      (!gitEntry.isFile() && !gitEntry.isDirectory())
    )
      throw new ValidationError("GIT_EXECUTABLE_ROOT", "BLOCKED");
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError("GIT_EXECUTABLE_ROOT", "BLOCKED");
  }
  if (contained(worktree, gitPath))
    throw new ValidationError("GIT_EXECUTABLE_PATH", "BLOCKED");
  const identity = (stat) =>
    [
      stat.dev,
      stat.ino,
      stat.mode,
      stat.nlink,
      stat.size,
      stat.mtimeMs,
      stat.ctimeMs,
    ].join(":");
  function observe() {
    let fd;
    try {
      let cursor = rootPart;
      for (const part of gitPath.slice(rootPart.length).split(/[\\/]/u)) {
        cursor = path.join(cursor, part);
        if (fs.lstatSync(cursor).isSymbolicLink())
          throw new ValidationError("GIT_EXECUTABLE_PATH", "BLOCKED");
      }
      if (path.relative(gitPath, fs.realpathSync(gitPath)) !== "")
        throw new ValidationError("GIT_EXECUTABLE_PATH", "BLOCKED");
      const before = fs.lstatSync(gitPath);
      if (!before.isFile() || before.nlink !== 1)
        throw new ValidationError("GIT_EXECUTABLE_PATH", "BLOCKED");
      fd = fs.openSync(
        gitPath,
        fs.constants.O_RDONLY |
          fs.constants.O_NONBLOCK |
          fs.constants.O_NOFOLLOW,
      );
      const opened = fs.fstatSync(fd);
      if (identity(opened) !== identity(before))
        throw new ValidationError("GIT_EXECUTABLE_CHANGED", "BLOCKED");
      const hash = createHash("sha256");
      const buffer = Buffer.alloc(65536);
      for (;;) {
        const count = fs.readSync(fd, buffer, 0, buffer.length, null);
        if (!count) break;
        hash.update(buffer.subarray(0, count));
      }
      if (
        hash.digest("hex") !== expectedHash ||
        identity(fs.fstatSync(fd)) !== identity(opened) ||
        identity(fs.lstatSync(gitPath)) !== identity(opened)
      )
        throw new ValidationError("GIT_EXECUTABLE_CHANGED", "BLOCKED");
      return identity(opened);
    } catch (error) {
      if (error instanceof ValidationError) throw error;
      throw new ValidationError("GIT_EXECUTABLE_ACCESS");
    } finally {
      if (fd !== undefined) fs.closeSync(fd);
    }
  }
  const selectedIdentity = observe();
  return {
    path: gitPath,
    worktree,
    verify() {
      if (observe() !== selectedIdentity)
        throw new ValidationError("GIT_EXECUTABLE_CHANGED", "BLOCKED");
    },
  };
}
export function inspectRepository({
  repoRoot,
  paths,
  timeoutMs = 30000,
  gitExecutable,
}) {
  if (
    typeof repoRoot !== "string" ||
    !repoRoot ||
    !Array.isArray(paths) ||
    !Number.isSafeInteger(timeoutMs) ||
    timeoutMs <= 0 ||
    timeoutMs > 30000
  )
    throw new ValidationError("INPUT_SCHEMA");
  if (paths.some((item) => !safePath(item)))
    throw new ValidationError("PRIVATE_OR_UNSAFE_PATH", "BLOCKED");
  const selectedGit =
    gitExecutable === undefined
      ? null
      : pinnedGitExecutable(gitExecutable, repoRoot);
  function git(args) {
    try {
      selectedGit?.verify();
      // A sandboxed agent (for example Codex on Windows) runs Git as a different
      // account from the checkout owner, and Git then refuses the repository as
      // "dubious ownership". Trust only the exact root being inspected, for these
      // read-only rev-parse calls, and keep repository config from starting an
      // fsmonitor command. No user or system Git setting changes.
      const resolvedRoot = path.resolve(repoRoot);
      const output = execFileSync(
        selectedGit?.path ?? "git",
        [
          "-c",
          `safe.directory=${resolvedRoot.replaceAll("\\", "/")}`,
          "-c",
          "core.fsmonitor=false",
          "-C",
          resolvedRoot,
          ...args,
        ],
        {
          env: Object.fromEntries(
            Object.entries(process.env).filter(
              ([key]) => !key.startsWith("GIT_"),
            ),
          ),
          shell: false,
          timeout: timeoutMs,
          encoding: "utf8",
          maxBuffer: 1048576,
          stdio: ["ignore", "pipe", "pipe"],
        },
      );
      selectedGit?.verify();
      return output.trim();
    } catch (error) {
      if (error instanceof ValidationError) throw error;
      throw new ValidationError("GIT_TOOL_ERROR");
    }
  }
  let root;
  let common;
  try {
    const reportedRoot = git(["rev-parse", "--show-toplevel"]);
    if (
      selectedGit &&
      (!path.isAbsolute(reportedRoot) ||
        path.relative(selectedGit.worktree, reportedRoot) !== "")
    )
      throw new ValidationError("GIT_EXECUTABLE_ROOT", "BLOCKED");
    root = fs.realpathSync(reportedRoot);
    common = fs.realpathSync(
      git(["rev-parse", "--path-format=absolute", "--git-common-dir"]),
    );
  } catch (error) {
    if (error instanceof ValidationError) throw error;
    throw new ValidationError("REPOSITORY_ACCESS");
  }
  const head = git(["rev-parse", "--verify", "HEAD"]);
  if (!/^[a-f0-9]{40}$/u.test(head))
    throw new ValidationError("GIT_HEAD_FORMAT");
  return {
    head,
    repo_id: digest(`repository:${common}`),
    worktree_id: digest(`worktree:${root}`),
    files: [...new Set(paths)].map((item) => ({
      path: item,
      sha256: fileHash(root, item),
    })),
  };
}
