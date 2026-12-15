import { capCategories } from "@/components/system/compositions/cap-categories";
import { describe, expect, it } from "vitest";

describe("capCategories", () => {
  it("shows the first N and counts the remainder", () => {
    const { shown, hiddenCount } = capCategories(
      ["a", "b", "c", "d", "e", "f"],
      2,
    );
    expect(shown).toEqual(["a", "b"]);
    expect(hiddenCount).toBe(4);
  });

  it("hides nothing when the list fits the limit", () => {
    expect(capCategories(["a", "b"], 2)).toEqual({
      shown: ["a", "b"],
      hiddenCount: 0,
    });
    expect(capCategories(["a"], 2).hiddenCount).toBe(0);
  });

  it("handles an undefined list", () => {
    expect(capCategories(undefined, 2)).toEqual({ shown: [], hiddenCount: 0 });
  });
});
