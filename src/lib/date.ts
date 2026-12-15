import { parseContentDateToUtc } from "../../scripts/lib/content/content-date.mjs";

/**
 * Format a UTC instant as a Korean calendar date. Frontmatter dates are UTC
 * (see parseFrontmatterDateToUtc), so we format in UTC to avoid a KST offset
 * turning `00:00` into a spurious `09:00` or shifting the day. Time-of-day is
 * omitted unless `withTime` is requested.
 */
export function formatKoreanDate(
  date: Date,
  options?: { withTime?: boolean },
): string {
  return formatLocalizedDate(date, "ko", options);
}

export function formatLocalizedDate(
  date: Date,
  language: "ko" | "en",
  options?: { withTime?: boolean },
): string {
  return new Intl.DateTimeFormat(language === "ko" ? "ko-KR" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(options?.withTime
      ? { hour: "2-digit", minute: "2-digit", hour12: false }
      : {}),
    timeZone: "UTC",
  }).format(date);
}

export function parseFrontmatterDateToUtc(input: unknown): Date | null {
  const normalizedInput = normalizeDateInput(input);
  if (normalizedInput === null) return null;
  const trimmed = normalizedInput.trim();
  if (!trimmed) return null;
  const authored = parseContentDateToUtc(trimmed);
  if (authored) return authored;
  // An invalid structured date must not roll over through the prose fallback.
  if (/^\d{4}-/u.test(trimmed)) return null;
  // Older runtime callers may pass prose dates. A missing zone still means UTC.
  const hasZone = /(?:GMT|UTC|[zZ]|[+-]\d{2}:?\d{2})$/u.test(trimmed);
  const fallback = new Date(hasZone ? trimmed : `${trimmed} UTC`);
  return Number.isFinite(fallback.getTime()) ? fallback : null;
}

function normalizeDateInput(input: unknown): string | null {
  if (typeof input === "string") return input;
  if (input instanceof Date) {
    return Number.isNaN(input.getTime()) ? null : input.toISOString();
  }
  if (typeof input === "number" && Number.isFinite(input)) {
    const date = new Date(input);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  return null;
}

/**
 * Server-safe date label for list rows, ledgers and related links. It uses the
 * same calendar format as `LocalizedDate`, so one entry never shows three
 * spellings of the same day across home, index and reader surfaces.
 */
export function formatContentDate(
  input: unknown,
  language: "ko" | "en",
): { dateTime: string; label: string } | null {
  const parsed = parseFrontmatterDateToUtc(input);
  if (!parsed) return null;
  return {
    dateTime: parsed.toISOString(),
    label: formatLocalizedDate(parsed, language),
  };
}
