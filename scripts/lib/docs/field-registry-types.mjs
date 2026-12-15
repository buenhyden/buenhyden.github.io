import { createRequire } from "node:module";
import { TOOLING_PACKAGE } from "../workspace/tooling-require.mjs";

const require = createRequire(TOOLING_PACKAGE);
const { unified } = require("unified");
const { default: remarkParse } = require("remark-parse");
const { default: remarkGfm } = require("remark-gfm");
const parser = unified().use(remarkParse).use(remarkGfm);
const headers = [
  "field",
  "value type",
  "allowed values",
  "default",
  "required(Y/N)",
  "applies to",
  "example",
];
const textOf = (node) =>
  node.value ?? (node.children ?? []).map(textOf).join("");

// Compare declarations, not note values. Applicability and precise formats remain profile-owned.
export function parseFieldRegistryTypes(markdown) {
  const rows = [];
  const declarations = new Map();
  const visit = (node) => {
    if (node.type === "table") {
      const actual = node.children[0].children.map((cell) =>
        textOf(cell).trim(),
      );
      if (actual.includes("value type")) {
        if (JSON.stringify(actual) !== JSON.stringify(headers))
          throw new Error("Invalid Field Registry type table header");
        for (const row of node.children.slice(1)) {
          if (row.children.length !== headers.length)
            throw new Error("Invalid Field Registry type table row");
          const values = row.children.map((cell) => textOf(cell).trim());
          const [
            field,
            value_type,
            allowed_values,
            default_value,
            required,
            applies_to,
            example,
          ] = values;
          if (!field || !value_type || !applies_to)
            throw new Error("Incomplete Field Registry type declaration");
          const key = JSON.stringify([field, applies_to]);
          if (declarations.has(key) && declarations.get(key) !== value_type)
            throw new Error(`Contradictory Field Registry type rows: ${field}`);
          declarations.set(key, value_type);
          rows.push({
            field,
            value_type,
            allowed_values,
            default: default_value,
            required,
            applies_to,
            example,
            line: row.position.start.line,
          });
        }
      }
    }
    for (const child of node.children ?? []) visit(child);
  };
  visit(parser.parse(markdown));
  if (rows.length === 0)
    throw new Error("Field Registry has no nonempty type table");
  return rows;
}

export function coarseType(spelling) {
  const value = spelling.toLowerCase();
  if (/^(?:string |path |wikilink |date )?list(?:$|[ (])/u.test(value))
    return "array";
  if (value.includes("/") && !["string/path", "enum/string"].includes(value))
    return null;
  if (/^(string|enum|date|datetime)\b/u.test(value)) return "string";
  if (/^(boolean|integer|number|object)\b/u.test(value))
    return value.split(/[ (]/u)[0];
  return null;
}

export function reconcileFieldRegistryTypes(markdown, profiles) {
  const declarations = parseFieldRegistryTypes(markdown);
  const rows = [];
  for (const profile of profiles) {
    const base = { profile: profile.id };
    if (profile.enforcement !== "semantic-enforced") {
      rows.push({ ...base, result: "classification-only" });
      continue;
    }
    for (const [field, rule] of Object.entries(
      profile.frontmatter?.properties ?? {},
    )) {
      const candidates = declarations.filter((row) => row.field === field);
      const types = [
        ...new Set(candidates.map(({ value_type }) => coarseType(value_type))),
      ];
      let result = "conditional";
      if (candidates.length === 0) result = "unknown";
      else if (types.every((type) => type === null)) {
        result = candidates.every(({ value_type }) =>
          /^(?:string|number|date|datetime|empty|list)(?:\/(?:string|number|date|datetime|empty|list))+$/u.test(
            value_type,
          ),
        )
          ? "conditional"
          : "unknown";
      } else if (types.length === 1 && types[0] !== null) {
        const type = types[0];
        result =
          type === rule.type
            ? "coarse-match"
            : type === "number" && rule.type === "integer"
              ? "conditional"
              : "conflict";
      }
      rows.push({
        ...base,
        field,
        result,
        profile_type: rule.type,
        declarations: candidates,
      });
    }
  }
  const counts = {};
  for (const { result } of rows) counts[result] = (counts[result] ?? 0) + 1;
  return {
    mode: "conflicts-enforced",
    scope:
      "coarse type declarations; applicability, enum, format and serialization remain profile-owned",
    declared_rows: declarations.length,
    counts,
    rows,
  };
}

/** Conflicting declarations as profile findings; unknown and conditional rows stay report-only. */
export function fieldTypeFindings(report) {
  return report.rows
    .filter(({ result }) => result === "conflict")
    .map(({ profile, field, profile_type: profileType, declarations }) => ({
      code: "DCP_FIELD_TYPE_CONFLICT",
      path: "00_System/Contracts/Metadata/Field-Registry.md",
      message: `${profile}.${field}: profile type ${profileType} conflicts with ${declarations.map(({ value_type: type }) => type).join(", ")}`,
    }));
}
