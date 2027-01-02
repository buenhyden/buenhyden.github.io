import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  SECURITY_SCANNERS,
  buildScannerCommands,
  downloadAndVerifyBinary,
  parseScannerArgs,
  runSecurityScannersCli,
  verifyBufferSha256,
} from "../../scripts/audit/run-security-scanners.mjs";

describe("SHA-256-pinned CI security scanners", () => {
  it("pins every scanner to HTTPS GitHub releases and a 64-char SHA-256 digest", () => {
    expect(SECURITY_SCANNERS.map((s) => s.name)).toEqual([
      "gitleaks",
      "zizmor",
      "actionlint",
    ]);
    for (const scanner of SECURITY_SCANNERS) {
      expect(scanner.url).toMatch(/^https:\/\/github\.com\/.+\.tar\.gz$/u);
      expect(scanner.sha256).toMatch(/^[a-f0-9]{64}$/u);
    }
  });

  it("verifies SHA-256 digests strictly and builds PR vs full commands", () => {
    const payload = Buffer.from("binary-archive", "utf8");
    const digest = createHash("sha256").update(payload).digest("hex");
    expect(verifyBufferSha256(payload, digest, "demo")).toBe(digest);
    expect(() => verifyBufferSha256(payload, "0".repeat(64), "demo")).toThrow(
      "SHA-256 mismatch",
    );

    expect(
      parseScannerArgs(["--mode", "pr", "--base", "a".repeat(40)]),
    ).toEqual({ mode: "pr", base: "a".repeat(40) });
    expect(() => parseScannerArgs(["--mode", "invalid"])).toThrow(
      "Unsupported --mode",
    );
    expect(() => parseScannerArgs(["--mode"])).toThrow("Missing value");
    expect(() => parseScannerArgs(["--base"])).toThrow("Missing value");
    expect(() => parseScannerArgs(["--bogus"])).toThrow("Unknown argument");

    const prCmds = buildScannerCommands({
      binDir: "/bin",
      mode: "pr",
      base: "b".repeat(40),
    });
    expect(prCmds[0]?.args).toEqual([
      "git",
      "--redact",
      "--no-banner",
      "--log-opts",
      `${"b".repeat(40)}..HEAD`,
      ".",
    ]);
    expect(prCmds[1]?.args).toEqual(["--offline", "--format", "github", "."]);
    expect(prCmds[2]?.args).toEqual([]);

    const fullCmds = buildScannerCommands({
      binDir: "/bin",
      mode: "full",
      base: "",
    });
    expect(fullCmds[0]?.args).toEqual(["git", "--redact", "--no-banner", "."]);
  });

  it("downloads, verifies checksum, extracts binary, and fails closed on HTTP/checksum/missing binary errors", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sec-dl-"));
    const binDir = path.join(dir, "bin");
    mkdirSync(binDir, { recursive: true });
    try {
      const bytes = Buffer.from("fake-tarball", "utf8");
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const scanner = {
        name: "demo",
        version: "v1.0.0",
        url: "https://github.com/example/demo/releases/download/v1.0.0/demo.tar.gz",
        sha256,
        binary: "demo",
      };

      await expect(
        downloadAndVerifyBinary({
          scanner,
          workDir: dir,
          binDir,
          fetchImpl: async () => new Response("", { status: 404 }),
        }),
      ).rejects.toThrow("HTTP 404");

      await expect(
        downloadAndVerifyBinary({
          scanner: { ...scanner, sha256: "f".repeat(64) },
          workDir: dir,
          binDir,
          fetchImpl: async () => new Response(bytes, { status: 200 }),
        }),
      ).rejects.toThrow("SHA-256 mismatch");

      await expect(
        downloadAndVerifyBinary({
          scanner,
          workDir: dir,
          binDir,
          fetchImpl: async () => new Response(bytes, { status: 200 }),
          extractTar: () => {},
        }),
      ).rejects.toThrow("not found after extracting");

      const binPath = await downloadAndVerifyBinary({
        scanner,
        workDir: dir,
        binDir,
        fetchImpl: async () => new Response(bytes, { status: 200 }),
        extractTar: (_archive, dest) => {
          writeFileSync(path.join(dest, "demo"), "exec");
        },
      });
      expect(readFileSync(binPath, "utf8")).toBe("exec");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("refuses unsupported platforms, runs all 3 scanners, writes summary, and reports failures", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "sec-cli-"));
    try {
      expect(
        await runSecurityScannersCli({
          argv: ["--mode", "full"],
          platform: "win32",
          arch: "x64",
          log: () => {},
          error: () => {},
        }),
      ).toBe(2);

      const bytes = Buffer.from("verified-archive", "utf8");
      const sha256 = createHash("sha256").update(bytes).digest("hex");
      const fakeScanners = [
        {
          name: "gitleaks",
          version: "v0",
          url: "https://github.com/example/gitleaks.tar.gz",
          sha256,
          binary: "gitleaks",
        },
      ];
      const summaryFile = path.join(dir, "summary.md");

      // Missing secret-scan-allowlist.json must fail closed with exit code 2
      expect(
        await runSecurityScannersCli({
          argv: ["--mode", "pr", "--base", "a".repeat(40)],
          platform: "linux",
          arch: "x64",
          repoRoot: dir,
          scanners: fakeScanners as never,
          log: () => {},
          error: () => {},
        }),
      ).toBe(2);

      mkdirSync(path.join(dir, ".agents", "config"), { recursive: true });
      writeFileSync(
        path.join(dir, ".agents", "config", "secret-scan-allowlist.json"),
        `${JSON.stringify({ schema_version: "1.0.0", entries: [] }, null, 2)}\n`,
      );

      const okCode = await runSecurityScannersCli({
        argv: ["--mode", "pr", "--base", "a".repeat(40)],
        platform: "linux",
        arch: "x64",
        repoRoot: dir,
        scanners: fakeScanners as never,
        stepSummaryPath: summaryFile,
        fetchImpl: async () => new Response(bytes, { status: 200 }),
        extractTar: (_archive: string, dest: string) => {
          writeFileSync(path.join(dest, "gitleaks"), "bin");
        },
        execCommand: () => ({ status: 0 }) as never,
        log: () => {},
        error: () => {},
      });
      expect(okCode).toBe(0);
      expect(readFileSync(summaryFile, "utf8")).toContain("PASS");

      const errors: string[] = [];
      const failCode = await runSecurityScannersCli({
        argv: ["--mode", "full"],
        platform: "linux",
        arch: "x64",
        repoRoot: dir,
        scanners: fakeScanners as never,
        fetchImpl: async () => new Response(bytes, { status: 200 }),
        extractTar: (_archive: string, dest: string) => {
          writeFileSync(path.join(dest, "gitleaks"), "bin");
        },
        execCommand: (_cmd: string) =>
          (_cmd.includes("actionlint")
            ? { error: new Error("EACCES") }
            : { status: _cmd.includes("zizmor") ? 1 : 0 }) as never,
        log: () => {},
        error: (m) => errors.push(m),
      });
      expect(failCode).toBe(1);
      expect(errors[0]).toContain("EACCES");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
