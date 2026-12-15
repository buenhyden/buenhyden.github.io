import fs from "node:fs";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import sharp from "sharp";
import {
  RUN_INPUTS as sourceRunInputs,
  contentDigest as sourceContentDigest,
  createRunWorkspace as sourceCreateRunWorkspace,
  defaultOutDir,
  hasVaultResidue as sourceHasVaultResidue,
  runProfileInWorkspace as sourceRunProfileInWorkspace,
} from "../../../scripts/build/run-content-profile.mjs";

let RUN_INPUTS = sourceRunInputs;
let contentDigest = sourceContentDigest;
let createRunWorkspace = sourceCreateRunWorkspace;
let hasVaultResidue = sourceHasVaultResidue;
let runProfileInWorkspace = sourceRunProfileInWorkspace;

// The real repository is read only; every write lands under one mkdtemp root.
const SOURCE_REPO_ROOT = path.resolve(".");
let REPO_ROOT: string;
let FIXTURE_CONTENT: string;
let fixture: {
  root: string;
  pins: Record<string, string>;
  env: NodeJS.ProcessEnv;
  cleanup: () => void;
};
const pinKeys = [
  "CONTENT_PREVIOUS_DICTIONARY_REVISION",
  "CONTENT_EXPECTED_CLASSIFICATION_SHA256",
];
const savedPins = pinKeys.map((key) => process.env[key]);
const DRAFT_TRACES = ["b-only", "b-draft", "SIBLING-SECRET", "m-only.png"];
const MANIFEST_KEYS = [
  "profile",
  "sourceSha",
  "dirty",
  "checks",
  "inputs",
  "selected",
  "outputs",
];

// Stub preflight: the real selection generators, run inside the workspace
// (cwd = its web), plus a log line proving where they ran.
const STUB_PREFLIGHT = `
import { spawnSync } from "node:child_process";
import fs from "node:fs";
fs.appendFileSync(process.env.STUB_LOG, JSON.stringify({
  cwd: process.cwd(), contentRoot: process.env.CONTENT_ROOT, blogEnv: process.env.BLOG_ENV,
}) + "\\n");
for (const step of (process.env.STUB_STEPS ?? "").split(",").filter(Boolean)) {
  const [script, ...args] = step.split(" ");
  const result = spawnSync(process.execPath, [script, ...args], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
`;
const REAL_STEPS = [
  "scripts/build/generate-route-map.mjs --write",
  "scripts/build/generate-thumbnail-registry.mjs --emit",
  "scripts/build/sync-public-assets.mjs",
  "scripts/build/optimize-images.mjs",
  "scripts/build/generate-search-index.mjs",
  "scripts/build/generate-taxonomy-index.mjs --write",
  "scripts/build/generate-seo.mjs",
].join(",");
// Stub Next: a static export is public/ copied to out/.
const STUB_NEXT = `
import fs from "node:fs";
if (process.argv[2] === "build" && !process.argv.includes("--no-export")) fs.cpSync("public", "out", { recursive: true });
`;

let root: string;
let stubPreflight: string;
let stubNext: string;
let stubLog: string;
let run = 0;

beforeAll(async () => {
  const nodeRequire = createRequire(path.resolve("package.json"));
  const helperPath = path
    .join(
      SOURCE_REPO_ROOT,
      "tests/support/workspace-purpose-content-fixture.mjs",
    )
    .replaceAll("\\", "/");
  const { createWebContentFixture, copyOrdinaryModules } =
    nodeRequire(helperPath);
  const platformCandidateMode = process.env.TSK0008_PLATFORM_CANDIDATE;
  fixture = createWebContentFixture({
    platformCandidateMode,
    withCanonicalSearchClassification: true,
  });
  // This suite runs the real public-input validator against the disclosure the
  // fixture ships, as a publication pull request would.
  copyOrdinaryModules(fixture.root, ["scripts/build/optimize-images.mjs"]);
  const { loadSiteConfig } = nodeRequire(
    path.join(fixture.root, "src/lib/config/site-config-loader.ts"),
  );
  const config = loadSiteConfig();
  const globalAssets = [
    ...Object.values(config.params.assets ?? {}),
    config.params.profile?.imageUrl,
    config.params.label?.icon,
    "/favicons/android-chrome-192x192.png",
    "/favicons/android-chrome-512x512.png",
  ].filter(
    (value): value is string =>
      typeof value === "string" && value.startsWith("/"),
  );
  const image = await sharp({
    create: { width: 16, height: 16, channels: 3, background: "blue" },
  })
    .png()
    .toBuffer();
  for (const relative of globalAssets) {
    const target = path.join(fixture.root, "images", relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, image);
  }
  if (platformCandidateMode === "1") {
    const copied = nodeRequire(
      path.join(fixture.root, "scripts/build/run-content-profile.mjs"),
    );
    RUN_INPUTS = copied.RUN_INPUTS;
    contentDigest = copied.contentDigest;
    createRunWorkspace = copied.createRunWorkspace;
    hasVaultResidue = copied.hasVaultResidue;
    runProfileInWorkspace = copied.runProfileInWorkspace;
  }
  REPO_ROOT = fixture.root;
  const cacheSentinel = path.join(
    REPO_ROOT,
    ".image-optimization-cache/private-sentinel.txt",
  );
  fs.mkdirSync(path.dirname(cacheSentinel), { recursive: true });
  fs.writeFileSync(cacheSentinel, "synthetic cache sentinel");
  const readerScratch = path.join(
    REPO_ROOT,
    "tests/fixtures/.reader-browser-runs/old/content/sentinel.md",
  );
  fs.mkdirSync(path.dirname(readerScratch), { recursive: true });
  fs.writeFileSync(readerScratch, "synthetic reader scratch sentinel");
  FIXTURE_CONTENT = path.join(REPO_ROOT, "content");
  pinKeys.forEach((key) => {
    process.env[key] = fixture.env[key];
  });
  root = fs.mkdtempSync(path.join(path.dirname(REPO_ROOT), "task8-web-runs-"));
  stubPreflight = path.join(root, "stub-preflight.mjs");
  stubNext = path.join(root, "stub-next.mjs");
  stubLog = path.join(root, "stub.log");
  fs.writeFileSync(stubPreflight, STUB_PREFLIGHT);
  fs.writeFileSync(stubNext, STUB_NEXT);
  fs.writeFileSync(stubLog, "");
});
afterAll(() => {
  if (root) fs.rmSync(root, { recursive: true, force: true });
  fixture?.cleanup();
  pinKeys.forEach((key, i) => {
    if (savedPins[i] === undefined) delete process.env[key];
    else process.env[key] = savedPins[i];
  });
});

function runFixture(
  profile: string,
  {
    steps = REAL_STEPS,
    nextArgs = ["build"],
    outDir = path.join(
      root,
      profile === "production" ? "out" : `out-${profile}`,
    ),
  } = {},
) {
  run += 1;
  const logBefore = fs
    .readFileSync(stubLog, "utf8")
    .split("\n")
    .filter(Boolean).length;
  const result = runProfileInWorkspace({
    profile,
    ...fixture.pins,
    command: [process.execPath, stubNext, ...nextArgs],
    env: {
      ...fixture.env,
      BLOG_ENV: undefined,
      STUB_LOG: stubLog,
      STUB_STEPS: steps,
    },
    repoRoot: REPO_ROOT,
    // Use the same authored content root that the contract pre-step validates.
    contentRoot: FIXTURE_CONTENT,
    // Preserve the real wrapper's directory identity so source-free consumers
    // must use its checked disclosure receipt rather than a live note fallback.
    tmpRoot: path.join(root, `runs-${run}`, ".profile-runs"),
    outDir,
    preflightPath: stubPreflight,
  });
  const log = fs
    .readFileSync(stubLog, "utf8")
    .split("\n")
    .filter(Boolean)
    .slice(logBefore)
    .map((line) => JSON.parse(line));
  const manifest = result.manifestPath
    ? JSON.parse(fs.readFileSync(result.manifestPath, "utf8"))
    : null;
  return {
    status: result.status,
    manifestPath: result.manifestPath ?? "",
    outDir,
    log,
    manifest,
  };
}

function treeText(dir: string): string {
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      return `${path.relative(dir, file)}\n${fs.readFileSync(file, "latin1")}`;
    })
    .join("\n");
}

describe("per-run content profile workspace", () => {
  // Reaching the validator authenticates real Git inputs even with a child
  // adapter. Those cases use the existing real-I/O budget; early profile/path
  // rejection keeps the default budget and every functional oracle unchanged.
  it("preserves formatter exclusions and the shared test factory in copied inputs", () => {
    const { dir, manifestPath } = createRunWorkspace({
      profile: "production",
      repoRoot: REPO_ROOT,
      tmpRoot: path.join(root, "input-closure"),
      contentRoot: FIXTURE_CONTENT,
    });
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    for (const relative of [
      ".prettierignore",
      "tests/support/workspace-purpose-content-fixture.mjs",
    ]) {
      const expected = fs.readFileSync(path.join(SOURCE_REPO_ROOT, relative));
      expect(fs.readFileSync(path.join(dir, relative))).toEqual(expected);
      expect(manifest.inputs[relative]).toBe(
        createHash("sha256").update(expected).digest("hex"),
      );
    }
    const copiedRequire = createRequire(path.join(dir, "package.json"));
    const helper = copiedRequire(
      path.join(dir, "tests/support/workspace-purpose-content-fixture.mjs"),
    );
    expect(helper.repositoryRoot).toBe(dir);
    expect(typeof helper.createWebContentFixture).toBe("function");
  });

  it("excludes image cache and reader scratch from copied inputs, manifest and export", () => {
    const { dir, manifestPath } = createRunWorkspace({
      profile: "production",
      repoRoot: REPO_ROOT,
      tmpRoot: path.join(root, "cache-exclusion"),
      contentRoot: FIXTURE_CONTENT,
    });
    expect(fs.existsSync(path.join(dir, ".image-optimization-cache"))).toBe(
      false,
    );
    const inputKeys = Object.keys(
      JSON.parse(fs.readFileSync(manifestPath, "utf8")).inputs,
    );
    expect(
      inputKeys.some((key) => key.includes(".image-optimization-cache")),
    ).toBe(false);
    expect(
      fs.existsSync(path.join(dir, "tests/fixtures/.reader-browser-runs")),
    ).toBe(false);
    expect(inputKeys.some((key) => key.includes(".reader-browser-runs"))).toBe(
      false,
    );
    const exported = runFixture("production");
    expect(exported.status).toBe(0);
    expect(treeText(exported.outDir)).not.toContain("synthetic cache sentinel");
    expect(
      Object.keys(exported.manifest.inputs).some((key) =>
        key.includes(".image-optimization-cache"),
      ),
    ).toBe(false);
  }, 180_000);

  it("copies the selected reader fixture corpus without duplicating its scratch container", () => {
    const selected = path.join(
      REPO_ROOT,
      "tests/fixtures/.reader-browser-runs/selected/content",
    );
    fs.cpSync(FIXTURE_CONTENT, selected, { recursive: true });
    const { dir } = createRunWorkspace({
      profile: "development",
      repoRoot: REPO_ROOT,
      tmpRoot: path.join(root, "reader-fixture-copy"),
      contentRoot: selected,
    });
    expect(contentDigest(dir)).toBe(contentDigest(path.dirname(selected)));
    expect(
      fs.existsSync(path.join(dir, "tests/fixtures/.reader-browser-runs")),
    ).toBe(false);
  });

  it("runs the actual copied optimizer CLI on valid and corrupt synthetic PNGs", async () => {
    const red = await sharp({
      create: { width: 16, height: 16, channels: 3, background: "red" },
    })
      .png()
      .toBuffer();
    for (const [name, bytes, expectedStatus] of [
      ["valid", red, 0],
      ["corrupt", Buffer.from("corrupt PNG"), 1],
    ] as const) {
      const { dir } = createRunWorkspace({
        profile: "production",
        repoRoot: REPO_ROOT,
        tmpRoot: path.join(root, `optimizer-cli-${name}`),
        contentRoot: FIXTURE_CONTENT,
      });
      const cwd = dir;
      const input = path.join(cwd, "public/qa-selected.png");
      fs.mkdirSync(path.dirname(input), { recursive: true });
      fs.writeFileSync(input, bytes);
      const result = spawnSync(
        process.execPath,
        ["scripts/build/optimize-images.mjs"],
        {
          cwd,
          env: { ...fixture.env, BLOG_ENV: "production", NODE_ENV: "test" },
          encoding: "utf8",
        },
      );
      expect(result.error).toBeUndefined();
      expect(result.status, `${result.stderr}\n${result.stdout}`).toBe(
        expectedStatus,
      );
      expect(result.stdout.includes("Image optimization complete.")).toBe(
        name === "valid",
      );
      expect(fs.existsSync(path.join(cwd, "public/qa-selected.webp"))).toBe(
        name === "valid",
      );
      if (name === "corrupt") {
        expect(result.stderr).toMatch(
          /^Image optimization failed: [^\r\n]{1,400}\r?\n?$/u,
        );
      }
    }
  }, 180_000);

  it("does not invoke fake Next or export after copied optimizer failure", () => {
    const marker = path.join(root, "optimizer-fail-next-ran.txt");
    const fakeNext = path.join(root, "optimizer-fail-next.mjs");
    fs.writeFileSync(
      fakeNext,
      `import fs from "node:fs"; fs.writeFileSync(${JSON.stringify(marker)}, "ran");`,
    );
    const outDir = path.join(root, "optimizer-fail-out");
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: [process.execPath, fakeNext, "build"],
      env: {
        ...fixture.env,
        BLOG_ENV: undefined,
        STUB_LOG: stubLog,
        STUB_STEPS: REAL_STEPS.replace(
          "scripts/build/sync-public-assets.mjs,",
          "scripts/build/sync-public-assets.mjs,scripts/build/optimize-images.mjs,",
        ),
      },
      repoRoot: REPO_ROOT,
      contentRoot: FIXTURE_CONTENT,
      tmpRoot: path.join(root, "optimizer-fail-runs", ".profile-runs"),
      outDir,
      preflightPath: stubPreflight,
      spawn: (
        command: string,
        args: string[],
        options: {
          cwd: string;
          env: Record<string, string | undefined>;
          stdio: "inherit";
        },
      ) => {
        if (args[0] === stubPreflight) {
          const input = path.join(options.cwd, "public/qa-corrupt.png");
          fs.mkdirSync(path.dirname(input), { recursive: true });
          fs.writeFileSync(input, "corrupt PNG");
        }
        return spawnSync(command, args, {
          ...options,
          env: options.env as NodeJS.ProcessEnv,
        });
      },
    });
    expect(result.status).not.toBe(0);
    expect(fs.existsSync(marker)).toBe(false);
    expect(fs.existsSync(outDir)).toBe(false);
  }, 180_000);
  it("launches named prettier through the default workspace process adapter", () => {
    const gitName = process.platform === "win32" ? "git.exe" : "git";
    const gitDirectory = Object.entries(fixture.env)
      .filter(([key]) => key.toLowerCase() === "path")
      .flatMap(([, value]) => (value ?? "").split(path.delimiter))
      .find((directory) => fs.existsSync(path.join(directory, gitName)));
    if (!gitDirectory)
      throw new Error("git is required for fixture history verification");
    const narrowEnv = Object.fromEntries(
      Object.entries(fixture.env).filter(
        ([key]) => key.toLowerCase() !== "path",
      ),
    );
    const commandDirectories = [path.dirname(process.execPath), gitDirectory];
    if (process.platform === "win32") {
      const systemRoot = Object.entries(fixture.env).find(
        ([key]) => key.toLowerCase() === "systemroot",
      )?.[1];
      const systemDirectory = systemRoot
        ? path.join(systemRoot, "System32")
        : undefined;
      if (
        !systemDirectory ||
        !fs.existsSync(path.join(systemDirectory, "cmd.exe"))
      )
        throw new Error("cmd.exe is required for the Windows prettier shim");
      commandDirectories.push(systemDirectory);
    }
    narrowEnv.PATH = commandDirectories.join(path.delimiter);
    const result = runProfileInWorkspace({
      profile: "development",
      ...fixture.pins,
      command: ["prettier", "--version"],
      env: {
        ...narrowEnv,
        BLOG_ENV: undefined,
        STUB_LOG: stubLog,
        STUB_STEPS: REAL_STEPS,
      },
      repoRoot: REPO_ROOT,
      contentRoot: FIXTURE_CONTENT,
      tmpRoot: path.join(root, "named-prettier-runs", ".profile-runs"),
      outDir: path.join(root, "named-prettier-out"),
      preflightPath: stubPreflight,
    });

    expect(result.status).toBe(0);
    expect(result.manifestPath).toBeTruthy();
    expect(fs.readdirSync(path.dirname(result.manifestPath!))).toEqual([
      "manifest.json",
    ]);
  }, 180_000);

  it("isolates a production run from a preceding development run (V8)", () => {
    const dev = runFixture("development");
    const prod = runFixture("production");

    expect(dev.status).toBe(0);
    expect(prod.status).toBe(0);
    // Sanity: the development output does carry the drafts, so the
    // production assertion below is not vacuous.
    const devText = treeText(dev.outDir);
    for (const trace of DRAFT_TRACES) expect(devText).toContain(trace);

    const devDir = path.dirname(dev.manifestPath);
    const prodDir = path.dirname(prod.manifestPath);
    expect(prodDir).not.toBe(devDir);
    expect(prod.log).toEqual([
      {
        cwd: prodDir,
        contentRoot: path.join(prodDir, "content"),
        blogEnv: "production",
      },
    ]);
    expect(
      prod.manifest.outputs["src/generated/knowledge-disclosure.json"],
    ).toMatch(/^[a-f0-9]{64}$/u);
    expect(
      prod.manifest.checks.some(
        (check: { name: string }) => check.name === "knowledge-disclosure",
      ),
    ).toBe(true);
    const prodInputs = JSON.stringify(prod.manifest.inputs);
    expect(prodInputs).not.toContain(devDir);
    expect(prodInputs).not.toContain(path.basename(devDir));
    expect(Object.keys(prod.manifest.inputs)).toContain(
      "content/entries/a-public/index.md",
    );
    for (const key of Object.keys(prod.manifest.inputs)) {
      expect(path.isAbsolute(key)).toBe(false);
      expect(key).not.toMatch(
        /(^|\/)(\.profile-runs|out-[^/]+|out|\.next|node_modules)\//u,
      );
    }

    const prodText = treeText(prod.outDir);
    for (const trace of DRAFT_TRACES) expect(prodText).not.toContain(trace);
    expect(prodText).not.toContain(
      "SYNTHETIC SEARCH SOURCE BODY MUST NOT SHIP",
    );
    expect(prodText).not.toContain("synthetic-web-search.md");

    expect(prod.manifest.selected.C).toContain("/posts/entries/b-draft/");
    expect(prod.manifest.selected.P).not.toContain("/posts/entries/b-draft/");
    expect(prod.manifest.selected.P).toContain("/posts/entries/a-public/");
    expect(dev.manifest.selected.P).toContain("/posts/entries/b-draft/");
  }, 180_000);

  // Under the stub preflight and stub Next only: this checks the wrapper's
  // own selection and manifest, not that a real Next build is deterministic.
  it("gives identical selection and stub outputs on a production rerun", () => {
    const first = runFixture("production");
    const second = runFixture("production");

    expect([first.status, second.status]).toEqual([0, 0]);
    expect(Object.keys(first.manifest)).toEqual(MANIFEST_KEYS);
    expect(first.manifest.profile).toBe("production");
    expect(first.manifest.sourceSha).toMatch(/^[0-9a-f]{40}$/u);
    expect(typeof first.manifest.dirty).toBe("boolean");
    const disclosureSha256 = createHash("sha256")
      .update(
        fs.readFileSync(
          path.join(REPO_ROOT, "src/generated/knowledge-disclosure.json"),
        ),
      )
      .digest("hex");
    const publicDictionary = JSON.parse(
      fs.readFileSync(
        path.join(
          REPO_ROOT,
          "config/content/content-classification-dictionary.json",
        ),
        "utf8",
      ),
    );
    const copiedDictionarySha256 = createHash("sha256")
      .update(JSON.stringify(publicDictionary, null, 2) + "\n")
      .digest("hex");
    expect(
      first.manifest.outputs["src/generated/knowledge-disclosure.json"],
    ).toBe(disclosureSha256);
    // The wrapper validated the isolated fixture content before the run.
    expect(first.manifest.checks).toEqual([
      {
        name: "content-contracts",
        cwd: ".",
        exit: 0,
        contentHash: contentDigest(REPO_ROOT),
      },
      {
        name: "classification-dictionary",
        originalSha256: fixture.pins.expectedClassificationSha256,
        copiedSha256: copiedDictionarySha256,
      },
      { name: "knowledge-disclosure", sources: {}, sha256: disclosureSha256 },
    ]);
    expect(second.manifest.selected).toEqual(first.manifest.selected);
    expect(second.manifest.outputs).toEqual(first.manifest.outputs);
    expect(Object.keys(first.manifest.outputs)).toEqual(
      expect.arrayContaining([
        "src/generated/route-map.json",
        "public/search-index.json",
        "public/taxonomy-index.json",
        "public/sitemap.xml",
        "out/sitemap.xml",
      ]),
    );
    // Pruned on success: only the manifest is left of the run workspace.
    expect(fs.readdirSync(path.dirname(first.manifestPath))).toEqual([
      "manifest.json",
    ]);
  }, 180_000);

  it("replaces a stale out-<profile> instead of merging into it", () => {
    const outDir = path.join(root, "stale-out");
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, "b-draft.html"), "SIBLING-SECRET");

    const result = runFixture("production", { outDir });
    expect(result.status).toBe(0);
    expect(fs.existsSync(path.join(outDir, "b-draft.html"))).toBe(false);
  }, 180_000);

  it("fails when preflight skipped row selection or required outputs", () => {
    const outDir = path.join(root, "skipped-out");
    const result = runFixture("production", { steps: "", outDir });
    expect(result.status).toBe(1);
    expect(fs.existsSync(outDir)).toBe(false);
  }, 180_000);

  it("fails a build command that produced no export", () => {
    const outDir = path.join(root, "no-export-out");
    const result = runFixture("production", {
      nextArgs: ["build", "--no-export"],
      outDir,
    });
    expect(result.status).toBe(1);
    expect(fs.existsSync(outDir)).toBe(false);
  }, 180_000);

  it("fails before any workspace when the content-contracts pre-step fails", () => {
    const tmpRoot = path.join(root, "contracts-fail");
    const calls: { args: string[]; cwd: string; blogEnv?: string }[] = [];
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: ["next", "build"],
      env: { PATH: "/bin" },
      repoRoot: REPO_ROOT,
      tmpRoot,
      outDir: path.join(root, "contracts-fail-out"),
      spawn: (
        _command: string,
        args: string[],
        options: { cwd: string; env: Record<string, string | undefined> },
      ) => {
        calls.push({ args, cwd: options.cwd, blogEnv: options.env.BLOG_ENV });
        return { status: 3 };
      },
    });
    expect(result.status).toBe(3);
    expect(calls).toEqual([
      {
        args: [
          "scripts/validate/content/validate-content-contracts.mjs",
          "--source-root",
          REPO_ROOT,
        ],
        cwd: REPO_ROOT,
        blogEnv: "production",
      },
    ]);
    expect(fs.existsSync(tmpRoot)).toBe(false);
  }, 180_000);

  it("fails when content/ changes while it is being validated", () => {
    const fakeRepo = path.join(root, "mutating-repo");
    const dictionaryRel =
      "config/content/content-classification-dictionary.json";
    fs.mkdirSync(path.join(fakeRepo, path.dirname(dictionaryRel)), {
      recursive: true,
    });
    fs.copyFileSync(
      path.join(REPO_ROOT, dictionaryRel),
      path.join(fakeRepo, dictionaryRel),
    );
    const disclosureRel = "src/generated/knowledge-disclosure.json";
    fs.mkdirSync(path.join(fakeRepo, path.dirname(disclosureRel)), {
      recursive: true,
    });
    fs.copyFileSync(
      path.join(REPO_ROOT, disclosureRel),
      path.join(fakeRepo, disclosureRel),
    );
    // The receiver must first contain the complete authenticated corpus.
    // Only the extra unbound document is edited during the validator callback.
    fs.cpSync(FIXTURE_CONTENT, path.join(fakeRepo, "content"), {
      recursive: true,
    });
    const post = path.join(fakeRepo, "content/entries/a/index.md");
    fs.mkdirSync(path.dirname(post), { recursive: true });
    fs.writeFileSync(post, "---\ndraft: false\n---\n");
    const tmpRoot = path.join(root, "mutating-runs");
    const outDir = path.join(root, "mutating-out");
    const calls: string[][] = [];
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: ["next", "build"],
      env: { PATH: "/bin" },
      repoRoot: fakeRepo,
      sourceRoot: REPO_ROOT,
      tmpRoot,
      outDir,
      inputs: ["content"],
      spawn: (_command: string, args: string[]) => {
        calls.push(args);
        // The validator passes, but an edit lands while it runs.
        fs.writeFileSync(post, "---\ndraft: true\n---\nedited mid-run\n");
        return { status: 0 };
      },
    });
    expect(result.status).toBe(1);
    expect(calls).toEqual([
      [
        "scripts/validate/content/validate-content-contracts.mjs",
        "--source-root",
        REPO_ROOT,
      ],
    ]);
    expect(fs.existsSync(tmpRoot)).toBe(false);
    expect(fs.existsSync(outDir)).toBe(false);
  }, 180_000);

  it("builds workspaces with no Vault residue, like the repository", () => {
    const { dir } = createRunWorkspace({
      profile: "production",
      repoRoot: REPO_ROOT,
      tmpRoot: path.join(root, "residue"),
      contentRoot: FIXTURE_CONTENT,
    });
    // This repository holds no Vault; neither it nor a workspace has residue.
    expect(fs.existsSync(path.join(dir, "00_System"))).toBe(false);
    expect(hasVaultResidue(dir)).toBe(false);
    expect(hasVaultResidue(REPO_ROOT)).toBe(false);
  }, 180_000);

  it("publishes production to out/ and development to out-development/", () => {
    const web = path.resolve(".");
    expect(defaultOutDir("production")).toBe(path.join(web, "out"));
    expect(defaultOutDir("development")).toBe(
      path.join(web, "out-development"),
    );
  });

  it("publishes the business site beside the blog, never over it", () => {
    const web = path.resolve(".");
    expect(defaultOutDir("production", "business")).toBe(
      path.join(web, "out-business"),
    );
    expect(defaultOutDir("development", "business")).toBe(
      path.join(web, "out-business-development"),
    );
  });

  it.each([".git", ".claude", ".claude/settings.json", ".env", "20_ZK"])(
    "rejects the forbidden input %s",
    (input) => {
      expect(() =>
        createRunWorkspace({
          profile: "production",
          repoRoot: REPO_ROOT,
          tmpRoot: path.join(root, "forbidden"),
          inputs: [input],
        }),
      ).toThrow(/forbidden/u);
    },
  );

  it("fails the run on a forbidden input without spawning", () => {
    const calls: string[] = [];
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: ["next", "build"],
      env: { PATH: "/bin" },
      repoRoot: REPO_ROOT,
      tmpRoot: path.join(root, "forbidden-run"),
      outDir: path.join(root, "forbidden-out"),
      inputs: ["config", ".git"],
      spawn: (command: string) => {
        calls.push(command);
        return { status: 0 };
      },
    });
    expect(result.status).toBe(1);
    expect(calls).toEqual([]);
  });

  it("rejects a content root that is the repository or a run directory", () => {
    const runContent = path.join(
      REPO_ROOT,
      ".profile-runs/development-x/content",
    );
    for (const contentRoot of [REPO_ROOT, runContent]) {
      expect(() =>
        createRunWorkspace({
          profile: "production",
          repoRoot: REPO_ROOT,
          tmpRoot: path.join(root, "content-root"),
          contentRoot,
          inputs: ["content"],
          // The run dir need not exist: the path alone is refused.
        }),
      ).toThrow(/forbidden input/u);
    }
  });

  it("fails on a missing required input", () => {
    expect(() =>
      createRunWorkspace({
        profile: "production",
        repoRoot: REPO_ROOT,
        tmpRoot: path.join(root, "missing"),
        inputs: ["site/no-such-input"],
      }),
    ).toThrow(/missing required input/u);
  });

  it("rejects a symlink that escapes the repository", () => {
    const fakeRepo = path.join(root, "fake-repo");
    fs.mkdirSync(path.join(fakeRepo, "config"), { recursive: true });
    fs.symlinkSync(
      root,
      path.join(fakeRepo, "config/escape"),
      process.platform === "win32" ? "junction" : "dir",
    );
    expect(() =>
      createRunWorkspace({
        profile: "production",
        repoRoot: fakeRepo,
        tmpRoot: path.join(root, "symlink"),
        inputs: ["config"],
      }),
    ).toThrow(/symlink/u);
  });

  it("R1 exits 2 on a CONTENT_ROOT outside the fixture roots", () => {
    const tmpRoot = path.join(root, "content-root-override");
    const calls: string[] = [];
    const errors: string[] = [];
    const error = console.error;
    console.error = (message: string) => errors.push(message);
    try {
      const result = runProfileInWorkspace({
        profile: "production",
        ...fixture.pins,
        command: ["next", "build"],
        env: { PATH: "/bin", CONTENT_ROOT: "/tmp/elsewhere/content" },
        repoRoot: REPO_ROOT,
        tmpRoot,
        outDir: path.join(root, "content-root-override-out"),
        spawn: (command: string) => {
          calls.push(command);
          return { status: 0 };
        },
      });
      expect(result.status).toBe(2);
    } finally {
      console.error = error;
    }
    expect(calls).toEqual([]);
    expect(errors.join("\n")).toContain(
      "CONTENT_ROOT override must be an in-repository fixture root",
    );
    expect(fs.existsSync(tmpRoot)).toBe(false);
  });

  it("R2 validates a fixture CONTENT_ROOT with --content-root", () => {
    const calls: string[][] = [];
    // This oracle checks argv forwarding, independently of the legacy
    // selection dataset whose names intentionally overlap canonical entries.
    const contentRoot = path.join(REPO_ROOT, "tests/fixtures/override/content");
    fs.mkdirSync(contentRoot, { recursive: true });
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: ["next", "build"],
      env: { PATH: "/bin", CONTENT_ROOT: contentRoot },
      repoRoot: REPO_ROOT,
      tmpRoot: path.join(root, "content-root-fixture"),
      outDir: path.join(root, "content-root-fixture-out"),
      spawn: (_command: string, args: string[]) => {
        calls.push(args);
        return { status: 5 };
      },
    });
    expect(result.status).toBe(5);
    expect(calls).toEqual([
      [
        "scripts/validate/content/validate-content-contracts.mjs",
        "--content-root",
        contentRoot,
        "--source-root",
        REPO_ROOT,
      ],
    ]);
  }, 180_000);

  it("rejects private fields in a reader fixture before copying or building", () => {
    const contentRoot = path.join(
      REPO_ROOT,
      "tests/fixtures/private-reader/content",
    );
    const target = path.join(contentRoot, "entries/reader-private/index.md");
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const current = fs.readFileSync(
      path.join(FIXTURE_CONTENT, "entries/a-public/index.md"),
      "utf8",
    );
    fs.writeFileSync(
      target,
      current
        .replace(
          /^---\r?\n/u,
          "---\nzk_source: 20_ZK/23_Permanent/synthetic-web-search.md\n",
        )
        .replace("draft: false", "draft: true"),
    );
    const tmpRoot = path.join(root, "private-reader-runs");
    const outDir = path.join(root, "private-reader-out");
    let diagnostics = "";
    const result = runProfileInWorkspace({
      profile: "development",
      ...fixture.pins,
      command: ["next", "build"],
      env: {
        ...fixture.env,
        BLOG_ENV: "development",
        CONTENT_ROOT: contentRoot,
      },
      repoRoot: REPO_ROOT,
      tmpRoot,
      outDir,
      spawn: (
        command: string,
        args: string[],
        options: { cwd: string; env: Record<string, string | undefined> },
      ) => {
        const child = spawnSync(command, args, {
          ...options,
          env: { ...options.env, NODE_ENV: process.env.NODE_ENV },
          stdio: "pipe",
          encoding: "utf8",
          windowsHide: true,
        });
        diagnostics += child.stdout ?? "";
        diagnostics += child.stderr ?? "";
        return child;
      },
    });
    expect(result.status).toBe(1);
    expect(diagnostics).toContain("CONTENT_PRIVATE_REFERENCE");
    expect(result.manifestPath).toBeUndefined();
    expect(fs.existsSync(tmpRoot)).toBe(false);
    expect(fs.existsSync(outDir)).toBe(false);
  }, 180_000);

  it("R4 refuses a fixture content root that symlinks elsewhere in the repository", () => {
    const fakeRepo = path.join(root, "fixture-inrepo-repo");
    fs.mkdirSync(path.join(fakeRepo, "docs"), { recursive: true });
    const link = path.join(fakeRepo, "tests/fixtures/inrepo/content");
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(
      path.join(fakeRepo, "docs"),
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
    const calls: string[] = [];
    const errors: string[] = [];
    const error = console.error;
    console.error = (message: string) => errors.push(message);
    try {
      const result = runProfileInWorkspace({
        profile: "production",
        ...fixture.pins,
        command: ["next", "build"],
        env: { PATH: "/bin", CONTENT_ROOT: link },
        repoRoot: fakeRepo,
        tmpRoot: path.join(root, "fixture-inrepo-runs"),
        outDir: path.join(root, "fixture-inrepo-out"),
        spawn: (command: string) => {
          calls.push(command);
          return { status: 0 };
        },
      });
      expect(result.status).toBe(2);
    } finally {
      console.error = error;
    }
    expect(calls).toEqual([]);
    expect(errors.join("\n")).toContain(
      "CONTENT_ROOT override must be an in-repository fixture root",
    );
  });

  it("R3 refuses a fixture content root that symlinks out of the repository", () => {
    const fakeRepo = path.join(root, "fixture-escape-repo");
    const link = path.join(fakeRepo, "tests/fixtures/escape/content");
    fs.mkdirSync(path.dirname(link), { recursive: true });
    fs.symlinkSync(
      root,
      link,
      process.platform === "win32" ? "junction" : "dir",
    );
    const calls: string[] = [];
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: ["next", "build"],
      env: { PATH: "/bin", CONTENT_ROOT: link },
      repoRoot: fakeRepo,
      tmpRoot: path.join(root, "fixture-escape-runs"),
      outDir: path.join(root, "fixture-escape-out"),
      inputs: ["content"],
      spawn: (command: string) => {
        calls.push(command);
        return { status: 0 };
      },
    });
    // Refused by the fixture-root check before the input check sees it.
    expect(result.status).toBe(2);
    expect(calls).toEqual([]);
  });

  it("accepts a CONTENT_ROOT that resolves to the repository content/", () => {
    const calls: string[][] = [];
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: ["next", "build"],
      env: {
        PATH: "/bin",
        CONTENT_ROOT: path.join(REPO_ROOT, "site/../content"),
      },
      repoRoot: REPO_ROOT,
      tmpRoot: path.join(root, "content-root-same"),
      outDir: path.join(root, "content-root-same-out"),
      spawn: (_command: string, args: string[]) => {
        calls.push(args);
        return { status: 5 };
      },
    });
    // It reached the content-contracts pre-step, which the stub fails.
    expect(result.status).toBe(5);
    expect(calls).toEqual([
      [
        "scripts/validate/content/validate-content-contracts.mjs",
        "--source-root",
        REPO_ROOT,
      ],
    ]);
  }, 180_000);

  it("exits 2 on a profile conflict before creating a workspace", () => {
    const tmpRoot = path.join(root, "conflict");
    const result = runProfileInWorkspace({
      profile: "production",
      ...fixture.pins,
      command: ["next", "build"],
      env: { BLOG_ENV: "development" },
      repoRoot: REPO_ROOT,
      tmpRoot,
      outDir: path.join(root, "conflict-out"),
    });
    expect(result.status).toBe(2);
    expect(fs.existsSync(tmpRoot)).toBe(false);
  });
});
describe("RUN_INPUTS coverage of escaping relative imports", () => {
  // Guards the fix for C11: every relative import that a source file under
  // web, including its root tool configurations, makes outside web must
  // resolve under some RUN_INPUTS entry, or the per-run workspace build
  // (createRunWorkspace) cannot find it (TS2307-style failure).
  const WEB_ROOT = path.resolve(".");
  const SCAN_DIRS = ["."];
  const SOURCE_EXTS = [".ts", ".tsx", ".js", ".mjs", ".cjs"];
  const SKIP_DIRS = new Set([
    "node_modules",
    ".next",
    ".profile-runs",
    "out",
    "out-development",
    "public",
  ]);
  const RESOLVE_EXTS = [
    "",
    ".ts",
    ".tsx",
    ".js",
    ".mjs",
    ".cjs",
    ".json",
    "/index.ts",
    "/index.tsx",
    "/index.js",
    "/index.mjs",
  ];
  const IMPORT_SPEC = /(?:from|require\(|import\()\s*["'](\.[^"']+)["']/gu;

  function listSourceFiles(dir: string): string[] {
    if (!fs.existsSync(dir)) return [];
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_DIRS.has(entry.name) || entry.name.startsWith(".")) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...listSourceFiles(full));
      else if (SOURCE_EXTS.includes(path.extname(entry.name))) out.push(full);
    }
    return out;
  }

  function resolveSpec(fromFile: string, spec: string): string | null {
    const base = path.resolve(path.dirname(fromFile), spec);
    for (const ext of RESOLVE_EXTS) {
      const candidate = base + ext;
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    }
    return null;
  }

  it("resolves every escaping relative import under a RUN_INPUTS entry", () => {
    const uncovered: string[] = [];
    for (const dir of SCAN_DIRS) {
      for (const file of listSourceFiles(path.join(WEB_ROOT, dir))) {
        const text = fs.readFileSync(file, "utf8");
        for (const match of text.matchAll(IMPORT_SPEC)) {
          const base = path.resolve(path.dirname(file), match[1]);
          if (base.startsWith(WEB_ROOT + path.sep)) continue;
          const resolved = resolveSpec(file, match[1]);
          if (!resolved) continue;
          if (resolved.startsWith(WEB_ROOT + path.sep)) continue;
          const relFromRepo = path
            .relative(SOURCE_REPO_ROOT, resolved)
            .replaceAll("\\", "/");
          const covered = RUN_INPUTS.some(
            (input) =>
              relFromRepo === input || relFromRepo.startsWith(`${input}/`),
          );
          if (!covered) {
            uncovered.push(
              `${path.relative(WEB_ROOT, file)} -> ${relFromRepo}`,
            );
          }
        }
      }
    }
    expect(uncovered).toEqual([]);
  });
});
