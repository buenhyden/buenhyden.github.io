import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "../../../../scripts/lib/workspace/repository-layout.mjs";
import { execFileSync } from "node:child_process";
import {
  parseContentDateToUtc,
  normalizeContentDate,
} from "../../../../scripts/lib/content/content-date.mjs";
import { describe, expect, it } from "vitest";
import { parseFrontmatterDateToUtc } from "../../../../src/lib/date";

describe("Date parser", () => {
  it("supports string/date/number inputs safely", () => {
    const fromString = parseFrontmatterDateToUtc("2026-02-28 08:05:00");
    const fromDate = parseFrontmatterDateToUtc(
      new Date("2026-02-28T08:05:00Z"),
    );
    const fromNumber = parseFrontmatterDateToUtc(Date.now());

    expect(fromString).not.toBeNull();
    expect(fromDate).not.toBeNull();
    expect(fromNumber).not.toBeNull();
  });

  it("returns null for invalid input", () => {
    expect(parseFrontmatterDateToUtc(null)).toBeNull();
    expect(parseFrontmatterDateToUtc(undefined)).toBeNull();
    expect(parseFrontmatterDateToUtc("")).toBeNull();
    expect(parseFrontmatterDateToUtc({ bad: true })).toBeNull();
    expect(parseFrontmatterDateToUtc(new Date(Number.NaN))).toBeNull();
    expect(parseFrontmatterDateToUtc("not-a-date")).toBeNull();
  });

  it("uses UTC defaults for date-only values and fallback parsing for prose dates", () => {
    expect(parseFrontmatterDateToUtc("2026-02-28")?.toISOString()).toBe(
      "2026-02-28T00:00:00.000Z",
    );
    expect(parseFrontmatterDateToUtc("March 1, 2026")).toBeInstanceOf(Date);
  });

  it("parses timezone-aware date strings and rejects invalid ones", () => {
    expect(parseFrontmatterDateToUtc("2026-02-28T08:05:00Z")).not.toBeNull();
    expect(
      parseFrontmatterDateToUtc("2026-02-28T08:05:00+09:00"),
    ).not.toBeNull();
    expect(parseFrontmatterDateToUtc("bogus Z")).toBeNull();
  });

  it("rejects out-of-range numeric timestamps", () => {
    expect(parseFrontmatterDateToUtc(1e16)).toBeNull();
  });

  it("rejects impossible calendar dates and out-of-range clock fields", () => {
    for (const value of [
      "2026-02-29",
      "2026-02-29T08:00:00Z",
      "2026-04-31T08:00:00+09:00",
      "2026-01-01T08:00:00+24:00",
      "2026-01-01T08:00:00+09:60",
      "2026-04-31",
      "2026-13-01",
      "2026-05-16 24:00:00",
      "2026-05-16 23:60:00",
      "2026-05-16 23:59:60",
    ]) {
      expect(parseFrontmatterDateToUtc(value), value).toBeNull();
    }
  });
});

describe("UTC content instants", () => {
  it("keeps fractional naive timestamps in UTC", () => {
    expect(
      parseFrontmatterDateToUtc("2026-01-01 23:30:00.123")?.toISOString(),
    ).toBe("2026-01-01T23:30:00.123Z");
  });

  it("preserves offset instants across day boundaries", () => {
    expect(
      parseFrontmatterDateToUtc("2026-01-01T00:30:00+09:00")?.toISOString(),
    ).toBe("2025-12-31T15:30:00.000Z");
  });
});

describe("authored date grammar", () => {
  it.each([
    "March 1, 2026",
    "2026/01/01",
    "2026-01",
    null,
    0,
    new Date("2026-01-01"),
  ])("keeps runtime-compatible input %j outside authored strings", (input) => {
    expect(parseContentDateToUtc(input)).toBeNull();
  });

  it("validates leap days and four-digit years without the 1900 offset", () => {
    expect(parseContentDateToUtc("2024-02-29")?.toISOString()).toBe(
      "2024-02-29T00:00:00.000Z",
    );
    expect(parseContentDateToUtc("0099-01-01")?.toISOString()).toBe(
      "0099-01-01T00:00:00.000Z",
    );
  });

  it("distinguishes required and optional absent values", () => {
    expect(normalizeContentDate(undefined)).toBeUndefined();
    expect(() => normalizeContentDate(undefined, { required: true })).toThrow(
      /required/,
    );
    for (const input of [null, "", false, NaN, new Date(NaN)])
      expect(() => normalizeContentDate(input)).toThrow(/date/);
  });

  it("uses the same UTC instants on hosts in different time zones", () => {
    const url = pathToFileURL(`${REPO_ROOT}/src/lib/date.ts`).href;
    const script = `import {parseFrontmatterDateToUtc as parse} from ${JSON.stringify(url)}; console.log(JSON.stringify(["2026-01-01 23:30:00.123", "March 1, 2026", "2026-01-01T00:30:00+09:00"].map(value => parse(value)?.toISOString())));`;
    const expected = JSON.stringify([
      "2026-01-01T23:30:00.123Z",
      "2026-03-01T00:00:00.000Z",
      "2025-12-31T15:30:00.000Z",
    ]);
    for (const TZ of ["UTC", "Asia/Seoul", "America/Los_Angeles"]) {
      const actual = execFileSync(
        process.execPath,
        ["--input-type=module", "-e", script],
        { env: { ...process.env, TZ }, encoding: "utf8", windowsHide: true },
      );
      expect(actual.trim(), TZ).toBe(expected);
    }
  });
});
