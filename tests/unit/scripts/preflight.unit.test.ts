import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import {
  contentDigest,
  profileRunsDir,
} from "../../../scripts/build/run-content-profile.mjs";

// Fail-safe order: prove preflight.mjs runs nothing at import (its steps sit
// behind the main guard) before importing it at all. A static import would
// execute the real 14 steps if the guard were ever removed.
const PREFLIGHT = path.resolve("scripts/build/preflight.mjs");
const GUARD =
  /\nif \(\s*process\.argv\[1\] &&\s*import\.meta\.url === pathToFileURL\(process\.argv\[1\]\)\.href\s*\) \{\s*process\.exit\(runPreflight\(\)\);\s*\}\s*$/u;
if (!GUARD.test(fs.readFileSync(PREFLIGHT, "utf8"))) {
  throw new Error("preflight.mjs lost its main guard; refusing to import it");
}
const { runPreflight } = await import("../../../scripts/build/preflight.mjs");

const CONTRACTS = "scripts/validate/content/validate-content-contracts.mjs";
// Script plus arguments, in order: pins --emit before --check and each --write.
const ALL_STEPS = [
  "scripts/build/generate-route-map.mjs --write",
  "scripts/build/generate-thumbnail-registry.mjs --emit",
  "scripts/build/generate-thumbnail-registry.mjs --check",
  CONTRACTS,
  "scripts/build/generate-localized-route-availability.mjs",
  "scripts/build/process-content-images.mjs",
  "scripts/build/sync-public-assets.mjs",
  "scripts/build/generate-og-images.mjs",
  "scripts/build/optimize-images.mjs",
  "scripts/validate/export/validate-thumbnail-delivery.mjs",
  "scripts/validate/content/validate-metadata.mjs",
  "scripts/build/generate-search-index.mjs",
  "scripts/build/generate-taxonomy-index.mjs --write",
  "scripts/build/generate-seo.mjs",
];
const WITHOUT_CONTRACTS = ALL_STEPS.filter((step) => step !== CONTRACTS);

// Everything lives under one mkdtemp root. A wrapper-shaped workspace sits
// directly under profileRunsDir(<fake web>), as the wrapper creates it.
const root = fs.mkdtempSync(path.join(os.tmpdir(), "preflight-"));
afterAll(() => fs.rmSync(root, { recursive: true, force: true }));
const runsDir = profileRunsDir(root);

function makeWorkspace(workspaceRoot: string, { vault = false } = {}) {
  fs.mkdirSync(workspaceRoot, { recursive: true });
  fs.mkdirSync(path.join(workspaceRoot, "content/entries/a"), {
    recursive: true,
  });
  fs.writeFileSync(
    path.join(workspaceRoot, "content/entries/a/index.md"),
    "---\ndraft: false\n---\n",
  );
  if (vault)
    fs.mkdirSync(path.join(workspaceRoot, "20_ZK/23_Permanent"), {
      recursive: true,
    });
  return {
    workspaceRoot,
    webRoot: workspaceRoot,
    ownManifest: path.join(workspaceRoot, "manifest.json"),
  };
}
const ws = makeWorkspace(path.join(runsDir, "production-test"));

const DICTIONARY = "config/content/content-classification-dictionary.json";
const DISCLOSURE = "src/generated/knowledge-disclosure.json";
const sha = (text: string) =>
  crypto.createHash("sha256").update(text).digest("hex");

// Writes a complete private receipt: manifest plus the copied dictionary and
// disclosure files it hashes. Options tamper with one piece at a time.
function writeManifest(
  contentHash: string,
  {
    at = ws.ownManifest,
    profile = "production" as string | undefined,
    workspaceRoot = ws.workspaceRoot,
    dictionary = "{}",
    recordedDictionarySha = undefined as string | undefined,
    recordedInputSha = undefined as string | undefined,
    recordedDisclosureSha = undefined as string | undefined,
  } = {},
) {
  const disclosure = '{"disclosed":[]}';
  for (const [rel, text] of [
    [DICTIONARY, dictionary],
    [DISCLOSURE, disclosure],
  ]) {
    fs.mkdirSync(path.dirname(path.join(workspaceRoot, rel)), {
      recursive: true,
    });
    fs.writeFileSync(path.join(workspaceRoot, rel), text);
  }
  const copiedSha = sha(dictionary);
  fs.writeFileSync(
    at,
    JSON.stringify({
      profile,
      inputs: { [DICTIONARY]: recordedInputSha ?? copiedSha },
      checks: [
        { name: "content-contracts", cwd: ".", exit: 0, contentHash },
        {
          name: "classification-dictionary",
          originalSha256: sha("original"),
          copiedSha256: recordedDictionarySha ?? copiedSha,
        },
        {
          name: "knowledge-disclosure",
          sha256: recordedDisclosureSha ?? sha(disclosure),
        },
      ],
    }),
  );
  return at;
}

type SpawnResult = { status: number | null; error?: Error };
function run(
  env: Record<string, string | undefined>,
  {
    webRoot = ws.webRoot,
    result = (() => ({ status: 0 })) as (step: string) => SpawnResult,
  } = {},
) {
  const steps: string[] = [];
  const logs: string[] = [];
  const status = runPreflight({
    webRoot,
    env,
    log: (line: string) => logs.push(line),
    spawn: (_file: string, args: string[], options: { cwd: string }) => {
      expect(options.cwd).toBe(webRoot);
      const step = args.join(" ");
      steps.push(step);
      return result(step);
    },
  });
  return { status, steps, logs };
}
const receipt = (
  manifestPath: string,
  blogEnv: string | undefined = "production",
) => ({
  CONTENT_PROFILE_MANIFEST: manifestPath,
  BLOG_ENV: blogEnv,
});

const REFUSAL =
  "[preflight] copied workspace has no valid private validation receipt";

describe("preflight content-contracts step", () => {
  // A refused run exits 1 before spawning any step and says why.
  function expectRefused(
    env: Record<string, string | undefined>,
    webRoot = ws.webRoot,
  ) {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { status, steps } = run(env, { webRoot });
      expect([status, steps]).toEqual([1, []]);
      expect(error).toHaveBeenCalledWith(REFUSAL);
    } finally {
      error.mockRestore();
    }
  }

  it("runs every step, with its arguments, in order outside the wrapper", () => {
    const plain = makeWorkspace(path.join(root, "plain-all/ws"));
    const { status, steps } = run({}, { webRoot: plain.webRoot });
    expect(status).toBe(0);
    expect(steps).toEqual(ALL_STEPS);
  });

  it("runs only the business steps for SITE_PROFILE=business", () => {
    const plain = makeWorkspace(path.join(root, "plain-business/ws"));
    const { status, steps } = run(
      { SITE_PROFILE: "business" },
      { webRoot: plain.webRoot },
    );
    expect(status).toBe(0);
    expect(steps).toEqual([
      "scripts/build/generate-route-map.mjs --write",
      "scripts/build/generate-thumbnail-registry.mjs --emit",
      "scripts/build/generate-thumbnail-registry.mjs --check",
      CONTRACTS,
      "scripts/build/sync-public-assets.mjs",
      "scripts/build/generate-business-public.mjs",
    ]);
  });

  it("refuses an unknown SITE_PROFILE before running any step", () => {
    const plain = makeWorkspace(path.join(root, "plain-site/ws"));
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      const { status, steps } = run(
        { SITE_PROFILE: "shop" },
        { webRoot: plain.webRoot },
      );
      expect([status, steps]).toEqual([2, []]);
    } finally {
      error.mockRestore();
    }
  });

  it("stops before delivery, metadata, search, taxonomy and SEO when image optimization fails", () => {
    const plain = makeWorkspace(path.join(root, "plain-image-fail/ws"));
    const optimizer = "scripts/build/optimize-images.mjs";
    const { status, steps } = run(
      {},
      {
        webRoot: plain.webRoot,
        result: (step) => ({ status: step === optimizer ? 1 : 0 }),
      },
    );
    expect(status).toBe(1);
    expect(steps).toEqual(ALL_STEPS.slice(0, ALL_STEPS.indexOf(optimizer) + 1));
  });

  it("stops before optimization and delivery when required OG generation fails", () => {
    const plain = makeWorkspace(path.join(root, "plain-og-fail/ws"));
    const generator = "scripts/build/generate-og-images.mjs";
    const { status, steps } = run(
      {},
      {
        webRoot: plain.webRoot,
        result: (step) => ({ status: step === generator ? 1 : 0 }),
      },
    );
    expect(status).toBe(1);
    expect(steps).toEqual(ALL_STEPS.slice(0, ALL_STEPS.indexOf(generator) + 1));
  });

  it("replaces the step for this workspace's own complete matching receipt", () => {
    const hash = contentDigest(ws.workspaceRoot);
    const { status, steps, logs } = run(receipt(writeManifest(hash)));
    expect(status).toBe(0);
    expect(steps).toEqual(WITHOUT_CONTRACTS);
    expect(logs).toContain(
      `[preflight] content contracts: validated by wrapper (${hash})`,
    );
  });

  it("refuses a complete receipt that sits at another path", () => {
    const elsewhere = path.join(ws.workspaceRoot, "elsewhere.json");
    writeManifest(contentDigest(ws.workspaceRoot), { at: elsewhere });
    expectRefused(receipt(elsewhere));
  });

  it("ignores the receipt and runs every step outside the profile runs dir", () => {
    const plain = makeWorkspace(path.join(root, "plain-dir/ws"));
    writeManifest(contentDigest(plain.workspaceRoot), {
      at: plain.ownManifest,
      workspaceRoot: plain.workspaceRoot,
    });
    const { steps } = run(receipt(plain.ownManifest), {
      webRoot: plain.webRoot,
    });
    expect(steps).toEqual(ALL_STEPS);
  });

  it("refuses a copied workspace that holds a Vault root", () => {
    const vaulted = makeWorkspace(path.join(runsDir, "production-vault"), {
      vault: true,
    });
    writeManifest(contentDigest(vaulted.workspaceRoot), {
      at: vaulted.ownManifest,
      workspaceRoot: vaulted.workspaceRoot,
    });
    expectRefused(receipt(vaulted.ownManifest), vaulted.webRoot);
  });

  it("refuses a receipt that is for another profile", () => {
    writeManifest(contentDigest(ws.workspaceRoot), { profile: "development" });
    expectRefused(receipt(ws.ownManifest, "production"));
  });

  it("refuses when neither receipt nor env names a profile", () => {
    // Written by hand: a destructuring default would fill in the profile.
    fs.writeFileSync(
      ws.ownManifest,
      JSON.stringify({
        checks: [
          {
            name: "content-contracts",
            cwd: ".",
            exit: 0,
            contentHash: contentDigest(ws.workspaceRoot),
          },
        ],
      }),
    );
    const env = { CONTENT_PROFILE_MANIFEST: ws.ownManifest };
    expect("BLOG_ENV" in env).toBe(false);
    expectRefused(env);
  });

  it("refuses, without running the real step, when the hash differs", () => {
    expectRefused(receipt(writeManifest("0".repeat(64))));
  });

  it("refuses when the manifest has no passing check", () => {
    fs.writeFileSync(
      ws.ownManifest,
      JSON.stringify({ profile: "production", checks: [] }),
    );
    expectRefused(receipt(ws.ownManifest));
  });

  it("refuses a copied dictionary that no longer matches the receipt", () => {
    const hash = contentDigest(ws.workspaceRoot);
    expectRefused(
      receipt(writeManifest(hash, { recordedDictionarySha: sha("other") })),
    );
    expectRefused(
      receipt(writeManifest(hash, { recordedInputSha: sha("other") })),
    );
  });

  it("refuses a copied dictionary that carries legacy_public_provenance", () => {
    const hash = contentDigest(ws.workspaceRoot);
    expectRefused(
      receipt(
        writeManifest(hash, { dictionary: '{"legacy_public_provenance":{}}' }),
      ),
    );
  });

  it("refuses active private provenance even under a matching receipt", () => {
    const hash = contentDigest(ws.workspaceRoot);
    expectRefused(
      receipt(
        writeManifest(hash, { dictionary: '{"active_content_provenance":[]}' }),
      ),
    );
  });

  it("refuses private authoring intents even under a matching receipt", () => {
    const hash = contentDigest(ws.workspaceRoot);
    expectRefused(
      receipt(
        writeManifest(hash, {
          dictionary: '{"content_provenance_intents":[]}',
        }),
      ),
    );
  });

  it("refuses a disclosure file that no longer matches the receipt", () => {
    const hash = contentDigest(ws.workspaceRoot);
    expectRefused(
      receipt(writeManifest(hash, { recordedDisclosureSha: sha("other") })),
    );
  });

  it("stops after the search index child returns failure", () => {
    const plain = makeWorkspace(path.join(root, "plain-search-fail/ws"));
    const searchStep = "scripts/build/generate-search-index.mjs";
    const { status, steps } = run(
      {},
      {
        webRoot: plain.webRoot,
        result: (step) => ({ status: step === searchStep ? 1 : 0 }),
      },
    );

    expect(status).toBe(1);
    expect(steps).toEqual(
      ALL_STEPS.slice(0, ALL_STEPS.indexOf(searchStep) + 1),
    );
  });

  it("returns 1 when a step fails to start or ends without a status", () => {
    const plain = makeWorkspace(path.join(root, "plain-fail/ws"));
    const failed = run(
      {},
      {
        webRoot: plain.webRoot,
        result: () => ({ status: null, error: new Error("ENOENT") }),
      },
    );
    expect([failed.status, failed.steps]).toEqual([1, [ALL_STEPS[0]]]);
    const signalled = run(
      {},
      { webRoot: plain.webRoot, result: () => ({ status: null }) },
    );
    expect([signalled.status, signalled.steps]).toEqual([1, [ALL_STEPS[0]]]);
  });

  // Never call runPreflight with both real defaults here: if the refusal were
  // ever removed, that call would run the real steps. Each case below keeps
  // one side fake (a recorder, or a root with no scripts), so it is harmless
  // even against source without the refusal.
  it("refuses the real webRoot or spawn under vitest", () => {
    const spawned: string[] = [];
    const recorder = (_file: string, [script]: string[]) => {
      spawned.push(script);
      return { status: 0 };
    };
    expect(() => runPreflight({ spawn: recorder })).toThrow(/VITEST/u);
    expect(() => runPreflight({ webRoot: ws.webRoot })).toThrow(/VITEST/u);
    expect(spawned).toEqual([]);
  });
});
