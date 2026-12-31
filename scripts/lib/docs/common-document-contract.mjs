import { createHash } from "node:crypto";
import commonDocumentContract from "../../../docs/99.templates/01.contracts/common-document-contract.json" with { type: "json" };
import { isSemanticVersion } from "./revision-freshness.mjs";
import { hasNonPlaceholderContent } from "./section-tree.mjs";
import {
  parseGovernedMarkdownBody,
  splitMarkdownFrontmatter,
} from "./governed-markdown-parsing.mjs";

export { commonDocumentContract };
export const COMMON_DOCUMENT_CONTRACT_PATH =
  "docs/99.templates/01.contracts/common-document-contract.json";
export const RELATIONS = new Set(commonDocumentContract.relation_kinds);
const COMMON_KEYS = new Set(["scope", "lifecycle", "adoption", "relations"]);
const envelope = Object.entries(commonDocumentContract.headings).flatMap(
  ([title, children]) => [
    { level: 2, text: title },
    ...children.map((text) => ({ level: 3, text })),
  ],
);
const nonblank = (value) =>
  typeof value === "string" && value.trim().length > 0;

/** Every common H3 has exactly one nonblank shared rule; a gap or extra rule fails closed. */
export function commonSectionRuleFindings(contract = commonDocumentContract) {
  const sections = Object.values(contract.headings ?? {}).flat();
  const rules = contract.section_rules ?? {};
  return [
    ...sections
      .filter((title) => !nonblank(rules[title]))
      .map((title) => `Common section has no rule: ${title}`),
    ...Object.keys(rules)
      .filter((title) => !sections.includes(title))
      .map((title) => `Rule names no common section: ${title}`),
  ];
}
const ruleFindings = commonSectionRuleFindings();
if (ruleFindings.length) throw new TypeError(ruleFindings.join("; "));

export function commonContractBinding(text) {
  const contract = JSON.parse(text);
  return {
    path: COMMON_DOCUMENT_CONTRACT_PATH,
    contract_id: contract.contract_id,
    version: contract.version,
    sha256: createHash("sha256").update(text).digest("hex"),
  };
}

export function projectCommonMetadata(
  frontmatter,
  profile,
  { templateMode = false } = {},
) {
  const binding = profile.common_document;
  if (
    !binding ||
    !Object.hasOwn(commonDocumentContract.payload_profiles, binding.kind)
  )
    throw new TypeError(`Unknown common kind for ${profile.id}`);
  const result = Object.fromEntries(
    ["title", "version", "owner", "scope"].map((key) => [
      key,
      frontmatter[key],
    ]),
  );
  result.kind = binding.kind;
  if (Object.hasOwn(frontmatter, "kind") && frontmatter.kind !== binding.kind)
    throw new TypeError("kind conflicts with the profile binding");
  if (binding.lifecycle_source === "status") {
    if (
      !Object.hasOwn(binding.lifecycle_map, frontmatter.status) ||
      !binding.lifecycle_map[frontmatter.status]
    )
      throw new TypeError(`Unmapped document status: ${frontmatter.status}`);
    if (Object.hasOwn(frontmatter, "lifecycle"))
      throw new TypeError(
        "status owns lifecycle; a second lifecycle source is forbidden",
      );
    result.lifecycle = binding.lifecycle_map[frontmatter.status];
  } else if (binding.lifecycle_source === "lifecycle")
    result.lifecycle = frontmatter.lifecycle;
  else throw new TypeError("Unknown lifecycle source");
  if (
    !["title", "owner"].every((key) => nonblank(result[key])) ||
    !isSemanticVersion(result.version)
  )
    throw new TypeError(
      "Common metadata requires title, owner and an exact numeric version",
    );
  if (
    !commonDocumentContract.metadata.lifecycle.enum.includes(result.lifecycle)
  )
    throw new TypeError(`Unknown lifecycle: ${result.lifecycle}`);
  const scope = result.scope;
  if (
    !scope ||
    Array.isArray(scope) ||
    !nonblank(scope.subject) ||
    (!commonDocumentContract.metadata.scope.properties.layer.enum.includes(
      scope.layer,
    ) &&
      !(templateMode && scope.layer === "{{SCOPE_LAYER}}")) ||
    Object.keys(scope).some((key) => !["subject", "layer"].includes(key))
  )
    throw new TypeError("scope requires an explicit subject and common layer");
  if (result.lifecycle === "active" && !nonblank(frontmatter.adoption))
    throw new TypeError(
      "active requires an explicit adoption basis; owner and check PASS are not approval",
    );
  if (
    !templateMode &&
    /\{\{[^{}]+\}\}/u.test(
      JSON.stringify([result, frontmatter.adoption, frontmatter.relations]),
    )
  )
    throw new TypeError("Common metadata contains an unfilled placeholder");
  for (const relation of frontmatter.relations ?? []) {
    if (
      !relation ||
      !RELATIONS.has(relation.type) ||
      !nonblank(relation.target) ||
      (/^[a-z][a-z0-9+.-]*:/iu.test(relation.target) &&
        relation.type !== "cites") ||
      Object.keys(relation).some((key) => !["type", "target"].includes(key))
    )
      throw new TypeError(
        "A relation requires a known semantic type and target",
      );
  }
  return result;
}

/** Issued IF identities stay stable; the owning table supplies functional/quality meaning. */
export function projectRequirementRows(
  rows,
  kind,
  interfaceRefs = {},
  issuedInterfaceRefs = {},
) {
  if (!["functional", "quality"].includes(kind))
    throw new TypeError("Unknown requirement kind");
  const prefix = kind === "functional" ? "FR" : "NFR";
  return rows.map(([id, ...cells]) => {
    const issued = /^REQ-\d{4}-IF-\d{4}$/u.test(id);
    if (issued && !Object.hasOwn(issuedInterfaceRefs, id))
      throw new TypeError(`New IF identity is forbidden: ${id}`);
    if (!new RegExp(`^REQ-\\d{4}-${prefix}-\\d{4}$`, "u").test(id) && !issued)
      throw new TypeError(`Requirement ${id} does not match its ${kind} table`);
    const refs = interfaceRefs[id] ?? (issued ? issuedInterfaceRefs[id] : []);
    if (
      !Array.isArray(refs) ||
      refs.some((ref) => !nonblank(ref)) ||
      (issued && !refs.length)
    )
      throw new TypeError(
        `Requirement ${id} needs explicit interface_refs; new IF identities are forbidden`,
      );
    return { id, kind, interface_refs: refs, cells };
  });
}

/**
 * The role sections a common-envelope document still writes. A childless role
 * section whose meaning a common H3 owns is dropped, and so is a parent whose
 * children are all dropped. A parent that itself repeats a common H3 is dropped
 * and its remaining children rise one level.
 */
export function envelopeSections(sections) {
  const covered = commonDocumentContract.covered_role_sections;
  // A key is a bare title, or `Parent/Child` when the title alone is ambiguous.
  const isCovered = (title, parent) =>
    Object.hasOwn(covered, title) ||
    Object.hasOwn(covered, `${parent}/${title}`);
  const dropped = [];
  const raised = new Map();
  let tree;
  if (sections.tree) {
    tree = [];
    for (const node of sections.tree) {
      const all = node.children ?? [];
      const children = all.filter(({ title }) => !isCovered(title, node.title));
      if (all.length ? children.length === 0 : isCovered(node.title)) {
        dropped.push(node.title);
        continue;
      }
      // The parent repeats a common H3, so its remaining children stand alone.
      // Overview stays: package traceability reads the goal and limits under it.
      if (node.title !== "Overview" && isCovered(node.title)) {
        dropped.push(node.title);
        raised.set(
          node.title,
          children.map(({ title }) => title),
        );
        tree.push(
          ...children.map((child) => ({
            ...child,
            level: 2,
            parent_id: null,
            children: [],
          })),
        );
        continue;
      }
      for (const { title } of all)
        if (isCovered(title, node.title))
          dropped.push(`${node.title}/${title}`);
      tree.push({ ...node, children });
    }
  } else {
    dropped.push(
      ...[...sections.required, ...sections.optional].filter((title) =>
        isCovered(title),
      ),
    );
  }
  const keep = (titles) =>
    titles?.flatMap(
      (title) => raised.get(title) ?? (dropped.includes(title) ? [] : [title]),
    ) ?? titles;
  return {
    dropped,
    sections: {
      ...sections,
      required: keep(sections.required),
      optional: keep(sections.optional),
      ...(sections.order && { order: keep(sections.order) }),
      ...(tree && { tree }),
    },
  };
}

export function hasCommonEnvelope(parsed) {
  return (
    Object.hasOwn(parsed.frontmatter ?? {}, "scope") ||
    parsed.headings.some(
      ({ text, level }) =>
        level === 2 && Object.hasOwn(commonDocumentContract.headings, text),
    )
  );
}

/** A role view keeps source line coordinates; it is never a renderer's heading list. */
export function projectRolePayload(parsed) {
  const start = parsed.headings.find(
    ({ text, level }) => level === 3 && text === "본문과 규칙",
  );
  if (!start) return parsed;
  const parent = parsed.headings
    .filter(({ line, level }) => line < start.line && level === 2)
    .at(-1);
  if (parent?.text !== "내용 계약") return parsed;
  const end =
    parsed.headings.find(({ line, level }) => line > start.line && level <= 3)
      ?.line ?? Infinity;
  const headings = parsed.headings
    .filter(
      ({ line, level }) => level === 1 || (start.line < line && line < end),
    )
    .map((heading) =>
      heading.level >= 4 ? { ...heading, level: heading.level - 2 } : heading,
    );
  const byLine = new Map(headings.map((heading) => [heading.line, heading]));
  const lines = parsed.body.split("\n").map((line, index) => {
    const number = index + parsed.bodyStartLine;
    const heading = byLine.get(number);
    if (heading?.level === 1) return line;
    if (number <= start.line || number >= end) return "";
    return heading
      ? line.replace(/^( {0,3})#{4,6}(?=\s)/u, `$1${"#".repeat(heading.level)}`)
      : line;
  });
  return { ...parsed, headings, body: lines.join("\n") };
}

/** Common-only keys are checked above, then excluded from the older role keyset. */
export function projectRoleMetadata(parsed, profile) {
  const allowed = new Set([
    ...(profile.frontmatter?.required ?? []),
    ...(profile.frontmatter?.optional ?? []),
  ]);
  const removed = new Set(
    [...COMMON_KEYS, "kind", "title", "version", "owner"].filter(
      (key) => !allowed.has(key),
    ),
  );
  return {
    ...parsed,
    frontmatter: Object.fromEntries(
      Object.entries(parsed.frontmatter).filter(([key]) => !removed.has(key)),
    ),
    frontmatterKeys: parsed.frontmatterKeys.filter((key) => !removed.has(key)),
  };
}

export function validateCommonDocument(
  parsed,
  profile,
  { templateMode = false } = {},
) {
  if (!profile.common_document) return [];
  if (!hasCommonEnvelope(parsed))
    return profile.common_document.output === "document"
      ? [
          {
            code: "DCP_COMMON_DOCUMENT",
            path: parsed.sourcePath ?? profile.template ?? "",
            message: "Document does not use the common document form",
          },
        ]
      : [];
  const findings = [];
  const report = (message) =>
    findings.push({
      code: "DCP_COMMON_DOCUMENT",
      path: parsed.sourcePath ?? profile.template ?? "",
      message,
    });
  const headings = parsed.headings.filter(
    ({ level }) => level === 2 || level === 3,
  );
  if (
    JSON.stringify(headings.map(({ level, text }) => ({ level, text }))) !==
    JSON.stringify(envelope)
  )
    report("Common H2/H3 headings must match the contract exactly, in order");
  for (const [index, heading] of headings.entries()) {
    if (heading.level !== 3) continue;
    const next = headings[index + 1]?.line ?? Infinity;
    if (
      !(parsed.blocks ?? []).some((block) => {
        const line = block.position.start.line + parsed.bodyStartLine - 1;
        return (
          heading.line < line &&
          line < next &&
          hasNonPlaceholderContent(block, templateMode)
        );
      })
    )
      report(`Empty common section: ${heading.text}`);
  }
  if (profile.common_document.output === "document") {
    const { dropped } = envelopeSections(profile.sections);
    let parent = "";
    for (const { level, text } of projectRolePayload(parsed).headings) {
      if (level === 2) parent = text;
      const path = level === 3 ? `${parent}/${text}` : text;
      if ((level === 2 || level === 3) && dropped.includes(path))
        report(`Role section repeats a common section: ${path}`);
    }
  }
  try {
    projectCommonMetadata(parsed.frontmatter, profile, { templateMode });
  } catch (error) {
    report(error.message);
  }
  if (!templateMode) {
    const visit = (node) => {
      if (node.type === "code" || node.type === "inlineCode") return;
      if (
        node.type === "html" &&
        /<!--\s*(?:작성 규칙|작성 안내|Author prompt):/iu.test(node.value)
      )
        report(
          "Authored documents must remove template authoring instructions",
        );
      if (
        typeof node.value === "string" &&
        /\{\{[^{}\n]+\}\}/u.test(node.value)
      )
        report("Authored documents must fill common section placeholders");
      for (const child of node.children ?? []) visit(child);
    };
    for (const block of parsed.sourceBlocks ?? parsed.blocks ?? [])
      visit(block);
  }
  return findings;
}

/** Native consumers receive only the declared payload, including its original frontmatter. */
export function extractNativeTemplate(text) {
  const body =
    splitMarkdownFrontmatter(text, { allowAdjacentClosing: true })?.body ??
    text;
  const { blocks, headings, lines } = parseGovernedMarkdownBody(body);
  const payloads = blocks.filter(
    (block) => block.type === "code" && block.lang === "native-payload",
  );
  const start = [...headings.values()].find(
    ({ level, text: title }) => level === 3 && title === "본문과 규칙",
  );
  const end =
    [...headings.values()].find(
      ({ line, level }) => line > (start?.line ?? Infinity) && level <= 3,
    )?.line ?? Infinity;
  const payload = payloads[0];
  const opening =
    payload &&
    /^ {0,3}(`{3,}|~{3,})native-payload\s*$/u.exec(
      lines[payload.position.start.line - 1],
    );
  const closing =
    payload &&
    /^ {0,3}(`{3,}|~{3,})\s*$/u.exec(lines[payload.position.end.line - 1]);
  if (
    payloads.length !== 1 ||
    !start ||
    !opening ||
    !closing ||
    closing[1][0] !== opening[1][0] ||
    closing[1].length < opening[1].length ||
    payload.position.start.line <= start.line ||
    payload.position.end.line >= end
  )
    throw new TypeError(
      "A native definition requires exactly one closed native-payload block",
    );
  return `${payload.value}\n`;
}
