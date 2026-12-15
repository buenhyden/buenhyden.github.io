import { isIsoCalendarDate } from "../workspace/dates.mjs";

/** Authored dates have an explicit calendar and use UTC when no zone is written. */
export function parseContentDateToUtc(input) {
  if (typeof input !== "string") return null;
  const value = input.trim();
  const match = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?([zZ]|[+-]\d{2}:?\d{2})?)?$/u.exec(value);
  if (!match || !isIsoCalendarDate(match[1])) return null;
  const hour = Number(match[2] ?? 0);
  const minute = Number(match[3] ?? 0);
  const second = Number(match[4] ?? 0);
  if (hour > 23 || minute > 59 || second > 59) return null;
  const zone = match[6] ?? "Z";
  if (zone !== "Z" && zone !== "z") {
    const parts = /^([+-])(\d{2}):?(\d{2})$/u.exec(zone);
    if (Number(parts[2]) > 23 || Number(parts[3]) > 59) return null;
  }
  const milliseconds = (match[5] ?? "").padEnd(3, "0").slice(0, 3);
  const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:${String(second).padStart(2, "0")}.${milliseconds}`;
  const parsed = new Date(`${match[1]}T${time}${zone}`);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

/** Runtime Date/numeric compatibility is separate from the authored string grammar. */
export function normalizeContentDate(input, { required = false } = {}) {
  if (input === undefined) {
    if (required) throw new TypeError("Content date is required");
    return undefined;
  }
  const date = input instanceof Date || (typeof input === "number" && Number.isFinite(input))
    ? new Date(input instanceof Date ? input.getTime() : input)
    : parseContentDateToUtc(input);
  if (!date || !Number.isFinite(date.getTime())) {
    throw new TypeError("Content date must be a valid calendar date or UTC timestamp");
  }
  return date.toISOString();
}
