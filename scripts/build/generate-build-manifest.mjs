#!/usr/bin/env node
import {
  REPO_ROOT as repoRoot,
  WEB_ROOT as webRoot,
  CONFIG_ROOT,
} from "../lib/workspace/repository-layout.mjs";
// Finalizes localized static HTML and emits web/out/build-manifest.json.
// Run after a successful static build via: npm run build:manifest

import {
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { HTML_SIGNATURE } from "./html-signature.mjs";
import {
  applyRscSegmentNormalization,
  planRscSegmentNormalization,
} from "./normalize-rsc-segments.mjs";

export { HTML_SIGNATURE };

const FULL_GIT_SHA = /^[0-9a-f]{40}$/i;
const POSITIVE_DECIMAL = /^[1-9]\d*$/;
const PROVENANCE_ENV_KEYS = [
  "BLOG_SOURCE_REPOSITORY",
  "BLOG_SOURCE_REF_NAME",
  "BLOG_SOURCE_SHA",
  "BLOG_SOURCE_EVENT",
  "BLOG_SOURCE_RUN_ID",
  "BLOG_SOURCE_RUN_ATTEMPT",
  "BLOG_BUILDER_REPOSITORY",
  "BLOG_BUILDER_RUN_ID",
  "BLOG_BUILDER_RUN_ATTEMPT",
  "BLOG_HTML_SIGNATURE",
];

const defaultOutDir = resolve(webRoot, "out");
const packagePath = resolve(webRoot, "package.json");
const paramsPath = resolve(CONFIG_ROOT, "_default/params.toml");

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function resolveGitDirectory(root) {
  const dotGitPath = resolve(root, ".git");
  if (statSync(dotGitPath).isDirectory()) return dotGitPath;

  const pointer = readFileSync(dotGitPath, "utf8").trim();
  const match = pointer.match(/^gitdir:\s*(.+)$/i);
  if (!match) {
    throw new Error("Unable to resolve the Git metadata directory.");
  }
  return resolve(dirname(dotGitPath), match[1]);
}

function readPackedRef(commonGitDirectory, refPath) {
  const packedRefsPath = resolve(commonGitDirectory, "packed-refs");
  if (!existsSync(packedRefsPath)) return "";

  for (const line of readFileSync(packedRefsPath, "utf8").split(/\r?\n/)) {
    if (line.startsWith("#") || line.startsWith("^")) continue;
    const [sha, name] = line.trim().split(/\s+/, 2);
    if (name === refPath) return sha;
  }
  return "";
}

function readGitIdentity() {
  const gitDirectory = resolveGitDirectory(repoRoot);
  const commonDirectoryPath = resolve(gitDirectory, "commondir");
  const commonGitDirectory = existsSync(commonDirectoryPath)
    ? resolve(gitDirectory, readFileSync(commonDirectoryPath, "utf8").trim())
    : gitDirectory;
  const head = readFileSync(resolve(gitDirectory, "HEAD"), "utf8").trim();

  if (FULL_GIT_SHA.test(head)) {
    return { sha: head, refName: "detached" };
  }

  const match = head.match(/^ref:\s*(.+)$/);
  if (!match) {
    throw new Error("Git HEAD does not contain a ref or full SHA.");
  }

  const refPath = match[1];
  const looseRefPath = [
    resolve(gitDirectory, refPath),
    resolve(commonGitDirectory, refPath),
  ].find((candidate) => existsSync(candidate));
  const sha = looseRefPath
    ? readFileSync(looseRefPath, "utf8").trim()
    : readPackedRef(commonGitDirectory, refPath);
  requireFullSha(sha, "Local source SHA");

  return {
    sha,
    refName: refPath.replace(/^refs\/heads\//, ""),
  };
}

function requireFullSha(value, label) {
  if (!FULL_GIT_SHA.test(value)) {
    throw new Error(`${label} must be a full 40-character Git SHA.`);
  }
}

function requireFixedSignature(value) {
  if (value !== HTML_SIGNATURE) {
    throw new Error(`BLOG_HTML_SIGNATURE must be ${HTML_SIGNATURE}.`);
  }
}

function requirePositiveDecimal(value, label) {
  if (!POSITIVE_DECIMAL.test(value)) {
    throw new Error(`${label} must be a positive decimal string.`);
  }
}

/**
 * @param {Readonly<Record<string, string | undefined>>} env
 * @param {() => {sha: string, refName: string}} gitIdentity
 */
export function resolveManifestIdentity(
  env = process.env,
  gitIdentity = readGitIdentity,
) {
  const strict =
    env.CI === "true" ||
    env.CI === "1" ||
    PROVENANCE_ENV_KEYS.some((key) => clean(env[key]).length > 0);

  if (strict) {
    const missing = PROVENANCE_ENV_KEYS.filter(
      (key) => clean(env[key]).length === 0,
    );
    if (missing.length > 0) {
      throw new Error(
        `Missing required deployment provenance: ${missing.join(", ")}`,
      );
    }

    const sourceSha = clean(env.BLOG_SOURCE_SHA);
    const htmlSignature = clean(env.BLOG_HTML_SIGNATURE);
    requireFullSha(sourceSha, "BLOG_SOURCE_SHA");
    requireFixedSignature(htmlSignature);
    for (const [label, value] of [
      ["BLOG_SOURCE_RUN_ID", clean(env.BLOG_SOURCE_RUN_ID)],
      ["BLOG_SOURCE_RUN_ATTEMPT", clean(env.BLOG_SOURCE_RUN_ATTEMPT)],
      ["BLOG_BUILDER_RUN_ID", clean(env.BLOG_BUILDER_RUN_ID)],
      ["BLOG_BUILDER_RUN_ATTEMPT", clean(env.BLOG_BUILDER_RUN_ATTEMPT)],
    ]) {
      requirePositiveDecimal(value, label);
    }

    return {
      sourceRepository: clean(env.BLOG_SOURCE_REPOSITORY),
      sourceRefName: clean(env.BLOG_SOURCE_REF_NAME),
      sourceSha,
      sourceEvent: clean(env.BLOG_SOURCE_EVENT),
      sourceRunId: clean(env.BLOG_SOURCE_RUN_ID),
      sourceRunAttempt: clean(env.BLOG_SOURCE_RUN_ATTEMPT),
      builderRepository: clean(env.BLOG_BUILDER_REPOSITORY),
      builderRunId: clean(env.BLOG_BUILDER_RUN_ID),
      builderRunAttempt: clean(env.BLOG_BUILDER_RUN_ATTEMPT),
      htmlSignature,
    };
  }

  const localGitIdentity = gitIdentity();
  const sourceSha = clean(localGitIdentity.sha);
  requireFullSha(sourceSha, "Local source SHA");

  return {
    sourceRepository: "local/blog-data",
    sourceRefName: clean(localGitIdentity.refName) || "detached",
    sourceSha,
    sourceEvent: "local",
    sourceRunId: "local",
    sourceRunAttempt: "1",
    builderRepository: "local/blog-data",
    builderRunId: "local",
    builderRunAttempt: "1",
    htmlSignature: HTML_SIGNATURE,
  };
}

function safeArtifactRef(refName) {
  const safeRef = refName
    .replace(/^refs\/heads\//, "")
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return safeRef || "detached";
}

export function buildManifest({
  identity,
  appVersion,
  builtAt = new Date().toISOString(),
  nodeVersion = process.version,
}) {
  return {
    schemaVersion: 1,
    appVersion,
    builtAt,
    nodeVersion,
    source: {
      repository: identity.sourceRepository,
      refName: identity.sourceRefName,
      sha: identity.sourceSha,
      event: identity.sourceEvent,
      runId: identity.sourceRunId,
      runAttempt: identity.sourceRunAttempt,
    },
    builder: {
      repository: identity.builderRepository,
      runId: identity.builderRunId,
      runAttempt: identity.builderRunAttempt,
    },
    artifact: {
      name: `blog-web-${safeArtifactRef(identity.sourceRefName)}-${identity.sourceSha.slice(0, 7)}`,
      htmlSignature: HTML_SIGNATURE,
    },
  };
}

function listHtmlFiles(directory) {
  if (!existsSync(directory)) return [];

  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolutePath = join(directory, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(absolutePath);
    return entry.isFile() && entry.name.endsWith(".html") ? [absolutePath] : [];
  });
}

function withDocumentLanguage(html, language) {
  const htmlTag = html.match(/<html\b[^>]*>/i)?.[0];
  if (!htmlTag) {
    throw new Error("Exported document is missing an <html> element.");
  }

  const nextTag = /\blang=(["'])[^"']*\1/i.test(htmlTag)
    ? htmlTag.replace(/\blang=(["'])[^"']*\1/i, `lang="${language}"`)
    : htmlTag.replace(/<html\b/i, `<html lang="${language}"`);
  return html.replace(htmlTag, nextTag);
}

export function normalizeExportedHtmlLanguages({
  outDir,
  defaultLanguage,
  supportedLanguages,
}) {
  let changed = 0;

  for (const language of supportedLanguages) {
    if (language === defaultLanguage) continue;

    for (const filePath of listHtmlFiles(join(outDir, language))) {
      const current = readFileSync(filePath, "utf8");
      const normalized = withDocumentLanguage(current, language);
      if (normalized === current) continue;
      writeFileSync(filePath, normalized, "utf8");
      changed += 1;
    }
  }

  return changed;
}

function readDefaultLanguage() {
  const params = readFileSync(paramsPath, "utf8");
  const match = params.match(/^\s*defaultLanguage\s*=\s*"([^"]+)"\s*$/m);
  if (!match) {
    throw new Error(
      `Missing defaultLanguage in ${relative(repoRoot, paramsPath)}.`,
    );
  }
  return match[1];
}

export function run({
  env = process.env,
  outDir = defaultOutDir,
  now = () => new Date().toISOString(),
} = {}) {
  if (!existsSync(outDir)) {
    throw new Error(`Static export directory does not exist: ${outDir}`);
  }

  const identity = resolveManifestIdentity(env);
  const appVersion = JSON.parse(readFileSync(packagePath, "utf8")).version;
  const defaultLanguage = readDefaultLanguage();
  const supportedLanguages = Array.from(new Set([defaultLanguage, "ko", "en"]));
  const rscPlan = planRscSegmentNormalization(outDir);
  const normalizedSegments = applyRscSegmentNormalization(rscPlan);
  const normalizedDocuments = normalizeExportedHtmlLanguages({
    outDir,
    defaultLanguage,
    supportedLanguages,
  });
  const manifest = buildManifest({
    identity,
    appVersion,
    builtAt: now(),
  });
  const manifestPath = resolve(outDir, "build-manifest.json");

  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(`[build:manifest] Written: ${manifest.artifact.name}`);
  console.log(
    `[build:manifest] RSC segments normalized: ${normalizedSegments.length}`,
  );
  console.log(
    `[build:manifest] Localized HTML normalized: ${normalizedDocuments}`,
  );
  return manifest;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    // An optional export directory (e.g. out-development) gets the same
    // manifest and RSC/HTML normalization as the default out/.
    const [exportDir] = process.argv.slice(2);
    run(exportDir ? { outDir: resolve(exportDir) } : {});
  } catch (error) {
    console.error(`[build:manifest] ${error.message}`);
    process.exit(1);
  }
}
