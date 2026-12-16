import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";

export const HTML_SIGNATURE = "quiet-editorial-notebook:v1" as const;

export interface BuildIdentity {
  sourceSha: string;
  htmlSignature: typeof HTML_SIGNATURE;
}

const FULL_GIT_SHA = /^[0-9a-f]{40}$/i;

function readGitSha(): string {
  let repositoryRoot = process.cwd();
  while (!existsSync(resolve(repositoryRoot, ".git"))) {
    const parent = dirname(repositoryRoot);
    if (parent === repositoryRoot) {
      throw new Error("Unable to locate Git metadata for build identity.");
    }
    repositoryRoot = parent;
  }

  const dotGitPath = resolve(repositoryRoot, ".git");
  const gitDirectory = statSync(dotGitPath).isDirectory()
    ? dotGitPath
    : resolve(
        dirname(dotGitPath),
        readFileSync(dotGitPath, "utf8")
          .trim()
          .replace(/^gitdir:\s*/i, ""),
      );
  const commonDirectoryPath = resolve(gitDirectory, "commondir");
  const commonGitDirectory = existsSync(commonDirectoryPath)
    ? resolve(gitDirectory, readFileSync(commonDirectoryPath, "utf8").trim())
    : gitDirectory;
  const head = readFileSync(resolve(gitDirectory, "HEAD"), "utf8").trim();

  if (FULL_GIT_SHA.test(head)) return head;

  const refPath = head.match(/^ref:\s*(.+)$/)?.[1];
  if (!refPath) {
    throw new Error("Git HEAD does not contain a ref or full SHA.");
  }

  for (const refFile of [
    resolve(gitDirectory, refPath),
    resolve(commonGitDirectory, refPath),
  ]) {
    if (existsSync(refFile)) return readFileSync(refFile, "utf8").trim();
  }

  const packedRefsPath = resolve(commonGitDirectory, "packed-refs");
  if (existsSync(packedRefsPath)) {
    for (const line of readFileSync(packedRefsPath, "utf8").split(/\r?\n/)) {
      if (line.startsWith("#") || line.startsWith("^")) continue;
      const [sha, name] = line.trim().split(/\s+/, 2);
      if (name === refPath) return sha;
    }
  }

  throw new Error("Unable to resolve Git HEAD to a full SHA.");
}

export function resolveBuildIdentity(
  env: Readonly<Record<string, string | undefined>> = process.env,
  gitSha: () => string = readGitSha,
): BuildIdentity {
  const requestedSignature = env.BLOG_HTML_SIGNATURE?.trim() || HTML_SIGNATURE;
  if (requestedSignature !== HTML_SIGNATURE) {
    throw new Error(`Unsupported HTML signature: ${requestedSignature}`);
  }

  const sourceSha =
    env.BLOG_SOURCE_SHA?.trim() || env.GITHUB_SHA?.trim() || gitSha().trim();
  if (!FULL_GIT_SHA.test(sourceSha)) {
    throw new Error("Build source SHA must be a full 40-character Git SHA.");
  }

  return {
    sourceSha,
    htmlSignature: HTML_SIGNATURE,
  };
}
