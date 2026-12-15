import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  buildChildEnv,
  createRunWorkspace,
  main,
  settleProfileRun,
} from "../../../scripts/build/run-content-profile.mjs";

let WRAPPER: string;
const WEB_BIN = path.resolve("node_modules/.bin");
// Real children never inherit the BLOG_ENV vitest sets for the suite.
let CLEAN_ENV: Env & { NODE_ENV: "test" };
let fixture: {
  root: string;
  pins: Record<string, string>;
  env: Env;
  cleanup: () => void;
};
let copiedRunProfile: (options: Record<string, unknown>) => number;
const pinKeys = [
  "CONTENT_PREVIOUS_DICTIONARY_REVISION",
  "CONTENT_EXPECTED_CLASSIFICATION_SHA256",
];
const savedPins = pinKeys.map((key) => process.env[key]);
beforeAll(() => {
  const nodeRequire = createRequire(path.resolve("package.json"));
  const helperPath = path
    .resolve("tests/support/workspace-purpose-content-fixture.mjs")
    .replaceAll("\\", "/");
  const { createWebContentFixture } = nodeRequire(helperPath);
  fixture = createWebContentFixture({
    platformCandidateMode: process.env.TSK0008_PLATFORM_CANDIDATE,
  });
  WRAPPER = path.join(fixture.root, "scripts/build/run-content-profile.mjs");
  copiedRunProfile = nodeRequire(WRAPPER).runProfile;
  CLEAN_ENV = { ...fixture.env, BLOG_ENV: undefined, NODE_ENV: "test" };
  pinKeys.forEach((key) => {
    process.env[key] = fixture.env[key];
  });
});
afterAll(() => {
  fixture?.cleanup();
  pinKeys.forEach((key, i) => {
    if (savedPins[i] === undefined) delete process.env[key];
    else process.env[key] = savedPins[i];
  });
});
function runProfile(options: Record<string, unknown>) {
  return copiedRunProfile({ ...options, ...fixture.pins });
}

type Env = Record<string, string | undefined>;
type Call = { command: string; args: string[]; env: Env };
function recorder() {
  const calls: Call[] = [];
  const spawn = (command: string, args: string[], options: { env: Env }) => {
    calls.push({ command, args, env: options.env });
    return { status: 0 };
  };
  return { calls, spawn };
}

const temporaryRoots: string[] = [];
afterEach(() => {
  for (const root of temporaryRoots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

describe("development dictionary defaults", () => {
  function withoutPrivateEnvironment(run: () => void) {
    const saved = pinKeys.map((key) => process.env[key]);
    pinKeys.forEach((key) => delete process.env[key]);
    try {
      run();
    } finally {
      pinKeys.forEach((key, i) => {
        if (saved[i] === undefined) delete process.env[key];
        else process.env[key] = saved[i];
      });
    }
  }

  it("starts development without operator pins using the real Git predecessor", () => {
    withoutPrivateEnvironment(() => {
      const { calls, spawn } = recorder();
      expect(
        copiedRunProfile({
          profile: "development",
          command: ["next", "dev"],
          env: {},
          spawn,
        }),
      ).toBe(0);
      expect(calls).toHaveLength(2);
      expect(calls[0].env.CONTENT_PREVIOUS_DICTIONARY_REVISION).toBe(
        fixture.pins.previousDictionaryRevision,
      );
      expect(calls[0].env.CONTENT_EXPECTED_CLASSIFICATION_SHA256).toBe(
        fixture.pins.expectedClassificationSha256,
      );
      for (const key of pinKeys) expect(calls[1].env[key]).toBeUndefined();
    });
  });

  describe("committed dictionary candidate", () => {
    // Commit the real fixture before measuring predecessor resolution.
    beforeAll(() => {
      const git = (...args: string[]) =>
        spawnSync("git", ["-C", fixture.root, ...args], {
          encoding: "utf8",
          env: CLEAN_ENV,
        });
      expect(
        git(
          "add",
          "--",
          "config/content/content-classification-dictionary.json",
        ).status,
      ).toBe(0);
      expect(
        git(
          "-c",
          "user.name=Synthetic QA",
          "-c",
          "user.email=qa@example.invalid",
          "-c",
          "commit.gpgsign=false",
          "commit",
          "--quiet",
          "-m",
          "fixture: commit dictionary",
        ).status,
      ).toBe(0);
    });

    it("keeps the predecessor when the dictionary candidate is committed", () => {
      withoutPrivateEnvironment(() => {
        const { calls, spawn } = recorder();
        expect(
          copiedRunProfile({
            profile: "development",
            command: ["next", "dev"],
            env: {},
            spawn,
          }),
        ).toBe(0);
        expect(calls[0].env.CONTENT_PREVIOUS_DICTIONARY_REVISION).toBe(
          fixture.pins.previousDictionaryRevision,
        );
      });
    });
  });

  it("rejects conflicting explicit inputs without guessing a replacement", () => {
    withoutPrivateEnvironment(() => {
      const { calls, spawn } = recorder();
      expect(
        copiedRunProfile({
          profile: "development",
          command: ["next", "dev"],
          previousDictionaryRevision: fixture.pins.previousDictionaryRevision,
          env: { CONTENT_PREVIOUS_DICTIONARY_REVISION: "0".repeat(40) },
          spawn,
        }),
      ).toBe(1);
      expect(calls).toEqual([]);
    });
  });

  it("still requires explicit production pins", () => {
    withoutPrivateEnvironment(() => {
      const { calls, spawn } = recorder();
      expect(
        copiedRunProfile({
          profile: "production",
          command: ["next", "build"],
          env: {},
          spawn,
        }),
      ).toBe(1);
      expect(calls).toEqual([]);
    });
  });

  it.each([null, "", "invalid", "A".repeat(40)])(
    "rejects an explicit invalid development revision %j",
    (revision) => {
      withoutPrivateEnvironment(() => {
        const { calls, spawn } = recorder();
        expect(
          copiedRunProfile({
            profile: "development",
            command: ["next", "dev"],
            previousDictionaryRevision: revision,
            env: {},
            spawn,
          }),
        ).toBe(1);
        expect(calls).toEqual([]);
      });
    },
  );

  it("does not start without Git history", () => {
    withoutPrivateEnvironment(() => {
      const gitDir = path.join(fixture.root, ".git");
      const held = path.join(fixture.root, ".git-held");
      fs.renameSync(gitDir, held);
      try {
        const { calls, spawn } = recorder();
        expect(
          copiedRunProfile({
            profile: "development",
            command: ["next", "dev"],
            env: {},
            spawn,
          }),
        ).toBe(1);
        expect(calls).toEqual([]);
      } finally {
        fs.renameSync(held, gitDir);
      }
    });
  });
});

describe("run-content-profile", () => {
  it("gives preflight and the command the same BLOG_ENV", () => {
    const { calls, spawn } = recorder();
    const status = runProfile({
      profile: "production",
      command: ["next", "build"],
      env: { PATH: "/bin" },
      spawn,
      preflightPath: "/stub/preflight.mjs",
    });

    expect(status).toBe(0);
    expect(calls.map(({ command, args }) => [command, ...args])).toEqual([
      [process.execPath, "/stub/preflight.mjs"],
      ["next", "build"],
    ]);
    expect(calls.map(({ env }) => env.BLOG_ENV)).toEqual([
      "production",
      "production",
    ]);
    expect(calls[0].env.CONTENT_EXPECTED_CLASSIFICATION_SHA256).toBe(
      fixture.pins.expectedClassificationSha256,
    );
    for (const key of [...pinKeys, "CONTENT_SOURCE_ROOT"])
      expect(calls[1].env[key]).toBeUndefined();
    expect(calls[0].env.PATH).toBe(calls[1].env.PATH);
  });

  it("copies the disclosure and metadata import closure into a run workspace", () => {
    const tmpRoot = fs.mkdtempSync(path.join(fixture.root, "disclosure-copy-"));
    temporaryRoots.push(tmpRoot);
    const { dir } = createRunWorkspace({
      profile: "production",
      repoRoot: fixture.root,
      tmpRoot,
    });
    const moduleUrl = pathToFileURL(
      path.join(dir, "scripts/lib/content/content-knowledge-disclosure.mjs"),
    ).href;
    const searchSettingsUrl = pathToFileURL(
      path.join(dir, "src/lib/config/search-settings.ts"),
    ).href;
    const metadataUrl = pathToFileURL(
      path.join(dir, "scripts/validate/content/validate-metadata.mjs"),
    ).href;
    expect(fs.existsSync(path.join(dir, "20_ZK"))).toBe(false);
    const result = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `await import(${JSON.stringify(moduleUrl)}); const { normalizeSearchRuntimeConfig } = await import(${JSON.stringify(searchSettingsUrl)}); if (normalizeSearchRuntimeConfig({limit: 2}).limit !== 2) throw new Error("search settings copy is invalid"); const { validateMetadata } = await import(${JSON.stringify(metadataUrl)}); const result = validateMetadata({ contentDir: ${JSON.stringify(path.join(dir, "content"))}, quiet: true }); if (!result.files.length) throw new Error("metadata copy checked no files");`,
      ],
      { env: CLEAN_ENV, encoding: "utf8" },
    );
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it("exits 2 without spawning when the parent BLOG_ENV conflicts", () => {
    const { calls, spawn } = recorder();
    expect(
      runProfile({
        profile: "production",
        command: ["next", "build"],
        env: { BLOG_ENV: "development" },
        spawn,
      }),
    ).toBe(2);
    expect(calls).toEqual([]);
  });

  it("exits 2 without spawning for an unknown profile", () => {
    const { calls, spawn } = recorder();
    expect(
      runProfile({
        profile: "prod",
        command: ["next", "build"],
        env: {},
        spawn,
      }),
    ).toBe(2);
    expect(calls).toEqual([]);
  });

  it("stops at a failing preflight and returns its exit code", () => {
    const calls: string[] = [];
    const status = runProfile({
      profile: "development",
      command: ["next", "dev"],
      env: {},
      spawn: (command: string) => {
        calls.push(command);
        return { status: 7 };
      },
    });
    expect(status).toBe(7);
    expect(calls).toEqual([process.execPath]);
  });

  it("never adds NODE_ENV", () => {
    expect(buildChildEnv({ PATH: "/bin" }, "development")).toEqual({
      PATH: `${WEB_BIN}${path.delimiter}/bin`,
      BLOG_ENV: "development",
    });
    expect(
      buildChildEnv({ NODE_ENV: "production" }, "development").NODE_ENV,
    ).toBe("production");
  });

  it("puts web/node_modules/.bin first on the child PATH, as npm run does", () => {
    expect(buildChildEnv({}, "production").PATH).toBe(WEB_BIN);
    expect(
      buildChildEnv({ PATH: `/usr/bin${path.delimiter}/bin` }, "production")
        .PATH,
    ).toBe(`${WEB_BIN}${path.delimiter}/usr/bin${path.delimiter}/bin`);
  });

  // Regression: a spread Windows env carries `Path`, not `PATH`; the child
  // must keep using that same key or it loses everything but node_modules/.bin.
  it("prepends to the platform PATH key on a case-insensitive PATH env", () => {
    const child = buildChildEnv({ Path: "C:\\Windows" }, "production");
    expect(child.Path).toBe(`${WEB_BIN}${path.delimiter}C:\\Windows`);
    expect(child.PATH).toBeUndefined();
  });

  // Regression: outside `npm run`, `-- next build` failed with spawnSync ENOENT.
  it("resolves a package binary by name outside npm run", () => {
    const root = fs.mkdtempSync(path.join(fixture.root, "children-"));
    temporaryRoots.push(root);
    const gitName = process.platform === "win32" ? "git.exe" : "git";
    const gitDirectory = Object.entries(CLEAN_ENV)
      .filter(([key]) => key.toLowerCase() === "path")
      .flatMap(([, value]) => (value ?? "").split(path.delimiter))
      .find((directory) => fs.existsSync(path.join(directory, gitName)));
    if (!gitDirectory)
      throw new Error("git is required for fixture history verification");
    const narrowEnv: Env & { NODE_ENV: "test" } = {
      ...Object.fromEntries(
        Object.entries(CLEAN_ENV).filter(
          ([key]) => key.toLowerCase() !== "path",
        ),
      ),
      NODE_ENV: "test",
    };
    const systemRoot = process.env.SystemRoot;
    narrowEnv.PATH = [
      path.dirname(process.execPath),
      gitDirectory,
      ...(process.platform === "win32" && systemRoot
        ? [path.join(systemRoot, "System32")]
        : []),
    ].join(path.delimiter);
    const stub = path.join(root, "preflight.mjs");
    fs.writeFileSync(stub, "");
    const driver = [
      `import { runProfile } from ${JSON.stringify(pathToFileURL(WRAPPER).href)};`,
      "process.exitCode = runProfile({",
      '  profile: "development",',
      '  command: ["prettier", "--version"],',
      `  preflightPath: ${JSON.stringify(stub)},`,
      "});",
    ].join("\n");

    const result = spawnSync(
      process.execPath,
      ["--input-type=module", "-e", driver],
      {
        // Git verifies fixture history; prettier must come from node_modules/.bin.
        env: narrowEnv,
        encoding: "utf8",
      },
    );

    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    expect(result.stdout).toMatch(/^\d+\.\d+\.\d+/u);
  });

  it("preserves shim arguments and nonzero status without interpreting shell metacharacters", () => {
    const root = fs.mkdtempSync(path.join(fixture.root, "owned shim space-"));
    temporaryRoots.push(root);
    const bin = path.join(root, "node_modules/.bin");
    fs.mkdirSync(bin, { recursive: true });
    const recorded = path.join(root, "recorded arguments.json");
    const sentinel = path.join(root, "owned sentinel.txt");
    const recorderFile = path.join(root, "argument recorder.mjs");
    const shim = path.join(bin, "task8-argument-recorder.cmd");
    const preflight = path.join(root, "preflight.mjs");
    fs.writeFileSync(preflight, "");
    fs.writeFileSync(sentinel, "owned sentinel\n");
    fs.writeFileSync(
      recorderFile,
      [
        'import fs from "node:fs";',
        `fs.writeFileSync(${JSON.stringify(recorded)}, JSON.stringify(process.argv.slice(2)));`,
        "process.exitCode = 23;",
      ].join("\n"),
    );
    fs.writeFileSync(
      shim,
      `@echo off\r\n"${process.execPath}" "${recorderFile}" %*\r\nexit /b %errorlevel%\r\n`,
    );
    const args = [
      "invented value with spaces",
      'invented "quoted" value',
      "C:\\invented path\\tail\\",
      "&|<>^()%!",
      `& echo interpreted > "${sentinel}" &`,
    ];
    const command =
      process.platform === "win32"
        ? [shim, ...args]
        : [process.execPath, recorderFile, ...args];

    const status = runProfile({
      profile: "development",
      command,
      env: CLEAN_ENV,
      preflightPath: preflight,
    });

    expect(status).toBe(23);
    expect(JSON.parse(fs.readFileSync(recorded, "utf8"))).toEqual(args);
    expect(fs.readFileSync(sentinel, "utf8")).toBe("owned sentinel\n");
  });

  // Regression for the npm lifecycle bug: `predev`/`prebuild` gave BLOG_ENV
  // to the preflight child only, so the sibling Next process saw it unset.
  it("reaches both real child processes when the parent has no BLOG_ENV", () => {
    const root = fs.mkdtempSync(path.join(fixture.root, "children-"));
    temporaryRoots.push(root);
    const stub = path.join(root, "preflight.mjs");
    fs.writeFileSync(
      stub,
      "process.stdout.write(`preflight:${process.env.BLOG_ENV}\\n`);\n",
    );
    expect(CLEAN_ENV.BLOG_ENV).toBeUndefined();
    const children: ReturnType<typeof spawnSync>[] = [];
    const status = copiedRunProfile({
      profile: "production",
      command: [
        process.execPath,
        "-e",
        "process.stdout.write(process.env.BLOG_ENV)",
      ],
      env: CLEAN_ENV,
      preflightPath: stub,
      spawn(command: string, args: string[], options: object) {
        const child = spawnSync(command, args, {
          ...options,
          stdio: "pipe",
          encoding: "utf8",
        });
        children.push(child);
        return child;
      },
    });

    expect(status).toBe(0);
    expect(children).toHaveLength(2);
    expect(children.map((child) => child.stderr).join("")).toBe("");
    expect(children.map((child) => child.stdout).join("")).toBe(
      "preflight:production\nproduction",
    );
  });

  it("exits 2 from the real CLI on a profile conflict before any child runs", () => {
    const result = spawnSync(
      process.execPath,
      [
        WRAPPER,
        "--profile",
        "production",
        "--",
        process.execPath,
        "-e",
        "process.stdout.write('ran')",
      ],
      {
        env: { ...CLEAN_ENV, BLOG_ENV: "development" },
        encoding: "utf8",
      },
    );
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toMatch(/BLOG_ENV/u);
  });

  it("runs --in-place development through runProfile, never a workspace", () => {
    const inPlace: unknown[] = [];
    const inWorkspace: unknown[] = [];
    const status = main(
      ["--profile", "development", "--in-place", "--", "next", "dev"],
      {
        inPlace: (options: unknown) => (inPlace.push(options), 0),
        inWorkspace: (options: unknown) => (inWorkspace.push(options), 0),
      },
    );
    expect(status).toBe(0);
    expect(inPlace).toEqual([
      { profile: "development", command: ["next", "dev"] },
    ]);
    expect(inWorkspace).toEqual([]);
  });

  it("runs without --in-place in a workspace", () => {
    const inPlace: unknown[] = [];
    const inWorkspace: unknown[] = [];
    main(["--profile", "production", "--", "next", "build"], {
      inPlace: (options: unknown) => (inPlace.push(options), 0),
      inWorkspace: (options: unknown) => (inWorkspace.push(options), 0),
    });
    expect(inPlace).toEqual([]);
    expect(inWorkspace).toEqual([
      { profile: "production", command: ["next", "build"] },
    ]);
  });

  it("exits 2 from the real CLI for --in-place with production", () => {
    const result = spawnSync(
      process.execPath,
      [
        WRAPPER,
        "--profile",
        "production",
        "--in-place",
        "--",
        process.execPath,
        "-e",
        "process.stdout.write('ran')",
      ],
      { env: CLEAN_ENV, encoding: "utf8" },
    );
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toMatch(/--in-place/u);
  });

  it("exits 2 from the real CLI on a CONTENT_ROOT override", () => {
    // Outside the repository, so even a wrapper without the guard stops at
    // its input check and never validates or builds.
    const outside = path.join(os.tmpdir(), "content-root-override");
    const result = spawnSync(
      process.execPath,
      [
        WRAPPER,
        "--profile",
        "production",
        "--",
        process.execPath,
        "-e",
        "process.stdout.write('ran')",
      ],
      { env: { ...CLEAN_ENV, CONTENT_ROOT: outside }, encoding: "utf8" },
    );
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain(
      "CONTENT_ROOT override must be an in-repository fixture root",
    );
  });

  it("exits 2 from the real CLI when the arguments are malformed", () => {
    const result = spawnSync(
      process.execPath,
      [WRAPPER, "--profile", "production"],
      { env: CLEAN_ENV, encoding: "utf8" },
    );
    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
  });
});

describe("isolated run settlement", () => {
  const runs = () => fs.mkdtempSync(path.join(os.tmpdir(), "profile-runs-"));
  const make = (root: string, name: string, files: string[]) => {
    const dir = path.join(root, name);
    fs.mkdirSync(dir, { recursive: true });
    for (const file of files) fs.writeFileSync(path.join(dir, file), "{}");
    return dir;
  };

  it("marks a failed run with why it stays and when it goes", () => {
    const root = runs();
    const failed = make(root, "production-aaaaaa", [
      "manifest.json",
      "package.json",
    ]);
    settleProfileRun(
      { status: 1, manifestPath: path.join(failed, "manifest.json") },
      {
        profile: "production",
        runsRoot: root,
        now: new Date("2026-11-24T00:00:00Z"),
      },
    );
    const marker = JSON.parse(
      fs.readFileSync(path.join(failed, "failed.json"), "utf8"),
    );
    expect(marker).toMatchObject({
      profile: "production",
      failed_at: "2026-11-24T00:00:00.000Z",
    });
    expect(marker.removed_when).toMatch(/next successful production run/u);
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("a successful run removes earlier finished runs of its profile only", () => {
    const root = runs();
    const oldReceipt = make(root, "production-bbbbbb", ["manifest.json"]);
    const oldFailure = make(root, "production-cccccc", [
      "manifest.json",
      "failed.json",
      "content",
    ]);
    const running = make(root, "production-dddddd", [
      "manifest.json",
      "package.json",
    ]);
    const otherProfile = make(root, "development-eeeeee", ["manifest.json"]);
    const stray = make(root, "notes", ["manifest.json"]);
    const own = make(root, "production-ffffff", ["manifest.json"]);
    settleProfileRun(
      { status: 0, manifestPath: path.join(own, "manifest.json") },
      { profile: "production", runsRoot: root },
    );
    expect(fs.existsSync(oldReceipt)).toBe(false);
    expect(fs.existsSync(oldFailure)).toBe(false);
    for (const kept of [running, otherProfile, stray, own])
      expect(fs.existsSync(kept)).toBe(true);
    fs.rmSync(root, { recursive: true, force: true });
  });

  it("ignores a result whose manifest lies outside the runs root", () => {
    const root = runs();
    const elsewhere = runs();
    const dir = make(elsewhere, "production-gggggg", ["manifest.json"]);
    const keep = make(root, "production-hhhhhh", ["manifest.json"]);
    settleProfileRun(
      { status: 0, manifestPath: path.join(dir, "manifest.json") },
      { profile: "production", runsRoot: root },
    );
    expect(fs.existsSync(keep)).toBe(true);
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(elsewhere, { recursive: true, force: true });
  });
});
