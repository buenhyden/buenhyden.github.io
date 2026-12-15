"use client";

import { formatLocalizedDate, parseFrontmatterDateToUtc } from "@/lib/date";
import { useEffect, useMemo, useState } from "react";

export function LocalizedDate({
  value,
  dateOnly = true,
  language = "ko",
}: {
  value: unknown;
  /** Articles and lists show the calendar date only; opt in for time-of-day. */
  dateOnly?: boolean;
  language?: "ko" | "en";
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const parsed = useMemo(() => parseFrontmatterDateToUtc(value), [value]);

  if (!parsed) {
    const rawText = typeof value === "string" && value.trim() ? value : null;
    const text =
      rawText !== null
        ? rawText
        : language === "ko"
          ? "날짜 정보 없음"
          : "Date unavailable";
    return <time dateTime={rawText ?? ""}>{text}</time>;
  }

  const defaultFormatted = parsed.toISOString().split("T")[0];

  return (
    <time dateTime={parsed.toISOString()} suppressHydrationWarning>
      {mounted
        ? formatLocalizedDate(parsed, language, { withTime: !dateOnly })
        : defaultFormatted}
    </time>
  );
}
