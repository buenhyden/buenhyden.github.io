import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  auditDiagrams,
  diagramProblems,
  mermaidDigest,
} from "../../scripts/validation/validate-document-diagrams.mjs";

const mermaid = 'flowchart LR\n  a["Draft<br/>Spec"] ==>|SEND| b["Review"]';
const WORDS = ["Draft", "Spec", "SEND", "Review"];
const ARROW = '<path class="edge" d="M100 30 H200" marker-end="url(#arrow)"/>';

const frame = (body: string) =>
  `<svg role="img"><title>t</title><style>@media (prefers-color-scheme: dark) {}</style>${body}</svg>`;
const box = (x: number, y: number, ...words: string[]) =>
  `<rect class="node" x="${x}" y="${y}" width="100" height="60"/>${words
    .map(
      (word, i) => `<text x="${x + 50}" y="${y + 25 + i * 15}">${word}</text>`,
    )
    .join("")}`;
/** Two boxes with an arrow; the third word stands between them. */
const svg = (words = WORDS, lines = ARROW) => {
  const [name, detail, label, next, ...rest] = words;
  return frame(
    `${lines}${box(0, 0, name, detail)}<text x="150" y="20">${label}</text>${box(200, 0, ...(next ? [next] : []))}${rest
      .map((word) => `<text x="150" y="90">${word}</text>`)
      .join("")}`,
  );
};

describe("Document diagrams", () => {
  it("accepts the blocks of this repository", () => {
    expect(auditDiagrams().findings).toEqual([]);
  });

  it("refuses an SVG that no longer matches its Mermaid text", () => {
    expect(diagramProblems({ mermaid, svg: svg() })).toEqual([]);
    expect(
      diagramProblems({ mermaid, svg: svg(["Draft", "Spec", "SEND"]) }),
    ).toContain('the SVG does not show "Review"');
    expect(diagramProblems({ mermaid, svg: svg([...WORDS, "Merge"]) })).toEqual(
      ['the Mermaid text has no "Merge"'],
    );
  });

  it("refuses an arrow that is missing, turned, dashed or loose", () => {
    const problems = (lines: string) =>
      diagramProblems({ mermaid, svg: svg(WORDS, lines) });
    const missing = 'the SVG does not draw "Draft --> Review"';
    expect(problems("")).toEqual([missing]);
    expect(problems(ARROW.replace("M100 30 H200", "M200 30 H100"))).toEqual([
      missing,
      'the Mermaid text has no "Review --> Draft"',
    ]);
    expect(problems(ARROW.replace('"edge"', '"edge dash"'))).toEqual([
      missing,
      'the Mermaid text has no "Draft -.-> Review"',
    ]);
    expect(problems(ARROW.replace("H200", "H180"))).toEqual([
      'the arrow "M100 30 H180" does not join two boxes',
      missing,
    ]);
    expect(
      diagramProblems({ mermaid: `${mermaid}\n  a & b --> a`, svg: svg() }),
    ).toEqual(['write one arrow per line: "a & b --> a"']);
  });

  it("reads the branches of a tree without arrowheads", () => {
    const tree = 'a["Home"] --> b["Archive"]\na --> c["Skills"]';
    const boxes = `${box(100, 0, "Home")}${box(0, 120, "Archive")}${box(200, 120, "Skills")}`;
    const lines = (...paths: string[]) =>
      paths.map((d) => `<path class="edge" d="${d}"/>`).join("");
    const trunk = "M150 60 V90";
    const bus = "M50 120 V98 Q50 90 58 90 H242 Q250 90 250 98 V120";
    const problems = (...paths: string[]) =>
      diagramProblems({ mermaid: tree, svg: frame(lines(...paths) + boxes) });
    expect(problems(trunk, bus)).toEqual([]);
    expect(problems(trunk, "M50 120 V98 Q50 90 58 90 H150")).toEqual([
      'the SVG does not draw "Home --> Skills"',
    ]);
    expect(problems("M150 60 V80", bus)).toContain(
      'the line "M150 60 V80" has a loose end',
    );
  });

  it("keeps the picture, its section and the list where the rules put them", () => {
    const root = mkdtempSync(join(tmpdir(), "diagrams-"));
    const home = join(root, "docs", "00.workspace", "02.architecture");
    const drawing = svg().replace(
      ' role="img"',
      ` data-mermaid="${mermaidDigest(mermaid)}" role="img"`,
    );
    const block = (type: string, link = "../03.diagrams/flow.svg") =>
      `<!-- DIAGRAM:START id="flow" type="${type}"\nmermaid:\n${mermaid}\n-->\n\n![Flow](${link})\n\n<!-- DIAGRAM:END -->\n`;
    const findings = (text: string, folder = "01.descriptions") => {
      const file = join(home, folder, "a.md");
      writeFileSync(file, text);
      const found = auditDiagrams(root).findings;
      rmSync(file);
      return found.map((line) => line.replace(/^\S+#flow: /, ""));
    };
    const flow = "#### 실행·수명주기 관점\n\nThe text.\n\n";
    try {
      for (const folder of ["01.descriptions", "02.decisions", "03.diagrams"])
        mkdirSync(join(home, folder), { recursive: true });
      const picture = join(home, "03.diagrams", "flow.svg");
      writeFileSync(picture, drawing);
      writeFileSync(join(home, "README.md"), "| `flow.svg` |");

      expect(findings(flow + block("process"))).toEqual([]);
      expect(findings(flow + block("context"))).toEqual([
        'a diagram of type context belongs in "제어 평면 및 시스템 경계"',
      ]);
      expect(findings(flow + block("tree"))).toEqual([
        "the type must be one of context, architecture, process, recovery",
      ]);
      expect(
        findings("#### 실행·수명주기 관점\n\n" + block("process")),
      ).toEqual(["the text comes before the diagram"]);
      expect(findings(flow + block("process"), "02.decisions")).toEqual([
        "a decision record holds no diagram",
      ]);
      expect(findings(flow + block("process", "assets/flow.svg"))).toEqual([
        "the image must be docs/00.workspace/02.architecture/03.diagrams/flow.svg",
      ]);

      expect(
        findings(`${flow}${block("process")}\n\`\`\`mermaid\nx\n\`\`\`\n`),
      ).toEqual([
        "docs/00.workspace/02.architecture/01.descriptions/a.md: draw the mermaid block as a diagram",
      ]);

      writeFileSync(picture, svg());
      expect(findings(flow + block("process"))).toEqual([
        `the SVG needs data-mermaid="${mermaidDigest(mermaid)}"`,
      ]);
      writeFileSync(picture, drawing);
      writeFileSync(join(home, "README.md"), "");
      expect(findings(flow + block("process"))).toEqual([
        "docs/00.workspace/02.architecture/README.md does not list it",
      ]);
      expect(findings("")).toEqual([
        "docs/00.workspace/02.architecture/03.diagrams/flow.svg: no document uses it",
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("refuses a missing dark theme, an outside load and a tenth node", () => {
    expect(
      diagramProblems({
        mermaid,
        svg: svg().replace("prefers-color-scheme: dark", "print"),
      }),
    ).toEqual(["the SVG has no dark theme"]);
    expect(
      diagramProblems({
        mermaid,
        svg: svg().replace("</svg>", '<image href="https://x.test/a"/></svg>'),
      }),
    ).toEqual(["the SVG runs code or loads something from outside"]);

    const names = Array.from({ length: 10 }, (_, i) => `N${i}`);
    expect(
      diagramProblems({
        mermaid: names.map((name) => `${name}["${name}"]`).join("\n"),
        svg: frame(names.map((name, i) => box(i * 120, 0, name)).join("")),
      }),
    ).toEqual(["10 nodes; the limit is 9"]);
  });
});
