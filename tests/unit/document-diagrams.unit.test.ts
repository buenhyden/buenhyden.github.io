import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  auditDiagrams,
  diagramProblems,
} from "../../scripts/validation/validate-document-diagrams.mjs";

const mermaid = 'flowchart LR\n  a["Draft<br/>Spec"] ==>|SEND| b["Review"]';
const svg = (...words: string[]) =>
  `<svg role="img"><title>t</title><style>@media (prefers-color-scheme: dark) {}</style>${words
    .map((word) => `<text x="1">${word}</text>`)
    .join("")}</svg>`;

describe("Document diagrams", () => {
  it("accepts the blocks of this repository", () => {
    expect(auditDiagrams().findings).toEqual([]);
  });

  it("refuses an SVG that no longer matches its Mermaid text", () => {
    const words = ["Draft", "Spec", "SEND", "Review"];
    expect(diagramProblems({ mermaid, svg: svg(...words) })).toEqual([]);
    expect(
      diagramProblems({ mermaid, svg: svg("Draft", "Spec", "SEND") }),
    ).toEqual(['the SVG does not show "Review"']);
    expect(diagramProblems({ mermaid, svg: svg(...words, "Merge") })).toEqual([
      'the Mermaid text has no "Merge"',
    ]);
  });

  it("keeps the picture in the stage of its document", () => {
    const root = mkdtempSync(join(tmpdir(), "diagrams-"));
    try {
      const block = (link: string) =>
        `<!-- DIAGRAM:START id="flow" type="state"\nmermaid:\n${mermaid}\n-->\n\n![Flow](${link})\n\n<!-- DIAGRAM:END -->\n`;
      const stage = join(root, "docs", "02.architecture");
      mkdirSync(join(stage, "assets"), { recursive: true });
      writeFileSync(
        join(stage, "assets", "flow.svg"),
        svg("Draft", "Spec", "SEND", "Review"),
      );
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
    const words = ["Draft", "Spec", "SEND", "Review"];
    expect(
      diagramProblems({
        mermaid,
        svg: svg(...words).replace("prefers-color-scheme: dark", "print"),
      }),
    ).toEqual(["the SVG has no dark theme"]);
    expect(
      diagramProblems({
        mermaid,
        svg: svg(...words).replace(
          "</svg>",
          '<image href="https://x.test/a"/></svg>',
        ),
      }),
    ).toEqual(["the SVG runs code or loads something from outside"]);

    const names = Array.from({ length: 10 }, (_, i) => `N${i}`);
    expect(
      diagramProblems({
        mermaid: names.map((name) => `${name}["${name}"]`).join("\n"),
        svg: svg(...names),
      }),
    ).toEqual(["10 nodes; the limit is 9"]);
  });
});
