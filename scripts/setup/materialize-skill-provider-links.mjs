#!/usr/bin/env node

import * as fs from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  matchesSkillProviderTarget,
  validateGovernanceSkillLayout,
} from "../lib/runtime/governance-skill-contract.mjs";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const LINK_ROOT = ".claude/skills";
const reject = (code, path = LINK_ROOT, exitCode = 1) => {
  const error = new Error(code);
  Object.assign(error, { code, path, exitCode });
  throw error;
};

export function parseSkillLinkArgs(argv) {
  if (
    argv.length !== 1 ||
    !["--check", "--write", "--help"].includes(argv[0])
  ) {
    reject("ARGUMENTS", LINK_ROOT, 2);
  }
  return argv[0].slice(2);
}

// Git data describes links; it never supplies executable commands or authority.
function gitReader(repoRoot, runGit) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !key.toUpperCase().startsWith("GIT_"),
    ),
  );
  return (args) => {
    try {
      return runGit("git", ["-C", repoRoot, ...args], {
        env,
        timeout: 30000,
        maxBuffer: 1024 * 1024,
        stdio: ["ignore", "pipe", "pipe"],
      });
    } catch {
      reject("GIT_QUERY", LINK_ROOT, 2);
    }
  };
}

async function statIfPresent(io, path) {
  try {
    return await io.lstat(path);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function realDirectories(io, root, paths) {
  for (const path of paths) {
    const absolute = join(root, path);
    const stat = await statIfPresent(io, absolute);
    if (!stat?.isDirectory() || stat.isSymbolicLink())
      reject("UNSAFE_PARENT", path);
    if ((await io.realpath(absolute)) !== resolve(absolute))
      reject("UNSAFE_PARENT", path);
  }
}

async function objectState(io, absolute) {
  const stat = await statIfPresent(io, absolute);
  if (!stat) return { kind: "missing" };
  const identity = { dev: stat.dev, ino: stat.ino, mtime: stat.mtimeMs };
  if (stat.isSymbolicLink()) {
    return { kind: "link", target: await io.readlink(absolute), ...identity };
  }
  if (!stat.isFile()) return { kind: "other", ...identity };
  return { kind: "file", bytes: await io.readFile(absolute), ...identity };
}

async function linkState(io, root, path, target) {
  const absolute = join(root, path);
  const state = await objectState(io, absolute);
  if (state.kind === "missing") return state;
  if (state.kind === "link") {
    if (!matchesSkillProviderTarget(state.target, target)) {
      reject("UNSAFE_LINK", path);
    }
    if (
      (await io.realpath(absolute)) !==
      (await io.realpath(resolve(dirname(absolute), target)))
    ) {
      reject("UNSAFE_LINK", path);
    }
    return state;
  }
  if (state.kind !== "file") reject("UNSAFE_KIND", path);
  if (!state.bytes.equals(Buffer.from(target))) reject("USER_BYTES", path);
  return state;
}

const sameState = (left, right) =>
  JSON.stringify(left) === JSON.stringify(right);

async function inspectLinks({ repoRoot, io, git }) {
  await realDirectories(io, repoRoot, [
    ".agents",
    ".agents/skills",
    ".claude",
    LINK_ROOT,
  ]);
  const layout = await validateGovernanceSkillLayout({ repoRoot });
  const other = layout.findings.find(
    ({ code }) => code !== "SKILL_PROVIDER_LINK",
  );
  if (other) reject(other.code, other.path);
  const index = git(["ls-files", "--stage", "-z", "--", LINK_ROOT]);
  const head = git(["ls-tree", "-r", "-z", "HEAD", "--", LINK_ROOT]);
  const records = index.toString("utf8").split("\0").filter(Boolean);
  const headRecords = new Map(
    head
      .toString("utf8")
      .split("\0")
      .filter(Boolean)
      .map((row) => {
        const match = /^(\d+) blob ([a-f0-9]+)\t(.+)$/u.exec(row);
        if (!match) reject("HEAD_LINK_RECORD");
        return [match[3], { mode: match[1], oid: match[2] }];
      }),
  );
  const expected = layout.skillNames.map((name) => `${LINK_ROOT}/${name}`);
  if (
    records.length !== expected.length ||
    headRecords.size !== expected.length
  ) {
    reject("LINK_MEMBERSHIP");
  }
  const rows = [];
  for (const record of records) {
    const match = /^(120000) ([a-f0-9]+) 0\t(.+)$/u.exec(record);
    if (!match) reject("INDEX_LINK_RECORD");
    const [, mode, oid, path] = match;
    if (!expected.includes(path)) reject("LINK_MEMBERSHIP", path);
    if (
      headRecords.get(path)?.mode !== mode ||
      headRecords.get(path)?.oid !== oid
    ) {
      reject("STAGED_LINK", path);
    }
    const target = `../../.agents/skills/${path.slice(LINK_ROOT.length + 1)}`;
    if (!git(["cat-file", "blob", oid]).equals(Buffer.from(target))) {
      reject("GIT_LINK_TARGET", path);
    }
    const sourceStat = await io.lstat(
      resolve(repoRoot, ".agents/skills", path.slice(LINK_ROOT.length + 1)),
    );
    rows.push({
      path,
      target,
      source: {
        dev: sourceStat.dev,
        ino: sourceStat.ino,
        mtime: sourceStat.mtimeMs,
      },
      before: await linkState(io, repoRoot, path, target),
    });
  }
  const physicalNames = await io.readdir(join(repoRoot, LINK_ROOT));
  if (
    physicalNames.some((name) => !expected.includes(`${LINK_ROOT}/${name}`))
  ) {
    reject("LINK_MEMBERSHIP");
  }
  return { rows, index, head };
}

export async function materializeSkillProviderLinks({
  repoRoot = REPO_ROOT,
  write = false,
  io = fs,
  runGit = execFileSync,
} = {}) {
  const git = gitReader(repoRoot, runGit);
  const rows = [];
  let temporary;
  const applied = [];
  const disposable = [];
  let result;
  const retain = (absolute) =>
    rows.push({
      path: absolute.slice(repoRoot.length + 1).replace(/\\/gu, "/"),
      result: "RECOVERY_CONFLICT",
      restored: false,
    });
  const restoreObject = async (saved, destination, state) => {
    // Exclusive recreation preserves a competing destination. The quarantined
    // foreign object stays available for manual recovery even after recreation.
    if (state.kind === "file")
      await io.writeFile(destination, state.bytes, { flag: "wx" });
    else if (state.kind === "link")
      await io.symlink(state.target, destination, "dir");
    else reject("RECOVERY_CONFLICT");
    retain(saved);
  };
  const rollback = async () => {
    for (const row of applied.slice().reverse()) {
      try {
        await realDirectories(io, repoRoot, [".claude", LINK_ROOT]);
        const absolute = join(repoRoot, row.path);
        if (sameState(await objectState(io, absolute), row.before)) {
          Object.assign(
            rows.find(({ path }) => path === row.path),
            {
              result: "ROLLED_BACK",
              restored: false,
            },
          );
          continue;
        }
        if (row.saved && !sameState(row.savedState, row.before)) {
          await restoreObject(row.saved, absolute, row.savedState);
          reject("RECOVERY_CONFLICT", row.path);
        }
        const current = await objectState(io, absolute);
        if (current.kind !== "missing") {
          if (!row.createdState) reject("RECOVERY_CONFLICT", row.path);
          const parked = join(temporary, `rollback-${randomUUID()}`);
          await io.rename(absolute, parked);
          const parkedState = await objectState(io, parked);
          if (!sameState(parkedState, row.createdState)) {
            await restoreObject(parked, absolute, parkedState);
            reject("RECOVERY_CONFLICT", row.path);
          }
          disposable.push({ path: parked, state: parkedState });
        }
        if (row.before.kind === "file") {
          await io.writeFile(absolute, row.before.bytes, { flag: "wx" });
          if (row.saved && (await statIfPresent(io, row.saved)))
            disposable.push({ path: row.saved, state: row.savedState });
        }
        Object.assign(
          rows.find(({ path }) => path === row.path),
          {
            result: "ROLLED_BACK",
            restored: false,
          },
        );
      } catch {
        if (row.saved) retain(row.saved);
        Object.assign(
          rows.find(({ path }) => path === row.path),
          {
            result: "RECOVERY_CONFLICT",
            restored: false,
          },
        );
      }
    }
  };
  let verified = false;
  try {
    const plan = await inspectLinks({ repoRoot, io, git });
    rows.push(
      ...plan.rows.map(({ path, before }) => ({
        path,
        result: before.kind === "link" ? "CURRENT" : "DRIFT",
        restored: false,
      })),
    );
    const changes = plan.rows.filter(({ before }) => before.kind !== "link");
    if (!write || changes.length === 0)
      return { exitCode: changes.length ? 1 : 0, rows };

    const scratch = join(repoRoot, ".workspace");
    if (!(await statIfPresent(io, scratch))) await io.mkdir(scratch);
    await realDirectories(io, repoRoot, [".workspace"]);
    temporary = await io.mkdtemp(join(scratch, "skill-provider-links-"));
    // This unpredictable, invocation-owned directory is exclusively writable by
    // this Task's sole writer (0700 on POSIX). It is not a shared handoff/cache.
    // Path-based Node operations do not enforce a lock against another process
    // acting as the same OS user; observed interference is retained/reported.
    // Prepare every symlink before removing a checkout file. Permission failure
    // here leaves all canonical link paths untouched.
    for (const row of changes) {
      row.prepared = join(temporary, row.path.slice(LINK_ROOT.length + 1));
      await io.symlink(row.target, row.prepared, "dir");
      const prepared = await objectState(io, row.prepared);
      if (
        prepared.kind !== "link" ||
        !matchesSkillProviderTarget(prepared.target, row.target)
      ) {
        retain(row.prepared);
        reject("STATE_CHANGED", row.path);
      }
      disposable.push({ path: row.prepared, state: prepared });
    }
    const current = await inspectLinks({ repoRoot, io, git });
    if (
      !sameState(
        plan.rows.map(({ before, source }) => ({ before, source })),
        current.rows.map(({ before, source }) => ({ before, source })),
      )
    ) {
      reject("STATE_CHANGED");
    }
    for (const row of changes) {
      await realDirectories(io, repoRoot, [
        ".agents",
        ".agents/skills",
        ".claude",
        LINK_ROOT,
      ]);
      if (
        !git(["ls-files", "--stage", "-z", "--", LINK_ROOT]).equals(
          plan.index,
        ) ||
        !git(["ls-tree", "-r", "-z", "HEAD", "--", LINK_ROOT]).equals(plan.head)
      ) {
        reject("STATE_CHANGED", row.path);
      }
      if (
        !sameState(
          await linkState(io, repoRoot, row.path, row.target),
          row.before,
        )
      ) {
        reject("STATE_CHANGED", row.path);
      }
      const sourceStat = await io.lstat(
        resolve(
          repoRoot,
          ".agents/skills",
          row.path.slice(LINK_ROOT.length + 1),
        ),
      );
      if (
        !sameState(
          {
            dev: sourceStat.dev,
            ino: sourceStat.ino,
            mtime: sourceStat.mtimeMs,
          },
          row.source,
        )
      ) {
        reject("STATE_CHANGED", row.path);
      }
      const absolute = join(repoRoot, row.path);
      applied.push(row);
      if (row.before.kind === "file") {
        row.saved = join(temporary, `original-${randomUUID()}`);
        // Rename preserves the actual object at the boundary, including a
        // replacement arriving after observation. Verify the removed object
        // before treating it as disposable or creating its replacement.
        await io.rename(absolute, row.saved);
        row.savedState = await objectState(io, row.saved);
        if (!sameState(row.savedState, row.before))
          reject("STATE_CHANGED", row.path);
      }
      // symlink creation is exclusive: unlike rename, it cannot overwrite a
      // file another writer introduced after the last observation.
      await io.symlink(row.target, absolute, "dir");
      const created = await linkState(io, repoRoot, row.path, row.target);
      if (created.kind !== "link") reject("STATE_CHANGED", row.path);
      row.createdState = created;
      Object.assign(
        rows.find(({ path }) => path === row.path),
        {
          result: "CURRENT",
          restored: true,
        },
      );
    }
    const after = await inspectLinks({ repoRoot, io, git });
    if (
      after.rows.some(({ before }) => before.kind !== "link") ||
      !after.index.equals(plan.index) ||
      !after.head.equals(plan.head) ||
      !sameState(
        after.rows.map(({ source }) => source),
        plan.rows.map(({ source }) => source),
      )
    ) {
      reject("POST_CHECK");
    }
    for (const row of applied) {
      if (row.saved)
        disposable.push({ path: row.saved, state: row.savedState });
    }
    verified = true;
    result = { exitCode: 0, rows };
  } catch (error) {
    await rollback();
    rows.push({
      path: error.exitCode ? error.path : LINK_ROOT,
      result: error.exitCode ? error.code : "IO_ERROR",
      restored: false,
    });
    result = { exitCode: error.exitCode ?? 2, rows };
  } finally {
    if (temporary) {
      for (const entry of disposable) {
        try {
          if (!sameState(await objectState(io, entry.path), entry.state)) {
            retain(entry.path);
            result.exitCode ||= 1;
            continue;
          }
          await io.unlink(entry.path);
        } catch {
          retain(entry.path);
          result.exitCode = 2;
        }
      }
      try {
        // Never enumerate/delete unknown children, recursively delete, or let
        // cleanup errors replace the structured operation result.
        await io.rmdir(temporary);
      } catch (error) {
        rows.push({
          path: temporary.slice(repoRoot.length + 1).replace(/\\/gu, "/"),
          result:
            error.code === "ENOTEMPTY" ? "CLEANUP_CONFLICT" : "CLEANUP_ERROR",
          restored: false,
        });
        result.exitCode = error.code === "ENOTEMPTY" ? result.exitCode || 1 : 2;
      }
    }
  }
  if (verified && result.exitCode !== 0) {
    // Cleanup failure is still failure: compensate the canonical changes even
    // if verified backups were already disposed. Use a fresh owned quarantine;
    // preserve the old directory and any competing objects at their reported paths.
    const retainedFrom = disposable.length;
    try {
      await realDirectories(io, repoRoot, [".workspace"]);
      temporary = await io.mkdtemp(
        join(repoRoot, ".workspace", "skill-provider-links-recovery-"),
      );
      await rollback();
    } catch {
      result.exitCode = 2;
      for (const row of applied)
        Object.assign(
          rows.find(({ path }) => path === row.path),
          { result: "RECOVERY_CONFLICT", restored: false },
        );
    }
    // Do not retry the failed cleanup. Report known quarantined recovery objects
    // for the operator, and never enumerate/delete uncertain children.
    for (const entry of disposable.slice(retainedFrom)) retain(entry.path);
    if (temporary) retain(temporary);
  }
  return result;
}

async function main() {
  let mode;
  try {
    mode = parseSkillLinkArgs(process.argv.slice(2));
  } catch {
    console.error(
      "Usage: node scripts/setup/materialize-skill-provider-links.mjs --check|--write|--help",
    );
    process.exitCode = 2;
    return;
  }
  if (mode === "help") {
    console.log(
      "Usage: node scripts/setup/materialize-skill-provider-links.mjs --check|--write|--help",
    );
    return;
  }
  const result = await materializeSkillProviderLinks({
    write: mode === "write",
  });
  console.log(JSON.stringify(result.rows));
  process.exitCode = result.exitCode;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  main().catch(() => {
    console.error(
      JSON.stringify([
        { path: LINK_ROOT, result: "IO_ERROR", restored: false },
      ]),
    );
    process.exitCode = 2;
  });
}
