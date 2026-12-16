import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { get } from "node:http";
import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
} from "next/constants";
import { afterEach, describe, expect, it, vi } from "vitest";

function collectSourceFiles(root: string): string[] {
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const target = path.join(root, entry.name);
    if (entry.isDirectory()) return collectSourceFiles(target);
    return /\.(ts|tsx)$/.test(entry.name) ? [target] : [];
  });
}

async function loadNextConfig(phase = PHASE_PRODUCTION_BUILD) {
  vi.resetModules();
  const config = (await import("../../../next.config")).default;
  return typeof config === "function" ? config(phase) : config;
}

describe("static export contract", () => {
  afterEach(() => {
    delete process.env.PLAYWRIGHT_TEST;
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("serves the selected export and rejects an invalid selection", async () => {
    const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), "s07-export-"));
    const root = path.join(fixtureRoot, "export");
    const sibling = path.join(fixtureRoot, "export-secret");
    fs.mkdirSync(root);
    fs.mkdirSync(sibling);
    fs.writeFileSync(path.join(sibling, "private.txt"), "outside");
    fs.symlinkSync(sibling, path.join(root, "linked"), "junction");
    fs.symlinkSync(
      path.join(fixtureRoot, "missing-target"),
      path.join(root, "broken"),
      "junction",
    );
    fs.symlinkSync(
      path.join(sibling, "private.txt"),
      path.join(root, "404.html"),
      "file",
    );
    const serverPath = path.resolve("scripts/test/serve-static-out.mjs");
    fs.writeFileSync(path.join(root, "index.html"), "selected export");
    const child = spawn(process.execPath, [serverPath], {
      env: {
        ...process.env,
        TEST_EXPORT_DIR: root,
        SMOKE_HOST: "127.0.0.1",
        PORT: "0",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    try {
      const port = await new Promise<number>((resolve, reject) => {
        let output = "";
        child.stdout.on("data", (chunk: Buffer) => {
          output += chunk.toString();
          const match = output.match(/http:\/\/127\.0\.0\.1:(\d+)/u);
          if (match) resolve(Number(match[1]));
        });
        child.once("error", reject);
        child.once("exit", (code) =>
          reject(new Error(`server exited ${code}`)),
        );
      });
      const response = await new Promise<{
        status: number | undefined;
        body: string;
      }>((resolve, reject) => {
        get(`http://127.0.0.1:${port}/`, (res) => {
          let body = "";
          res.setEncoding("utf8");
          res.on("data", (chunk: string) => {
            body += chunk;
          });
          res.on("end", () => resolve({ status: res.statusCode, body }));
        }).on("error", reject);
      });
      expect(response.status).toBe(200);
      expect(response.body).toBe("selected export");
      const escaped = await new Promise<number | undefined>(
        (resolve, reject) => {
          get(
            `http://127.0.0.1:${port}/%2e%2e%2fexport-secret/private.txt`,
            (res) => {
              res.resume();
              res.on("end", () => resolve(res.statusCode));
            },
          ).on("error", reject);
        },
      );
      expect(escaped).toBe(403);
      const requestPath = (pathname: string) =>
        new Promise<{ status: number | undefined; body: string }>(
          (resolve, reject) => {
            get({ host: "127.0.0.1", port, path: pathname }, (res) => {
              let body = "";
              res.setEncoding("utf8");
              res.on("data", (chunk: string) => {
                body += chunk;
              });
              res.on("end", () => resolve({ status: res.statusCode, body }));
            }).on("error", reject);
          },
        );
      expect((await requestPath("/linked/private.txt")).status).toBe(403);
      expect((await requestPath("/broken/any.txt")).status).toBe(404);
      expect((await requestPath("/missing/")).body).not.toContain("outside");
      expect((await requestPath("/%ZZ")).status).toBe(400);
      expect((await requestPath("/")).body).toBe("selected export");
      const invalid = spawnSync(process.execPath, [serverPath], {
        env: { ...process.env, TEST_EXPORT_DIR: path.join(root, "missing") },
        encoding: "utf8",
      });
      expect(invalid.status).not.toBe(0);
    } finally {
      child.kill();
      fs.rmSync(fixtureRoot, { recursive: true, force: true });
    }
  }, 15000);

  it("keeps the static export configuration intact", async () => {
    // Asserted on the resolved config rather than on the source text: `output`
    // is set through a conditional expression, so a substring check for
    // `output: "export"` would fail while the contract is perfectly intact —
    // and would equally pass on a config that computed the wrong value.
    const config = await loadNextConfig();

    expect(config.output).toBe("export");
    expect(config.images?.unoptimized).toBe(true);
    expect(config.trailingSlash).toBe(true);
    expect(config.onDemandEntries).toBeUndefined();

    // A static export cannot serve any of these; Next silently drops them, so
    // an added handler would be a routing rule that never runs in production.
    expect(config.redirects).toBeUndefined();
    expect(config.rewrites).toBeUndefined();
    expect(config.headers).toBeUndefined();
  });

  it("uses server output in normal development and export for development-content builds", async () => {
    delete process.env.PLAYWRIGHT_TEST;
    vi.stubEnv("BLOG_ENV", "development");
    expect(
      (await loadNextConfig(PHASE_DEVELOPMENT_SERVER)).output,
    ).toBeUndefined();
    expect((await loadNextConfig(PHASE_PRODUCTION_BUILD)).output).toBe(
      "export",
    );
    vi.stubEnv("BLOG_ENV", "production");
    expect((await loadNextConfig(PHASE_PRODUCTION_BUILD)).output).toBe(
      "export",
    );
  });

  it("retains the Playwright server escape hatch", async () => {
    // A release build with PLAYWRIGHT_TEST set would produce no `out/` tree.
    process.env.PLAYWRIGHT_TEST = "1";
    expect((await loadNextConfig()).output).toBeUndefined();

    process.env.PLAYWRIGHT_TEST = "0";
    expect((await loadNextConfig()).output).toBe("export");
  });

  it("retains warmed handlers only for the selected local reader fixture server", async () => {
    vi.stubEnv("PLAYWRIGHT_TEST", "1");
    vi.stubEnv("CONTENT_DRAFT_FIXTURES", "1");
    expect((await loadNextConfig()).onDemandEntries).toEqual({
      maxInactiveAge: 1_800_000,
      pagesBufferLength: 24,
    });
    vi.stubEnv("PLAYWRIGHT_TEST", "0");
    const production = await loadNextConfig();
    expect(production.output).toBe("export");
    expect(production.onDemandEntries).toBeUndefined();
  });

  it("emits no runtime-constructed catalogue URL", () => {
    // Every catalogue path must come from the registry. A template literal
    // assembled at render time cannot be checked against the 28-source
    // bijection, so it could address a file the export never wrote.
    const offenders = collectSourceFiles("src").filter((file) =>
      /`[^`]*\/images\/thumbnails\/catalogue\/\$\{/.test(
        fs.readFileSync(file, "utf8"),
      ),
    );
    expect(offenders).toEqual([]);
  });
});
