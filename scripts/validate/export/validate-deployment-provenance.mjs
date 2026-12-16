#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { HTML_SIGNATURE } from "../../build/html-signature.mjs";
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

const moduleDirectory = dirname(fileURLToPath(import.meta.url));
const defaultManifestPath = resolve(
  moduleDirectory,
  "../../../out/build-manifest.json",
);

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function finding(code, message, field) {
  return field ? { code, field, message } : { code, message };
}

function isRecord(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function compareIdentity(findings, manifestValue, envValue, code, field) {
  const expected = clean(envValue);
  if (!expected || manifestValue === expected) return;
  findings.push(
    finding(code, "Manifest identity does not match build input.", field),
  );
}

/**
 * @param {unknown} manifest
 * @param {Readonly<Record<string, string | undefined>>} env
 */
export function validateDeploymentProvenance(manifest, env = process.env) {
  const findings = [];
  const strict =
    env.CI === "true" ||
    env.CI === "1" ||
    PROVENANCE_ENV_KEYS.some((key) => clean(env[key]).length > 0);

  if (!isRecord(manifest)) {
    return [
      finding("MANIFEST_INVALID", "Build manifest must be a JSON object."),
    ];
  }

  if (manifest.schemaVersion !== 1) {
    findings.push(
      finding(
        "SCHEMA_VERSION_INVALID",
        "Build manifest schemaVersion must be 1.",
        "schemaVersion",
      ),
    );
  }

  const source = isRecord(manifest.source) ? manifest.source : {};
  const builder = isRecord(manifest.builder) ? manifest.builder : {};
  const artifact = isRecord(manifest.artifact) ? manifest.artifact : {};

  for (const [field, value] of [
    ["appVersion", manifest.appVersion],
    ["builtAt", manifest.builtAt],
    ["nodeVersion", manifest.nodeVersion],
    ["source.repository", source.repository],
    ["source.refName", source.refName],
    ["source.event", source.event],
    ["source.runId", source.runId],
    ["source.runAttempt", source.runAttempt],
    ["builder.repository", builder.repository],
    ["builder.runId", builder.runId],
    ["builder.runAttempt", builder.runAttempt],
    ["artifact.name", artifact.name],
  ]) {
    if (!clean(value)) {
      findings.push(
        finding(
          "MANIFEST_FIELD_MISSING",
          "Build manifest is missing a required identity field.",
          field,
        ),
      );
    }
  }

  if (!FULL_GIT_SHA.test(clean(source.sha))) {
    findings.push(
      finding(
        "SOURCE_SHA_INVALID",
        "Manifest source SHA must be a full 40-character Git SHA.",
        "source.sha",
      ),
    );
  }
  if (artifact.htmlSignature !== HTML_SIGNATURE) {
    findings.push(
      finding(
        "HTML_SIGNATURE_INVALID",
        "Manifest HTML signature is not the fixed site signature.",
        "artifact.htmlSignature",
      ),
    );
  }

  if (strict) {
    for (const [field, value, code] of [
      ["source.runId", source.runId, "SOURCE_RUN_ID_INVALID"],
      ["source.runAttempt", source.runAttempt, "SOURCE_RUN_ATTEMPT_INVALID"],
      ["builder.runId", builder.runId, "BUILDER_RUN_ID_INVALID"],
      ["builder.runAttempt", builder.runAttempt, "BUILDER_RUN_ATTEMPT_INVALID"],
    ]) {
      if (!POSITIVE_DECIMAL.test(clean(value))) {
        findings.push(
          finding(
            code,
            "CI run identity must be a positive decimal string.",
            field,
          ),
        );
      }
    }

    for (const key of PROVENANCE_ENV_KEYS) {
      if (!clean(env[key])) {
        findings.push(
          finding(
            "ENV_MISSING",
            "Required deployment provenance input is missing.",
            key,
          ),
        );
      }
    }

    compareIdentity(
      findings,
      source.repository,
      env.BLOG_SOURCE_REPOSITORY,
      "SOURCE_REPOSITORY_MISMATCH",
      "BLOG_SOURCE_REPOSITORY",
    );
    compareIdentity(
      findings,
      source.refName,
      env.BLOG_SOURCE_REF_NAME,
      "SOURCE_REF_MISMATCH",
      "BLOG_SOURCE_REF_NAME",
    );
    compareIdentity(
      findings,
      source.sha,
      env.BLOG_SOURCE_SHA,
      "SOURCE_SHA_MISMATCH",
      "BLOG_SOURCE_SHA",
    );
    compareIdentity(
      findings,
      source.event,
      env.BLOG_SOURCE_EVENT,
      "SOURCE_EVENT_MISMATCH",
      "BLOG_SOURCE_EVENT",
    );
    compareIdentity(
      findings,
      source.runId,
      env.BLOG_SOURCE_RUN_ID,
      "SOURCE_RUN_ID_MISMATCH",
      "BLOG_SOURCE_RUN_ID",
    );
    compareIdentity(
      findings,
      source.runAttempt,
      env.BLOG_SOURCE_RUN_ATTEMPT,
      "SOURCE_RUN_ATTEMPT_MISMATCH",
      "BLOG_SOURCE_RUN_ATTEMPT",
    );
    compareIdentity(
      findings,
      builder.repository,
      env.BLOG_BUILDER_REPOSITORY,
      "BUILDER_REPOSITORY_MISMATCH",
      "BLOG_BUILDER_REPOSITORY",
    );
    compareIdentity(
      findings,
      builder.runId,
      env.BLOG_BUILDER_RUN_ID,
      "BUILDER_RUN_ID_MISMATCH",
      "BLOG_BUILDER_RUN_ID",
    );
    compareIdentity(
      findings,
      builder.runAttempt,
      env.BLOG_BUILDER_RUN_ATTEMPT,
      "BUILDER_RUN_ATTEMPT_MISMATCH",
      "BLOG_BUILDER_RUN_ATTEMPT",
    );
    compareIdentity(
      findings,
      artifact.htmlSignature,
      env.BLOG_HTML_SIGNATURE,
      "HTML_SIGNATURE_MISMATCH",
      "BLOG_HTML_SIGNATURE",
    );
  }

  return findings;
}

export function run({
  env = process.env,
  manifestPath = defaultManifestPath,
} = {}) {
  if (!existsSync(manifestPath)) {
    throw new Error(`Build manifest does not exist: ${manifestPath}`);
  }

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const findings = validateDeploymentProvenance(manifest, env);
  if (findings.length > 0) {
    for (const item of findings) {
      console.error(
        `[verify:provenance] ${item.code}${item.field ? ` (${item.field})` : ""}: ${item.message}`,
      );
    }
    throw new Error(
      `Deployment provenance validation failed with ${findings.length} finding(s).`,
    );
  }

  console.log(
    `[verify:provenance] PASS: schema v1, source ${manifest.source.sha.slice(0, 12)}, signature ${HTML_SIGNATURE}`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    run();
  } catch (error) {
    console.error(
      `[verify:provenance] ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  }
}
