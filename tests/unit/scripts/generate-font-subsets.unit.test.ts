import { describe, expect, it, afterEach } from "vitest";
import fs from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

import {
  checkFontDelivery,
  collectRequiredCodePoints,
} from "../../../scripts/build/generate-font-subsets.mjs";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});
function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "font-input-"));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "font-outside-"));
  roots.push(root, outside);
  fs.writeFileSync(path.join(root, "public.md"), "가A");
  fs.writeFileSync(path.join(outside, "private.md"), "外");
  return { root, outside };
}

function fontWorkspace() {
  const { root, outside } = fixture();
  const script = path.join(root, "scripts/build/generate-font-subsets.mjs");
  fs.mkdirSync(path.dirname(script), { recursive: true });
  fs.copyFileSync(
    path.resolve("scripts/build/generate-font-subsets.mjs"),
    script,
  );
  fs.copyFileSync(
    path.resolve("scripts/build/asset-copy-path.mjs"),
    path.join(path.dirname(script), "asset-copy-path.mjs"),
  );
  const layout = path.join(root, "scripts/lib/workspace/repository-layout.mjs");
  fs.mkdirSync(path.dirname(layout), { recursive: true });
  fs.writeFileSync(
    layout,
    `export const REPO_ROOT = ${JSON.stringify(root)}; export const WEB_ROOT = ${JSON.stringify(root)}; export const CONFIG_ROOT = ${JSON.stringify(path.join(root, "config"))}; export const CONTENT_ROOT = ${JSON.stringify(path.join(root, "content"))};`,
  );
  const fonts = path.join(root, "src/app/fonts");
  fs.mkdirSync(fonts, { recursive: true });
  fs.mkdirSync(path.join(root, "config"), { recursive: true });
  fs.mkdirSync(path.join(root, "content"), { recursive: true });
  for (const stem of [
    "IBMPlexSansKR-Regular",
    "IBMPlexSansKR-SemiBold",
    "JetBrainsMono-Regular",
    "JetBrainsMono-SemiBold",
    "SourceSerif4-Variable",
  ]) {
    fs.writeFileSync(path.join(fonts, `${stem}.woff2`), "font");
    fs.writeFileSync(path.join(fonts, `${stem}.ttf`), "source");
  }
  fs.writeFileSync(
    path.join(fonts, "subset-codepoints.json"),
    '{"version":1,"codePoints":[]}',
  );
  return { root, outside, script, fonts };
}

describe("font source boundary", () => {
  it("rejects same-size font bytes that differ from the manifest hash", () => {
    const f = fontWorkspace();
    const stems = [
      "IBMPlexSansKR-Regular",
      "IBMPlexSansKR-SemiBold",
      "JetBrainsMono-Regular",
      "JetBrainsMono-SemiBold",
      "SourceSerif4-Variable",
    ];
    const fonts = stems.map((stem) => ({
      source: `${stem}.ttf`,
      output: `${stem}.woff2`,
      bytes: 4,
      sha256: createHash("sha256").update("font").digest("hex"),
    }));
    fs.writeFileSync(
      path.join(f.fonts, "subset-codepoints.json"),
      JSON.stringify({ version: 1, codePoints: [], fonts }),
    );
    const valid = spawnSync(process.execPath, [f.script, "--check"], {
      encoding: "utf8",
    });
    expect(valid.status).toBe(0);
    fs.writeFileSync(path.join(f.fonts, "IBMPlexSansKR-Regular.woff2"), "evil");
    const result = spawnSync(process.execPath, [f.script, "--check"], {
      encoding: "utf8",
    });
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain(
      "Font manifest does not match delivered files.",
    );
  });

  it("restores previous files if a later output rename fails", () => {
    const f = fontWorkspace();
    const tool = `const fs = require('node:fs'); const out = process.argv.find(x => x.startsWith('--output-file=')); fs.writeFileSync(out.slice('--output-file='.length), 'generated');`;
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".ttf")))
      fs.writeFileSync(path.join(f.fonts, name), tool);
    const preload = path.join(f.root, "rename-fail.cjs");
    fs.writeFileSync(
      preload,
      `const fs = require('node:fs'); const orig = fs.renameSync; let n = 0; fs.renameSync = function(...args) { if (String(args[1]).endsWith('.woff2') && ++n === 2) { const e = new Error('INJECTED'); e.code = 'EIO'; throw e; } return orig.apply(this, args); };`,
    );
    const result = spawnSync(process.execPath, [f.script], {
      encoding: "utf8",
      env: {
        ...process.env,
        NODE_OPTIONS: `--require=${JSON.stringify(preload)}`,
        PYFTSUBSET_BIN: process.execPath,
      },
    });
    expect(result.status).not.toBe(0);
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".woff2")))
      expect(fs.readFileSync(path.join(f.fonts, name), "utf8")).toBe("font");
    expect(
      fs.readFileSync(path.join(f.fonts, "subset-codepoints.json"), "utf8"),
    ).toBe('{"version":1,"codePoints":[]}');
    expect(
      fs.readdirSync(f.fonts).some((value) => value.startsWith(".font-stage-")),
    ).toBe(false);
  });
  it("publishes a complete successful generated font set from verified snapshots", () => {
    const f = fontWorkspace();
    const tool = `const fs = require('node:fs'); const out = process.argv.find(x => x.startsWith('--output-file=')); fs.writeFileSync(out.slice('--output-file='.length), 'generated');`;
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".ttf")))
      fs.writeFileSync(path.join(f.fonts, name), tool);
    const result = spawnSync(process.execPath, [f.script], {
      encoding: "utf8",
      env: { ...process.env, PYFTSUBSET_BIN: process.execPath },
    });
    expect(result.status).toBe(0);
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".woff2")))
      expect(fs.readFileSync(path.join(f.fonts, name), "utf8")).toBe(
        "generated",
      );
    expect(
      JSON.parse(
        fs.readFileSync(path.join(f.fonts, "subset-codepoints.json"), "utf8"),
      ).fonts,
    ).toHaveLength(5);
    expect(
      fs.readdirSync(f.fonts).some((value) => value.startsWith(".font-stage-")),
    ).toBe(false);
  });

  it("leaves every existing output untouched when a font conversion fails", () => {
    const f = fontWorkspace();
    const tool = `const fs = require('node:fs'); const path = require('node:path'); if (path.basename(process.argv[1]).startsWith('JetBrainsMono-Regular')) { console.error('PRIVATE_TOOL_DIAGNOSTIC'); process.exit(1); } const out = process.argv.find(x => x.startsWith('--output-file=')); fs.writeFileSync(out.slice('--output-file='.length), 'generated');`;
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".ttf")))
      fs.writeFileSync(path.join(f.fonts, name), tool);
    const result = spawnSync(process.execPath, [f.script], {
      encoding: "utf8",
      env: { ...process.env, PYFTSUBSET_BIN: process.execPath },
    });
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).not.toContain(
      "PRIVATE_TOOL_DIAGNOSTIC",
    );
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".woff2")))
      expect(fs.readFileSync(path.join(f.fonts, name), "utf8")).toBe("font");
    expect(
      fs.readFileSync(path.join(f.fonts, "subset-codepoints.json"), "utf8"),
    ).toBe('{"version":1,"codePoints":[]}');
  });

  it("rejects a source changed during conversion before replacing outputs", () => {
    const f = fontWorkspace();
    const tool = `const fs = require('node:fs'); const path = require('node:path'); if (path.basename(process.argv[1]).startsWith('JetBrainsMono-Regular')) fs.writeFileSync(path.join(process.env.FIXTURE_FONTS, 'IBMPlexSansKR-Regular.ttf'), 'changed'); const out = process.argv.find(x => x.startsWith('--output-file=')); fs.writeFileSync(out.slice('--output-file='.length), 'generated');`;
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".ttf")))
      fs.writeFileSync(path.join(f.fonts, name), tool);
    const result = spawnSync(process.execPath, [f.script], {
      encoding: "utf8",
      env: {
        ...process.env,
        PYFTSUBSET_BIN: process.execPath,
        FIXTURE_FONTS: f.fonts,
      },
    });
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain(
      "Font file validation failed.",
    );
    for (const name of fs
      .readdirSync(f.fonts)
      .filter((value) => value.endsWith(".woff2")))
      expect(fs.readFileSync(path.join(f.fonts, name), "utf8")).toBe("font");
    expect(
      fs.readFileSync(path.join(f.fonts, "subset-codepoints.json"), "utf8"),
    ).toBe('{"version":1,"codePoints":[]}');
  });
  it.each([
    ["--check", "IBMPlexSansKR-Regular.woff2", "symlink"],
    ["--check", "subset-codepoints.json", "hardlink"],
    ["generate", "IBMPlexSansKR-Regular.ttf", "symlink"],
    ["generate", "IBMPlexSansKR-Regular.woff2", "hardlink"],
    ["generate", "subset-codepoints.json", "symlink"],
  ])(
    "fails closed for %s %s %s without changing foreign bytes",
    (mode, name, kind) => {
      const f = fontWorkspace();
      const target = path.join(f.outside, "sentinel.bin");
      fs.writeFileSync(target, "sentinel");
      const candidate = path.join(f.fonts, name);
      fs.unlinkSync(candidate);
      if (kind === "symlink") fs.symlinkSync(target, candidate, "file");
      else fs.linkSync(target, candidate);
      const result = spawnSync(
        process.execPath,
        [f.script, ...(mode === "--check" ? ["--check"] : [])],
        {
          encoding: "utf8",
          env: {
            ...process.env,
            PYFTSUBSET_BIN: path.join(f.root, "missing-font-tool"),
          },
        },
      );
      const output = `${result.stdout}${result.stderr}`;
      expect(result.status).not.toBe(0);
      expect(output).toContain("Font file validation failed.");
      expect(output).not.toContain(f.outside);
      expect(output).not.toContain("sentinel.bin");
      expect(fs.readFileSync(target, "utf8")).toBe("sentinel");
    },
  );
  it("collects public text and refuses hard-linked input", () => {
    const { root, outside } = fixture();
    expect(collectRequiredCodePoints([root])).toEqual([65, 44032]);
    fs.linkSync(path.join(outside, "private.md"), path.join(root, "linked.md"));
    expect(() => collectRequiredCodePoints([root])).toThrow();
  });
  it.each(["file", "dir"])(
    "refuses a symbolic link to a foreign %s",
    (kind) => {
      const { root, outside } = fixture();
      const target =
        kind === "file" ? path.join(outside, "private.md") : outside;
      fs.symlinkSync(
        target,
        path.join(root, kind === "file" ? "linked.md" : "linked"),
        kind === "file" ? "file" : "dir",
      );
      expect(() => collectRequiredCodePoints([root])).toThrow();
    },
  );
  it("rejects linked roots and hides input paths in its diagnostics", () => {
    const { root, outside } = fixture();
    const alias = path.join(root, "alias");
    fs.symlinkSync(outside, alias, "dir");
    expect(() => collectRequiredCodePoints([alias])).toThrow(
      "Font input validation failed.",
    );
    const script = path.join(root, "scripts/build/generate-font-subsets.mjs");
    fs.mkdirSync(path.dirname(script), { recursive: true });
    fs.copyFileSync(
      path.resolve("scripts/build/generate-font-subsets.mjs"),
      script,
    );
    fs.copyFileSync(
      path.resolve("scripts/build/asset-copy-path.mjs"),
      path.join(path.dirname(script), "asset-copy-path.mjs"),
    );
    const layout = path.join(
      root,
      "scripts/lib/workspace/repository-layout.mjs",
    );
    fs.mkdirSync(path.dirname(layout), { recursive: true });
    fs.writeFileSync(
      layout,
      `export const REPO_ROOT = ${JSON.stringify(root)}; export const WEB_ROOT = ${JSON.stringify(root)}; export const CONFIG_ROOT = ${JSON.stringify(path.join(root, "config"))}; export const CONTENT_ROOT = ${JSON.stringify(path.join(root, "content"))};`,
    );
    const fonts = path.join(root, "src/app/fonts");
    fs.mkdirSync(fonts, { recursive: true });
    fs.mkdirSync(path.join(root, "config"), { recursive: true });
    fs.mkdirSync(path.join(root, "content"), { recursive: true });
    for (const face of [
      "IBMPlexSansKR-Regular.woff2",
      "IBMPlexSansKR-SemiBold.woff2",
      "JetBrainsMono-Regular.woff2",
      "JetBrainsMono-SemiBold.woff2",
      "SourceSerif4-Variable.woff2",
    ])
      fs.writeFileSync(path.join(fonts, face), "font");
    fs.writeFileSync(
      path.join(fonts, "subset-codepoints.json"),
      '{"version":1,"codePoints":[]}',
    );
    fs.linkSync(
      path.join(outside, "private.md"),
      path.join(root, "content/private.md"),
    );
    const child = spawnSync(process.execPath, [script, "--check"], {
      encoding: "utf8",
    });
    expect(child.status).not.toBe(0);
    expect(`${child.stdout}${child.stderr}`).toContain(
      "Font input validation failed.",
    );
    expect(`${child.stdout}${child.stderr}`).not.toContain(outside);
    expect(`${child.stdout}${child.stderr}`).not.toContain("private.md");
  });
});

describe("font delivery contract", () => {
  it("keeps every shipped face within its byte budget", () => {
    const report = checkFontDelivery();
    expect(report.faces).toHaveLength(5);
    expect(report.faces.every((face) => face.file.endsWith(".woff2"))).toBe(
      true,
    );
    expect(report.maxFaceBytes).toBeLessThanOrEqual(200 * 1024);
    expect(report.bodyFaceBytes).toBeLessThanOrEqual(340 * 1024);
    expect(report.totalFaceBytes).toBeLessThanOrEqual(600 * 1024);
  });

  it("keeps the subset manifest synchronized with publishable text", () => {
    const report = checkFontDelivery();
    expect(report.manifestVersion).toBe(1);
    expect(report.manifestStale).toBe(false);
  });
});
