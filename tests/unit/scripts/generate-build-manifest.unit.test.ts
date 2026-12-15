import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import fs, { type PathLike } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

import { HTML_SIGNATURE as RUNTIME_HTML_SIGNATURE } from "@/lib/runtime/build-identity";
import {
  HTML_SIGNATURE,
  buildManifest,
  resolveManifestIdentity,
  run,
} from "../../../scripts/build/generate-build-manifest.mjs";

const temporaryRoots: string[] = [];

function exportFixture() {
  const root = mkdtempSync(join(tmpdir(), "manifest-rsc-"));
  temporaryRoots.push(root);
  const outDir = join(root, "out");
  mkdirSync(outDir);
  return outDir;
}

function put(outDir: string, path: string, contents: string | Buffer) {
  const destination = join(outDir, path);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, contents);
  return destination;
}

afterEach(() => {
  vi.restoreAllMocks();
  for (const root of temporaryRoots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

/** A complete CI provenance environment. Every key is required in strict mode. */
const fixtureEnv = Object.freeze({
  NODE_ENV: "test",
  CI: "true",
  BLOG_SOURCE_REPOSITORY: "buenhyden/blog-data",
  BLOG_SOURCE_REF_NAME: "feat/web-editorial-thumbnail-redesign",
  BLOG_SOURCE_SHA: "0e020b21c0000000000000000000000000000000",
  BLOG_SOURCE_EVENT: "workflow_dispatch",
  BLOG_SOURCE_RUN_ID: "1000000001",
  BLOG_SOURCE_RUN_ATTEMPT: "1",
  BLOG_BUILDER_REPOSITORY: "buenhyden/blog-builder",
  BLOG_BUILDER_RUN_ID: "2000000002",
  BLOG_BUILDER_RUN_ATTEMPT: "1",
  BLOG_HTML_SIGNATURE: HTML_SIGNATURE,
});

describe("build manifest provenance", () => {
  it("records every provenance field required for the two-repository handoff", () => {
    const manifest = buildManifest({
      identity: resolveManifestIdentity(fixtureEnv),
      appVersion: "0.2.4",
      builtAt: "2026-08-05T00:00:00.000Z",
      nodeVersion: "v24.0.0",
    });

    expect(manifest).toMatchObject({
      schemaVersion: expect.any(Number),
      source: {
        repository: "buenhyden/blog-data",
        sha: "0e020b21c0000000000000000000000000000000",
        runId: "1000000001",
      },
      builder: {
        repository: "buenhyden/blog-builder",
        runId: "2000000002",
      },
      artifact: { htmlSignature: HTML_SIGNATURE },
    });
    // The artifact name is the handoff key between the two repositories, so it
    // has to carry the ref and the short SHA rather than a build counter.
    expect(manifest.artifact.name).toBe(
      "blog-web-feat-web-editorial-thumbnail-redesign-0e020b2",
    );
  });

  it.each([
    ["absent", ""],
    ["abbreviated", "0e020b21c"],
    ["non-hex", "z".repeat(40)],
  ])("fails closed when the source SHA is %s", (_label, sha) => {
    expect(() =>
      resolveManifestIdentity({ ...fixtureEnv, BLOG_SOURCE_SHA: sha }),
    ).toThrow(/BLOG_SOURCE_SHA|provenance/i);
  });

  it.each([
    "BLOG_SOURCE_REPOSITORY",
    "BLOG_SOURCE_REF_NAME",
    "BLOG_SOURCE_EVENT",
    "BLOG_BUILDER_REPOSITORY",
    "BLOG_HTML_SIGNATURE",
  ])("fails closed when %s is missing", (key) => {
    expect(() => resolveManifestIdentity({ ...fixtureEnv, [key]: "" })).toThrow(
      /Missing required deployment provenance/,
    );
  });

  it.each(["BLOG_SOURCE_RUN_ID", "BLOG_BUILDER_RUN_ATTEMPT"])(
    "rejects a non-decimal %s rather than passing it through",
    (key) => {
      expect(() =>
        resolveManifestIdentity({ ...fixtureEnv, [key]: "007-rerun" }),
      ).toThrow(/positive decimal/);
    },
  );

  it("rejects a signature that is merely present", () => {
    // A wrong-but-present signature would satisfy a existence check and then
    // ship an artifact the deployment validator refuses.
    expect(() =>
      resolveManifestIdentity({
        ...fixtureEnv,
        BLOG_HTML_SIGNATURE: "quiet-editorial-notebook:v2",
      }),
    ).toThrow(/BLOG_HTML_SIGNATURE must be/);
  });

  it("falls back to local git identity only when no provenance is declared", () => {
    const identity = resolveManifestIdentity({}, () => ({
      sha: "a".repeat(40),
      refName: "refs/heads/local-branch",
    }));

    expect(identity).toMatchObject({
      sourceRepository: "local/blog-data",
      sourceEvent: "local",
      sourceRunId: "local",
      htmlSignature: HTML_SIGNATURE,
    });
  });

  it("treats one declared provenance key as a commitment to all of them", () => {
    // Partial provenance is the dangerous case: it would otherwise fall back to
    // local identity and label a CI artifact `local/blog-data`.
    expect(() =>
      resolveManifestIdentity({
        BLOG_SOURCE_SHA: "0e020b21c0000000000000000000000000000000",
      }),
    ).toThrow(/Missing required deployment provenance/);
  });

  it("keeps the runtime and build-script signatures identical", () => {
    // They live on opposite sides of the .ts/.mjs boundary and cannot import
    // one another; a drift here ships HTML the validator would reject.
    expect(RUNTIME_HTML_SIGNATURE).toBe(HTML_SIGNATURE);
  });
});

describe("build manifest RSC finalization", () => {
  it("emits the client-requested flat segment before writing the manifest", () => {
    const outDir = exportFixture();
    const payload = Buffer.from([0, 255, 1, 10]);
    const nested = put(outDir, "about/__next.about/__PAGE__.txt", payload);
    const flat = join(outDir, "about/__next.about.__PAGE__.txt");
    const english = put(
      outDir,
      "en/about/index.html",
      '<html lang="ko"><body>English</body></html>',
    );

    const manifest = run({
      env: fixtureEnv,
      outDir,
      now: () => "2026-10-19T00:00:00.000Z",
    });

    expect(existsSync(nested)).toBe(false);
    expect(readFileSync(flat)).toEqual(payload);
    expect(readFileSync(english, "utf8")).toContain('lang="en"');
    expect(
      JSON.parse(readFileSync(join(outDir, "build-manifest.json"), "utf8")),
    ).toEqual(manifest);
    expect(manifest.source.sha).toBe(fixtureEnv.BLOG_SOURCE_SHA);
    expect(manifest.source.runId).toBe(fixtureEnv.BLOG_SOURCE_RUN_ID);
  });

  it("rejects a flat target collision before mutating HTML or replacing a manifest", () => {
    const outDir = exportFixture();
    const nested = put(outDir, "about/__next.about/__PAGE__.txt", "same bytes");
    const flat = put(outDir, "about/__next.about.__PAGE__.txt", "same bytes");
    const english = put(
      outDir,
      "en/about/index.html",
      '<html lang="ko"><body>English</body></html>',
    );
    const priorManifest = put(outDir, "build-manifest.json", "old manifest");

    expect(() => run({ env: fixtureEnv, outDir })).toThrow();
    expect(readFileSync(nested, "utf8")).toBe("same bytes");
    expect(readFileSync(flat, "utf8")).toBe("same bytes");
    expect(readFileSync(english, "utf8")).toBe(
      '<html lang="ko"><body>English</body></html>',
    );
    expect(readFileSync(priorManifest, "utf8")).toBe("old manifest");
  });

  it("propagates a later rename failure without writing a new manifest", () => {
    const outDir = exportFixture();
    put(outDir, "about/__next.about/__PAGE__.txt", "first");
    put(outDir, "en/about/__next.about/__PAGE__.txt", "second");
    const priorManifest = put(outDir, "build-manifest.json", "old manifest");
    const original = fs.renameSync.bind(fs);
    let calls = 0;
    vi.spyOn(fs, "renameSync").mockImplementation(((
      from: PathLike,
      to: PathLike,
    ) => {
      calls += 1;
      if (calls === 2) throw new Error("synthetic second rename failure");
      return original(from, to);
    }) as typeof fs.renameSync);

    expect(() => run({ env: fixtureEnv, outDir })).toThrow();
    expect(calls).toBe(2);
    expect(readFileSync(priorManifest, "utf8")).toBe("old manifest");
  });
});
