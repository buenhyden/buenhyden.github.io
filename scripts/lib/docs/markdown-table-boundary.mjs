/**
 * Report a Markdown table a reader sees broken.
 *
 * A line-shape rule over-reports: GFM lets a table start directly under a list
 * paragraph, and four-space indented lines are code. So the body is parsed with
 * the same GFM table grammar a renderer uses, and only two outcomes are
 * reported: a delimiter row that became a body row of the table above it, which
 * is what two tables without a blank line between them render as, and a
 * delimiter row left as paragraph text because no matching header precedes it.
 */
import { createRequire } from "node:module";
import { TOOLING_PACKAGE } from "../workspace/tooling-require.mjs";

import { finding } from "./document-contract-primitives.mjs";

const require = createRequire(TOOLING_PACKAGE);
const { unified } = require("unified");
const { default: remarkParse } = require("remark-parse");
const { default: remarkGfm } = require("remark-gfm");

const gfmParser = unified().use(remarkParse).use(remarkGfm);
// A merged delimiter carries an alignment colon or at least two dashes; a lone
// `-` is how a body row often says "none", so it is not read as a delimiter.
const DELIMITER_CELL = /^(?::-+:?|-+:|-{2,})$/u;
const DELIMITER_LINE = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/u;

const textOf = (node) =>
  node.value ?? (node.children ?? []).map(textOf).join("");

/**
 * @param {string} body the Markdown body after its frontmatter
 * @param {string} sourcePath repository-relative path for the finding
 * @param {number} [bodyStartLine] the file line the body starts on, so findings name file lines
 * @returns {object[]} `DCP_TABLE_BOUNDARY` findings
 */
export function tableBoundaryFindings(body, sourcePath, bodyStartLine = 1) {
  const findings = [];
  const report = (line, message) =>
    findings.push(
      finding(
        "DCP_TABLE_BOUNDARY",
        sourcePath,
        `line ${line + bodyStartLine - 1}: ${message}`,
      ),
    );
  const visit = (node) => {
    if (["code", "inlineCode", "html"].includes(node.type)) return;
    if (node.type === "table") {
      for (const row of node.children.slice(1)) {
        if (
          row.children.every((cell) => DELIMITER_CELL.test(textOf(cell).trim()))
        )
          report(
            row.position.start.line,
            "a table delimiter row rendered as a row of the table above; separate the tables with a blank line",
          );
      }
    }
    if (node.type === "paragraph" && node.position) {
      const source = body.slice(
        node.position.start.offset,
        node.position.end.offset,
      );
      source.split("\n").forEach((line, index) => {
        if (line.includes("|") && DELIMITER_LINE.test(line))
          report(
            node.position.start.line + index,
            "a table delimiter row rendered as paragraph text; it has no matching header row above it",
          );
      });
    }
    for (const child of node.children ?? []) visit(child);
  };
  visit(gfmParser.parse(body));
  return findings;
}
