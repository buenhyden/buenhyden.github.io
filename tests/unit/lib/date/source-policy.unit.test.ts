import { describe, expect, it } from "vitest";
import {
  normalizeSourceDate,
  parseContentSource,
} from "../../../../src/lib/content/content-date-policy";

describe("authored source date boundary", () => {
  it.each([
    "2024-02-29",
    "2026-01-01T00:30:00+09:00",
    "2026-01-01 23:30:00.123",
  ])("preserves valid unquoted YAML date %s", (value) => {
    const { data } = parseContentSource(
      `---\ndate: ${value}\n---\nBody`,
      "fixture.md",
    );
    expect(typeof data.date).toBe("string");
    expect(normalizeSourceDate(data, "entries/fixture/index.md")).toBeTruthy();
  });
  it.each(["2026-02-29", "2026-04-31T00:00:00Z", "0", "null", "false"])(
    "rejects invalid authored YAML date %s",
    (value) => {
      const { data } = parseContentSource(
        `---\ndate: ${value}\n---\nBody`,
        "fixture.md",
      );
      expect(() =>
        normalizeSourceDate(data, "entries/fixture/index.md"),
      ).toThrow(/date/i);
    },
  );
  it("keeps runtime values outside source metadata and preserves optional absence", () => {
    for (const date of [0, new Date("2026-01-01"), undefined])
      expect(() =>
        normalizeSourceDate({ date }, "entries/fixture/index.md"),
      ).toThrow(/date/i);
    expect(normalizeSourceDate({}, "entries/fixture/index.md")).toBeUndefined();
  });
  it("preserves body bytes and rejects malformed frontmatter explicitly", () => {
    const body = "## Heading\r\n\r\nLiteral <b>body</b>.\r\n";
    expect(
      parseContentSource(`---\r\ndraft: true\r\n---\r\n${body}`, "fixture.md")
        .content,
    ).toBe(body);
    expect(() =>
      parseContentSource("---\ndate: 0\ndate: 1\n---\nBody", "fixture.md"),
    ).toThrow(/DCP_DUPLICATE_KEY/);
  });
});
