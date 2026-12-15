// Section trees: the H2 and H3 contract of an adopted role (COMMON-DOC-FORM-1).
//
// A profile whose `sections.tree` is present authors its sections there only.
// Its flat `required`, `optional` and `order` lists are derived from the tree;
// the Registry check rejects a list that differs from the derivation, so the
// flat lists that existing consumers read cannot drift from the tree.
import { finding } from "./document-contract-primitives.mjs";
import { parseGovernedMarkdownBody } from "./governed-markdown-parsing.mjs";

const PLACEHOLDER = /^(?:todo|tbd|tba|n\/?a|none|-+|—)\.?$/iu;
const HTML_MARKUP =
  /<!--[\s\S]*?(?:-->|$)|<\/?[a-z](?:[^<>"']|"[^"]*"|'[^']*')*>/giu;
const IMAGE_SOURCE =
  /"[^"]*"|'[^']*'|\ssrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/giu;

function byOrder(nodes) {
  return [...(nodes ?? [])].sort((left, right) => left.order - right.order);
}

/** The flat lists a tree implies; conditional and optional H2 are optional. */
export function deriveSectionLists(tree) {
  const h2 = byOrder(tree);
  return {
    required: h2
      .filter((node) => node.requiredness === "required")
      .map((node) => node.title),
    optional: h2
      .filter((node) => node.requiredness !== "required")
      .map((node) => node.title),
    order: h2.map((node) => node.title),
  };
}

/** Registry-side checks: identity, parentage, order and derived-list parity. */
export function sectionTreeRegistryFindings(
  profile,
  path = "docs/99.templates/registry.json",
) {
  const tree = profile.sections?.tree;
  if (!tree) return [];
  const findings = [];
  const report = (message) =>
    findings.push(
      finding("STAGE99_SECTION_TREE", path, `${profile.id}: ${message}`),
    );
  for (const id of profile.sections.local_h3 ?? []) {
    if (!tree.some((node) => node.section_id === id))
      report(`local_h3 names unknown H2 ${id}`);
  }
  const ids = new Set();
  const visit = (nodes, level, parentId) => {
    const orders = nodes.map((node) => node.order).sort((a, b) => a - b);
    if (orders.some((order, index) => order !== index + 1))
      report(
        `orders under ${parentId ?? "the root"} must be 1..${nodes.length} without gaps`,
      );
    const titles = new Set();
    for (const node of nodes) {
      if (ids.has(node.section_id))
        report(`duplicate section_id ${node.section_id}`);
      ids.add(node.section_id);
      if (node.level !== level)
        report(`${node.section_id} must be level ${level}`);
      if (node.parent_id !== parentId)
        report(`${node.section_id} must name parent ${parentId}`);
      if (titles.has(node.title))
        report(`duplicate sibling title ${node.title}`);
      titles.add(node.title);
      if (level === 3 && (node.children ?? []).length > 0)
        report(`${node.section_id} is an H3 and cannot have children`);
      if (level === 2) visit(node.children ?? [], 3, node.section_id);
    }
  };
  visit(tree, 2, null);
  const derived = deriveSectionLists(tree);
  for (const key of ["required", "optional", "order"]) {
    if (
      JSON.stringify(profile.sections[key] ?? []) !==
      JSON.stringify(derived[key])
    )
      report(`sections.${key} must equal the list derived from sections.tree`);
  }
  return findings;
}

function hasImageSource(tag) {
  if (!/^<img\s/iu.test(tag)) return false;
  for (const [, doubleQuoted, singleQuoted, unquoted] of tag.matchAll(
    IMAGE_SOURCE,
  )) {
    const source = doubleQuoted ?? singleQuoted ?? unquoted;
    if (source !== undefined) return source.trim() !== "";
  }
  return false;
}

/** True when a Markdown block contains visible content beyond placeholders. */
export function hasNonPlaceholderContent(node, templateMode) {
  if (["heading", "thematicBreak", "definition"].includes(node.type))
    return false;
  if (["image", "imageReference"].includes(node.type)) return true;
  if (node.children)
    return node.children.some((child) =>
      hasNonPlaceholderContent(child, templateMode),
    );
  if (typeof node.value !== "string") return false;
  const value =
    node.type === "html"
      ? node.value.replace(HTML_MARKUP, (tag) =>
          hasImageSource(tag) ? tag : "",
        )
      : node.value;
  const visible = value
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) => line !== "" && !/^(?:#{1,6}(?:\s|$)|`{3,}|~{3,})/u.test(line),
    );
  if (templateMode) return visible.length > 0;
  return visible.some(
    (line) => !PLACEHOLDER.test(line.replace(/^[-*+]\s+/u, "")),
  );
}

function requiresContent(node) {
  return node.requiredness !== "optional" || node.empty_policy === "forbidden";
}

function bodyLines(parsed, from, to) {
  const all = parsed.body.split("\n");
  const start = from - parsed.bodyStartLine + 1;
  const end = Number.isFinite(to) ? to - parsed.bodyStartLine : all.length;
  return all.slice(start, end);
}

/**
 * Check a parsed document's H2 and H3 headings against a section tree.
 * `parsed.headings` already excludes headings inside fences and comments.
 * With `requireAll`, every declared section must be present (templates).
 */
export function validateSectionTree(
  parsed,
  tree,
  sourcePath,
  { templateMode = false, requireAll = false, localH3 = [] } = {},
) {
  const findings = [];
  const report = (code, message) =>
    findings.push(finding(code, sourcePath, message));
  const { blocks } = parseGovernedMarkdownBody(parsed.body);
  const sectionHasContent = (from, to) =>
    blocks.some((block) => {
      const line = block.position.start.line + parsed.bodyStartLine - 1;
      return (
        from < line &&
        line < to &&
        hasNonPlaceholderContent(block, templateMode)
      );
    });
  const headings = parsed.headings.filter(
    ({ level }) => level === 2 || level === 3,
  );
  const byTitle = new Map(byOrder(tree).map((node) => [node.title, node]));
  const childOwner = new Map();
  for (const node of tree)
    for (const child of node.children ?? [])
      childOwner.set(child.title, node.title);

  const groups = [];
  for (const [index, heading] of headings.entries()) {
    const next = headings[index + 1]?.line ?? Number.POSITIVE_INFINITY;
    if (heading.level === 2) groups.push({ heading, next, children: [] });
    else if (groups.length === 0)
      report(
        "DCP_H3_PARENT",
        `H3 ${heading.text} appears before any H2 section.`,
      );
    else groups.at(-1).children.push({ heading, next });
  }
  // An H2 section runs to the next H2, across its own H3 sections.
  for (const [index, group] of groups.entries())
    group.next = groups[index + 1]?.heading.line ?? Number.POSITIVE_INFINITY;

  for (const node of byOrder(tree)) {
    const present = groups.some((group) => group.heading.text === node.title);
    if (!present && requireAll)
      report(
        "DCP_SECTION_REQUIRED",
        `Template must declare H2 section: ${node.title}`,
      );
  }

  for (const group of groups) {
    const node = byTitle.get(group.heading.text);
    if (!node) continue; // H2 vocabulary, order and cardinality are checked by the flat lists.
    const children = byOrder(node.children);
    const declared = new Map(children.map((child) => [child.title, child]));
    const seen = new Map();
    let lastOrder = 0;
    for (const { heading, next } of group.children) {
      seen.set(heading.text, (seen.get(heading.text) ?? 0) + 1);
      if (seen.get(heading.text) === 2)
        report(
          "DCP_H3_DUPLICATE",
          `H3 ${heading.text} occurs more than once under ${node.title}.`,
        );
      const child = declared.get(heading.text);
      if (!child) {
        const owner = childOwner.get(heading.text);
        if (!owner && !templateMode && localH3.includes(node.section_id)) {
          if (!sectionHasContent(heading.line, next))
            report(
              "DCP_H3_EMPTY",
              `H3 section has no substantive content: ${node.title} / ${heading.text}`,
            );
          continue;
        }
        report(
          owner ? "DCP_H3_PARENT" : "DCP_H3_UNDECLARED",
          owner
            ? `H3 ${heading.text} belongs under ${owner}, not ${node.title}.`
            : `H3 ${heading.text} is not declared under ${node.title}.`,
        );
        continue;
      }
      if (child.order < lastOrder)
        report(
          "DCP_H3_ORDER",
          `H3 sections under ${node.title} must follow order: ${children.map((c) => c.title).join(", ")}`,
        );
      lastOrder = Math.max(lastOrder, child.order);
      if (requiresContent(child) && !sectionHasContent(heading.line, next))
        report(
          "DCP_H3_EMPTY",
          `H3 section has no substantive content: ${node.title} / ${child.title}`,
        );
    }
    for (const child of children) {
      if (seen.has(child.title)) continue;
      if (child.requiredness === "required" || requireAll)
        report(
          "DCP_H3_REQUIRED",
          `H3 section is missing under ${node.title}: ${child.title}`,
        );
    }
    if (
      !templateMode &&
      requiresContent(node) &&
      !sectionHasContent(group.heading.line, group.next)
    )
      report(
        "DCP_SECTION_EMPTY",
        `Required H2 section holds only placeholders: ${node.title}`,
      );
  }
  return findings;
}

/**
 * The lines of the section at a heading path, such as
 * ["Verification Evidence", "Results"]; null when absent. Fenced and commented
 * headings do not count, because `parsed.headings` excludes them.
 */
export function sectionLinesAtPath(parsed, titles) {
  const headings = parsed.headings.filter(
    ({ level }) => level >= 2 && level <= 3,
  );
  let scopeStart = 0;
  let scopeEnd = headings.length;
  let found = null;
  for (const [depth, title] of titles.entries()) {
    const level = depth + 2;
    let match = -1;
    for (let index = scopeStart; index < scopeEnd; index += 1) {
      if (headings[index].level === level && headings[index].text === title) {
        match = index;
        break;
      }
    }
    if (match === -1) return null;
    let end = match + 1;
    while (end < scopeEnd && headings[end].level > level) end += 1;
    found = {
      from: headings[match].line,
      to: headings[end]?.line ?? Number.POSITIVE_INFINITY,
    };
    scopeStart = match + 1;
    scopeEnd = end;
  }
  return found ? bodyLines(parsed, found.from, found.to) : null;
}
