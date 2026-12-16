import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Two static exports are equivalent when their file sets match outside _next/,
// every file whose bytes cannot carry a chunk id is identical, and every HTML page
// states the same public identity. HTML, RSC payload text
// and scripts embed chunk and build ids that change between identical builds.
const BYTE_EXEMPT = new Set([".html", ".txt", ".js"]);
// Build-varying head facts: the source commit and Next's font size adjustment.
const VOLATILE_META = new Set(["blog-source-sha", "next-size-adjust"]);

// ponytail: regex over Next's own head markup, not an HTML parser; a markup change
// that reorders attributes shows up as a false difference, never a silent pass.
export function publicIdentity(html) {
  const facts = [];
  const title = /<title>([\s\S]*?)<\/title>/u.exec(html);
  if (title) facts.push(`title ${title[1]}`);
  for (const [, , name, content] of html.matchAll(
    /<meta\s+(name|property)="([^"]+)"\s+content="([^"]*)"/gu,
  )) {
    if (!VOLATILE_META.has(name)) facts.push(`meta ${name} ${content}`);
  }
  for (const [, rel, attributes] of html.matchAll(
    /<link\s+rel="(canonical|alternate)"([^>]*)>/gu,
  )) {
    facts.push(`link ${rel}${attributes.replace(/\s*\/$/u, "")}`);
  }
  for (const [, json] of html.matchAll(
    /<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gu,
  )) {
    facts.push(`ld ${json}`);
  }
  return facts.join("\n");
}

function listFiles(root) {
  return fs
    .readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path
        .relative(root, path.join(entry.parentPath, entry.name))
        .replaceAll("\\", "/"),
    )
    .filter((rel) => !rel.startsWith("_next/"))
    .sort();
}

export function compareExportTrees(first, second) {
  const a = listFiles(first);
  const b = listFiles(second);
  const inB = new Set(b);
  const inA = new Set(a);
  const violations = [
    ...a
      .filter((rel) => !inB.has(rel))
      .map((rel) => `only in first tree: ${rel}`),
    ...b
      .filter((rel) => !inA.has(rel))
      .map((rel) => `only in second tree: ${rel}`),
  ];
  const common = a.filter((rel) => inB.has(rel));
  for (const rel of common) {
    if (path.extname(rel) === ".html") {
      const read = (root) => fs.readFileSync(path.join(root, rel), "utf8");
      if (publicIdentity(read(first)) !== publicIdentity(read(second))) {
        violations.push(`public identity differs: ${rel}`);
      }
      continue;
    }
    if (BYTE_EXEMPT.has(path.extname(rel))) continue;
    const left = fs.readFileSync(path.join(first, rel));
    if (!left.equals(fs.readFileSync(path.join(second, rel)))) {
      violations.push(`content differs: ${rel}`);
    }
  }
  return { compared: common.length, violations };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [first, second] = process.argv.slice(2);
  if (!first || !second) {
    console.error("usage: compare-export-trees.mjs <first> <second>");
    process.exitCode = 2;
  } else {
    const { compared, violations } = compareExportTrees(first, second);
    for (const violation of violations) console.error(violation);
    if (violations.length > 0) process.exitCode = 1;
    else console.log(`export trees equivalent: ${compared} files compared`);
  }
}
