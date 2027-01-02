/**
 * 2-Strike Failure-Fingerprint Escalation (`scripts/lib/runtime/loop-escalation.mjs`).
 *
 * Normalizes dynamic paths, line numbers, and timestamps from failure output,
 * hashes the normalized signature, and escalates to the next reasoning tier
 * after `threshold` (default 2) consecutive identical failures.
 */
import { createHash } from "node:crypto";

export const ROUTING_TIER_LADDER = Object.freeze([
  "tier_c_fast_explorer",
  "tier_b_native_implementer",
  "tier_a_architect_evaluator",
  "tier_s_frontier_escalation",
]);

export function normalizeFailureOutput(rawOutput) {
  return String(rawOutput ?? "")
    .replace(/\r\n/gu, "\n")
    .replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/gu, "<TS>")
    .replace(/(?:[A-Za-z]:[\\/]|\/)[^\s:)"']+/gu, "<PATH>")
    .replace(/:\d+:\d+\b/gu, ":<LINE>:<COL>")
    .replace(/\b\d+ms\b/gu, "<MS>")
    .replace(/\s+/gu, " ")
    .trim()
    .toLowerCase();
}

export function failureFingerprint(rawOutput) {
  return createHash("sha256")
    .update(normalizeFailureOutput(rawOutput))
    .digest("hex")
    .slice(0, 16);
}

export function nextRoutingTier(currentTier) {
  const index = ROUTING_TIER_LADDER.indexOf(currentTier);
  if (index < 0) {
    throw new Error(`Unknown routing tier: ${String(currentTier)}`);
  }
  return index + 1 < ROUTING_TIER_LADDER.length
    ? ROUTING_TIER_LADDER[index + 1]
    : "human_escalation";
}

/**
 * @param {{
 *   currentTier?: string,
 *   previousFingerprints?: string[],
 *   errorOutput: string,
 *   threshold?: number,
 * }} options
 */
export function evaluateLoopEscalation({
  currentTier = "tier_b_native_implementer",
  previousFingerprints = [],
  errorOutput,
  threshold = 2,
}) {
  if (!ROUTING_TIER_LADDER.includes(currentTier)) {
    throw new Error(`Unknown routing tier: ${String(currentTier)}`);
  }
  if (!Number.isInteger(threshold) || threshold < 1) {
    throw new Error("Escalation threshold must be a positive integer.");
  }
  const fingerprint = failureFingerprint(errorOutput);
  let trailingMatches = 0;
  for (let i = previousFingerprints.length - 1; i >= 0; i -= 1) {
    if (previousFingerprints[i] === fingerprint) trailingMatches += 1;
    else break;
  }
  const consecutiveCount = trailingMatches + 1;
  const escalate = consecutiveCount >= threshold;
  return Object.freeze({
    fingerprint,
    consecutiveCount,
    threshold,
    escalate,
    currentTier,
    nextTier: escalate ? nextRoutingTier(currentTier) : currentTier,
  });
}
