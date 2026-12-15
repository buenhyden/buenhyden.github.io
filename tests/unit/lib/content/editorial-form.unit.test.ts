import { describe, expect, it } from "vitest";

import { normalizeContentForm } from "@/lib/content/editorial-form";

describe("editorial form normalization", () => {
  it("reads legacy ten-kind input as the canonical six-form output", () => {
    expect(normalizeContentForm("technical", "how-to")).toEqual({ kind: "tutorial", subkind: "how-to" });
    expect(normalizeContentForm("travel", "culture-observation")).toEqual({
      kind: "essay",
      subkind: "culture-observation",
    });
    expect(normalizeContentForm("reference", "knowledge-area-index")).toEqual({
      kind: "reference",
      subkind: "knowledge-area-index",
    });
    expect(normalizeContentForm("reference", "pillar-index")).toBeNull();
  });

  it("passes canonical input through and leaves unknown or missing input unresolved", () => {
    expect(normalizeContentForm("report", "concept-explanation")).toEqual({
      kind: "report",
      subkind: "concept-explanation",
    });
    expect(normalizeContentForm("technical", "nonexistent")).toBeNull();
    expect(normalizeContentForm(undefined, "how-to")).toBeNull();
  });
});
