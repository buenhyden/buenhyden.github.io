import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { compareExportTrees } from "../../../scripts/validate/export/compare-export-trees.mjs";

const roots: string[] = [];
afterEach(() => {
  for (const root of roots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

function tree(files: Record<string, string>): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "export-tree-"));
  roots.push(root);
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return root;
}

const base = {
  "index.html": "<p>a</p>",
  "search-index.json": "[1]",
  "_next/static/chunks/a-1.js": "x",
};

describe("compareExportTrees", () => {
  it("treats chunk ids and html differences as equivalent", () => {
    const a = tree(base);
    const b = tree({
      "index.html": "<p>b</p>",
      "search-index.json": "[1]",
      "_next/static/chunks/a-2.js": "y",
    });
    expect(compareExportTrees(a, b)).toEqual({ compared: 2, violations: [] });
  });

  it("reports a differing json file", () => {
    const a = tree(base);
    const b = tree({ ...base, "search-index.json": "[2]" });
    expect(compareExportTrees(a, b).violations).toEqual([
      "content differs: search-index.json",
    ]);
  });

  it("reports a file present in one tree only outside _next", () => {
    const a = tree(base);
    const b = tree({ ...base, "sitemap.xml": "<urlset/>" });
    expect(compareExportTrees(a, b).violations).toEqual([
      "only in second tree: sitemap.xml",
    ]);
  });
  it("reports html whose canonical, alternate, meta or JSON-LD changed", () => {
    const head = (canonical: string, ld: string) =>
      `<html><head><title>T</title><link rel="canonical" href="${canonical}"/>` +
      `<link rel="alternate" hrefLang="en" href="https://x/en/"/>` +
      `<meta property="og:url" content="${canonical}"/>` +
      `<script type="application/ld+json">${ld}</script></head></html>`;
    const a = tree({
      ...base,
      "index.html": head("https://x/a/", '{"url":"https://x/a/"}'),
    });
    const b = tree({
      ...base,
      "index.html": head("https://x/b/", '{"url":"https://x/a/"}'),
    });
    const c = tree({
      ...base,
      "index.html": head("https://x/a/", '{"url":"https://x/c/"}'),
    });
    expect(compareExportTrees(a, b).violations).toEqual([
      "public identity differs: index.html",
    ]);
    expect(compareExportTrees(a, c).violations).toEqual([
      "public identity differs: index.html",
    ]);
  });

  it("ignores chunk script tags and the source sha in html", () => {
    const page = (chunk: string, sha: string) =>
      `<html><head><script src="/_next/static/chunks/${chunk}.js" async=""></script>` +
      `<meta name="blog-source-sha" content="${sha}"/>` +
      `<link rel="canonical" href="https://x/a/"/></head></html>`;
    const a = tree({ ...base, "index.html": page("a-1", "1111") });
    const b = tree({ ...base, "index.html": page("a-2", "2222") });
    expect(compareExportTrees(a, b)).toEqual({ compared: 2, violations: [] });
  });
});
