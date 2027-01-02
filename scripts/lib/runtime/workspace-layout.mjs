/**
 * Canonical workspace root W and the shared-memory layout under it.
 *
 * Every linked worktree of one clone resolves to the same W, so memory, session
 * capture and analysis are shared across worktrees and providers. The layout
 * names come from .agents/config/shared-memory-contract.json; this module is
 * the only resolver, and every store and hook asks it for paths.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { sanitizedGitEnv } from "../git/git-env.mjs";

export class WorkspaceLayoutError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const unresolved = (message) =>
  new WorkspaceLayoutError("WORKSPACE_ROOT_UNRESOLVED", message);

/**
 * Real path, so a junction or symlink to the same checkout resolves to one W.
 * The JS resolver follows links only: a mapped network drive keeps its letter
 * (the native resolver returns a UNC path the memory store refuses) and a subst
 * drive keeps its own path.
 */
function real(target) {
  try {
    return fs.realpathSync(target);
  } catch {
    throw unresolved(`${target} does not resolve.`);
  }
}

/**
 * W for the checkout containing `checkoutRoot`. A main worktree owns its .git
 * directory, so the common case needs no Git spawn (hooks call this per tool
 * call). A linked worktree or a subdirectory asks Git for the common directory,
 * whose parent is W only when it is named `.git`; a bare repository or a
 * separate Git directory is not a supported layout and stops with
 * WORKSPACE_ROOT_UNRESOLVED, as the earlier resolvers did. Needs Git 2.31+ for
 * --path-format.
 */
export function canonicalWorkspaceRoot(checkoutRoot) {
  const root = real(path.resolve(checkoutRoot));
  let gitEntry;
  try {
    gitEntry = fs.lstatSync(path.join(root, ".git"), { throwIfNoEntry: false });
  } catch {
    throw unresolved(`${root}/.git cannot be read.`);
  }
  if (gitEntry?.isDirectory()) return root;
  let common;
  try {
    common = execFileSync(
      "git",
      ["-C", root, "rev-parse", "--path-format=absolute", "--git-common-dir"],
      {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        env: sanitizedGitEnv(),
      },
    ).trim();
  } catch {
    throw unresolved(`${root} is not inside a Git checkout.`);
  }
  if (path.basename(common) !== ".git")
    throw unresolved(
      `No main worktree owns ${common}; refusing to guess a root.`,
    );
  return real(path.dirname(common));
}

/** Every path the 3-folder shared-memory & session contract names, under one W. */
export function workspaceLayout(checkoutRoot) {
  const root = canonicalWorkspaceRoot(checkoutRoot);
  const memory = path.join(root, ".workspace-memory");
  const sessions = path.join(root, ".workspace-sessions");
  const temporary = path.join(root, ".workspace-tmp");
  return Object.freeze({
    root,
    memory,
    sessions,
    temporary,
    memoryFacts: path.join(memory, "facts"),
    memoryShared: path.join(memory, "shared"),
    memoryHandoffs: path.join(memory, "handoffs"),
    memoryCaptures: path.join(memory, "captures"),
    memoryDiagnostics: path.join(memory, "diagnostics"),
    sessionLocks: path.join(sessions, "locks"),
    identity: path.join(memory, "identity.json"),
    memoryDb: path.join(memory, "memory.sqlite3"),
    sessionsDb: path.join(memory, "sessions.sqlite3"),
    analysisDb: path.join(memory, "analysis.sqlite3"),
    spoolCapture: path.join(memory, "spool", "capture"),
    runtime: path.join(memory, "runtime"),
    backups: path.join(memory, "backups"),
    logs: path.join(memory, "logs"),
    locks: path.join(memory, "locks"),
    tmp: path.join(memory, "tmp"),
    // Read only by migration helpers; no new writer may target legacy .workspace/.
    legacySessions: sessions,
    legacyTemporary: path.join(root, ".workspace"),
    worktrees: path.join(root, ".worktrees"),
  });
}
