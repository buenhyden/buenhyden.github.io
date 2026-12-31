/**
 * A history row carries its meaning in the row and its current owner. A `<commit>:<path>`
 * locator is provenance only: nothing here reads Git, so checks pass with no history.
 */

/** The history owners and the column that names each row's current owner.
 * A README that gains its first retired row is added here; a unit test fails until it is. */
export const HISTORY_OWNERS = [
  "docs/02.architecture/01.descriptions/README.md",
  "docs/02.architecture/02.decisions/README.md",
  "docs/03.specs/README.md",
  "docs/05.operations/03.runbooks/README.md",
  "docs/90.references/03.data/README.md",
].map((file) => ({ file, column: "Current Owner" }));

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
