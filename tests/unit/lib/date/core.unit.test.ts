import {
  formatContentDate,
  formatKoreanDate,
  formatLocalizedDate,
  parseFrontmatterDateToUtc,
} from "@/lib/date";
import { describe, expect, it } from "vitest";

describe("formatKoreanDate", () => {
  it("renders date-only by default, dropping the time-of-day", () => {
    const d = new Date(Date.UTC(2026, 4, 16, 0, 0, 0));
    expect(formatKoreanDate(d)).toBe("2026년 5월 16일");
  });

  it("formats in UTC so a midnight frontmatter date does not shift", () => {
    // 00:00Z must not become the previous/next day nor gain a 09:00 KST time.
    const d = parseFrontmatterDateToUtc("2026-05-16 00:00:00")!;
    expect(formatKoreanDate(d)).toBe("2026년 5월 16일");
  });

  it("includes hour and minute only when withTime is requested", () => {
    const d = new Date(Date.UTC(2026, 4, 16, 13, 5, 0));
    const out = formatKoreanDate(d, { withTime: true });
    expect(out).toContain("2026년 5월 16일");
    expect(out).toContain("13:05");
  });
});

describe("formatLocalizedDate", () => {
  it("formats English dates without Korean calendar suffixes", () => {
    const date = new Date(Date.UTC(2026, 4, 16, 0, 0, 0));

    expect(formatLocalizedDate(date, "en")).toBe("May 16, 2026");
    expect(formatLocalizedDate(date, "en")).not.toMatch(/[년월일]/u);
  });

  it("keeps the Korean compatibility format", () => {
    const date = new Date(Date.UTC(2026, 4, 16, 0, 0, 0));

    expect(formatLocalizedDate(date, "ko")).toBe("2026년 5월 16일");
  });
});

describe("formatContentDate", () => {
  it("labels list and ledger dates with the reader's calendar format", () => {
    expect(formatContentDate("2026-10-21", "ko")).toEqual({
      dateTime: "2026-10-21T00:00:00.000Z",
      label: "2026년 10월 21일",
    });
    expect(formatContentDate("2026-10-21", "en")?.label).toBe(
      "October 21, 2026",
    );
  });

  it("returns null for missing or invalid dates instead of a raw string", () => {
    expect(formatContentDate(undefined, "ko")).toBeNull();
    expect(formatContentDate("2026-13-40", "ko")).toBeNull();
  });
});
