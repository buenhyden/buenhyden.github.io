import { afterEach, describe, expect, it } from "vitest";
import {
  toIsoDate,
  toRfc2822,
} from "../../scripts/content/generate-static-seo-and-search.mjs";

const originalTimeZone = process.env.TZ;

afterEach(() => {
  if (originalTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = originalTimeZone;
});

describe("Feed and sitemap dates", () => {
  it.each(["UTC", "Asia/Seoul", "America/New_York"])(
    "reads a date without a time zone as UTC on a computer in %s",
    (timeZone) => {
      process.env.TZ = timeZone;

      for (const date of [
        "2026-10-21",
        "2026-10-21 00:00:00",
        "2026-10-21T00:00:00",
      ]) {
        expect(toRfc2822(date)).toBe("Wed, 21 Oct 2026 00:00:00 GMT");
        expect(toIsoDate(date)).toBe("2026-10-21");
      }
      expect(toRfc2822("2026-10-23T09:00:00+09:00")).toBe(
        "Fri, 23 Oct 2026 00:00:00 GMT",
      );
    },
  );

  it("gives no date instead of the current time when there is none to read", () => {
    for (const date of [undefined, "", "2026-13-45"]) {
      expect(toRfc2822(date)).toBe("");
      expect(toIsoDate(date)).toBe("");
    }
  });
});
