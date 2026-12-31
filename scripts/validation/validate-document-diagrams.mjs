#!/usr/bin/env node
/**
 * Checks the diagram blocks of docs/: the Mermaid text in the comment is the
 * source, and the SVG beside it must show the same words and join the same
 * boxes in both themes.
 *
 * ponytail: does not check which line a label stands beside; the reviewer does.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MAX_NODES = 9;
const MAX_SVG_BYTES = 32 * 1024;
const BLOCK =
  /<!-- DIAGRAM:START id="([a-z0-9]+(?:-[a-z0-9]+)*)" type="([a-z-]+)"\nmermaid:\n([\s\S]*?)\n-->\s*!\[([^\]]+)\]\(([^)\s]+)\)\s*<!-- DIAGRAM:END -->/g;

// The area of a document decides the folder of its pictures.
const HOMES = {
  "docs/00.workspace/": "docs/00.workspace/02.architecture",
  "docs/02.architecture/": "docs/02.architecture",
};
// The type of a diagram decides its section; the headings are those of the
// architecture description templates.
const SECTIONS = {
  "docs/00.workspace/02.architecture/01.descriptions/": {
    context: "제어 평면 및 시스템 경계",
    architecture: "구성 요소와 인터페이스",
    process: "실행·수명주기 관점",
    recovery: "실행·수명주기 관점",
  },
  "docs/02.architecture/01.descriptions/": {
    context: "설계 대상과 제품 경계",
    architecture: "컴포넌트 및 데이터 흐름",
    process: "컴포넌트 및 데이터 흐름",
    recovery: "배포·운영 토폴로지",
  },
};
const TYPES = ["context", "architecture", "process", "recovery"];
const under = (table, name) =>
  table[Object.keys(table).find((prefix) => name.startsWith(prefix))];

export const mermaidDigest = (mermaid) =>
  `sha256:${createHash("sha256").update(mermaid).digest("hex")}`;

/** What is wrong with the place of one block in its document. */
function placeProblems({ name, type, before }) {
  const problems = [];
  if (!TYPES.includes(type))
    problems.push(`the type must be one of ${TYPES.join(", ")}`);
  if (name.includes("/02.decisions/"))
    problems.push("a decision record holds no diagram");
  const section = under(SECTIONS, name)?.[type];
  const heading = [...before.matchAll(/^#### (.+)$/gm)].at(-1)?.[1];
  if (section && heading !== section)
    problems.push(`a diagram of type ${type} belongs in "${section}"`);
  if (/(?:^|\n)#+ [^\n]*\s*$/.test(before))
    problems.push("the text comes before the diagram");
  return problems;
}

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

/** The arrows of the Mermaid text, as `Draft --> Review` or `-.->` if dashed. */
function mermaidEdges(source, problems) {
  const names = new Map();
  const edges = [];
  for (const line of source.split("\n")) {
    if (/^\s*subgraph\b/.test(line)) continue;
    const bare = line.replace(/(\w+)\["([^"]+)"\]/g, (_, id, label) => {
      const name = label.split(/<br\s*\/?>/)[0].trim();
      if ([...names].some(([other, used]) => used === name && other !== id))
        problems.push(`two nodes have the name "${name}"`);
      names.set(id, name);
      return id;
    });
    const edge =
      /^\s*(\w+)\s*(==>|-->|-\.->)\s*(?:\|[^|]*\|\s*)?(\w+)\s*$/.exec(bare);
    if (edge) edges.push(edge.slice(1));
    else if (/--|==|-\.|~~/.test(bare))
      problems.push(`write one arrow per line: "${line.trim()}"`);
  }
  return new Set(
    edges.map(
      ([from, arrow, to]) =>
        `${names.get(from) ?? from} ${arrow === "-.->" ? arrow : "-->"} ${names.get(to) ?? to}`,
    ),
  );
}

/** The points of a path made of straight lines and rounded corners, or null. */
function pathPoints(d) {
  const points = [];
  let [x, y] = [0, 0];
  const rest = d.replace(/([MLHVQ])([\d\s.,-]+)/g, (_, command, text) => {
    const n = text
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (command === "H") [x] = n;
    else if (command === "V") [y] = n;
    else [x, y] = n.slice(-2);
    points.push([x, y]);
    return "";
  });
  return rest.trim() || points.length < 2 ? null : points;
}

const near = (value, low, high) =>
  value >= Math.min(low, high) - 1 && value <= Math.max(low, high) + 1;
const isOnLine = ([x, y], points) =>
  points
    .slice(1)
    .some(
      ([x2, y2], i) =>
        (points[i][0] === x2 || points[i][1] === y2) &&
        near(x, points[i][0], x2) &&
        near(y, points[i][1], y2),
    );

/**
 * The arrows of the SVG, read from where its lines end. A line without an
 * arrowhead is part of a tree: it leaves the highest box, and a branch starts
 * where it touches another line.
 */
function drawnEdges(svg, problems) {
  const attribute = (tag, name) =>
    new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "";
  const has = (tag, name) =>
    attribute(tag, "class").split(/\s+/).includes(name);
  const tags = (name) =>
    [...svg.matchAll(new RegExp(`<${name}\\b[^>]*>`, "g"))].map(([tag]) => tag);

  const texts = [...svg.matchAll(/(<text\b[^>]*>)([^<]*)<\/text>/g)].map(
    ([, tag, text]) => ({
      x: Number(attribute(tag, "x")),
      y: Number(attribute(tag, "y")),
      text: decode(text),
    }),
  );
  const boxes = tags("rect")
    .filter((tag) => has(tag, "node"))
    .map((tag) => {
      const [x, y, w, h] = ["x", "y", "width", "height"].map((name) =>
        Number(attribute(tag, name)),
      );
      const [first] = texts
        .filter((t) => t.x > x && t.x < x + w && t.y > y && t.y < y + h)
        .sort((a, b) => a.y - b.y);
      return { x, y, w, h, name: first?.text ?? "a box without a name" };
    });
  const boxAt = ([x, y]) =>
    boxes.find(
      (b) =>
        near(x, b.x, b.x + b.w) &&
        near(y, b.y, b.y + b.h) &&
        !(x > b.x + 1 && x < b.x + b.w - 1 && y > b.y + 1 && y < b.y + b.h - 1),
    );

  const edges = new Set();
  const add = (from, to, dashed) =>
    edges.add(`${from.name} ${dashed ? "-.->" : "-->"} ${to.name}`);
  const trees = [];
  for (const tag of tags("path").filter((item) => has(item, "edge"))) {
    const d = attribute(tag, "d");
    const points = pathPoints(d);
    const dashed = has(tag, "dash");
    if (!points || attribute(tag, "marker-start"))
      problems.push(`cannot read the line "${d}"`);
    else if (attribute(tag, "marker-end")) {
      const [from, to] = [boxAt(points[0]), boxAt(points.at(-1))];
      if (from && to) add(from, to, dashed);
      else problems.push(`the arrow "${d}" does not join two boxes`);
    } else {
      const line = { d, points, dashed, ends: [points[0], points.at(-1)] };
      const touches = (other) =>
        line.ends.some((end) => isOnLine(end, other.points)) ||
        other.ends.some((end) => isOnLine(end, line.points));
      const joined = trees.filter((tree) => tree.some(touches));
      for (const tree of joined) trees.splice(trees.indexOf(tree), 1);
      trees.push([...joined.flat(), line]);
    }
  }
  for (const tree of trees) {
    for (const { d, ends } of tree)
      for (const end of ends)
        if (
          !boxAt(end) &&
          !tree.some((other) => other.d !== d && isOnLine(end, other.points))
        )
          problems.push(`the line "${d}" has a loose end`);
    const [top, ...below] = [
      ...new Set(tree.flatMap(({ ends }) => ends.map(boxAt)).filter(Boolean)),
    ].sort((a, b) => a.y - b.y);
    if (below.length === 0 || below[0].y === top.y)
      problems.push(`the line "${tree[0].d}" does not show where it starts`);
    else
      for (const box of below)
        add(
          top,
          box,
          tree.some(({ dashed }) => dashed),
        );
  }
  return edges;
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

  const wanted = mermaidEdges(mermaid, problems);
  const joined = drawnEdges(svg, problems);
  for (const edge of wanted)
    if (!joined.has(edge)) problems.push(`the SVG does not draw "${edge}"`);
  for (const edge of joined)
    if (!wanted.has(edge)) problems.push(`the Mermaid text has no "${edge}"`);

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
  const pictures = new Set();
  const docs = path.join(root, "docs");
  const files = fs
    .readdirSync(docs, { recursive: true })
    .map((file) => path.join(docs, file));

  for (const file of files.filter((name) => name.endsWith(".md"))) {
    const name = path.relative(root, file).replaceAll("\\", "/");
    const raw = fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
    if (name.includes("/02.architecture/") && /^```mermaid$/m.test(raw))
      findings.push(`${name}: draw the mermaid block as a diagram`);
    const text = raw.replace(/^```[\s\S]*?^```$/gm, "");
    const blocks = [...text.matchAll(BLOCK)];
    if (blocks.length !== text.split(/^<!-- DIAGRAM:START/m).length - 1)
      findings.push(`${name}: a diagram block does not follow the form`);
    for (const { index, 1: id, 2: type, 3: mermaid, 5: link } of blocks) {
      const at = `${name}#${id}`;
      const target = path.resolve(path.dirname(file), link);
      if (used.has(id))
        findings.push(`${at}: the id is also in ${used.get(id)}`);
      used.set(id, name);
      const home = under(HOMES, name);
      if (!home) {
        findings.push(`${at}: a document of this stage holds no diagram`);
        continue;
      }
      const before = text.slice(0, index);
      for (const problem of placeProblems({ name, type, before }))
        findings.push(`${at}: ${problem}`);
      const own = `${home}/03.diagrams/${id}.svg`;
      pictures.add(own);
      const list = path.join(root, home, "README.md");
      if (
        !fs.existsSync(list) ||
        !fs.readFileSync(list, "utf8").includes(`\`${id}.svg\``)
      )
        findings.push(`${at}: ${home}/README.md does not list it`);
      if (target !== path.resolve(root, own))
        findings.push(`${at}: the image must be ${own}`);
      else if (!fs.existsSync(target))
        findings.push(`${at}: ${link} does not exist`);
      else {
        const svg = fs.readFileSync(target, "utf8");
        const digest = mermaidDigest(mermaid);
        if (!svg.includes(`data-mermaid="${digest}"`))
          findings.push(`${at}: the SVG needs data-mermaid="${digest}"`);
        for (const problem of diagramProblems({ mermaid, svg }))
          findings.push(`${at}: ${problem}`);
      }
    }
  }
  for (const file of files.filter((name) => name.endsWith(".svg"))) {
    const name = path.relative(root, file).replaceAll("\\", "/");
    if (!pictures.has(name)) findings.push(`${name}: no document uses it`);
  }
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
