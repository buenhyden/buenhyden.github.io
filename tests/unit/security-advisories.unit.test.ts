import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  evaluateAuditReport,
  formatAuditSummary,
  parseAdvisoryArgs,
  runSecurityAdvisoriesCli,
} from "../../scripts/audit/check-security-advisories.mjs";

describe("dependency security advisory gate", () => {
  it("passes cleanly when no vulnerabilities exist", () => {
    const result = evaluateAuditReport({
      vulnerabilities: {},
      metadata: {
        vulnerabilities: {
          info: 0,
          low: 0,
          moderate: 0,
          high: 0,
          critical: 0,
        },
      },
    });
    expect(result.passed).toBe(true);
    expect(result.blocking).toEqual([]);
    expect(result.cooldownAdvisory).toEqual([]);
  });

  it("allows low and moderate advisories below CVSS 7.0 under standard cooldown", () => {
    const result = evaluateAuditReport({
      vulnerabilities: {
        "example-mod": {
          severity: "moderate",
          isDirect: false,
          fixAvailable: true,
          via: [{ title: "Minor ReDoS", cvss: { score: 5.3 } }],
        },
        "example-low": {
          severity: "low",
          isDirect: false,
          fixAvailable: false,
          via: [{ title: "Low issue", cvss: { score: 3.1 } }],
        },
      },
      metadata: {
        vulnerabilities: {
          info: 0,
          low: 1,
          moderate: 1,
          high: 0,
          critical: 0,
        },
      },
    });
    expect(result.passed).toBe(true);
    expect(result.blocking).toEqual([]);
    expect(result.cooldownAdvisory).toHaveLength(2);
    expect(formatAuditSummary(result)).toContain("PASS");
  });

  it("fails immediately on high, critical, or CVSS >= 7.0 advisories", () => {
    const result = evaluateAuditReport({
      vulnerabilities: {
        "bad-high": {
          severity: "high",
          isDirect: true,
          fixAvailable: true,
          via: [{ title: "Prototype Pollution", cvss: { score: 7.5 } }],
        },
        "escalated-cvss": {
          severity: "moderate",
          isDirect: false,
          fixAvailable: true,
          via: [{ title: "Boundary Escalation", cvss: { score: 7.2 } }],
        },
      },
      metadata: {
        vulnerabilities: {
          info: 0,
          low: 0,
          moderate: 1,
          high: 1,
          critical: 0,
        },
      },
    });
    expect(result.passed).toBe(false);
    expect(result.blocking.map((b) => b.package)).toEqual([
      "bad-high",
      "escalated-cvss",
    ]);
    const summary = formatAuditSummary(result);
    expect(summary).toContain("FAIL");
    expect(summary).toContain("bad-high");
    expect(summary).toContain("7.5");
  });

  it("resolves transitive via string references, enforces exact 6.9 vs 7.0 CVSS boundary, and escapes table cells", () => {
    const result = evaluateAuditReport({
      vulnerabilities: {
        "direct-app-dep": {
          severity: "moderate",
          isDirect: true,
          fixAvailable: true,
          via: ["leaf-high-cvss"],
        },
        "leaf-high-cvss": {
          severity: "moderate",
          isDirect: false,
          fixAvailable: true,
          via: [{ title: "Cell | Pipe\nTitle", cvss: { score: 7.0 } }],
        },
        "below-boundary": {
          severity: "moderate",
          isDirect: false,
          fixAvailable: true,
          via: [{ title: "Borderline", cvss: { score: 6.9 } }],
        },
      },
      metadata: {
        vulnerabilities: {
          info: 0,
          low: 0,
          moderate: 3,
          high: 0,
          critical: 0,
        },
      },
    });
    expect(result.passed).toBe(false);
    expect(result.blocking.map((b) => b.package)).toEqual([
      "direct-app-dep",
      "leaf-high-cvss",
    ]);
    expect(result.cooldownAdvisory.map((c) => c.package)).toEqual([
      "below-boundary",
    ]);
    const summary = formatAuditSummary(result);
    expect(summary).toContain("Cell \\| Pipe Title");
  });

  it("fails closed on malformed, empty, or error npm audit responses and unknown CLI flags", () => {
    expect(() => evaluateAuditReport(null)).toThrow("Invalid npm audit JSON");
    expect(() => evaluateAuditReport({})).toThrow("Malformed npm audit v2");
    expect(() =>
      evaluateAuditReport({ statusCode: 503, message: "Service Unavailable" }),
    ).toThrow("Malformed npm audit v2");
    expect(() =>
      evaluateAuditReport({ error: { summary: "Registry unreachable" } }),
    ).toThrow("Registry unreachable");
    expect(
      runSecurityAdvisoriesCli({
        argv: ["--runs"],
        log: () => {},
        error: () => {},
      }),
    ).toBe(2);
    expect(
      runSecurityAdvisoriesCli({
        argv: ["--input"],
        log: () => {},
        error: () => {},
      }),
    ).toBe(2);
  });

  it("reads --input files, writes step summaries, and returns exit 1 on blocking advisories", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sec-adv-cli-"));
    try {
      const okFile = path.join(dir, "ok.json");
      const badFile = path.join(dir, "bad.json");
      const summaryFile = path.join(dir, "summary.md");
      writeFileSync(
        okFile,
        JSON.stringify({
          vulnerabilities: {},
          metadata: {
            vulnerabilities: {
              info: 0,
              low: 0,
              moderate: 0,
              high: 0,
              critical: 0,
            },
          },
        }),
      );
      writeFileSync(
        badFile,
        JSON.stringify({
          vulnerabilities: {
            "crit-pkg": {
              severity: "critical",
              isDirect: true,
              fixAvailable: true,
              via: [{ title: "RCE", cvss: { score: 9.8 } }],
            },
          },
          metadata: {
            vulnerabilities: {
              info: 0,
              low: 0,
              moderate: 0,
              high: 0,
              critical: 1,
            },
          },
        }),
      );

      expect(parseAdvisoryArgs(["--run"], dir)).toEqual({
        run: true,
        inputFile: "",
      });
      expect(
        runSecurityAdvisoriesCli({
          argv: ["--input", okFile],
          repoRoot: dir,
          stepSummaryPath: summaryFile,
          log: () => {},
          error: () => {},
        }),
      ).toBe(0);
      expect(readFileSync(summaryFile, "utf8")).toContain("PASS");

      const errors: string[] = [];
      expect(
        runSecurityAdvisoriesCli({
          argv: ["--input", badFile],
          repoRoot: dir,
          log: () => {},
          error: (m) => errors.push(m),
        }),
      ).toBe(1);
      expect(errors[0]).toContain("automerge: false");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
