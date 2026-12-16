import { LocalizedDate } from "@/components/system/primitives/LocalizedDate";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

describe("LocalizedDate primitive", () => {
  it("keeps invalid source values visible in semantic time markup", () => {
    render(<LocalizedDate value="date unavailable" />);

    expect(screen.getByText("date unavailable")).toHaveAttribute(
      "dateTime",
      "date unavailable",
    );
    expect(screen.getByText("date unavailable").tagName).toBe("TIME");
  });

  it("renders a mounted English calendar date when language is English", async () => {
    render(<LocalizedDate value="2026-05-16" language="en" />);

    expect(await screen.findByText("May 16, 2026")).toHaveAttribute(
      "dateTime",
      "2026-05-16T00:00:00.000Z",
    );
  });

  it("keeps an invalid Date from crashing the reading surface", () => {
    expect(() =>
      render(<LocalizedDate value={new Date(Number.NaN)} language="en" />),
    ).not.toThrow();

    expect(screen.getByText("Date unavailable")).toHaveAttribute(
      "dateTime",
      "",
    );
  });
});
