import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import {
  collectBrokenInternalLinks,
  collectVaultPathLeaks,
  routePathFromHtmlFile,
} from "../../../scripts/validate/export/validate-export-links.mjs";
import { createPublicBoundaryContext } from "../../../scripts/lib/content/public-content-boundary.mjs";

const temporaryRoots: string[] = [];

function createExportRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "export-links-"));
  temporaryRoots.push(root);
  return root;
}

function writeHtml(root: string, relativePath: string, body: string): void {
  const target = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body, "utf8");
}

function writeExportFile(
  root: string,
  relativePath: string,
  body: string | Buffer,
): void {
  const target = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
}

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

describe("export-wide internal-link validation", () => {
  it("maps exported index and standalone HTML files to public routes", () => {
    const root = "/tmp/out";

    expect(routePathFromHtmlFile(root, "/tmp/out/index.html")).toBe("/");
    expect(routePathFromHtmlFile(root, "/tmp/out/posts/index.html")).toBe(
      "/posts/",
    );
    expect(routePathFromHtmlFile(root, "/tmp/out/404.html")).toBe("/404.html");
  });

  it("reports missing page destinations with their source route", async () => {
    const root = createExportRoot();
    writeHtml(
      root,
      "index.html",
      '<main><a href="/posts/">Posts</a><a href="/tags/missing/">Missing</a></main>',
    );
    writeHtml(root, "posts/index.html", '<main><a href="../">Home</a></main>');

    await expect(collectBrokenInternalLinks(root)).resolves.toEqual([
      {
        source: "/",
        target: "/tags/missing/",
      },
    ]);
  });

  it("accepts query and fragment variants while ignoring external protocols", async () => {
    const root = createExportRoot();
    writeHtml(
      root,
      "index.html",
      [
        '<a href="/search/?q=react#results">Search</a>',
        '<a href="#main-content">Skip</a>',
        '<a href="mailto:hello@example.com">Mail</a>',
        '<a href="https://example.com/">External</a>',
      ].join(""),
    );
    writeHtml(root, "search/index.html", "<main>Search</main>");

    await expect(collectBrokenInternalLinks(root)).resolves.toEqual([]);
  });
});

// No exported page or RSC payload names a private Vault path.
describe("export-wide Vault path check", () => {
  it("detects deeply encoded private paths", async () => {
    const root = createExportRoot();
    let value = "20_ZK%2F23_Permanent%2Fsynthetic.md";
    for (let i = 0; i < 6; i++) value = value.replaceAll("%", "%25");
    writeExportFile(root, "encoded.txt", value);
    const leaks = await collectVaultPathLeaks(root);
    expect(leaks.some((leak) => leak.file === "encoded.txt")).toBe(true);
  });
  it("flags a generated link to this repository's file or the checkout path (Q04-T25)", async () => {
    const root = createExportRoot();
    const boundaryContext = createPublicBoundaryContext({
      root: "/fixture/current",
      origins: ["example/blog-data"],
    });
    writeExportFile(
      root,
      "edit.html",
      '<a href="https://github.com/example/blog-data/blob/main/docs/guide.md">Edit</a>',
    );
    writeExportFile(
      root,
      "path.json",
      '{"source":"/fixture/current/content/x.md"}',
    );
    writeExportFile(
      root,
      "fine.html",
      '<a href="https://github.com/example/blog-data">Repo</a> <a href="https://github.com/other/blog-data/blob/main/docs/guide.md">Other</a> <code>.claude/</code>',
    );
    const leaks = await collectVaultPathLeaks(root, { boundaryContext });
    expect(leaks).toEqual(
      expect.arrayContaining([
        { file: "edit.html", path: "[repository file]" },
        { file: "path.json", path: "[checkout path]" },
      ]),
    );
    expect(leaks.some((leak) => leak.file === "fine.html")).toBe(false);
  });
  it("detects a private path despite invalid UTF-8 in the same percent group", async () => {
    const root = createExportRoot();
    writeExportFile(root, "bad.txt", "%32%30%5F%5A%4B%2F%ED%A0%80private.md");
    expect(
      (await collectVaultPathLeaks(root)).some(
        (leak) => leak.file === "bad.txt",
      ),
    ).toBe(true);
  });
  it("permits public URL examples but never exempts private markers", async () => {
    const root = createExportRoot();
    writeExportFile(
      root,
      "public.txt",
      "https://example.org/docs/20_ZK/example.md",
    );
    writeExportFile(
      root,
      "public-prose.txt",
      "File: see https://example.org/docs/20_ZK/example.md",
    );
    writeExportFile(
      root,
      "private.txt",
      "https://example.org/docs/secret-marker",
    );
    writeExportFile(
      root,
      "actual.txt",
      "https://example.org/?source=30_PARA/project/private.md",
    );
    writeExportFile(
      root,
      "suffix.txt",
      "https://example.org/30_PARA/project/private.md.example",
    );
    writeExportFile(
      root,
      "nested.txt",
      "https://example.org/30_PARA/project/private.md/extra",
    );
    writeExportFile(
      root,
      "case.txt",
      "https://example.org/30_para/project/private.md",
    );
    writeExportFile(
      root,
      "punctuation.txt",
      "https://example.org/30_PARA/note%231.md",
    );
    writeExportFile(
      root,
      "dot-segment.txt",
      "https://example.org/30_PARA/other/../project/private.md",
    );
    writeExportFile(
      root,
      "dot-query.txt",
      "https://example.org/?path=30_PARA/other/../project/private.md",
    );
    writeExportFile(
      root,
      "dot-fragment.txt",
      "https://example.org/#path=30_PARA/other/../project/private.md",
    );
    writeExportFile(
      root,
      "public-ip.txt",
      "https://8.8.8.8/docs/20_ZK/example.md",
    );
    const leaks = await collectVaultPathLeaks(root, {
      privateMarkers: ["secret-marker"],
      knownPrivatePaths: ["30_PARA/project/private.md", "30_PARA/note#1.md"],
    });
    expect(leaks.some((leak) => leak.file === "public.txt")).toBe(false);
    expect(leaks.some((leak) => leak.file === "public-prose.txt")).toBe(false);
    expect(leaks.some((leak) => leak.file === "private.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "actual.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "suffix.txt")).toBe(false);
    expect(leaks.some((leak) => leak.file === "nested.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "case.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "punctuation.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "dot-segment.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "dot-query.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "dot-fragment.txt")).toBe(true);
    expect(leaks.some((leak) => leak.file === "public-ip.txt")).toBe(false);
  });
  it("rejects a hard-linked output before reading its bytes", async () => {
    const root = createExportRoot();
    writeExportFile(root, "source.txt", "public");
    fs.linkSync(path.join(root, "source.txt"), path.join(root, "linked.txt"));
    await expect(collectVaultPathLeaks(root)).rejects.toThrow();
  });

  it("rejects a private path whose encoding exceeds the limit", async () => {
    const root = createExportRoot();
    let value = "20_ZK%2F23_Permanent%2Fsynthetic.md";
    for (let i = 0; i < 10; i++) value = value.replaceAll("%", "%25");
    writeExportFile(root, "encoded.txt", value);
    await expect(collectVaultPathLeaks(root)).rejects.toThrow();
  });

  it("does not exempt local or embedded private locators as external URLs", async () => {
    const root = createExportRoot();
    writeExportFile(root, "local.txt", "http://localhost/20_ZK/private.md");
    writeExportFile(
      root,
      "slash-prefix.txt",
      "file: /https://example.org/20_ZK/private.md",
    );
    writeExportFile(
      root,
      "space-prefix.txt",
      "file:foo%20bar%20https://example.org/20_ZK/private.md",
    );
    writeExportFile(
      root,
      "path-prefix.txt",
      "file:/foo/https://example.org/20_ZK/private.md",
    );
    writeExportFile(
      root,
      "tab-prefix.txt",
      "file:\thttps://example.org/20_ZK/private.md",
    );
    writeExportFile(
      root,
      "nested-prefix.txt",
      "file:///https://example.org/20_ZK/private.md",
    );
    writeExportFile(
      root,
      "utf16be.bin",
      Buffer.from("30_PARA/secret.md", "utf16le").swap16(),
    );
    writeExportFile(
      root,
      "prefix.txt",
      "file:https://example.org/20_ZK/private.md",
    );
    writeExportFile(
      root,
      "invalid.txt",
      "xhttps://example.org/20_ZK/private.md",
    );
    writeExportFile(
      root,
      "loopback.txt",
      "https://localhost./20_ZK/private.md",
    );
    writeExportFile(
      root,
      "embedded.txt",
      "https://example.org/file:/20_ZK/private.md",
    );
    const leaks = await collectVaultPathLeaks(root, { knownPrivatePaths: [] });
    expect(leaks.map((leak) => leak.file).sort()).toEqual([
      "embedded.txt",
      "invalid.txt",
      "local.txt",
      "loopback.txt",
      "nested-prefix.txt",
      "path-prefix.txt",
      "prefix.txt",
      "slash-prefix.txt",
      "space-prefix.txt",
      "tab-prefix.txt",
      "utf16be.bin",
    ]);
  });
  it("reports HTML, .txt and JSON files that contain a Vault-root path", async () => {
    const root = createExportRoot();
    writeHtml(root, "index.html", "<p>clean</p>");
    writeHtml(root, "blog/x/index.html", "<li>30_PARA/31_Projects/P-x.md</li>");
    writeHtml(root, "blog/x/index.txt", '1:"20_ZK/23_Permanent/ZK-x.md"');
    writeHtml(root, "search-index.json", '[{"content":"see 10_Inbox/raw.md"}]');

    expect(await collectVaultPathLeaks(root)).toEqual([
      { file: "blog/x/index.html", path: "30_PARA/31_Projects/P-x.md" },
      { file: "blog/x/index.txt", path: "20_ZK/23_Permanent/ZK-x.md" },
      { file: "search-index.json", path: "10_Inbox/raw.md" },
    ]);
  });

  it("passes an export without Vault paths", async () => {
    const root = createExportRoot();
    writeHtml(root, "index.html", "<p>see /posts/x/</p>");
    expect(await collectVaultPathLeaks(root)).toEqual([]);
  });

  it("scans every exported file and filename, including assets and logs", async () => {
    const root = createExportRoot();
    writeExportFile(root, "app/page.js", "20_ZK/23_Permanent/ZK-x.md");
    writeExportFile(
      root,
      "assets/logo.bin",
      Buffer.from([0, 1, ...Buffer.from("60_Assets/private.png"), 255]),
    );
    writeExportFile(root, "logs/build.log", "00_System/private.md");
    writeExportFile(root, "notes/50_Calendar/private.txt", "clean");

    expect(await collectVaultPathLeaks(root)).toEqual([
      { file: "app/page.js", path: "20_ZK/23_Permanent/ZK-x.md" },
      { file: "assets/logo.bin", path: "60_Assets/private.png" },
      { file: "logs/build.log", path: "00_System/private.md" },
      {
        file: "notes/50_Calendar/private.txt",
        path: "50_Calendar/private.txt",
      },
    ]);
  });

  it("finds percent, JSON, HTML and repeated encodings in export payloads", async () => {
    const root = createExportRoot();
    writeExportFile(root, "a.rsc", "20_ZK%252F23_Permanent%252Fnote.md");
    writeExportFile(
      root,
      "b.json",
      String.raw`{"path":"30_PARA\u002fprivate.md"}`,
    );
    writeExportFile(root, "c.xml", "40_Journal&#x2F;private.md");
    writeExportFile(root, "d.html", "50_Calendar&sol;private.md");
    writeExportFile(root, "e.js", "10_Inbox\\/private.md");

    expect(await collectVaultPathLeaks(root)).toEqual([
      { file: "a.rsc", path: "20_ZK/23_Permanent/note.md" },
      { file: "b.json", path: "30_PARA/private.md" },
      { file: "c.xml", path: "40_Journal/private.md" },
      { file: "d.html", path: "50_Calendar/private.md" },
      { file: "e.js", path: "10_Inbox/private.md" },
    ]);
  });

  it("fails the CLI without printing private paths or broken-link locations", () => {
    const root = createExportRoot();
    const sourceRoot = createExportRoot();
    writeExportFile(
      sourceRoot,
      "20_ZK/23_Permanent/note.md",
      "Synthetic private note.",
    );
    writeExportFile(
      sourceRoot,
      "config/content/content-classification-dictionary.json",
      "{}",
    );
    const privatePath = "20_ZK/23_Permanent/private-marker.md";
    const privateExtension = "q7z";
    writeExportFile(root, "assets/secret.bin", privatePath);
    writeExportFile(root, `assets/20_ZK/private.${privateExtension}`, "clean");
    writeHtml(root, "index.html", `<a href="/${privatePath}">Broken</a>`);
    const script = path.resolve(
      process.cwd(),
      "scripts/validate/export/validate-export-links.mjs",
    );

    const result = spawnSync(process.execPath, [script, root], {
      encoding: "utf8",
      env: { ...process.env, CONTENT_SOURCE_ROOT: sourceRoot },
    });
    const output = `${result.stdout}${result.stderr}`;
    expect(result.status).toBe(1);
    expect(output).toContain("private path(s)");
    expect(output).toContain("broken source/destination pairs");
    expect(output).not.toContain(privatePath);
    expect(output).not.toContain("20_ZK");
    expect(output).not.toContain("private-marker");
    expect(output).not.toContain(privateExtension);
  });

  it("normalizes private Windows roots before checking decoded payloads", async () => {
    const root = createExportRoot();
    writeExportFile(
      root,
      "payload.txt",
      String.raw`{"root":"D:\\private-donor"}`,
    );
    expect(
      await collectVaultPathLeaks(root, {
        privateMarkers: [String.raw`D:\private-donor`],
      }),
    ).toEqual([{ file: "payload.txt", path: "[private provenance]" }]);
  });

  it("treats private marker punctuation literally without matching public near misses", async () => {
    const root = createExportRoot();
    const marker = "D:/private-donor[review](2026)+";
    writeExportFile(root, "private.json", JSON.stringify({ root: marker }));
    writeExportFile(root, "public.txt", "D:/private-donorr202666");
    expect(
      await collectVaultPathLeaks(root, { privateMarkers: [marker] }),
    ).toEqual([{ file: "private.json", path: "[private provenance]" }]);
  });
});
