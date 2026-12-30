// Prior completion-time forecasts and their observations (W10-FORECAST, D09).
//
// A Plan owns the forecast: P30, P50 and P80 of one work unit's completion time,
// fixed before the work starts. The unit's Task owns what happened: when the
// work started and finished, any known active or waiting time, and how it
// ended. A forecast is a reference value for planning; it is not an approval,
// a deadline or a timeout, and nothing here acts on one.
import { parseContractTable } from "./contract-table.mjs";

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
