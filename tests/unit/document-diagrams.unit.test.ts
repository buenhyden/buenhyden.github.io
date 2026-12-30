import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  auditDiagrams,
  diagramProblems,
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

  it("keeps the picture in the stage of its document", () => {
    const root = mkdtempSync(join(tmpdir(), "diagrams-"));
    try {
      const block = (link: string) =>
        `<!-- DIAGRAM:START id="flow" type="state"\nmermaid:\n${mermaid}\n-->\n\n![Flow](${link})\n\n<!-- DIAGRAM:END -->\n`;
      const stage = join(root, "docs", "02.architecture");
      mkdirSync(join(stage, "assets"), { recursive: true });
      writeFileSync(join(stage, "assets", "flow.svg"), svg());
      writeFileSync(join(stage, "a.md"), block("assets/flow.svg"));
      expect(auditDiagrams(root).findings).toEqual([]);
      writeFileSync(
        join(stage, "a.md"),
        block("../00.workspace/assets/flow.svg"),
      );
      expect(auditDiagrams(root).findings).toEqual([
        "docs/02.architecture/a.md#flow: the image must be docs/02.architecture/assets/flow.svg",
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
