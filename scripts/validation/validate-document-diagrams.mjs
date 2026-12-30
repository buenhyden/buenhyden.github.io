#!/usr/bin/env node
/**
 * Checks the diagram blocks of docs/: the Mermaid text in the comment is the
 * source, and the SVG beside it must show the same words in both themes.
 *
 * ponytail: compares words, not arrows. An edge that is moved without a label
 * change passes, so the reviewer still compares the arrows with the source.
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MAX_NODES = 9;
const MAX_SVG_BYTES = 32 * 1024;
const BLOCK =
  /<!-- DIAGRAM:START id="([a-z0-9]+(?:-[a-z0-9]+)*)" type="([a-z-]+)"\nmermaid:\n([\s\S]*?)\n-->\s*!\[([^\]]+)\]\(([^)\s]+)\)\s*<!-- DIAGRAM:END -->/g;

const decode = (text) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .trim();

function mermaidWords(source) {
  const words = new Set();
  let nodes = 0;
  for (const line of source.split("\n")) {
    for (const [, label] of line.matchAll(/\["([^"]+)"\]/g)) {
      if (!/^\s*subgraph\b/.test(line)) nodes += 1;
      for (const part of label.split(/<br\s*\/?>/)) words.add(part.trim());
    }
    for (const [, label] of line.matchAll(/\|([^|]+)\|/g))
      words.add(label.trim());
  }
  return { words, nodes };
}

/** What is wrong with the SVG of one block. */
export function diagramProblems({ mermaid, svg }) {
  const problems = [];
  const { words, nodes } = mermaidWords(mermaid);
  if (nodes === 0) problems.push('no node written as id["label"]');
  if (nodes > MAX_NODES)
    problems.push(`${nodes} nodes; the limit is ${MAX_NODES}`);

  const drawn = new Set(
    [...svg.matchAll(/<text\b[^>]*>([^<]*)<\/text>/g)].map(([, text]) =>
      decode(text),
    ),
  );
  for (const word of words)
    if (!drawn.has(word)) problems.push(`the SVG does not show "${word}"`);
  for (const word of drawn)
    if (!words.has(word)) problems.push(`the Mermaid text has no "${word}"`);

  if (Buffer.byteLength(svg) > MAX_SVG_BYTES)
    problems.push(`the SVG is over ${MAX_SVG_BYTES} bytes`);
  if (!/prefers-color-scheme:\s*dark/.test(svg))
    problems.push("the SVG has no dark theme");
  if (!/<title\b/.test(svg) || !/role="img"/.test(svg))
    problems.push('the SVG needs role="img" and a <title>');
  if (
    /<script|<foreignObject|<image|@import|\son[a-z]+=|(?:href|src)="(?!#)|url\((?!["']?#)/i.test(
      svg,
    )
  )
    problems.push("the SVG runs code or loads something from outside");
  return problems;
}

export function auditDiagrams(root = process.cwd()) {
  const findings = [];
  const used = new Map();
  const docs = path.join(root, "docs");
  const files = fs
    .readdirSync(docs, { recursive: true })
    .map((file) => path.join(docs, file));

  for (const file of files.filter((name) => name.endsWith(".md"))) {
    const name = path.relative(root, file).replaceAll("\\", "/");
    const text = fs
      .readFileSync(file, "utf8")
      .replaceAll("\r\n", "\n")
      .replace(/^```[\s\S]*?^```$/gm, "");
    const blocks = [...text.matchAll(BLOCK)];
    if (blocks.length !== text.split(/^<!-- DIAGRAM:START/m).length - 1)
      findings.push(`${name}: a diagram block does not follow the form`);
    for (const [, id, , mermaid, , link] of blocks) {
      const at = `${name}#${id}`;
      const target = path.resolve(path.dirname(file), link);
      if (used.has(id))
        findings.push(`${at}: the id is also in ${used.get(id)}`);
      used.set(id, name);
      // Each stage keeps its own pictures.
      const own = `${name.split("/").slice(0, 2).join("/")}/assets/${id}.svg`;
      if (target !== path.resolve(root, own))
        findings.push(`${at}: the image must be ${own}`);
      else if (!fs.existsSync(target))
        findings.push(`${at}: ${link} does not exist`);
      else
        for (const problem of diagramProblems({
          mermaid,
          svg: fs.readFileSync(target, "utf8"),
        }))
          findings.push(`${at}: ${problem}`);
    }
  }
  for (const file of files.filter((name) => name.endsWith(".svg")))
    if (!used.has(path.basename(file, ".svg")))
      findings.push(
        `${path.relative(root, file).replaceAll("\\", "/")}: no document uses it`,
      );
  return { findings, count: used.size };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { findings, count } = auditDiagrams();
  for (const finding of findings) console.error(finding);
  if (findings.length) process.exitCode = 1;
  else console.log(`Document diagrams: ${count} checked, 0 findings.`);
}
