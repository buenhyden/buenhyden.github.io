/**
 * The governed Markdown source family: bytes to a parsed governed document.
 *
 * `document-profile-validator.mjs` owns whether a parsed document satisfies its
 * profile. This module owns the step before that question can be asked: reading
 * a frontmatter prefix, separating a structured prefix from its opaque tail,
 * deciding whether a path is governed Markdown at all, and parsing frontmatter,
 * headings and body positions. Nothing here judges a document against a rule.
 */
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  authorizesStructuredPrefixOpaqueTail,
  resolveDocumentProfile,
} from "./document-contract-model.mjs";
import { finding, isPlainObject } from "./document-contract-primitives.mjs";
import { sortFindings } from "./document-finding-order.mjs";

const moduleUrl = import.meta.url;
const moduleDirectory = moduleUrl.startsWith("file:")
  ? dirname(fileURLToPath(moduleUrl))
  : resolve(process.cwd(), "scripts/lib/docs");
const repoRoot = resolve(moduleDirectory, "../../..");
const requireBase = moduleUrl.startsWith("file:")
  ? resolve(repoRoot, "package.json")
  : resolve(process.cwd(), "package.json");
const require = createRequire(requireBase);
const yaml = require("js-yaml");
const { unified } = require("unified");
const { default: remarkParse } = require("remark-parse");
const markdownParser = unified().use(remarkParse);

const STANDARD_TOP_LEVEL_KEY = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const TOP_LEVEL_KEY =
  /^(?:("(?:[^"\\]|\\.)*")|('(?:[^']|'')*')|([^:]+?))\s*:(?:[ \t].*|)$/;

// Locate the fences without parsing YAML or normalizing the caller's bytes.
// By default content is required between the fences; governed documents also
// accept an immediately adjacent closing fence.
export function splitMarkdownFrontmatter(
  raw,
  { allowAdjacentClosing = false, allowClosingSuffix = false } = {},
) {
  const opening = /^---\r?\n/u.exec(raw);
  if (!opening) return null;
  const closingPattern = allowClosingSuffix
    ? /(?<=\n)---/gu
    : /(?<=\n)---(?=\r?\n|(?![\s\S]))/gu;
  closingPattern.lastIndex = opening[0].length;
  let closing = closingPattern.exec(raw);
  if (closing && !allowAdjacentClosing && closing.index === opening[0].length) {
    closing = closingPattern.exec(raw);
  }
  if (!closing) return null;
  const contentEnd =
    closing.index === opening[0].length
      ? closing.index
      : closing.index - (raw[closing.index - 2] === "\r" ? 2 : 1);
  const closingSuffix = raw.slice(closing.index + 3);
  const closingEnd =
    closing.index +
    3 +
    (allowClosingSuffix
      ? /^\r?\n?/u.exec(closingSuffix)[0].length
      : (/^\r?\n/u.exec(closingSuffix)?.[0].length ?? 0));
  return {
    frontmatter: raw.slice(opening[0].length, contentEnd),
    body: raw.slice(closingEnd),
    closingLineIndex: raw.slice(0, closing.index).split(/\r?\n/u).length - 1,
  };
}

export function extractMarkdownFrontmatterPrefix({ bytes, sourcePath }) {
  if (!Buffer.isBuffer(bytes)) {
    return {
      text: "",
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath ?? "",
          "Structured prefix input is invalid.",
        ),
      ],
    };
  }
  const opening = Buffer.from("---\n", "utf8");
  const closing = Buffer.from("\n---\n", "utf8");
  if (!bytes.subarray(0, opening.length).equals(opening)) {
    return {
      text: "",
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath,
          "Structured prefix must begin with YAML frontmatter.",
        ),
      ],
    };
  }
  const closingOffset = bytes.indexOf(closing, opening.length);
  if (closingOffset < 0) {
    return {
      text: "",
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath,
          "Structured prefix frontmatter is not closed.",
        ),
      ],
    };
  }
  try {
    return {
      text: new TextDecoder("utf-8", { fatal: true }).decode(
        bytes.subarray(0, closingOffset + closing.length),
      ),
      findings: [],
    };
  } catch {
    return {
      text: "",
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath,
          "Structured prefix is not valid UTF-8.",
        ),
      ],
    };
  }
}

export function extractStructuredPrefixOpaqueTail({
  bytes,
  profile,
  sourcePath,
}) {
  if (
    !Buffer.isBuffer(bytes) ||
    !authorizesStructuredPrefixOpaqueTail(profile)
  ) {
    return {
      structuredText: "",
      tailBytes: Buffer.alloc(0),
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath ?? "",
          "Structured-prefix opaque-tail input is invalid.",
        ),
      ],
    };
  }
  const closing = Buffer.from("\n---\n", "utf8");
  const prefix = extractMarkdownFrontmatterPrefix({ bytes, sourcePath });
  if (prefix.findings.length > 0) {
    return {
      structuredText: "",
      tailBytes: Buffer.alloc(0),
      findings: prefix.findings,
    };
  }
  const escapedKey = profile.opaque_tail.byte_count_key.replace(
    /[.*+?^${}()|[\]\\]/gu,
    "\\$&",
  );
  const matches = [
    ...prefix.text.matchAll(new RegExp(`^${escapedKey}:[ \\t]*(\\d+)$`, "gmu")),
  ];
  const byteCount = matches.length === 1 ? Number(matches[0][1]) : Number.NaN;
  const boundary = Buffer.from(profile.opaque_tail.boundary, "utf8");
  const tailOffset = bytes.length - byteCount;
  const boundaryOffset = tailOffset - boundary.length;
  if (
    !Number.isSafeInteger(byteCount) ||
    byteCount < 0 ||
    tailOffset < 0 ||
    boundaryOffset < 0 ||
    !bytes.subarray(boundaryOffset, tailOffset).equals(boundary)
  ) {
    return {
      structuredText: "",
      tailBytes: Buffer.alloc(0),
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath,
          "Opaque tail boundary or byte count is invalid.",
        ),
      ],
    };
  }
  const closingOffset = Buffer.byteLength(prefix.text) - closing.length;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  if (boundaryOffset < closingOffset + closing.length) {
    return {
      structuredText: "",
      tailBytes: Buffer.alloc(0),
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath,
          "Opaque tail boundary or byte count is invalid.",
        ),
      ],
    };
  }
  let structuredText;
  try {
    structuredText = decoder.decode(bytes.subarray(0, boundaryOffset));
  } catch {
    return {
      structuredText: "",
      tailBytes: Buffer.alloc(0),
      findings: [
        finding(
          "DCP_OPAQUE_TAIL",
          sourcePath,
          "Structured prefix is not valid UTF-8.",
        ),
      ],
    };
  }
  return {
    structuredText,
    tailBytes: bytes.subarray(tailOffset),
    findings: [],
  };
}

export function extractGovernedMarkdown({
  bytes,
  sourcePath,
  compiledMatchers,
}) {
  const prefix = extractMarkdownFrontmatterPrefix({ bytes, sourcePath });
  if (prefix.findings.length > 0)
    return { text: "", profile: null, findings: prefix.findings };
  const parsed = parseMarkdownDocument(prefix.text, sourcePath);
  const resolution = resolveDocumentProfile(
    {
      path: sourcePath,
      format: "markdown",
      frontmatter_type: parsed.frontmatter.type ?? null,
      frontmatter_keys: parsed.frontmatterKeys,
      readme_profile: parsed.frontmatter.readme_profile ?? null,
    },
    compiledMatchers,
  );
  if (resolution.findings.length > 0 || !resolution.profile) {
    return { text: "", profile: null, findings: resolution.findings };
  }
  if (authorizesStructuredPrefixOpaqueTail(resolution.profile)) {
    const extracted = extractStructuredPrefixOpaqueTail({
      bytes,
      profile: resolution.profile,
      sourcePath,
    });
    return {
      text: extracted.structuredText,
      profile: resolution.profile,
      findings: extracted.findings,
    };
  }
  try {
    return {
      text: new TextDecoder("utf-8", { fatal: true }).decode(bytes),
      profile: resolution.profile,
      findings: [],
    };
  } catch {
    return {
      text: "",
      profile: resolution.profile,
      findings: [
        finding(
          "DCP_UTF8",
          sourcePath,
          "Structured Markdown is not valid UTF-8.",
        ),
      ],
    };
  }
}

function normalizeYamlKey(match) {
  if (match[1]) {
    try {
      return JSON.parse(match[1]);
    } catch {
      return match[1].slice(1, -1);
    }
  }
  if (match[2]) {
    return match[2].slice(1, -1).replaceAll("''", "'");
  }
  return match[3].trim();
}

function literalRanges(node, ranges = []) {
  if (["code", "inlineCode", "blockquote", "list"].includes(node.type)) {
    ranges.push([node.position.start.offset, node.position.end.offset]);
  } else {
    for (const child of node.children ?? []) literalRanges(child, ranges);
  }
  return ranges;
}

function withoutComments(body, comments, keepOffsets = false) {
  const parts = [];
  let previousEnd = 0;
  for (const [start, end] of comments) {
    parts.push(
      body.slice(previousEnd, start),
      body
        .slice(start, end)
        .replace(/[^\n]+/gu, (segment) =>
          keepOffsets ? " ".repeat(segment.length) : "",
        ),
    );
    previousEnd = end;
  }
  return parts.join("") + body.slice(previousEnd);
}

function maskMarkdownComments(body, sourceTree) {
  if (!/<!--|%%/u.test(body)) return body;
  let ranges = literalRanges(sourceTree);
  const comments = [];
  let previousEnd = 0;
  for (const { 0: marker, index: start } of body.matchAll(/<!--|%%/gu)) {
    if (
      start < previousEnd ||
      ranges.some(([from, to]) => from <= start && start < to)
    )
      continue;
    const close = marker === "%%" ? "%%" : "-->";
    const closeAt = body.indexOf(close, start + marker.length);
    const end = closeAt === -1 ? body.length : closeAt + close.length;
    comments.push([start, end]);
    previousEnd = end;
    if (end === body.length) break;
    // A fence opened inside a comment can cover real Markdown after it.
    // Re-read the masked prefix before using any positions beyond that comment.
    if (ranges.some(([from, to]) => start <= from && from < end && end < to))
      ranges = literalRanges(
        markdownParser.parse(withoutComments(body, comments, true)),
      );
  }
  return comments.length ? withoutComments(body, comments) : body;
}

let lastMarkdownBody;

/** Read top-level CommonMark blocks with the repository's comment syntax. */
export function parseGovernedMarkdownBody(body) {
  // Evidence readers ask for several bindings on the same immutable body.
  if (lastMarkdownBody?.body === body) return lastMarkdownBody.parsed;
  const sourceTree = markdownParser.parse(body);
  const visible = maskMarkdownComments(body, sourceTree);
  const lines = visible.split("\n");
  const blocks = (visible === body ? sourceTree : markdownParser.parse(visible))
    .children;
  const headings = new Map();
  for (const block of blocks) {
    if (block.type !== "heading") continue;
    const line = block.position.start.line;
    // Bind authored ATX titles by their source spelling, including inline markup.
    const match = /^ {0,3}(#{1,6})[ \t]+(.+?)\s*$/u.exec(lines[line - 1]);
    if (match)
      headings.set(line, {
        level: block.depth,
        text: match[2].replace(/\s+#+\s*$/, "").trim(),
        line,
      });
  }
  const parsed = { lines, blocks, headings, sourceBlocks: sourceTree.children };
  lastMarkdownBody = { body, parsed };
  return parsed;
}

export function parseMarkdownDocument(text, sourcePath) {
  const findings = [];
  const lines = String(text).replaceAll("\r\n", "\n").split("\n");
  const boundary = splitMarkdownFrontmatter(lines.join("\n"), {
    allowAdjacentClosing: true,
  });
  let frontmatter = {};
  const frontmatterKeys = [];
  let frontmatterLines = [];
  let closingIndex = -1;

  if (lines[0] !== "---") {
    findings.push(
      finding(
        "DCP_FRONTMATTER",
        sourcePath,
        "Document must begin with YAML frontmatter.",
      ),
    );
  } else {
    closingIndex = boundary?.closingLineIndex ?? -1;
    if (closingIndex === -1) {
      findings.push(
        finding(
          "DCP_FRONTMATTER",
          sourcePath,
          "YAML frontmatter is not closed.",
        ),
      );
    } else {
      frontmatterLines = lines.slice(1, closingIndex);
      const seen = new Set();
      const rejectedKeys = new Set();
      for (let index = 1; index < closingIndex; index += 1) {
        if (
          /^[ \t]/.test(lines[index]) ||
          /^-\s/u.test(lines[index]) ||
          /^\s*(?:#|$)/.test(lines[index])
        ) {
          continue;
        }
        const match = TOP_LEVEL_KEY.exec(lines[index]);
        if (!match) {
          continue;
        }
        const key = normalizeYamlKey(match);
        frontmatterKeys.push(key);
        if (!STANDARD_TOP_LEVEL_KEY.test(key) && !rejectedKeys.has(key)) {
          findings.push(
            finding(
              "DCP_KEYSET",
              sourcePath,
              `Nonstandard top-level frontmatter key is not allowed: ${key}`,
            ),
          );
          rejectedKeys.add(key);
        }
        if (seen.has(key)) {
          findings.push(
            finding(
              "DCP_DUPLICATE_KEY",
              sourcePath,
              `Duplicate top-level frontmatter key: ${key}`,
            ),
          );
        }
        seen.add(key);
      }

      if (!findings.some(({ code }) => code === "DCP_DUPLICATE_KEY")) {
        try {
          const loaded = yaml.load(lines.slice(1, closingIndex).join("\n"), {
            schema: yaml.JSON_SCHEMA,
          });
          if (!isPlainObject(loaded)) {
            findings.push(
              finding(
                "DCP_FRONTMATTER",
                sourcePath,
                "YAML frontmatter must be a mapping.",
              ),
            );
          } else {
            frontmatter = loaded;
            for (const key of Object.keys(frontmatter)) {
              if (!frontmatterKeys.includes(key)) {
                frontmatterKeys.push(key);
              }
              if (!STANDARD_TOP_LEVEL_KEY.test(key) && !rejectedKeys.has(key)) {
                findings.push(
                  finding(
                    "DCP_KEYSET",
                    sourcePath,
                    `Nonstandard top-level frontmatter key is not allowed: ${key}`,
                  ),
                );
                rejectedKeys.add(key);
              }
            }
          }
        } catch (error) {
          findings.push(
            finding(
              "DCP_YAML",
              sourcePath,
              `Invalid YAML frontmatter: ${error.message.split("\n", 1)[0]}`,
            ),
          );
        }
      }
    }
  }

  const bodyStartIndex = closingIndex >= 0 ? closingIndex + 1 : 0;
  const body = lines.slice(bodyStartIndex).join("\n").replaceAll("\r", "\n");
  const parsedBody = parseGovernedMarkdownBody(body);
  const headings = Array.from(parsedBody.headings.values(), (heading) => ({
    ...heading,
    line: heading.line + bodyStartIndex,
  }));
  return {
    frontmatter,
    frontmatterKeys,
    frontmatterLines,
    headings,
    blocks: parsedBody.blocks,
    sourceBlocks: parsedBody.sourceBlocks,
    h1Count: headings.filter(({ level }) => level === 1).length,
    body,
    bodyStartLine: bodyStartIndex + 1,
    findings: sortFindings(findings),
  };
}
