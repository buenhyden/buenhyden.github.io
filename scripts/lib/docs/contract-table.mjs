import {
  parseGovernedMarkdownBody,
  splitMarkdownFrontmatter,
} from "./governed-markdown-parsing.mjs";
import { projectRolePayload } from "./common-document-contract.mjs";

function cells(line) {
  if (!line.trim().startsWith("|") || !line.trim().endsWith("|")) return null;
  const result = [];
  let value = "";
  const body = line.trim().slice(1, -1);
  for (let index = 0; index < body.length; index += 1) {
    if (body[index] === "\\" && body[index + 1] === "|") {
      value += "|";
      index += 1;
    } else if (body[index] === "|") {
      result.push(value.trim());
      value = "";
    } else value += body[index];
  }
  return [...result, value.trim()];
}

/** Registry-bound table under its H2/H3 section path; fenced examples never count as
 * authored rows. The section also holds prose and other tables; only a table whose first
 * header cell is the binding's first column is the bound table. The current Registry binds
 * every table to a section path; a bare H2 name is read only from an earlier revision's
 * Registry, whose documents kept the table under that H2. */
export function parseContractTable(text, binding, { optional = false } = {}) {
  const rows = [];
  const errors = [];
  let tables = 0;
  const [h2Title, h3Title] = binding.heading.split("/");
  let currentH2 = null;
  let currentH3;
  let body =
    splitMarkdownFrontmatter(text, { allowAdjacentClosing: true })?.body ??
    text;
  const physical = parseGovernedMarkdownBody(body.replaceAll("\r\n", "\n"));
  body = projectRolePayload({
    body,
    headings: [...physical.headings.values()],
    bodyStartLine: 1,
  }).body;
  const { lines, blocks, headings } = parseGovernedMarkdownBody(
    body.replaceAll("\r\n", "\n"),
  );
  for (const block of blocks) {
    const heading = headings.get(block.position.start.line);
    if (heading?.level === 1 || heading?.level === 2) {
      currentH2 = heading.level === 2 ? heading.text : null;
      currentH3 = null;
    } else if (heading?.level === 3) currentH3 = heading.text;

    if (
      block.type !== "paragraph" ||
      currentH2 !== h2Title ||
      (h3Title !== undefined && currentH3 !== h3Title)
    )
      continue;

    // CommonMark groups pipe rows as a paragraph. Check their source spelling
    // here so the contract reports malformed rows instead of padding them.
    const end = block.position.end.line;
    for (let index = block.position.start.line - 1; index < end; index += 1) {
      const header = cells(lines[index]);
      if (!header) continue;
      const nextRow = index + 1 < end ? cells(lines[index + 1]) : null;
      if (header[0] !== binding.columns[0]) {
        // A header with the remaining bound columns still owes the first column.
        if (
          header.length === binding.columns.length &&
          header
            .slice(1)
            .every((cell, at) => cell === binding.columns[at + 1]) &&
          nextRow
        )
          errors.push(`Invalid ${binding.heading} columns`);
        continue;
      }
      tables += 1;
      const width = binding.columns.length;
      if (JSON.stringify(header) !== JSON.stringify(binding.columns))
        errors.push(`Invalid ${binding.heading} columns`);
      if (
        !nextRow ||
        nextRow.length !== width ||
        nextRow.some((cell) => !/^:?-{3,}:?$/u.test(cell))
      ) {
        errors.push(`Invalid ${binding.heading} table separator`);
        continue;
      }
      index += 1;
      while (index + 1 < end && lines[index + 1].trim().startsWith("|")) {
        const row = cells(lines[++index]);
        if (!row || row.length !== width)
          errors.push(`Invalid ${binding.heading} row width`);
        else rows.push(row);
      }
    }
  }
  if (tables > 1) errors.push(`Duplicate ${binding.heading} table`);
  if (!tables && !optional) errors.push(`Missing ${binding.heading} table`);
  if (tables && !rows.length) errors.push(`Empty ${binding.heading} table`);
  return { rows, errors, present: tables > 0 };
}
