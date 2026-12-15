#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import crypto from "node:crypto";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  contentDigest,
  hasVaultResidue,
  profileRunsDir,
} from "./run-content-profile.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = path.resolve(__dirname, "../..");

const CONTENT_CONTRACTS = "content contracts";
const DICTIONARY = "config/content/content-classification-dictionary.json";
const DISCLOSURE = "src/generated/knowledge-disclosure.json";
const sha256 = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");

export function copiedWorkspaceRoot(webRoot) {
  const workspaceRoot = path.resolve(webRoot);
  const runsDir = path.dirname(workspaceRoot);
  if (runsDir !== profileRunsDir(path.dirname(runsDir))) return null;
  return workspaceRoot;
}

// The profile wrapper validates the real repo read-only (a workspace has no
// Vault root) and names its manifest in CONTENT_PROFILE_MANIFEST. The step is
// replaced only when this preflight runs inside a wrapper workspace (directly
// under a profile runs dir, with no Vault root beyond the allowed inputs), the
// receipt is that workspace's own manifest for this profile, and it records a
// passing check over exactly this workspace's content/, plus matching
// classification-dictionary and knowledge-disclosure hashes and a copied
// dictionary without private historical or active provenance. Inside a copied workspace any
// other state returns null, and runPreflight then refuses (exit 1) before
// running any step; the real step runs only outside a profile-runs workspace.
export function wrapperValidatedHash(webRoot, env) {
  const workspaceRoot = copiedWorkspaceRoot(webRoot);
  if (
    !workspaceRoot ||
    !env.CONTENT_PROFILE_MANIFEST ||
    hasVaultResidue(workspaceRoot)
  )
    return null;
  const ownManifest = path.join(workspaceRoot, "manifest.json");
  if (path.resolve(env.CONTENT_PROFILE_MANIFEST) !== ownManifest) return null;
  let check;
  let manifest;
  try {
    manifest = JSON.parse(fs.readFileSync(ownManifest, "utf8"));
    if (typeof manifest.profile !== "string") return null;
    if (manifest.profile !== env.BLOG_ENV) return null;
    check = manifest.checks?.find(({ name }) => name === "content-contracts");
  } catch {
    return null;
  }
  if (check?.exit !== 0 || typeof check.contentHash !== "string") return null;
  const dictionaryCheck = manifest.checks?.find(
    ({ name }) => name === "classification-dictionary",
  );
  const disclosureCheck = manifest.checks?.find(
    ({ name }) => name === "knowledge-disclosure",
  );
  if (
    !/^[a-f0-9]{64}$/u.test(dictionaryCheck?.originalSha256 ?? "") ||
    !/^[a-f0-9]{64}$/u.test(dictionaryCheck?.copiedSha256 ?? "") ||
    !/^[a-f0-9]{64}$/u.test(disclosureCheck?.sha256 ?? "")
  )
    return null;
  try {
    const copiedDictionary = fs.readFileSync(
      path.join(workspaceRoot, DICTIONARY),
    );
    const parsedDictionary = JSON.parse(copiedDictionary.toString("utf8"));
    if (
      [
        "legacy_public_provenance",
        "active_content_provenance",
        "content_provenance_intents",
      ].some((key) => Object.hasOwn(parsedDictionary, key))
    )
      return null;
    const copiedHash = sha256(copiedDictionary);
    if (
      copiedHash !== dictionaryCheck.copiedSha256 ||
      manifest.inputs?.[DICTIONARY] !== copiedHash
    )
      return null;
    if (
      sha256(fs.readFileSync(path.join(workspaceRoot, DISCLOSURE))) !==
      disclosureCheck.sha256
    )
      return null;
    const actual = contentDigest(workspaceRoot);
    return check.contentHash === actual ? actual : null;
  } catch {
    return null;
  }
}

const BUSINESS_PUBLIC_FILES = "business public files";
// The business site exports its own pages only: it generates the sources the
// app imports and its own public files, and none of the blog's media, search,
// taxonomy, Open Graph, ads or verification output.
const BUSINESS_STEPS = new Set([
  "route map",
  "thumbnail registry emit",
  "thumbnail registry check",
  "content contracts",
  "public assets",
  BUSINESS_PUBLIC_FILES,
]);

/**
 * Whether a preflight step runs for a site: the blog runs every step but the
 * business public files, the business site only its own steps.
 * @param {"blog" | "business"} site
 * @param {string} label
 */
export function stepRuns(site, label) {
  return site === "business"
    ? BUSINESS_STEPS.has(label)
    : label !== BUSINESS_PUBLIC_FILES;
}

/**
 * The site a run builds, as SITE_PROFILE names it: unset or "blog" is the
 * blog, "business" the business site; anything else is null (refused).
 * @param {Record<string, string | undefined>} env
 */
export function siteProfile(env) {
  const value = env.SITE_PROFILE?.trim() ?? "";
  if (value === "" || value === "blog") return "blog";
  if (value === "business") return "business";
  return null;
}

/**
 * @param {{
 *   webRoot?: string,
 *   env?: Record<string, string | undefined>,
 *   spawn?: (file: string, args: string[], options: { cwd: string, env: Record<string, string | undefined>, stdio: "inherit" }) => { status: number | null, error?: Error },
 *   log?: (line: string) => void,
 * }} [options]
 * @returns {number} the exit code to use
 */
export function runPreflight({
  webRoot = WEB_ROOT,
  env = process.env,
  spawn = spawnSync,
  log = console.log,
} = {}) {
  // Fail-safe: a test that forgot to inject both never runs the real steps.
  if (process.env.VITEST && (webRoot === WEB_ROOT || spawn === spawnSync)) {
    throw new Error(
      "runPreflight: refusing the real webRoot or spawn under VITEST",
    );
  }
  // The script-usage audit binds each literal to the spawn below only when
  // this list and its loop share one function scope.
  const copiedWorkspace = copiedWorkspaceRoot(webRoot) !== null;
  const copiedHash = copiedWorkspace
    ? wrapperValidatedHash(webRoot, env)
    : null;
  if (copiedWorkspace && copiedHash === null) {
    console.error(
      "[preflight] copied workspace has no valid private validation receipt",
    );
    return 1;
  }
  const STEPS = [
    ["route map", "scripts/build/generate-route-map.mjs", "--write"],
    [
      "thumbnail registry emit",
      "scripts/build/generate-thumbnail-registry.mjs",
      "--emit",
    ],
    [
      "thumbnail registry check",
      "scripts/build/generate-thumbnail-registry.mjs",
      "--check",
    ],
    [
      "content contracts",
      "scripts/validate/content/validate-content-contracts.mjs",
    ],
    [
      "localized route availability",
      "scripts/build/generate-localized-route-availability.mjs",
    ],
    ["content images", "scripts/build/process-content-images.mjs"],
    ["public assets", "scripts/build/sync-public-assets.mjs"],
    ["Open Graph images", "scripts/build/generate-og-images.mjs"],
    ["optimized images", "scripts/build/optimize-images.mjs"],
    // Approved media addresses decoded WebP output; an empty approved registry is valid.
    // Delivery stays after optimization so missing or failed transforms fail preflight.
    [
      "thumbnail delivery",
      "scripts/validate/export/validate-thumbnail-delivery.mjs",
    ],
    ["metadata validation", "scripts/validate/content/validate-metadata.mjs"],
    ["search index", "scripts/build/generate-search-index.mjs"],
    ["taxonomy index", "scripts/build/generate-taxonomy-index.mjs", "--write"],
    ["SEO outputs", "scripts/build/generate-seo.mjs"],
    [BUSINESS_PUBLIC_FILES, "scripts/build/generate-business-public.mjs"],
  ];
  const site = siteProfile(env);
  if (site === null) {
    console.error(
      `[preflight] SITE_PROFILE must be "blog" or "business"; got ${JSON.stringify(env.SITE_PROFILE)}`,
    );
    return 2;
  }
  for (const [label, script, ...args] of STEPS) {
    if (!stepRuns(site, label)) continue;
    if (label === CONTENT_CONTRACTS && copiedWorkspace) {
      if (wrapperValidatedHash(webRoot, env) !== copiedHash) {
        console.error(
          "[preflight] copied authority inputs changed before content contracts",
        );
        return 1;
      }
      log(`[preflight] ${label}: validated by wrapper (${copiedHash})`);
      continue;
    }
    log(`[preflight] ${label}`);
    const result = spawn(process.execPath, [script, ...args], {
      cwd: webRoot,
      env,
      stdio: "inherit",
    });

    if (result.error) {
      console.error(`[preflight] ${label} failed to start:`, result.error);
      return 1;
    }

    if (result.status !== 0) {
      return result.status ?? 1;
    }
  }
  if (copiedWorkspace && wrapperValidatedHash(webRoot, env) !== copiedHash) {
    console.error(
      "[preflight] copied authority inputs changed during preflight",
    );
    return 1;
  }
  return 0;
}

// Importing this module never runs a step; only direct execution does.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exit(runPreflight());
}
