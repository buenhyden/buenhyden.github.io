/**
 * 4-axis execution budget and concurrency policy (`scripts/lib/runtime/harness-budget.mjs`).
 *
 * Enforces step, wall-clock, token, and USD cost upper bounds plus parallel
 * subagent concurrency (`max_parallel_agents: 4`) so runaway loops terminate
 * gracefully while preserving the latest Git checkpoint.
 */

export const DEFAULT_HARNESS_BUDGET = Object.freeze({
  max_steps: 30,
  max_wall_time_sec: 1200,
  max_tokens: 160_000,
  max_cost_usd: 2.0,
});

export const DEFAULT_MAX_PARALLEL_AGENTS = 4;

const BUDGET_AXES = Object.freeze([
  ["steps", "max_steps"],
  ["wall_time_sec", "max_wall_time_sec"],
  ["tokens", "max_tokens"],
  ["cost_usd", "max_cost_usd"],
]);

/**
 * @param {Record<string, number>} [usage]
 * @param {Record<string, number>} [limits]
 */
export function evaluateBudget(usage = {}, limits = DEFAULT_HARNESS_BUDGET) {
  const effective = { ...DEFAULT_HARNESS_BUDGET, ...limits };
  const breaches = [];
  for (const [usageKey, limitKey] of BUDGET_AXES) {
    const observed = Number(usage[usageKey] ?? 0);
    const limit = Number(effective[limitKey]);
    if (!Number.isFinite(observed) || observed < 0) {
      throw new Error(`Invalid observed budget value for ${usageKey}.`);
    }
    if (!Number.isFinite(limit) || limit <= 0) {
      throw new Error(`Invalid budget limit for ${limitKey}.`);
    }
    if (observed > limit) {
      breaches.push({ axis: usageKey, observed, limit });
    }
  }
  const exceeded = breaches.length > 0;
  return Object.freeze({
    exceeded,
    breaches: Object.freeze(breaches),
    gracefulAction: exceeded ? "checkpoint-and-stop" : "continue",
  });
}

export function evaluateConcurrency(
  activeAgents,
  maxParallelAgents = DEFAULT_MAX_PARALLEL_AGENTS,
) {
  if (!Number.isInteger(activeAgents) || activeAgents < 0) {
    throw new Error("activeAgents must be a non-negative integer.");
  }
  if (!Number.isInteger(maxParallelAgents) || maxParallelAgents < 1) {
    throw new Error("maxParallelAgents must be a positive integer.");
  }
  const allowed = activeAgents < maxParallelAgents;
  return Object.freeze({
    allowed,
    activeAgents,
    maxParallelAgents,
    remainingSlots: Math.max(0, maxParallelAgents - activeAgents),
  });
}
