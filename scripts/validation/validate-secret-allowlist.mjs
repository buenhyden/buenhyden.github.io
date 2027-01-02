#!/usr/bin/env node
/**
 * Fail-Closed Secret Scan Allowlist Validator
 * (`scripts/validation/validate-secret-allowlist.mjs`).
 *
 * Enforces `.agents/config/secret-scan-allowlist.json` (`schema_version: "1.0.0"`,
 * `entries: []` by default) and exits with code `2` on any missing file, invalid
 * JSON, unknown key, absolute/wildcard/traversal path, missing rationale/owner,
 * invalid calendar date, or expired entry.
 */
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dirname, "..", "..");
const ALLOWLIST_REL = ".agents/config/secret-scan-allowlist.json";
const ALLOWED_ROOT_KEYS = new Set(["schema_version", "entries"]);
const REQUIRED_ENTRY_KEYS = [
  "rule_id",
  "path",
  "reason",
  "owner",
  "expires_at",
];
const ALLOWED_ENTRY_KEYS = new Set([...REQUIRED_ENTRY_KEYS, "fingerprint"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;
const FORBIDDEN_PATH_CHARS = /[*?[\]{}\\]/u;
const DRIVE_PREFIX = /^[A-Za-z]:/u;

function isValidExactRelativePath(candidate) {
  const trimmed = candidate.trim();
  if (!trimmed || trimmed === "." || trimmed === "..") return false;
  if (trimmed.startsWith("/") || DRIVE_PREFIX.test(trimmed)) return false;
  if (FORBIDDEN_PATH_CHARS.test(trimmed)) return false;
  const segments = trimmed.split("/");
  if (segments.some((seg) => seg === "" || seg === "." || seg === "..")) {
    return false;
  }
  return true;
}

function parseStrictIsoDateEndMs(dateString) {
  if (!ISO_DATE.test(dateString)) return Number.NaN;
  const ms = Date.parse(`${dateString}T23:59:59Z`);
  if (!Number.isFinite(ms)) return Number.NaN;
  const roundTrip = new Date(ms).toISOString().slice(0, 10);
  return roundTrip === dateString ? ms : Number.NaN;
}

export function validateSecretAllowlist({
  repoRoot = REPO_ROOT,
  nowMs = Date.now(),
} = {}) {
  const filePath = path.join(repoRoot, ALLOWLIST_REL);
  const findings = [];
  if (!fs.existsSync(filePath)) {
    return {
      ok: false,
      exitCode: 2,
      findings: [`${ALLOWLIST_REL} is missing (fail-closed).`],
    };
  }
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    return {
      ok: false,
      exitCode: 2,
      findings: [`${ALLOWLIST_REL} is invalid JSON: ${error.message}`],
    };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {
      ok: false,
      exitCode: 2,
      findings: [`${ALLOWLIST_REL} root must be a JSON object.`],
    };
  }
  for (const key of Object.keys(parsed)) {
    if (!ALLOWED_ROOT_KEYS.has(key)) {
      findings.push(`Unknown root key "${key}" in ${ALLOWLIST_REL}.`);
    }
  }
  if (parsed.schema_version !== "1.0.0") {
    findings.push(
      `schema_version must be "1.0.0" (got ${String(parsed.schema_version)}).`,
    );
  }
  if (!Array.isArray(parsed.entries)) {
    findings.push("entries must be an array.");
  } else {
    parsed.entries.forEach((entry, index) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        findings.push(`entries[${index}] must be an object.`);
        return;
      }
      for (const key of Object.keys(entry)) {
        if (!ALLOWED_ENTRY_KEYS.has(key)) {
          findings.push(`entries[${index}] contains unknown key "${key}".`);
        }
      }
      for (const key of REQUIRED_ENTRY_KEYS) {
        if (typeof entry[key] !== "string" || entry[key].trim() === "") {
          findings.push(`entries[${index}].${key} must be a non-empty string.`);
        }
      }
      if (
        entry.fingerprint !== undefined &&
        (typeof entry.fingerprint !== "string" ||
          entry.fingerprint.trim() === "")
      ) {
        findings.push(
          `entries[${index}].fingerprint must be a non-empty string when provided.`,
        );
      }
      if (
        typeof entry.path === "string" &&
        !isValidExactRelativePath(entry.path)
      ) {
        findings.push(
          `entries[${index}].path must be an exact POSIX repo-relative file path without wildcards, absolute roots, or traversal.`,
        );
      }
      if (typeof entry.expires_at === "string") {
        const expiresMs = parseStrictIsoDateEndMs(entry.expires_at);
        if (!Number.isFinite(expiresMs)) {
          findings.push(
            `entries[${index}].expires_at must be a valid calendar date in YYYY-MM-DD format.`,
          );
        } else if (expiresMs < nowMs) {
          findings.push(
            `entries[${index}] expired on ${entry.expires_at}; remove or renew with review.`,
          );
        }
      }
    });
  }

  return {
    ok: findings.length === 0,
    exitCode: findings.length === 0 ? 0 : 2,
    entriesCount: Array.isArray(parsed.entries) ? parsed.entries.length : 0,
    findings,
  };
}

if (import.meta.main) {
  const result = validateSecretAllowlist();
  for (const item of result.findings) {
    console.error(`SECRET_ALLOWLIST\t${item}`);
  }
  console.log(
    `Secret allowlist: entries=${result.entriesCount ?? 0} findings=${result.findings.length}`,
  );
  process.exitCode = result.exitCode;
}
