// Prior completion-time forecasts and their observations (W10-FORECAST, D09).
//
// A Plan owns the forecast: P30, P50 and P80 of one work unit's completion time,
// fixed before the work starts. The unit's Task owns what happened: when the
// work started and finished, any known active or waiting time, and how it
// ended. A forecast is a reference value for planning; it is not an approval,
// a deadline or a timeout, and nothing here acts on one.
//
// The report is descriptive. Per task type, time basis and unit it gives the
// completed sample count, the share of actuals at or below each quantile and
// the pinball loss L_p(y, q) = (p - 1[y < q]) * (y - q), without the factor 2.
// Cancelled, failed and incomplete runs are counted apart and never enter the
// statistics as zero or as a guess. Forecasts of different work are never
// summed: the P80 of a parallel plan is not the sum of its units' P80s.
import { parseContractTable } from "./contract-table.mjs";
import path from "node:path";

export const QUANTILES = Object.freeze({ P30: 0.3, P50: 0.5, P80: 0.8 });
const TIME_BASES = new Set(["active", "elapsed"]);
const UNITS = { seconds: 1, minutes: 60, hours: 3600 };
const LABELS = new Set(["uncalibrated", "empirically-evaluated"]);
const OUTCOMES = new Set(["completed", "cancelled", "failed", "incomplete"]);
const INSTANT =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/u;

const isNone = (cell) => cell === "none";
const amount = (cell) =>
  /^(?:0|[1-9][0-9]*)(?:\.[0-9]+)?$/u.test(cell ?? "") &&
  Number.isFinite(Number(cell))
    ? Number(cell)
    : null;
const instant = (cell) =>
  INSTANT.test(cell ?? "") && Number.isFinite(Date.parse(cell))
    ? Date.parse(cell)
    : null;
const cellsOf = (binding, row) =>
  Object.fromEntries(
    binding.columns.map((column, index) => [column, row[index]]),
  );

function rows(text, binding) {
  if (!binding) return { rows: [], errors: [] };
  const parsed = parseContractTable(text ?? "", binding, { optional: true });
  return {
    rows: parsed.rows.map((row) => cellsOf(binding, row)),
    errors: parsed.errors,
  };
}

/** Findings for a package's forecast rows (its Plan) and timing rows (its Tasks). */
export function forecastFindings({ plan, tasks, contract, unitIds, unitRule }) {
  const findings = [];
  const add = (document, reason) =>
    findings.push({ path: document.path, reason });
  const forecasts = new Map();
  if (plan && contract.forecast) {
    const parsed = rows(plan.text, contract.forecast);
    for (const error of parsed.errors) add(plan, error);
    for (const row of parsed.rows) {
      const id = row.Forecast;
      if (!unitRule(id) || forecasts.has(id))
        add(plan, `Invalid or duplicate forecast ${id}`);
      if (!unitIds.has(row["Work Unit"]))
        add(plan, `Forecast ${id} names unknown unit ${row["Work Unit"]}`);
      if (!TIME_BASES.has(row["Time Basis"]))
        add(plan, `Forecast ${id} Time Basis must be active or elapsed`);
      if (!Object.hasOwn(UNITS, row.Unit))
        add(plan, `Forecast ${id} Unit must be seconds, minutes or hours`);
      const values = Object.keys(QUANTILES).map((name) => amount(row[name]));
      if (values.some((value) => value === null))
        add(plan, `Forecast ${id} quantiles must be non-negative numbers`);
      else if (!(values[0] <= values[1] && values[1] <= values[2]))
        add(plan, `Forecast ${id} needs P30 <= P50 <= P80`);
      if (!/^(?:0|[1-9][0-9]*)$/u.test(row.Samples ?? ""))
        add(plan, `Forecast ${id} Samples must be a whole number`);
      if (!LABELS.has(row.Label))
        add(
          plan,
          `Forecast ${id} Label must be uncalibrated or empirically-evaluated`,
        );
      // A number with no observed reference class is a guess, not a calibrated one.
      if (row.Label === "empirically-evaluated" && Number(row.Samples) === 0)
        add(
          plan,
          `Forecast ${id} cannot be empirically-evaluated without samples`,
        );
      if (instant(row["Forecasted At"]) === null)
        add(
          plan,
          `Forecast ${id} Forecasted At must be a timestamp with a time zone`,
        );
      for (const column of [
        "Task Type",
        "Start",
        "End",
        "Reference Class",
        "Input",
      ])
        if (!row[column]) add(plan, `Forecast ${id} requires ${column}`);
      if (!isNone(row.Revises)) {
        const earlier = forecasts.get(row.Revises);
        if (!earlier || earlier["Work Unit"] !== row["Work Unit"])
          add(
            plan,
            `Forecast ${id} revises ${row.Revises}, not an earlier forecast of its unit`,
          );
      }
      forecasts.set(id, row);
    }
  }
  for (const task of tasks) {
    const parsed = rows(task.text, contract.timing);
    for (const error of parsed.errors) add(task, error);
    for (const row of parsed.rows) {
      const id = row.Forecast;
      const forecast = forecasts.get(id);
      if (!forecast) {
        add(task, `Timing names unknown forecast ${id}`);
        continue;
      }
      const started = instant(row.Started);
      const finished = isNone(row.Finished) ? null : instant(row.Finished);
      if (started === null)
        add(task, `Timing ${id} Started must be a timestamp with a time zone`);
      // A forecast written after the work began is not a prior forecast.
      else if (instant(forecast["Forecasted At"]) >= started)
        add(task, `Timing ${id} started before its forecast was recorded`);
      if (!OUTCOMES.has(row.Outcome))
        add(
          task,
          `Timing ${id} Outcome must be completed, cancelled, failed or incomplete`,
        );
      if (row.Outcome === "completed" && finished === null)
        add(task, `Timing ${id} completed needs its Finished time`);
      if (!isNone(row.Finished) && finished === null)
        add(task, `Timing ${id} Finished must be a timestamp or none`);
      if (started !== null && finished !== null && finished < started)
        add(task, `Timing ${id} finished before it started`);
      for (const column of ["Active", "Runner Wait", "Operator Wait"])
        if (!isNone(row[column]) && amount(row[column]) === null)
          add(
            task,
            `Timing ${id} ${column} must be a number of the forecast's unit or none`,
          );
    }
  }
  return findings;
}

/** Forecasts joined with their timing rows, one sample per timing row. */
export function forecastSamples(packages, contractFor) {
  const samples = [];
  for (const pkg of packages) {
    const contract = contractFor(pkg);
    const plan = pkg.members.find(
      (member) => member.path === `${pkg.path}/plan.md`,
    );
    if (!plan || !contract.forecast || !contract.timing) continue;
    const forecasts = new Map(
      rows(plan.text, contract.forecast).rows.map((row) => [row.Forecast, row]),
    );
    for (const task of pkg.members.filter((member) => member !== plan))
      for (const timing of rows(task.text, contract.timing).rows) {
        const forecast = forecasts.get(timing.Forecast);
        if (!forecast) continue;
        const scale = Object.hasOwn(UNITS, forecast.Unit)
          ? UNITS[forecast.Unit]
          : null;
        const started = instant(timing.Started);
        const finished = isNone(timing.Finished)
          ? null
          : instant(timing.Finished);
        const prior = instant(forecast["Forecasted At"]);
        const quantiles = Object.fromEntries(
          Object.keys(QUANTILES).map((name) => [name, amount(forecast[name])]),
        );
        const exclusion =
          prior === null || started === null || prior >= started
            ? "not-prior"
            : !scale || !TIME_BASES.has(forecast["Time Basis"])
              ? "invalid-basis"
              : Object.values(quantiles).some((value) => value === null) ||
                  !(
                    quantiles.P30 <= quantiles.P50 &&
                    quantiles.P50 <= quantiles.P80
                  )
                ? "invalid-quantiles"
                : timing.Outcome === "completed" &&
                    (finished === null || finished < started)
                  ? "invalid-finish"
                  : null;
        // Elapsed time comes from the recorded instants; active time only from its cell.
        const actual =
          exclusion || timing.Outcome !== "completed"
            ? null
            : forecast["Time Basis"] === "elapsed"
              ? started !== null && finished !== null
                ? (finished - started) / 1000 / scale
                : null
              : amount(timing.Active);
        samples.push({
          forecast: forecast.Forecast,
          task: task.path,
          task_id: task.artifact_id ?? null,
          task_type: forecast["Task Type"],
          reference_class: forecast["Reference Class"],
          time_basis: forecast["Time Basis"],
          unit: forecast.Unit,
          label: forecast.Label,
          quantiles,
          outcome: timing.Outcome,
          actual,
          exclusion_reason:
            exclusion ??
            (timing.Outcome === "completed" && actual === null
              ? "unmeasured"
              : null),
        });
      }
  }
  return samples;
}

/** Descriptive statistics per task type, time basis and unit; never a calibration verdict. */
export function scoreForecasts(samples) {
  const groups = new Map();
  for (const sample of samples) {
    const referenceClass = sample.reference_class ?? "none";
    const key = JSON.stringify([
      sample.task_type,
      referenceClass,
      sample.time_basis,
      sample.unit,
    ]);
    if (!groups.has(key))
      groups.set(key, {
        task_type: sample.task_type,
        reference_class: referenceClass,
        time_basis: sample.time_basis,
        unit: sample.unit,
        completed: [],
        not_completed: {},
      });
    const group = groups.get(key);
    if (sample.outcome === "completed" && sample.actual !== null)
      group.completed.push(sample);
    else
      group.not_completed[sample.outcome] =
        (group.not_completed[sample.outcome] ?? 0) + 1;
  }
  const mean = (values) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  return {
    assessment: "DESCRIPTIVE_ONLY",
    pinball_multiplier: 1,
    groups: [...groups.values()].map(({ completed, ...group }) => ({
      ...group,
      n: completed.length,
      coverage: completed.length
        ? Object.fromEntries(
            Object.keys(QUANTILES).map((name) => [
              name,
              mean(
                completed.map((s) => (s.actual <= s.quantiles[name] ? 1 : 0)),
              ),
            ]),
          )
        : null,
      pinball: completed.length
        ? Object.fromEntries(
            Object.entries(QUANTILES).map(([name, p]) => [
              name,
              mean(
                completed.map((s) => {
                  const q = s.quantiles[name];
                  return (p - (s.actual < q ? 1 : 0)) * (s.actual - q);
                }),
              ),
            ]),
          )
        : null,
    })),
    limits: [
      "Completed samples only; cancelled, failed and incomplete runs are counted apart and may bias the statistics.",
      "A small N matching the nominal quantile is not calibration.",
      "P30 to P80 is not an 80% interval, and unit forecasts are never summed into a plan forecast.",
      "Groups never mix task types, reference classes, time bases or units.",
      "P30/P50/P80 estimate cumulative completion probabilities 30%/50%/80%; component observations never supply work-unit actuals.",
    ],
  };
}

/** Correlation only: component elapsed time is not a work unit's completion time. */
export function forecastObservationLinks(packages, contractFor, observations) {
  const links = [];
  const byId = new Map();
  for (const event of observations) {
    if (
      !event ||
      typeof event.observation_id !== "string" ||
      !/^[A-Za-z0-9._:-]{1,128}$/u.test(event.observation_id)
    )
      continue;
    const previous = byId.get(event.observation_id);
    // Conflicting deliveries cannot select a preferred result by input order.
    byId.set(
      event.observation_id,
      previous === undefined
        ? event
        : JSON.stringify(previous) === JSON.stringify(event)
          ? previous
          : null,
    );
  }
  for (const pkg of packages) {
    const contract = contractFor(pkg);
    const plan = pkg.members.find(
      (member) => member.path === `${pkg.path}/plan.md`,
    );
    if (!plan || !contract.forecast) continue;
    for (const forecast of rows(plan.text, contract.forecast).rows) {
      const assignments = rows(plan.text, contract.plan).rows.filter(
        (row) => row["Work Unit"] === forecast["Work Unit"],
      );
      if (assignments.length !== 1) continue;
      const owner = assignments[0].Owner ?? assignments[0].Task ?? "";
      const targets = [
        ...owner.matchAll(
          /\[[^\]]*\]\(([^)\s]+)(?:\s+[^)]*)?\)|\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/gu,
        ),
      ].map((match) => {
        const target = (match[1] ?? match[2]).split("#")[0];
        return target.startsWith("docs/")
          ? path.posix.normalize(target)
          : path.posix.join(path.posix.dirname(plan.path), target);
      });
      const owners = new Set(
        pkg.members
          .filter(
            (member) =>
              /\/01\.tasks\/tsk-\d{4}-[^/]+\.md$/u.test(member.path) &&
              /^SPEC-\d{4}-TSK-\d{4}$/u.test(member.artifact_id ?? "") &&
              targets.includes(member.path),
          )
          .map((member) => member.artifact_id),
      );
      const prior = instant(forecast["Forecasted At"]);
      for (const event of byId.values()) {
        if (
          !event ||
          event.forecast !== forecast.Forecast ||
          !owners.has(event.task)
        )
          continue;
        const started = instant(event.occurred_at),
          finished = instant(event.observed_at);
        if (
          prior === null ||
          started === null ||
          finished === null ||
          prior >= started ||
          finished < started ||
          event.duration_ms !== finished - started ||
          !["gate", "review", "worker-run"].includes(event.kind) ||
          !["pass", "fail", "cancelled", "skipped", "incomplete"].includes(
            event.outcome,
          )
        )
          continue;
        links.push({
          forecast: forecast.Forecast,
          task_id: event.task,
          observation_id: event.observation_id,
          kind: event.kind,
          session:
            /^(?:codex|claude|antigravity):[A-Za-z0-9._:-]{1,128}$/u.test(
              event.session ?? "",
            )
              ? event.session
              : null,
          outcome: event.outcome,
          duration_ms: event.duration_ms,
          occurred_at: event.occurred_at,
          observed_at: event.observed_at,
          time_basis: "elapsed",
          scope: "component",
        });
      }
    }
  }
  return links.sort((a, b) => a.observation_id.localeCompare(b.observation_id));
}

/** A committed forecast row stays as written; a changed scope adds a new row. */
export function changedForecastRowFindings(beforeText, afterText, binding) {
  if (!binding || !beforeText) return [];
  const before = rows(beforeText, binding).rows;
  const after = new Map(
    rows(afterText, binding).rows.map((row) => [row.Forecast, row]),
  );
  const findings = [];
  for (const row of before) {
    const current = after.get(row.Forecast);
    if (!current)
      findings.push(
        `Forecast ${row.Forecast} was removed; a forecast stays as recorded`,
      );
    else if (JSON.stringify(current) !== JSON.stringify(row))
      findings.push(
        `Forecast ${row.Forecast} changed after it was committed; add a new forecast that revises it`,
      );
  }
  return findings;
}
