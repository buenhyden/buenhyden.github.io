#!/usr/bin/env node
import {
  buildKnowledgeDisclosure,
  readLivePermanentSource,
  writeKnowledgeDisclosure,
} from "../lib/content/content-knowledge-disclosure.mjs";
// One entrypoint owns BLOG_ENV: preflight and the Next command it runs next
// receive the same env object. NODE_ENV is left to Next and the parent.
// The CLI runs both inside a fresh per-run workspace so no run can read
// another run's generated files (C9). `--in-place` (development only) runs
// them in web itself, as `npm run dev` did before the workspace existed.
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  isNodeSelected,
  resolveEditorialProfile,
} from "../lib/content/content-selection.mjs";
import { REPO_ROOT } from "../lib/workspace/repository-layout.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, "../..");
const require = createRequire(path.join(WEB_ROOT, "package.json"));
const spawnSync = require("cross-spawn").sync;
const PREFLIGHT = path.join(__dirname, "preflight.mjs");
const USAGE =
  "usage: run-content-profile.mjs --profile <development|production> [--in-place] -- <cmd...>";

/** The exact inputs a run may see, relative to the repository root. */
export const RUN_INPUTS = [
  "src",
  "package.json",
  "package-lock.json",
  "next.config.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "tailwind.config.ts",
  "vitest.config.ts",
  "playwright.config.ts",
  "eslint.config.mjs",
  "config",
  "images",
  "root-files",
  "scripts",
  "tests",
  "content",
  ".prettierrc.json",
  ".prettierignore",
  // generate-route-map.mjs uses the repository formatter config and exclusions.
];
const VAULT_ROOTS = [
  "00_System",
  "10_Inbox",
  "20_ZK",
  "30_PARA",
  "40_Journal",
  "50_Calendar",
];
const QUEUES = [".publish-queue.json", ".triage-queue.json"];
const RUNS_DIR = ".profile-runs";

/** Where the wrapper creates run workspaces for a given web. */
export function profileRunsDir(webRoot) {
  return path.join(webRoot, RUNS_DIR);
}

/**
 * True when `workspaceRoot` holds any Vault-rooted path that is neither an
 * allowed input nor an ancestor of one: a real repository (with 20_ZK/ etc.)
 * is never mistaken for a run workspace.
 * @param {string} workspaceRoot
 */
export function hasVaultResidue(workspaceRoot) {
  const residue = (rel) => {
    if (RUN_INPUTS.includes(rel)) return false;
    if (!RUN_INPUTS.some((input) => input.startsWith(`${rel}/`))) return true;
    const absolute = path.join(workspaceRoot, rel);
    return (
      !fs.statSync(absolute).isDirectory() ||
      fs.readdirSync(absolute).some((name) => residue(`${rel}/${name}`))
    );
  };
  return VAULT_ROOTS.some(
    (root) => fs.existsSync(path.join(workspaceRoot, root)) && residue(root),
  );
}
// Generated or machine-local paths under web; each run makes its own.
const NOT_COPIED = new Set(
  [
    "node_modules",
    ".next",
    "out",
    "public",
    "src/generated",
    RUNS_DIR,
    "coverage",
    "playwright-report",
    "test-results",
    ".image-optimization-cache",
  ].map((rel) => `${rel}`),
);
// A selected reader corpus is a valid explicit content input. Omit only the
// duplicate scratch container encountered while walking the web input.
const READER_SCRATCH = "tests/fixtures/.reader-browser-runs";
const isReaderScratch = (rel) =>
  rel === READER_SCRATCH || rel.startsWith(`${READER_SCRATCH}/`);
const CONTENT_CONTRACTS =
  "scripts/validate/content/validate-content-contracts.mjs";
const DICTIONARY = "config/content/content-classification-dictionary.json";
const DISCLOSURE = "src/generated/knowledge-disclosure.json";

function developmentPins(sourceRoot) {
  const gitEnv = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^GIT_/iu.test(key)),
  );
  Object.assign(gitEnv, {
    GIT_OPTIONAL_LOCKS: "0",
    GIT_NO_REPLACE_OBJECTS: "1",
    GIT_NO_LAZY_FETCH: "1",
    GIT_TERMINAL_PROMPT: "0",
  });
  const git = (args) =>
    execFileSync("git", ["-C", sourceRoot, "--no-replace-objects", ...args], {
      env: gitEnv,
      stdio: ["ignore", "pipe", "ignore"],
      windowsHide: true,
      timeout: 10000,
    });
  try {
    const current = fs.readFileSync(path.join(sourceRoot, DICTIONARY));
    const committed = git(["show", `HEAD:${DICTIONARY}`]);
    // A dirty candidate must retain HEAD's reservations. For committed bytes,
    // compare with the predecessor of the latest dictionary change, not itself.
    const baseline = current.equals(committed)
      ? `${git(["log", "-1", "--format=%H", "HEAD", "--", DICTIONARY]).toString("utf8").trim()}^`
      : "HEAD";
    return {
      previousDictionaryRevision: git([
        "rev-parse",
        "--verify",
        `${baseline}^{commit}`,
      ])
        .toString("utf8")
        .trim(),
      expectedClassificationSha256: sha256(current),
    };
  } catch {
    throw new Error(
      "development dictionary baseline unavailable; fetch the dictionary history or provide explicit reviewed dictionary inputs",
    );
  }
}

function privateInputs(options, env, profile, sourceRoot) {
  let defaults;
  const select = (name, supplied, inherited, pattern) => {
    if (
      supplied !== undefined &&
      inherited !== undefined &&
      supplied !== inherited
    ) {
      throw new Error(`conflicting ${name} inputs`);
    }
    let value = supplied !== undefined ? supplied : inherited;
    if (value === undefined && profile === "development") {
      defaults ??= developmentPins(sourceRoot);
      value =
        name === "previous dictionary revision"
          ? defaults.previousDictionaryRevision
          : defaults.expectedClassificationSha256;
    }
    if (typeof value !== "string" || !pattern.test(value)) {
      throw new Error(`missing or invalid ${name}`);
    }
    return value;
  };
  return {
    previousDictionaryRevision: select(
      "previous dictionary revision",
      options.previousDictionaryRevision,
      env.CONTENT_PREVIOUS_DICTIONARY_REVISION,
      /^[a-f0-9]{40}$/u,
    ),
    expectedClassificationSha256: select(
      "expected classification SHA256",
      options.expectedClassificationSha256,
      env.CONTENT_EXPECTED_CLASSIFICATION_SHA256,
      /^[a-f0-9]{64}$/u,
    ),
  };
}

function privateEnv(env, pins) {
  return {
    ...env,
    CONTENT_PREVIOUS_DICTIONARY_REVISION: pins.previousDictionaryRevision,
    CONTENT_EXPECTED_CLASSIFICATION_SHA256: pins.expectedClassificationSha256,
  };
}

function publicEnv(env) {
  const clean = { ...env };
  delete clean.CONTENT_SOURCE_ROOT;
  delete clean.CONTENT_PREVIOUS_DICTIONARY_REVISION;
  delete clean.CONTENT_EXPECTED_CLASSIFICATION_SHA256;
  return clean;
}

function dictionaryBytes(repoRoot, expectedHash) {
  const bytes = fs.readFileSync(path.join(repoRoot, DICTIONARY));
  if (sha256(bytes) !== expectedHash) {
    throw new Error("classification dictionary differs from reviewed input");
  }
  return bytes;
}

// Private snapshots stay in process memory and never enter the public manifest.
export function sourceInputSnapshot(sourceRoot, disclosure, expectedHash) {
  const raw = dictionaryBytes(sourceRoot, expectedHash);
  const dictionary = JSON.parse(raw);
  const refs = new Set([
    ...Object.keys(disclosure.sources),
    ...(dictionary.active_content_provenance ?? []).flatMap((row) =>
      row.sources.map((source) => source.source_path),
    ),
    ...(dictionary.document_assignments ?? []).map((row) => row.source_path),
  ]);
  return JSON.stringify(
    [...refs]
      .sort()
      .map((ref) => [
        ref,
        readLivePermanentSource(sourceRoot, ref, JSON.parse(raw)).sha256,
      ]),
  );
}

function runInputSnapshot(repoRoot, contentRoot, allInputs) {
  const inputs = presentInputs(repoRoot, allInputs);
  const hashes = {};
  const { realRoots } = checkInputs({ repoRoot, contentRoot, inputs });
  const walk = (absolute, rel) => {
    if (
      isGenerated(rel) ||
      isReaderScratch(rel) ||
      isSecretName(path.basename(rel)) ||
      rel.endsWith(".tsbuildinfo")
    )
      return;
    const stat = fs.lstatSync(absolute);
    if (stat.isSymbolicLink()) {
      const real = fs.realpathSync(absolute);
      if (!within(real, realRoots) || fs.statSync(real).isDirectory())
        throw new Error("snapshot input link escapes allowed inputs");
    }
    if (fs.statSync(absolute).isDirectory()) {
      for (const name of fs.readdirSync(absolute).sort())
        walk(path.join(absolute, name), `${rel}/${name}`);
    } else hashes[rel] = sha256(fs.readFileSync(absolute));
  };
  for (const rel of inputs)
    walk(rel === "content" ? contentRoot : path.join(repoRoot, rel), rel);
  return JSON.stringify(hashes);
}

function publicDictionaryBytes(original) {
  const dictionary = JSON.parse(original.toString("utf8"));
  const currentProvenanceContract = Object.hasOwn(
    dictionary,
    "active_content_provenance",
  );
  delete dictionary.legacy_public_provenance;
  delete dictionary.active_content_provenance;
  delete dictionary.content_provenance_intents;
  if (currentProvenanceContract) delete dictionary.document_assignments;
  return Buffer.from(`${JSON.stringify(dictionary, null, 2)}\n`);
}
const ROUTE_MAP = "src/generated/route-map.json";
const REQUIRED_OUTPUTS = [
  ROUTE_MAP,
  "public/search-index.json",
  "public/taxonomy-index.json",
  "public/sitemap.xml",
];
// The business site has no search or taxonomy; its own route table replaces them.
const BUSINESS_REQUIRED_OUTPUTS = [
  ROUTE_MAP,
  "public/sitemap.xml",
  "public/localized-route-availability.json",
];

/** The files preflight must leave for the site a run builds. */
export function requiredOutputs(site = "blog") {
  return site === "business" ? BUSINESS_REQUIRED_OUTPUTS : REQUIRED_OUTPUTS;
}
const OUTPUT_ROOTS = ["src/generated", "public", "out"];

/**
 * @param {Record<string, string | undefined>} parentEnv
 * @param {string} profile
 * @returns {Record<string, string | undefined>}
 */
export function buildChildEnv(parentEnv, profile) {
  // Like `npm run`, so `-- next build` resolves outside npm too. A workspace
  // links the same node_modules, so this one entry serves both modes.
  // The PATH key is case-insensitive on Windows (`Path`); keep whatever key
  // the parent env already uses so the child doesn't end up with two.
  const pathKey =
    Object.keys(parentEnv).find((key) => key.toUpperCase() === "PATH") ??
    "PATH";
  const PATH = [path.join(WEB_ROOT, "node_modules/.bin"), parentEnv[pathKey]]
    .filter(Boolean)
    .join(path.delimiter);
  return { ...parentEnv, [pathKey]: PATH, BLOG_ENV: profile };
}

function profileError(profile, parentBlogEnv) {
  try {
    resolveEditorialProfile({ BLOG_ENV: profile });
  } catch (error) {
    return `${error.message}; got --profile ${JSON.stringify(profile)}`;
  }
  if (parentBlogEnv !== undefined && parentBlogEnv !== profile) {
    return `parent BLOG_ENV=${JSON.stringify(parentBlogEnv)} conflicts with --profile ${profile}`;
  }
  return null;
}

const isSecretName = (name) =>
  [".git", ".claude", ".codex"].includes(name) || name.startsWith(".env");

function isForbiddenInput(rel) {
  const segments = rel.split("/");
  if (path.isAbsolute(rel) || segments.includes("..")) return true;
  if (segments.some(isSecretName) || QUEUES.includes(rel)) return true;
  return (
    VAULT_ROOTS.includes(segments[0]) &&
    !RUN_INPUTS.some((input) => rel === input || rel.startsWith(`${input}/`))
  );
}

const isGenerated = (rel) =>
  [...NOT_COPIED].some((g) => rel === g || rel.startsWith(`${g}/`)) ||
  /^site\/web\/out-[^/]+(\/|$)/u.test(rel);

function assertContentRoot(relative) {
  const rel = relative.split(path.sep).join("/");
  if (rel === "" || isForbiddenInput(rel) || isGenerated(rel)) {
    throw new Error(`forbidden input: content root ${rel || "."}`);
  }
}

const within = (target, roots) =>
  roots.some((root) => target === root || target.startsWith(root + path.sep));

const sha256 = (buffer) =>
  crypto.createHash("sha256").update(buffer).digest("hex");

function copyInput({ source, target, rel, realRoots, inputs, dictionaryCopy }) {
  const stat = fs.lstatSync(source);
  if (stat.isSymbolicLink()) {
    let real = null;
    try {
      real = fs.realpathSync(source);
    } catch {
      // dangling: rejected below
    }
    if (!real || !within(real, realRoots) || fs.statSync(real).isDirectory()) {
      throw new Error(
        `symlink ${rel} -> ${real ?? "(dangling)"} escapes the allowed inputs`,
      );
    }
  }
  if (fs.statSync(source).isDirectory()) {
    fs.mkdirSync(target, { recursive: true });
    for (const name of fs.readdirSync(source).sort()) {
      const childRel = `${rel}/${name}`;
      if (
        isGenerated(childRel) ||
        isReaderScratch(childRel) ||
        isSecretName(name)
      )
        continue;
      if (name.endsWith(".tsbuildinfo")) continue;
      copyInput({
        source: path.join(source, name),
        target: path.join(target, name),
        rel: childRel,
        realRoots,
        inputs,
        dictionaryCopy,
      });
    }
    return;
  }
  const original = fs.readFileSync(source);
  if (
    rel === DICTIONARY &&
    dictionaryCopy &&
    sha256(original) !== dictionaryCopy.originalSha256
  ) {
    throw new Error("classification dictionary changed during copy");
  }
  const bytes =
    rel === DICTIONARY && dictionaryCopy ? dictionaryCopy.bytes : original;
  fs.writeFileSync(target, bytes);
  inputs[rel] = sha256(bytes);
}

function hashTree(dir, rel, hashes) {
  const absolute = path.join(dir, rel);
  if (!fs.existsSync(absolute)) return hashes;
  if (fs.statSync(absolute).isDirectory()) {
    for (const name of fs.readdirSync(absolute).sort()) {
      hashTree(dir, `${rel}/${name}`, hashes);
    }
  } else {
    hashes[rel] = sha256(fs.readFileSync(absolute));
  }
  return hashes;
}

/**
 * One sha256 over `<root>/content`, listed as the workspace copy lists it
 * (sorted relative path and file hash per line, secret names skipped).
 * @param {string} root
 */
export function contentDigest(root) {
  const lines = [];
  const walk = (rel) => {
    const absolute = path.join(root, rel);
    if (fs.statSync(absolute).isDirectory()) {
      for (const name of fs.readdirSync(absolute).sort()) {
        if (!isSecretName(name)) walk(`${rel}/${name}`);
      }
    } else {
      lines.push(`${rel}\0${sha256(fs.readFileSync(absolute))}\n`);
    }
  };
  if (fs.existsSync(path.join(root, "content"))) walk("content");
  return sha256(lines.join(""));
}

/**
 * Production is the canonical export every consumer reads; development is not.
 * The business site (SITE_PROFILE=business) exports beside the blog, never
 * over it.
 */
export function defaultOutDir(profile, site = "blog") {
  const suffix = [site === "business" ? "business" : null]
    .concat(profile === "production" ? [] : [profile])
    .filter(Boolean)
    .join("-");
  return path.join(WEB_ROOT, suffix ? `out-${suffix}` : "out");
}

function gitState(repoRoot) {
  // --no-optional-locks keeps `git status` from refreshing the index.
  const git = (...args) =>
    execFileSync("git", ["--no-optional-locks", "-C", repoRoot, ...args], {
      encoding: "utf8",
    });
  return {
    sourceSha: git("rev-parse", "HEAD").trim(),
    dirty: git("status", "--porcelain").trim() !== "",
  };
}

// Root-level tool configuration: copied when present, never required.
const OPTIONAL_INPUTS = new Set([
  "package-lock.json",
  "next.config.ts",
  "tsconfig.json",
  "postcss.config.mjs",
  "tailwind.config.ts",
  "vitest.config.ts",
  "playwright.config.ts",
  "eslint.config.mjs",
]);

/** The inputs to copy: every required one and the optional ones present. */
function presentInputs(repoRoot, inputs) {
  return inputs.filter(
    (rel) =>
      !OPTIONAL_INPUTS.has(rel) || fs.existsSync(path.join(repoRoot, rel)),
  );
}

/** Refuse forbidden, missing or escaping inputs before any work starts. */
function checkInputs({ repoRoot, contentRoot, inputs }) {
  inputs = presentInputs(repoRoot, inputs);
  for (const rel of inputs) {
    if (isForbiddenInput(rel)) throw new Error(`forbidden input: ${rel}`);
  }
  // A CONTENT_ROOT override is itself an input: checked by path, then by
  // real path, so neither a lexical nor a symlinked route leaves the repo.
  const hasContent = inputs.includes("content");
  if (hasContent) assertContentRoot(path.relative(repoRoot, contentRoot));
  const sources = inputs.map((rel) =>
    rel === "content" ? contentRoot : path.join(repoRoot, rel),
  );
  const missing = inputs.filter(
    (rel, index) => !OPTIONAL_INPUTS.has(rel) && !fs.existsSync(sources[index]),
  );
  if (missing.length > 0) {
    throw new Error(`missing required input: ${missing.join(", ")}`);
  }
  if (hasContent) {
    assertContentRoot(
      path.relative(fs.realpathSync(repoRoot), fs.realpathSync(contentRoot)),
    );
  }
  return {
    sources,
    realRoots: sources.map((source) => fs.realpathSync(source)),
  };
}

/**
 * Copy the allowed inputs into a fresh directory under `tmpRoot`, relative
 * layout preserved, and write its manifest. `content/` is read from
 * `contentRoot`, which must be inside the repository.
 *
 * @param {{ profile: string, repoRoot: string, tmpRoot: string, contentRoot?: string, inputs?: string[], checks?: object[] }} options
 * @returns {{ dir: string, manifestPath: string }}
 */
export function createRunWorkspace({
  profile,
  repoRoot,
  tmpRoot,
  contentRoot = path.join(repoRoot, "content"),
  inputs = RUN_INPUTS,
  checks = [],
  dictionaryCopy,
}) {
  inputs = presentInputs(repoRoot, inputs);
  const { sources, realRoots } = checkInputs({ repoRoot, contentRoot, inputs });
  fs.mkdirSync(tmpRoot, { recursive: true });
  const dir = fs.mkdtempSync(path.join(tmpRoot, `${profile}-`));
  try {
    const hashes = {};
    inputs.forEach((rel, index) => {
      fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
      copyInput({
        source: sources[index],
        target: path.join(dir, rel),
        rel,
        realRoots,
        inputs: hashes,
        dictionaryCopy,
      });
    });
    // Shared dependencies are linked, never installed or modified.
    const modules = path.join(repoRoot, "node_modules");
    if (inputs.includes("src") && fs.existsSync(modules)) {
      fs.symlinkSync(
        fs.realpathSync(modules),
        path.join(dir, "node_modules"),
        "dir",
      );
    }
    const manifestPath = path.join(dir, "manifest.json");
    const sortedInputs = Object.fromEntries(
      Object.entries(hashes).sort(([a], [b]) => (a < b ? -1 : 1)),
    );
    const manifest = {
      profile,
      ...gitState(repoRoot),
      checks,
      inputs: sortedInputs,
      selected: { C: [], P: [] },
      outputs: {},
    };
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    return { dir, manifestPath };
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

function runStep(spawn, file, args, cwd, env) {
  const result = spawn(file, args, { cwd, env, stdio: "inherit" });
  if (result.error) {
    console.error(`[content-profile] ${file} failed to start:`, result.error);
    return 1;
  }
  return result.status === 0 ? 0 : (result.status ?? 1);
}

/**
 * @param {{
 *   profile: string,
 *   command: string[],
 *   env?: Record<string, string | undefined>,
 *   sourceRoot?: string,
 *   spawn?: (file: string, args: string[], options: { cwd: string, env: Record<string, string | undefined>, stdio: "inherit" }) => { status: number | null, error?: Error },
 *   preflightPath?: string,
 * }} options
 * @returns {number} the exit code to use
 */
export function runProfile({
  profile,
  command,
  env = process.env,
  sourceRoot = env.CONTENT_SOURCE_ROOT ?? REPO_ROOT,
  spawn = spawnSync,
  preflightPath = PREFLIGHT,
  previousDictionaryRevision,
  expectedClassificationSha256,
}) {
  const error = profileError(profile, env.BLOG_ENV);
  if (error) {
    console.error(`[content-profile] ${error}`);
    return 2;
  }
  if (
    path.resolve(sourceRoot) !== path.resolve(REPO_ROOT) ||
    (env.CONTENT_SOURCE_ROOT &&
      path.resolve(env.CONTENT_SOURCE_ROOT) !== path.resolve(sourceRoot))
  ) {
    console.error(
      "[content-profile] separate source roots require an isolated workspace; --in-place is unsupported",
    );
    return 2;
  }
  let pins;
  let inPlaceContentHash;
  let inPlaceDisclosureHash;
  const contentRoot = env.CONTENT_ROOT || path.join(REPO_ROOT, "content");
  try {
    pins = privateInputs(
      { previousDictionaryRevision, expectedClassificationSha256 },
      env,
      profile,
      sourceRoot,
    );
    const beforeContent = contentDigest(path.dirname(contentRoot));
    inPlaceContentHash = beforeContent;
    dictionaryBytes(REPO_ROOT, pins.expectedClassificationSha256);
    const disclosure = buildKnowledgeDisclosure({
      profile,
      repoRoot: REPO_ROOT,
      contentRoot,
      ...pins,
    });
    if (contentDigest(path.dirname(contentRoot)) !== beforeContent) {
      throw new Error("content changed during knowledge verification");
    }
    dictionaryBytes(REPO_ROOT, pins.expectedClassificationSha256);
    writeKnowledgeDisclosure(WEB_ROOT, disclosure);
    inPlaceDisclosureHash = sha256(
      fs.readFileSync(path.join(REPO_ROOT, DISCLOSURE)),
    );
    dictionaryBytes(REPO_ROOT, pins.expectedClassificationSha256);
  } catch (failure) {
    console.error(
      `[content-profile] knowledge disclosure failed: ${failure.message}`,
    );
    return 1;
  }
  const validationEnv = buildChildEnv(privateEnv(env, pins), profile);
  const nextEnv = buildChildEnv(publicEnv(env), profile);
  const steps = [
    [process.execPath, [preflightPath]],
    [command[0], command.slice(1)],
  ];
  for (const [step, [file, args]] of steps.entries()) {
    const status = runStep(
      spawn,
      file,
      args,
      WEB_ROOT,
      step === 0 ? validationEnv : nextEnv,
    );
    if (status !== 0) return status;
    if (file === process.execPath) {
      try {
        if (
          contentDigest(path.dirname(contentRoot)) !== inPlaceContentHash ||
          sha256(fs.readFileSync(path.join(REPO_ROOT, DICTIONARY))) !==
            pins.expectedClassificationSha256 ||
          sha256(fs.readFileSync(path.join(REPO_ROOT, DISCLOSURE))) !==
            inPlaceDisclosureHash
        ) {
          throw new Error("private inputs changed during preflight");
        }
      } catch (failure) {
        console.error(`[content-profile] ${failure.message}`);
        return 1;
      }
    }
  }
  return 0;
}

function selectedRoutes(routeMapPath, profile) {
  const nodes = Object.values(
    JSON.parse(fs.readFileSync(routeMapPath, "utf8")),
  );
  const routes = (list) => list.map((node) => node.routePath).sort();
  return {
    C: routes(nodes),
    P: routes(nodes.filter((node) => isNodeSelected(node, profile))),
  };
}

/**
 * Run preflight and the command inside a fresh workspace (cwd = its
 * web), then publish its `out/` to `outDir`. Only this run's workspace
 * and `outDir` are ever removed.
 *
 * @param {{
 *   profile: string,
 *   command: string[],
 *   env?: Record<string, string | undefined>,
 *   spawn?: (file: string, args: string[], options: { cwd: string, env: Record<string, string | undefined>, stdio: "inherit" }) => { status: number | null, error?: Error },
 *   repoRoot?: string,
 *   sourceRoot?: string,
 *   tmpRoot?: string,
 *   outDir?: string,
 *   contentRoot?: string,
 *   inputs?: string[],
 *   preflightPath?: string,
 * }} options
 * @returns {{ status: number, manifestPath?: string }}
 */
export function runProfileInWorkspace({
  profile,
  command,
  env = process.env,
  spawn = spawnSync,
  repoRoot = REPO_ROOT,
  sourceRoot = env.CONTENT_SOURCE_ROOT ?? repoRoot,
  tmpRoot = profileRunsDir(WEB_ROOT),
  outDir = defaultOutDir(
    profile,
    env.SITE_PROFILE?.trim() === "business" ? "business" : "blog",
  ),
  contentRoot = path.join(repoRoot, "content"),
  inputs = RUN_INPUTS,
  preflightPath,
  previousDictionaryRevision,
  expectedClassificationSha256,
}) {
  const error = profileError(profile, env.BLOG_ENV);
  if (error) {
    console.error(`[content-profile] ${error}`);
    return { status: 2 };
  }
  // The pre-step validates and hashes the content it builds. An env override
  // is accepted only for an in-repository fixture root and is then validated
  // with --content-root and hashed itself.
  let effectiveContentRoot = contentRoot;
  let contractArgs = [CONTENT_CONTRACTS];
  let digestRoot = repoRoot;
  if (
    env.CONTENT_ROOT &&
    path.resolve(env.CONTENT_ROOT) !== path.join(repoRoot, "content")
  ) {
    // Checked both as written and after symlinks resolve, so a fixture root cannot
    // stand in for another repository folder.
    const fixtureRel = (target, base) =>
      path.relative(base, target).replaceAll("\\", "/");
    const isFixtureRoot = (rel) =>
      rel.startsWith("tests/fixtures/") &&
      path.posix.basename(rel) === "content";
    const resolved = path.resolve(env.CONTENT_ROOT);
    if (
      !isFixtureRoot(fixtureRel(resolved, repoRoot)) ||
      (fs.existsSync(resolved) &&
        !isFixtureRoot(
          fixtureRel(fs.realpathSync(resolved), fs.realpathSync(repoRoot)),
        ))
    ) {
      console.error(
        `[content-profile] CONTENT_ROOT override must be an in-repository fixture root web/tests/fixtures/**/content; got ${JSON.stringify(env.CONTENT_ROOT)}`,
      );
      return { status: 2 };
    }
    effectiveContentRoot = path.resolve(env.CONTENT_ROOT);
    contractArgs = [CONTENT_CONTRACTS, "--content-root", effectiveContentRoot];
    digestRoot = path.dirname(effectiveContentRoot);
  }
  try {
    checkInputs({ repoRoot, contentRoot: effectiveContentRoot, inputs });
  } catch (failure) {
    console.error(`[content-profile] ${failure.message}`);
    return { status: 1 };
  }
  let pins;
  let originalDictionary;
  let disclosure;
  let privateSnapshot;
  let originalInputs;
  try {
    pins = privateInputs(
      { previousDictionaryRevision, expectedClassificationSha256 },
      env,
      profile,
      sourceRoot,
    );
    originalDictionary = dictionaryBytes(
      repoRoot,
      pins.expectedClassificationSha256,
    );
    if (
      env.CONTENT_SOURCE_ROOT &&
      path.resolve(env.CONTENT_SOURCE_ROOT) !== path.resolve(sourceRoot)
    )
      throw new Error("conflicting source root inputs");
    disclosure = buildKnowledgeDisclosure({
      profile,
      repoRoot,
      sourceRoot,
      contentRoot: effectiveContentRoot,
      ...pins,
    });
    privateSnapshot = sourceInputSnapshot(
      sourceRoot,
      disclosure,
      pins.expectedClassificationSha256,
    );
    originalInputs = runInputSnapshot(repoRoot, effectiveContentRoot, inputs);
  } catch (failure) {
    console.error(`[content-profile] ${failure.message}`);
    return { status: 1 };
  }
  // A workspace holds no Vault root, so content contracts are validated here,
  // read-only against the real repository, before any workspace exists. The
  // receipt binds the content hashed before validation; any change during it
  // fails the run instead of being copied under a passing receipt.
  contractArgs.push("--source-root", sourceRoot);
  const validatedHash = contentDigest(digestRoot);
  const contracts = runStep(
    spawn,
    process.execPath,
    contractArgs,
    repoRoot,
    buildChildEnv(privateEnv(env, pins), profile),
  );
  if (contracts !== 0) {
    console.error(
      "[content-profile] content contracts failed; no workspace built",
    );
    return { status: contracts };
  }
  try {
    if (
      sourceInputSnapshot(
        sourceRoot,
        disclosure,
        pins.expectedClassificationSha256,
      ) !== privateSnapshot ||
      runInputSnapshot(repoRoot, effectiveContentRoot, inputs) !==
        originalInputs
    )
      throw new Error("source or receiver inputs changed during validation");
  } catch (failure) {
    console.error(`[content-profile] ${failure.message}`);
    return { status: 1 };
  }
  if (
    contentDigest(digestRoot) !== validatedHash ||
    sha256(fs.readFileSync(path.join(repoRoot, DICTIONARY))) !==
      pins.expectedClassificationSha256
  ) {
    console.error(
      "[content-profile] content or classification dictionary changed during validation; no workspace built",
    );
    return { status: 1 };
  }
  const checks = [
    {
      name: "content-contracts",
      cwd: ".",
      exit: 0,
      contentHash: validatedHash,
    },
  ];
  try {
    disclosure = buildKnowledgeDisclosure({
      profile,
      repoRoot,
      sourceRoot,
      contentRoot: effectiveContentRoot,
      ...pins,
    });
  } catch (failure) {
    console.error(
      `[content-profile] knowledge disclosure failed: ${failure.message}`,
    );
    return { status: 1 };
  }
  if (
    contentDigest(digestRoot) !== validatedHash ||
    sha256(fs.readFileSync(path.join(repoRoot, DICTIONARY))) !==
      pins.expectedClassificationSha256
  ) {
    console.error("[content-profile] private inputs changed during disclosure");
    return { status: 1 };
  }
  const dictionaryCopy = {
    originalSha256: pins.expectedClassificationSha256,
    bytes: publicDictionaryBytes(originalDictionary),
  };
  checks.push({
    name: "classification-dictionary",
    originalSha256: pins.expectedClassificationSha256,
    copiedSha256: sha256(dictionaryCopy.bytes),
  });
  checks.push({
    name: "knowledge-disclosure",
    sources: disclosure.byContent === undefined ? disclosure.sources : {},
  });
  let workspace;
  try {
    workspace = createRunWorkspace({
      profile,
      repoRoot,
      tmpRoot,
      contentRoot: effectiveContentRoot,
      inputs,
      checks,
      dictionaryCopy,
    });
  } catch (failure) {
    console.error(`[content-profile] ${failure.message}`);
    return { status: 1 };
  }
  const { dir, manifestPath } = workspace;
  const cwd = dir;
  if (
    contentDigest(digestRoot) !== validatedHash ||
    sha256(fs.readFileSync(path.join(repoRoot, DICTIONARY))) !==
      pins.expectedClassificationSha256
  ) {
    console.error("[content-profile] private inputs changed during copy");
    return { status: 1, manifestPath };
  }
  try {
    if (
      sourceInputSnapshot(
        sourceRoot,
        disclosure,
        pins.expectedClassificationSha256,
      ) !== privateSnapshot ||
      runInputSnapshot(repoRoot, effectiveContentRoot, inputs) !==
        originalInputs
    )
      throw new Error("source or receiver inputs changed during copy");
  } catch (failure) {
    console.error(`[content-profile] ${failure.message}`);
    return { status: 1, manifestPath };
  }
  writeKnowledgeDisclosure(cwd, disclosure);
  const disclosureSha256 = sha256(fs.readFileSync(path.join(dir, DISCLOSURE)));
  const copiedManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  copiedManifest.checks.find(
    (check) => check.name === "knowledge-disclosure",
  ).sha256 = disclosureSha256;
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify(copiedManifest, null, 2)}\n`,
  );
  const childEnv = buildChildEnv(
    {
      ...publicEnv(env),
      CONTENT_ROOT: path.join(dir, "content"),
      CONTENT_PROFILE_MANIFEST: manifestPath,
    },
    profile,
  );
  const fail = (message) => {
    console.error(`[content-profile] ${message}; workspace kept at ${dir}`);
    return { status: 1, manifestPath };
  };

  if (
    copiedManifest.inputs[DICTIONARY] !==
      sha256(fs.readFileSync(path.join(dir, DICTIONARY))) ||
    copiedManifest.checks.find(
      (check) => check.name === "classification-dictionary",
    )?.copiedSha256 !== copiedManifest.inputs[DICTIONARY] ||
    disclosureSha256 !== sha256(fs.readFileSync(path.join(dir, DISCLOSURE)))
  ) {
    return fail("copied authority hashes changed");
  }
  const preflight =
    preflightPath ?? path.join(cwd, "scripts/build/preflight.mjs");
  let status = runStep(spawn, process.execPath, [preflight], cwd, childEnv);
  if (status !== 0) return { status, manifestPath };
  const missing = requiredOutputs(
    env.SITE_PROFILE?.trim() === "business" ? "business" : "blog",
  ).filter((rel) => !fs.existsSync(path.join(dir, rel)));
  if (missing.length > 0) {
    return fail(`preflight did not produce ${missing.join(", ")}`);
  }
  const selected = selectedRoutes(path.join(dir, ROUTE_MAP), profile);

  status = runStep(spawn, command[0], command.slice(1), cwd, childEnv);
  if (status !== 0) return { status, manifestPath };
  const exportDir = path.join(cwd, "out");
  const hasExport = fs.existsSync(exportDir);
  if (command.includes("build") && !hasExport) {
    return fail("the build produced no out/ export");
  }

  if (
    contentDigest(dir) !== validatedHash ||
    sha256(fs.readFileSync(path.join(dir, DICTIONARY))) !==
      copiedManifest.inputs[DICTIONARY] ||
    sha256(fs.readFileSync(path.join(dir, DISCLOSURE))) !== disclosureSha256
  ) {
    return fail("copied authority inputs changed during build");
  }
  try {
    if (
      sourceInputSnapshot(
        sourceRoot,
        disclosure,
        pins.expectedClassificationSha256,
      ) !== privateSnapshot ||
      runInputSnapshot(repoRoot, effectiveContentRoot, inputs) !==
        originalInputs
    )
      return fail("source or receiver inputs changed during build");
  } catch {
    return fail("source or receiver input verification failed after build");
  }
  const outputs = OUTPUT_ROOTS.reduce(
    (hashes, rel) => hashTree(dir, rel, hashes),
    {},
  );
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  fs.writeFileSync(
    manifestPath,
    `${JSON.stringify({ ...manifest, selected, outputs }, null, 2)}\n`,
  );
  if (hasExport) {
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.cpSync(exportDir, outDir, { recursive: true });
  }
  for (const name of fs.readdirSync(dir)) {
    if (name !== "manifest.json") {
      fs.rmSync(path.join(dir, name), { recursive: true, force: true });
    }
  }
  return { status: 0, manifestPath };
}

/**
 * @param {string[]} argv
 * @param {{ inPlace?: (options: { profile: string, command: string[] }) => number, inWorkspace?: (options: { profile: string, command: string[] }) => number }} [runners]
 * @returns {number} the exit code to use
 */
const RUN_NAME = /^(development|production)-[A-Za-z0-9]{6}$/u;
const FAILED_MARKER = "failed.json";

/**
 * Settle one finished isolated run. A failed workspace stays for diagnosis and
 * is marked with why it stays and when it goes: fix the cause and rerun the
 * same profile; the next successful run of that profile removes it. A
 * successful run removes the earlier finished runs (receipt-only or marked
 * failed) of its profile and keeps only its own receipt. An unmarked workspace
 * may still be running and is never touched; nothing outside `runsRoot` is.
 *
 * @param {{ status: number, manifestPath?: string }} result
 * @param {{ profile: string, runsRoot: string, now?: Date }} options
 */
export function settleProfileRun(
  result,
  { profile, runsRoot, now = new Date() },
) {
  if (!result.manifestPath) return result;
  const own = path.dirname(result.manifestPath);
  if (
    path.dirname(own) !== path.resolve(runsRoot) ||
    !RUN_NAME.test(path.basename(own))
  )
    return result;
  if (result.status !== 0) {
    fs.writeFileSync(
      path.join(own, FAILED_MARKER),
      `${JSON.stringify(
        {
          profile,
          failed_at: now.toISOString(),
          kept_for: "diagnosis of this failed build",
          resume: `fix the cause and rerun the ${profile} profile`,
          removed_when: `the next successful ${profile} run settles`,
        },
        null,
        2,
      )}\n`,
    );
    return result;
  }
  for (const name of fs.readdirSync(runsRoot)) {
    const match = RUN_NAME.exec(name);
    const candidate = path.join(runsRoot, name);
    if (!match || match[1] !== profile || candidate === own) continue;
    const stat = fs.lstatSync(candidate);
    if (!stat.isDirectory() || stat.isSymbolicLink()) continue;
    const entries = fs.readdirSync(candidate);
    const finished =
      entries.includes(FAILED_MARKER) ||
      (entries.length === 1 && entries[0] === "manifest.json");
    if (finished) fs.rmSync(candidate, { recursive: true, force: true });
  }
  return result;
}

export function main(
  argv,
  {
    inPlace = runProfile,
    inWorkspace = (options) =>
      settleProfileRun(runProfileInWorkspace(options), {
        profile: options.profile,
        runsRoot: profileRunsDir(WEB_ROOT),
      }).status,
  } = {},
) {
  const [flag, profile, ...rest] = argv;
  const isInPlace = rest[0] === "--in-place";
  const [separator, ...command] = isInPlace ? rest.slice(1) : rest;
  if (flag !== "--profile" || separator !== "--" || command.length === 0) {
    console.error(USAGE);
    return 2;
  }
  if (!isInPlace) return inWorkspace({ profile, command });
  // Production always builds in an isolated workspace.
  if (profile !== "development") {
    console.error(
      `[content-profile] --in-place is only allowed with --profile development; got ${JSON.stringify(profile)}`,
    );
    return 2;
  }
  return inPlace({ profile, command });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = main(process.argv.slice(2));
}
