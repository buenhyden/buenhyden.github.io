import { describe, expect, it } from "vitest";
import { cn, joinPaths } from "../../../src/lib/utils";

describe("utils.ts logic", () => {
  describe("cn (classnames merge)", () => {
    it("merges simple classes", () => {
      expect(cn("bg-red-500", "text-white")).toBe("bg-red-500 text-white");
    });

    it("handles conditional classes", () => {
      // The constant conditions are the input under test, not an accident.
      // eslint-disable-next-line no-constant-binary-expression
      expect(cn("bg-red-500", true && "text-white", false && "hidden")).toBe(
        "bg-red-500 text-white",
      );
    });

    it("merges tailwind classes correctly (conflict resolution)", () => {
      // tailwind-merge should resolve p-2 and p-4
      expect(cn("p-2", "p-4")).toBe("p-4");
    });
  });

  describe("joinPaths", () => {
    it("joins segments with single slashes", () => {
      expect(joinPaths("a", "b", "c")).toBe("a/b/c");
    });

    it("normalizes multiple slashes", () => {
      expect(joinPaths("a/", "/b//", "c")).toBe("a/b/c");
    });

    it("handles empty segments", () => {
      expect(joinPaths("a", "", "b")).toBe("a/b");
    });
  });
});
