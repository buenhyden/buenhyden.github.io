/**
 * OpenTelemetry-compatible JSONL loop trace emitter (`scripts/lib/runtime/otel-trace.mjs`).
 *
 * Appends redacted per-step execution spans under
 * `.workspace-sessions/<session-id>/traces/otel-trace.jsonl` for token, latency,
 * hook-block, and retry-loop observability without leaking secrets or PII.
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  assertContainedPath,
  assertSafeRuntimeId,
  resolveRuntimeRoot,
} from "./workspace-layout.mjs";

const MAX_REDACT_DEPTH = 6;

const SENSITIVE_KEY =
  /(?:token|secret|password|passwd|api[-_]?key|credential|authorization|cookie|private[-_]?key|access[-_]?key|bearer|jwt)/iu;

const REDACT_PATTERNS = [
  [
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/gu,
    "[REDACTED_PRIVATE_KEY]",
  ],
  [
    /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{16,}(?![A-Za-z0-9_])/gu,
    "[REDACTED_GH_TOKEN]",
  ],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}(?![A-Za-z0-9_])/gu, "[REDACTED_GH_PAT]"],
  [
    /\bxox[abprs]-[A-Za-z0-9-]{10,}(?![A-Za-z0-9-])/gu,
    "[REDACTED_SLACK_TOKEN]",
  ],
  [/\bAIza[0-9A-Za-z_-]{30,}(?![0-9A-Za-z_-])/gu, "[REDACTED_GOOGLE_KEY]"],
  [/\bsk-[A-Za-z0-9_-]{16,}(?![A-Za-z0-9_-])/gu, "[REDACTED_API_KEY]"],
  [/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/gu, "[REDACTED_AWS_KEY]"],
  [
    /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}(?![A-Za-z0-9_-])/gu,
    "[REDACTED_JWT]",
  ],
  [
    /\b(?:Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{12,}(?![A-Za-z0-9._~+/=-])/giu,
    "[REDACTED_AUTH_HEADER]",
  ],
  [
    /\b([a-z][a-z0-9+.-]*:\/\/)([^/\s:@]+):([^/\s@]+)@/giu,
    "$1[REDACTED_USER]:[REDACTED_PASS]@",
  ],
  [
    /\b(?:10\.\d+|127\.\d+|169\.254|192\.168|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b/gu,
    "[REDACTED_PRIVATE_IP]",
  ],
  [
    /\b(?:fc[0-9a-f]{2}|fd[0-9a-f]{2}|fe[89ab][0-9a-f]):[0-9a-f:]+\b/giu,
    "[REDACTED_PRIVATE_IPV6]",
  ],
  [
    /\b[\w.+-]+@(?!example\.|users\.noreply\.)(?:[\w-]+\.)+[A-Za-z]{2,}\b/gu,
    "[REDACTED_EMAIL]",
  ],
];

export function redactTraceString(value) {
  let out = String(value ?? "");
  for (const [pattern, replacement] of REDACT_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  return out;
}

/**
 * Recursively redacts strings, arrays, and plain objects up to a bounded depth.
 *
 * @param {unknown} value
 * @param {number} [depth]
 * @param {WeakSet<object>} [seen]
 * @returns {unknown}
 */
function redactValue(value, depth = 0, seen = new WeakSet()) {
  if (typeof value === "string") return redactTraceString(value);
  if (typeof value === "number" || typeof value === "boolean" || value === null)
    return value;
  if (depth >= MAX_REDACT_DEPTH) return "[TRUNCATED]";
  if (typeof value !== "object") return undefined;
  if (seen.has(value)) return "[CIRCULAR]";
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1, seen));
  }
  /** @type {Record<string, unknown>} */
  const clean = {};
  for (const [key, entry] of Object.entries(value)) {
    if (SENSITIVE_KEY.test(key)) {
      clean[key] = "[REDACTED]";
    } else {
      const redacted = redactValue(entry, depth + 1, seen);
      if (redacted !== undefined) clean[key] = redacted;
    }
  }
  return clean;
}

/**
 * @param {Record<string, unknown>} [attributes]
 * @returns {Record<string, unknown>}
 */
function redactAttributes(attributes) {
  if (
    !attributes ||
    typeof attributes !== "object" ||
    Array.isArray(attributes)
  )
    return {};
  return /** @type {Record<string, unknown>} */ (redactValue(attributes, 0));
}

export function traceFilePath(repoRoot, sessionId) {
  assertSafeRuntimeId("sessionId", sessionId);
  const realRepo = resolveRuntimeRoot(repoRoot);
  const sessionsRoot = path.join(realRepo, ".workspace-sessions");
  const file = path.join(sessionsRoot, sessionId, "traces", "otel-trace.jsonl");
  assertContainedPath(realRepo, file);
  return file;
}

/**
 * @param {{
 *   repoRoot?: string,
 *   sessionId: string,
 *   traceId?: string,
 *   spanId?: string,
 *   provider?: string,
 *   event: string,
 *   toolName?: string | null,
 *   modelTier?: string | null,
 *   durationMs?: number,
 *   tokensIn?: number,
 *   tokensOut?: number,
 *   costUsd?: number,
 *   hookOutcome?: string,
 *   retryCount?: number,
 *   attributes?: Record<string, unknown>,
 *   timestamp?: string,
 * }} options
 */
export function emitOtelSpan({
  repoRoot = process.cwd(),
  sessionId,
  traceId = randomBytes(16).toString("hex"),
  spanId = randomBytes(8).toString("hex"),
  provider = "antigravity",
  event,
  toolName = null,
  modelTier = null,
  durationMs = 0,
  tokensIn = 0,
  tokensOut = 0,
  costUsd = 0,
  hookOutcome = "allow",
  retryCount = 0,
  attributes = {},
  timestamp = new Date().toISOString(),
}) {
  if (typeof event !== "string" || event.trim() === "") {
    throw new Error("OTel span requires a non-empty event name.");
  }
  const realRepo = resolveRuntimeRoot(repoRoot);
  const file = traceFilePath(realRepo, sessionId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  assertContainedPath(realRepo, file);
  const span = {
    schema: "otel-genai-loop/1.0",
    trace_id: traceId,
    span_id: spanId,
    timestamp,
    session_id: sessionId,
    provider,
    event: redactTraceString(event),
    tool_name: toolName ? redactTraceString(toolName) : null,
    model_tier: modelTier,
    duration_ms: Number(durationMs) || 0,
    tokens_in: Number(tokensIn) || 0,
    tokens_out: Number(tokensOut) || 0,
    cost_usd: Number(costUsd) || 0,
    hook_outcome: hookOutcome,
    retry_count: Number(retryCount) || 0,
    attributes: redactAttributes(attributes),
  };
  fs.appendFileSync(file, `${JSON.stringify(span)}\n`, "utf8");
  return { file, span };
}

export function readOtelSpans(repoRoot, sessionId) {
  const realRepo = resolveRuntimeRoot(repoRoot);
  const file = traceFilePath(realRepo, sessionId);
  if (!fs.existsSync(file)) return [];
  assertContainedPath(realRepo, file);
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/u)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}
