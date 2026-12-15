/**
 * A history row carries its meaning in the row and its current owner. A `<commit>:<path>`
 * locator is provenance only: nothing here reads Git, so checks pass with no history.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/** The history owners and the column that names each row's current owner.
 * This repository has retired nothing yet; its first retirement adds its owner. */
export const HISTORY_OWNERS = [];

const DOCUMENT_ID = /^(?:(?:WS|PROD)-)?[A-Z]+-\d{4}$/u;
// A sub-identifier such as `GDE-0001-FR-0002` names its document `GDE-0001`.
const NAMED_ID = /\b((?:(?:WS|PROD)-)?[A-Z]+-\d{4})(?:-[A-Z]+-\d{4})*\b/gu;
const idPrefix = (id) => id.replace(/-\d{4}$/u, "");

const cells = (line) =>
  line
    .split("|")
    .slice(1, -1)
    .map((cell) => cell.trim());

/** `{ id, owner }` for each row of the table whose header has `column`. */
export function historyRows(text, column) {
  const lines = text.split("\n");
  const header = lines.findIndex(
    (line) => line.startsWith("|") && cells(line).includes(column),
  );
  if (header < 0) return [];
  const index = cells(lines[header]).indexOf(column);
  const rows = [];
  for (const line of lines.slice(header + 2)) {
    if (!line.startsWith("|")) break;
    const row = cells(line);
    rows.push({ id: row[0], owner: row[index] ?? "" });
  }
  return rows;
}

/** Named owners that neither open as a current document nor have their own history row. */
export function removedOwners(rows, currentIds) {
  const known = new Set([...currentIds, ...rows.map(({ id }) => id)]);
  const prefixes = new Set(
    [...known].filter((id) => DOCUMENT_ID.test(id)).map(idPrefix),
  );
  return rows.flatMap(({ id, owner }) =>
    [...owner.matchAll(NAMED_ID)]
      .map(([, named]) => named)
      .filter((named) => prefixes.has(idPrefix(named)) && !known.has(named))
      .map((named) => ({ row: id, owner: named })),
  );
}

/** Markdown files of the current documentation surfaces. */
export function currentDocumentFiles(
  root,
  surfaces = ["docs", ".agents", "README.md"],
) {
  const files = [];
  const walk = (relative) => {
    const absolute = path.join(root, relative);
    if (statSync(absolute).isDirectory())
      for (const entry of readdirSync(absolute))
        walk(path.posix.join(relative, entry));
    else if (relative.endsWith(".md")) files.push(relative);
  };
  surfaces.forEach(walk);
  return files.map((file) => ({
    file,
    text: readFileSync(path.join(root, file), "utf8"),
  }));
}

/** Frontmatter `artifact_id` values of the current documents. */
export function currentArtifactIds(documents) {
  return documents.flatMap(
    ({ text }) => text.match(/^artifact_id: "([^"]+)"/mu)?.[1] ?? [],
  );
}
