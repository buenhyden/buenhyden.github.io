import {
  allowsEditorialImagery,
  marksDistinguishEntries,
  type LayoutFamily,
  recognitionAffordanceFor,
  registerForFamily,
} from "@/lib/design/surface-register";
import { describe, expect, it } from "vitest";

const brandFamilies: LayoutFamily[] = [
  "editorial-cover",
  "essay-index",
  "essay-reader",
  "author-context",
  "about-project-index",
  "about-reader",
  "recovery",
];

const productFamilies: LayoutFamily[] = [
  "technical-index",
  "technical-reader",
  "learning-ledger",
  "til-reader",
  "classification",
  "classification-detail",
  "search",
];

describe("surface register", () => {
  it("assigns every declared family to exactly one register", () => {
    const all = [...brandFamilies, ...productFamilies];
    expect(new Set(all).size).toBe(all.length);
    for (const family of brandFamilies) {
      expect(registerForFamily(family)).toBe("brand");
    }
    for (const family of productFamilies) {
      expect(registerForFamily(family)).toBe("product");
    }
  });

  it("reserves documentary imagery for the brand register", () => {
    for (const family of brandFamilies) {
      expect(allowsEditorialImagery(family)).toBe(true);
    }
  });

  it("keeps technical, TIL, taxonomy, and search surfaces free of imagery", () => {
    for (const family of productFamilies) {
      expect(allowsEditorialImagery(family)).toBe(false);
      expect(recognitionAffordanceFor(registerForFamily(family))).toBe(
        "type-mark",
      );
    }
  });

  it("gives each register one recognition instrument", () => {
    expect(recognitionAffordanceFor("brand")).toBe("editorial-image");
    expect(recognitionAffordanceFor("product")).toBe("type-mark");
  });
});

describe("marksDistinguishEntries", () => {
  it("withholds the mark column when every row would read the same", () => {
    expect(marksDistinguishEntries(["reference", "reference"])).toBe(false);
    expect(marksDistinguishEntries([])).toBe(false);
    expect(marksDistinguishEntries(["technical"])).toBe(false);
  });

  it("shows the mark column once the rows actually differ", () => {
    expect(marksDistinguishEntries(["reference", "technical"])).toBe(true);
    expect(marksDistinguishEntries(["posts", "blog", "til"])).toBe(true);
  });

  it("treats a missing kind as technical rather than a separate class", () => {
    expect(marksDistinguishEntries([undefined, "technical"])).toBe(false);
    expect(marksDistinguishEntries([undefined, " TECHNICAL "])).toBe(false);
    expect(marksDistinguishEntries([undefined, "essay"])).toBe(true);
  });
});
