import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  analyzeCodification,
  formatCodificationReport,
  recommendTargetLayer,
} from "./codification-review.mjs";

let root = "";

function writeBrief(sessionId, name, candidate) {
  const dir = path.join(root, ".workspace-sessions", sessionId, "briefs");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, name),
    `# Brief\n\n## 7. Continuous Harness Codification Review\n- Candidate: ${candidate}\n`,
    "utf8",
  );
}

describe("request-codification-review analyzer", () => {
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "codification-review-"));
  });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it("promotes patterns meeting recurrence threshold and flags stale rules", () => {
    writeBrief(
      "s1",
      "RB-20270101-001.md",
      "Block forbidden legacy path in lint",
    );
    writeBrief(
      "s2",
      "RB-20270102-001.md",
      "Block forbidden legacy path in lint",
    );
    writeBrief("s2", "RB-20270102-002.md", "One-off wording tweak");

    const nowMs = Date.parse("2027-01-02T00:00:00Z");
    const result = analyzeCodification({
      repoRoot: root,
      minRecurrence: 2,
      staleDays: 30,
      nowMs,
      ruleUsage: [
        { rule: "old-rule.md", lastTriggeredAt: "2026-11-01T00:00:00Z" },
        { rule: "fresh-rule.md", lastTriggeredAt: "2026-12-28T00:00:00Z" },
      ],
    });

    expect(result.briefsScanned).toBe(3);
    expect(result.promoted).toHaveLength(1);
    expect(result.promoted[0]).toMatchObject({
      occurrences: 2,
      recommendedLayer: "0-token-native-guard",
    });
    expect(result.staleRules).toEqual([
      {
        rule: "old-rule.md",
        lastTriggeredAt: "2026-11-01T00:00:00Z",
        action: "review-for-prune",
      },
    ]);
    const report = formatCodificationReport(result);
    expect(report).toContain("0-token-native-guard");
    expect(report).toContain("old-rule.md");
  });

  it("classifies target layers by deterministic priority", () => {
    expect(recommendTargetLayer("Forbid secret token output")).toBe(
      "0-token-native-guard",
    );
    expect(recommendTargetLayer("Weekly release checklist procedure")).toBe(
      "skill-merge-or-new",
    );
    expect(recommendTargetLayer("Update approval policy boundary")).toBe(
      "governance-policy",
    );
    expect(recommendTargetLayer("Prefer concise CSS tokens")).toBe(
      "conditional-rule",
    );
  });
});
