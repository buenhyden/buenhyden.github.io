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

const SAFE_SESSION_ID = /^[A-Za-z0-9._-]{1,128}$/u;

const REDACT_PATTERNS = [
  [/\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{16,}\b/gu, "[REDACTED_GH_TOKEN]"],
  [/\bsk-[A-Za-z0-9_-]{16,}\b/gu, "[REDACTED_API_KEY]"],
  [/\bAKIA[0-9A-Z]{16}\b/gu, "[REDACTED_AWS_KEY]"],
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{12,}\b/giu, "Bearer [REDACTED]"],
  [
    /\b(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+\b/gu,
    "[REDACTED_PRIVATE_IP]",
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
 * @param {Record<string, unknown>} [attributes]
 * @returns {Record<string, unknown>}
 */
function redactAttributes(attributes) {
  if (!attributes || typeof attributes !== "object") return {};
  /** @type {Record<string, unknown>} */
  const clean = {};
  for (const [key, value] of Object.entries(attributes)) {
    if (/(?:token|secret|password|passwd|api_?key|credential)/iu.test(key)) {
      clean[key] = "[REDACTED]";
    } else if (typeof value === "string") {
      clean[key] = redactTraceString(value);
    } else if (typeof value === "number" || typeof value === "boolean") {
      clean[key] = value;
    } else if (Array.isArray(value)) {
      clean[key] = value.map((item) =>
        typeof item === "string" ? redactTraceString(item) : item,
      );
    }
  }
  return clean;
}

export function traceFilePath(repoRoot, sessionId) {
  if (!SAFE_SESSION_ID.test(String(sessionId ?? ""))) {
    throw new Error(`Invalid sessionId for OTel trace: ${String(sessionId)}`);
  }
  return path.join(
    path.resolve(repoRoot),
    ".workspace-sessions",
    sessionId,
    "traces",
    "otel-trace.jsonl",
  );
}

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
  const file = traceFilePath(repoRoot, sessionId);
  fs.mkdirSync(path.dirname(file), { recursive: true });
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
  const file = traceFilePath(repoRoot, sessionId);
  if (!fs.existsSync(file)) return [];
  return fs
    .readFileSync(file, "utf8")
    .split(/\r?\n/u)
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}
