/** Shared calendar and authored Incident closure evidence, without placement policy. */
import {
  parseGovernedMarkdownBody,
  splitMarkdownFrontmatter,
} from "./governed-markdown-parsing.mjs";
import { projectRolePayload } from "./common-document-contract.mjs";
/** True for a real `YYYY-MM-DD` calendar date, the Registry's `format: date`. */
export function isCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(String(value ?? ""));
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Strict authored offset time; no guessed zone, leap-second or precision coercion. */
export function isOffsetTimestamp(value) {
  if (typeof value !== "string") return false;
  const match =
    /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(Z|[+-](?:0\d|1[0-4]):[0-5]\d)$/u.exec(
      value,
    );
  if (!match || !isCalendarDate(match[1]) || match[2] === "-00:00")
    return false;
  if (/^[+-]14:/u.test(match[2]) && !match[2].endsWith(":00")) return false;
  return Number.isFinite(Date.parse(value));
}

/**
 * Name what is wrong with a resolved incident's `resolved_at`, or return null.
 *
 * Each problem is a different author mistake, so each is reported by name
 * rather than folded into one message: the key is absent, it is `null`, it is
 * empty or whitespace, it carries surrounding whitespace the profile validator
 * would also reject, or it is not a real calendar date.
 *
 * @param {unknown} value the parsed frontmatter value
 * @returns {"missing"|"null"|"blank"|"padded"|"invalid"|null}
 */
export function closureDateProblem(value) {
  if (value === undefined) return "missing";
  if (value === null) return "null";
  if (typeof value !== "string") return "invalid";
  if (value.trim() === "") return "blank";
  if (value !== value.trim()) return "padded";
  return isCalendarDate(value) ? null : "invalid";
}

/**
 * The authored text of one section, named as an H2 or an "H2/H3" path; empty
 * when absent.
 *
 * Author comments and unfilled `{{PLACEHOLDER}}` tokens are removed, because a
 * scaffold copied unchanged states nothing. A heading inside a fenced block is
 * content, not the start of the next section.
 */
export function sectionText(body, heading) {
  body =
    splitMarkdownFrontmatter(body, { allowAdjacentClosing: true })?.body ??
    body;
  const physical = parseGovernedMarkdownBody(body);
  body = projectRolePayload({
    body,
    bodyStartLine: 1,
    headings: [...physical.headings.values()],
  }).body;
  const [h2, h3] = heading.split("/");
  const lines = String(body ?? "")
    .replace(/<!--[\s\S]*?-->/gu, "")
    .replace(/\{\{[A-Z0-9_]+\}\}/gu, "")
    .split("\n");
  const section = [];
  let inH2 = false;
  let inside = false;
  let fence = null;
  for (const line of lines) {
    const marker = /^\s*(`{3,}|~{3,})/u.exec(line)?.[1];
    const level =
      !marker && !fence
        ? /^ {0,3}(#{2,3})\s/u.exec(line)?.[1].length
        : undefined;
    if (marker) {
      if (!fence) fence = marker;
      else if (marker[0] === fence[0] && marker.length >= fence.length)
        fence = null;
    } else if (level === 2 || (level === 3 && h3 !== undefined)) {
      if (inside) break;
      const title = line
        .replace(/^ {0,3}#{2,3}\s+/u, "")
        .replace(/\s+#+\s*$/u, "")
        .trim();
      if (level === 2) inH2 = title === h2;
      inside =
        inH2 && (h3 === undefined ? level === 2 : level === 3 && title === h3);
      continue;
    }
    if (inside) section.push(line);
  }
  return section.join("\n").trim();
}

export const UNASSIGNED_OWNER = /^(?:-+|—|tbd|tba|none|n\/a|unassigned)?$/iu;

/** True when the section's action table has rows and every row names an owner. */
export function everyActionHasOwner(section) {
  const rows = section
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^\|.*\|$/u.test(line))
    .map((line) =>
      line
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.replace(/[`*_]/gu, "").trim()),
    );
  const [header, separator, ...actions] = rows;
  const column = header?.findIndex((cell) => /^owners?$/iu.test(cell)) ?? -1;
  if (column < 0 || !separator?.every((cell) => /^:?-+:?$/u.test(cell)))
    return false;
  return (
    actions.length > 0 &&
    actions.every((row) => !UNASSIGNED_OWNER.test(row[column] ?? ""))
  );
}

export function incidentClosureProblems(incident) {
  const problems = [];
  const { occurred_at: occurred, resolved_at: resolved } =
    incident.frontmatter ?? {};
  const timestamp = isOffsetTimestamp(resolved);
  const problem = timestamp ? null : closureDateProblem(resolved);
  if (problem) problems.push(`a resolved incident's resolved_at is ${problem}`);
  if (!problem && (timestamp || occurred !== undefined)) {
    const samePrecision = timestamp
      ? isOffsetTimestamp(occurred)
      : isCalendarDate(occurred);
    if (!samePrecision)
      problems.push(
        "incident occurrence and resolution require matching date/time precision",
      );
    else if (
      timestamp
        ? Date.parse(resolved) < Date.parse(occurred)
        : resolved < occurred
    )
      problems.push("incident resolution must not precede occurrence");
  }
  if (!sectionText(incident.body, "Resolution/Verified State"))
    problems.push("a resolved incident names its Verified State evidence");
  return problems;
}
