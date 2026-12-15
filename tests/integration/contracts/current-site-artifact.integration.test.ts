import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { collectVaultPathLeaks } from "../../../scripts/validate/export/validate-export-links.mjs";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
});

const script = path.resolve(
  "scripts/validate/export/validate-export-links.mjs",
);
const dictionaryPath = "config/content/content-classification-dictionary.json";

function privateSourceFixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-source-"));
  roots.push(root);
  const sources = [
    ["20_ZK/23_Permanent/nested/first.md", "First synthetic private source.\n"],
    ["20_ZK/23_Permanent/second.md", "Second synthetic private source.\n"],
    [dictionaryPath, '{"knowledge_areas":[{"id":"security"}]}\n'],
  ];
  for (const [relative, text] of sources) {
    const target = path.join(root, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  }
  return {
    root,
    sources,
    digests: sources.map(([, text]) =>
      createHash("sha256").update(text).digest("hex"),
    ),
  };
}

function runCli(
  args: string[],
  sourceRoot?: string,
  cli = script,
  cwd?: string,
) {
  const env = { ...process.env };
  delete env.CONTENT_SOURCE_ROOT;
  if (sourceRoot !== undefined) env.CONTENT_SOURCE_ROOT = sourceRoot;
  return spawnSync(process.execPath, [cli, ...args], {
    encoding: "utf8",
    env,
    cwd,
  });
}

describe("canonical artifact CLI private provenance", () => {
  it("detects an actual non-Permanent private file in an external URL without exposing it", () => {
    const source = privateSourceFixture();
    const privateFile = "30_PARA/31_Projects/private-example.md";
    const file = path.join(source.root, privateFile);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "Synthetic private content");
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-private-url-"));
    roots.push(out);
    fs.writeFileSync(
      path.join(out, "index.html"),
      `https://example.org/?path=${privateFile}`,
    );
    const result = runCli([out], source.root);
    expect(result.status).toBe(1);
    expect(`${result.stdout}${result.stderr}`).not.toContain(privateFile);
  });
  it("fails closed on over-encoded input and profile conflicts without disclosing it", () => {
    const source = privateSourceFixture();
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-limit-"));
    roots.push(out);
    let value = "20_ZK%2F23_Permanent%2Fsynthetic.md";
    for (let index = 0; index < 10; index++)
      value = value.replaceAll("%", "%25");
    fs.writeFileSync(path.join(out, "index.html"), value);
    const result = runCli([out], source.root);
    expect(result.status).toBe(1);
    expect(`${result.stdout}${result.stderr}`).not.toContain(value);
    const conflict = spawnSync(
      process.execPath,
      [script, "--profile", "production", out],
      {
        encoding: "utf8",
        env: {
          ...process.env,
          BLOG_ENV: "development",
          CONTENT_SOURCE_ROOT: source.root,
        },
      },
    );
    expect(conflict.status).toBe(1);
    expect(`${conflict.stdout}${conflict.stderr}`).not.toContain(source.root);
    const foreignCandidate = runCli(
      ["--profile", "production", out],
      source.root,
    );
    expect(foreignCandidate.status).toBe(1);
    expect(
      `${foreignCandidate.stdout}${foreignCandidate.stderr}`,
    ).not.toContain(source.root);
  });
  it.each([
    ["index.html", "note", "utf8"],
    ["reader/index.txt", "json-note", "utf8"],
    ["_next/static/chunk.js", "second-note", "utf16le"],
    ["search-index.json", "encoded-root", "utf8"],
    ["sitemap.xml", "html-root", "utf8"],
    ["serialized-root.json", "json-root", "utf8"],
    ["dictionary.txt", "dictionary", "utf8"],
  ] as const)(
    "fails actual CLI for private provenance in %s",
    (file, kind, encoding) => {
      const source = privateSourceFixture();
      const out = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-output-"));
      roots.push(out);
      const normalizedRoot = source.root.split(path.sep).join("/");
      const text =
        kind === "note"
          ? source.digests[0]
          : kind === "json-note"
            ? source.digests[0].replaceAll("a", "\\u0061")
            : kind === "second-note"
              ? source.digests[1]
              : kind === "dictionary"
                ? source.digests[2]
                : kind === "encoded-root"
                  ? encodeURIComponent(encodeURIComponent(normalizedRoot))
                  : kind === "json-root"
                    ? JSON.stringify(source.root)
                    : normalizedRoot.replaceAll("/", "&#47;");
      const target = path.join(out, file);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, text, encoding);
      const result = runCli([out, "--source-root", source.root]);
      const output = `${result.stdout}${result.stderr}`;
      expect(result.status).toBe(1);
      expect(output).toContain("3 source input(s)");
      expect(output).toContain("1 artifact file(s)");
      expect(output).toContain("1 private leak(s)");
      for (const value of [
        ...source.digests,
        source.root,
        normalizedRoot,
        ...source.sources.flat(),
      ])
        expect(output).not.toContain(value);
    },
  );

  it("keeps public vocabulary and unrelated hashes while consuming the environment source root", () => {
    const source = privateSourceFixture();
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-public-"));
    roots.push(out);
    fs.writeFileSync(
      path.join(out, "index.html"),
      "<p>Area: security; View: computing; 0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef.</p>",
    );
    const result = runCli([out], source.root);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("3 source input(s)");
    expect(result.stdout).toContain("1 artifact file(s)");
    expect(result.stdout).toContain("0 private leak(s)");
  });

  it("rejects conflicting or relative source roots and unknown CLI arguments", () => {
    const source = privateSourceFixture();
    const second = privateSourceFixture();
    const out = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-args-"));
    roots.push(out);
    fs.writeFileSync(path.join(out, "index.html"), "Public content.");
    for (const [args, envRoot] of [
      [[out, "--source-root", source.root], second.root],
      [[out, "--source-root", "relative-source"], undefined],
      [[out, "--unknown"], source.root],
    ] as const) {
      const result = runCli([...args], envRoot);
      expect(result.status).toBe(1);
      expect(`${result.stdout}${result.stderr}`).not.toContain(source.root);
      expect(`${result.stdout}${result.stderr}`).not.toContain(second.root);
    }
  });

  it("keeps no-argument and positional export behavior independent from the caller directory", () => {
    const source = privateSourceFixture();
    const copiedScript = path.join(
      source.root,
      "scripts/validate/export/validate-export-links.mjs",
    );
    fs.mkdirSync(path.dirname(copiedScript), { recursive: true });
    fs.copyFileSync(script, copiedScript);
    fs.copyFileSync(
      path.resolve(process.cwd(), "scripts/validate/export/export-file.mjs"),
      path.join(path.dirname(copiedScript), "export-file.mjs"),
    );
    // The CLI applies the shared public-reference boundary from the repository scripts.
    for (const shared of [
      "scripts/lib/content/public-content-boundary.mjs",
      "scripts/lib/content/authored-image-policy.mjs",
      "scripts/lib/docs/yaml-frontmatter.mjs",
      "scripts/lib/workspace/repository-layout.mjs",
    ]) {
      const target = path.join(source.root, shared);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(path.resolve(process.cwd(), shared), target);
    }
    // Its YAML reader loads packages from web; link them rather than copy them.
    // The link is removed before the recursive cleanup so it can never reach the real tree.
    const modulesLink = path.join(source.root, "node_modules");
    fs.symlinkSync(
      path.resolve(process.cwd(), "node_modules"),
      modulesLink,
      "junction",
    );
    try {
      const copiedDependency = path.join(
        source.root,
        "scripts/build/asset-copy-path.mjs",
      );
      fs.mkdirSync(path.dirname(copiedDependency), { recursive: true });
      fs.copyFileSync(
        path.resolve(process.cwd(), "scripts/build/asset-copy-path.mjs"),
        copiedDependency,
      );
      const out = path.join(source.root, "out");
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(path.join(out, "index.html"), "Public content.");
      const elsewhere = fs.mkdtempSync(
        path.join(os.tmpdir(), "artifact-caller-"),
      );
      roots.push(elsewhere);
      const noArgs = runCli([], undefined, copiedScript, elsewhere);
      expect(noArgs.status).toBe(0);
      expect(noArgs.stdout).toContain("3 source input(s)");
      fs.writeFileSync(path.join(elsewhere, "index.html"), source.digests[1]);
      const positional = runCli(
        [elsewhere],
        undefined,
        copiedScript,
        elsewhere,
      );
      expect(positional.status).toBe(1);
      expect(positional.stdout).toContain("1 private leak(s)");
      expect(`${positional.stdout}${positional.stderr}`).not.toContain(
        source.digests[1],
      );
    } finally {
      fs.unlinkSync(modulesLink);
    }
  });

  it.each(["dictionary", "source", "directory", "root"] as const)(
    "rejects a linked %s input without disclosing its target",
    (kind) => {
      const source = privateSourceFixture();
      const foreign = privateSourceFixture();
      const out = fs.mkdtempSync(path.join(os.tmpdir(), "artifact-linked-"));
      roots.push(out);
      fs.writeFileSync(path.join(out, "index.html"), "Public content.");
      let selectedRoot = source.root;
      if (kind === "dictionary" || kind === "source") {
        const relative =
          kind === "dictionary" ? dictionaryPath : source.sources[0][0];
        fs.unlinkSync(path.join(source.root, relative));
        fs.linkSync(
          path.join(foreign.root, relative),
          path.join(source.root, relative),
        );
      } else if (kind === "directory") {
        fs.symlinkSync(
          path.join(foreign.root, "20_ZK/23_Permanent"),
          path.join(source.root, "20_ZK/23_Permanent/foreign"),
          process.platform === "win32" ? "junction" : "dir",
        );
      } else {
        selectedRoot = path.join(out, "source-alias");
        fs.symlinkSync(
          source.root,
          selectedRoot,
          process.platform === "win32" ? "junction" : "dir",
        );
      }
      const result = runCli([out, "--source-root", selectedRoot]);
      expect(result.status).toBe(1);
      for (const value of [source.root, foreign.root, ...source.digests])
        expect(`${result.stdout}${result.stderr}`).not.toContain(value);
    },
  );
});

it("checks private provenance across HTML, RSC, JavaScript, search and sitemap outputs", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "current-site-artifact-"));
  roots.push(root);
  const digest =
    "b8a71d634d4ca45d8b254655a92015eaa7b15bd7d55e4de86fcbf3204637acfe";
  const cases = [
    ["index.html", digest, "utf8"],
    ["reader/index.txt", digest.replaceAll("b", "\\u0062"), "utf8"],
    ["_next/static/chunk.js", digest, "utf16le"],
    ["search-index.json", encodeURIComponent("D:/private-donor/"), "utf8"],
    ["sitemap.xml", "D:&#47;private-donor&#47;", "utf8"],
  ] as const;
  for (const [file, text, encoding] of cases) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text, encoding);
  }
  const leaks = await collectVaultPathLeaks(root, {
    privateMarkers: [digest, "D:/private-donor/"],
  });
  expect(leaks.map(({ file }: { file: string }) => file).sort()).toEqual(
    cases.map(([file]) => file).sort(),
  );
  expect(
    leaks.every(
      ({ path: value }: { path: string }) => value === "[private provenance]",
    ),
  ).toBe(true);
  for (const [file] of cases)
    fs.writeFileSync(
      path.join(root, file),
      "Public Area: security; View: computing; ordinary public prose.",
    );
  expect(
    await collectVaultPathLeaks(root, {
      privateMarkers: [digest, "D:/private-donor/"],
    }),
  ).toEqual([]);
});
