import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  analyzeCodification,
  extractCodificationCandidates,
  formatCodificationReport,
  recommendTargetLayer,
} from "./codification-review.mjs";

let tmpDir = "";

function writeBrief(sessionId, name, candidateLine) {
  const dir = path.join(tmpDir, ".workspace-sessions", sessionId, "briefs");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, name),
    `# Brief\n\n## 7. Continuous Harness Codification Review\n${candidateLine}\n`,
  );
}

describe("request-codification-review analyzer", () => {
  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "codification-review-"));
  });
  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("promotes patterns meeting minRecurrence, escapes pipe chars, respects word boundaries, and flags stale rules", () => {
    writeBrief(
      "sess-a",
      "RB-20270101-001.md",
      "- Candidate: Block Write|Edit secret leaks in PreToolUse",
    );
    writeBrief(
      "sess-b",
      "RB-20270102-001.md",
      "- Candidate: Block Write|Edit secret leaks in PreToolUse",
    );
    writeBrief(
      "sess-b",
      "RB-20270102-002.md",
      "- Candidate: One-off single request note",
    );

    const nowMs = Date.parse("2027-01-02T00:00:00Z");
    const result = analyzeCodification({
      repoRoot: tmpDir,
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
    expect(result.promoted[0].occurrences).toBe(2);
    expect(result.promoted[0].recommendedLayer).toBe("0-token-native-guard");
    expect(result.staleRules.map((r) => r.rule)).toEqual(["old-rule.md"]);

    const md = formatCodificationReport(result);
    expect(md).toContain("Block Write\\|Edit secret leaks in PreToolUse");
    expect(md).toContain("old-rule.md");
  });

  it("discovers .agents/rules/*.md automatically and applies word boundaries in recommendTargetLayer", () => {
    const rulesDir = path.join(tmpDir, ".agents", "rules");
    fs.mkdirSync(rulesDir, { recursive: true });
    const ruleFile = path.join(rulesDir, "stale.md");
    fs.writeFileSync(ruleFile, "# Rule\n");
    const oldDate = new Date("2026-10-01T00:00:00Z");
    fs.utimesSync(ruleFile, oldDate, oldDate);

    const result = analyzeCodification({
      repoRoot: tmpDir,
      staleDays: 30,
      nowMs: Date.parse("2027-01-02T00:00:00Z"),
    });
    expect(result.rulesScanned).toBe(1);
    expect(result.staleRules.map((r) => r.rule)).toEqual([
      ".agents/rules/stale.md",
    ]);

    expect(
      extractCodificationCandidates(
        "## 7. Continuous Harness Codification Review\n- Candidate: none\n",
      ),
    ).toEqual([]);
    expect(recommendTargetLayer("block secret leak")).toBe(
      "0-token-native-guard",
    );
    expect(recommendTargetLayer("review workflow checklist")).toBe(
      "skill-merge-or-new",
    );
    expect(recommendTargetLayer("governance approval policy")).toBe(
      "governance-policy",
    );
    // Substrings like "information" ("format") and "empathy" ("path") must NOT misclassify
    expect(recommendTargetLayer("information empathy tone")).toBe(
      "conditional-rule",
    );
  });
});
