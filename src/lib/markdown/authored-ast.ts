import type { Html, Image, Root, RootContent, Text } from "mdast";
import type { Node, Parent } from "unist";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";

export interface AuthoredFigure extends Parent {
  type: "authoredFigure";
  children: Array<Image | AuthoredCaption>;
}
interface AuthoredCaption extends Parent {
  type: "authoredCaption";
  children: Text[];
}
export interface AuthoredYoutube extends Node {
  type: "authoredYoutube";
  id: string;
  title?: string;
}
declare module "mdast" {
  interface RootContentMap {
    authoredFigure: AuthoredFigure;
    authoredCaption: AuthoredCaption;
    authoredYoutube: AuthoredYoutube;
  }
  interface BlockContentMap {
    authoredFigure: AuthoredFigure;
    authoredYoutube: AuthoredYoutube;
  }
  interface Data {
    authoredLiteral?: boolean;
    authoredMedia?: boolean;
  }
}

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);
const excluded = new Set(["code", "inlineCode", "math", "inlineMath"]);
const voidTags =
  /^(?:area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i;

function invalidEmbed(): never {
  throw new Error("Invalid authored media arguments");
}

function imageSource(value: string): string {
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return invalidEmbed();
  }
  // Typed images are local assets. Filesystem containment is resolved by the
  // existing renderer/copier after this syntax-only boundary.
  if (
    !value.trim() ||
    Array.from(decoded).some(
      (char) => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127,
    ) ||
    decoded.includes("\\") ||
    /^[a-z][a-z0-9+.-]*:/i.test(decoded) ||
    decoded.startsWith("/") ||
    /(?:^|\/)\.\.(?:\/|$)/u.test(decoded)
  )
    return invalidEmbed();
  return value;
}

function parseArguments(source: string, allowed: string[], primary: string) {
  const args: Record<string, string> = {};
  let remaining = source.trim();
  while (remaining) {
    const keyMatch = /^([a-z][a-z0-9_-]*)\s*=\s*/i.exec(remaining);
    const key = keyMatch ? keyMatch[1].toLowerCase() : primary;
    if (!allowed.includes(key) || Object.hasOwn(args, key)) invalidEmbed();
    if (keyMatch) remaining = remaining.slice(keyMatch[0].length);
    const quote = remaining[0];
    let length: number;
    let value: string;
    if (quote === '"' || quote === "'") {
      const end = remaining.indexOf(quote, 1);
      if (end < 0) invalidEmbed();
      value = remaining.slice(1, end);
      length = end + 1;
    } else {
      const token = /^[^\s"'=<>]+/u.exec(remaining);
      if (!token) invalidEmbed();
      value = token[0];
      length = value.length;
    }
    if (remaining.length > length && !/\s/u.test(remaining[length]))
      invalidEmbed();
    args[key] = value;
    remaining = remaining.slice(length).trimStart();
  }
  if (!args[primary]?.trim()) invalidEmbed();
  return args;
}

function shortcode(value: string): AuthoredFigure | AuthoredYoutube {
  const match = /^\{\{<\s*(figure|youtube)\b([\s\S]*?)>\}\}$/u.exec(value);
  if (!match) invalidEmbed();
  const kind = match[1];
  const args = parseArguments(
    match[2],
    kind === "figure" ? ["src", "alt", "title", "caption"] : ["id", "title"],
    kind === "figure" ? "src" : "id",
  );
  if (kind === "youtube") {
    if (!/^[A-Za-z0-9_-]{11}$/u.test(args.id)) invalidEmbed();
    return { type: "authoredYoutube", id: args.id, title: args.title };
  }
  return {
    type: "authoredFigure",
    data: {
      hName: "figure",
      hProperties: { className: ["my-8", "flex", "flex-col", "items-center"] },
    },
    children: [
      {
        type: "image",
        url: imageSource(args.src),
        alt: args.alt ?? args.title ?? "",
        title: args.title,
        data: { authoredMedia: true },
      },
      ...(args.caption
        ? [
            {
              type: "authoredCaption" as const,
              data: { hName: "figcaption" },
              children: [
                {
                  type: "text" as const,
                  value: args.caption,
                  data: { authoredLiteral: true },
                },
              ],
            },
          ]
        : []),
    ],
  };
}

/** Find the close delimiter without treating a quoted value as syntax. */
function shortcodeEnd(source: string, start: number): number {
  let quote = "";
  for (let index = start + 3; index < source.length; index++) {
    const char = source[index];
    if (quote) {
      if (char === quote) quote = "";
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (source.startsWith(">}}", index)) {
      return index + 3;
    }
  }
  return invalidEmbed();
}

function literal(value: string): Text {
  return { type: "text", value, data: { authoredLiteral: true } };
}

interface HtmlTagToken {
  name: string;
  closing: boolean;
  selfClosing: boolean;
  start: number;
  end: number;
}

/** Only examine remark HTML nodes, ignoring comments and quoted attributes. */
function htmlTagTokens(node: Html): HtmlTagToken[] {
  const tokens: HtmlTagToken[] = [];
  const source = node.value;
  const offset = node.position?.start.offset ?? 0;
  let cursor = 0;
  while (cursor < source.length) {
    const start = source.indexOf("<", cursor);
    if (start < 0) break;
    const opaque = source.startsWith("<!--", start)
      ? ["<!--", "-->"]
      : source.startsWith("<![CDATA[", start)
        ? ["<![CDATA[", "]]>"]
        : source.startsWith("<?", start)
          ? ["<?", "?>"]
          : null;
    if (opaque) {
      const end = source.indexOf(opaque[1], start + opaque[0].length);
      cursor = end < 0 ? source.length : end + opaque[1].length;
      continue;
    }
    let quote = "";
    let end = start + 1;
    for (; end < source.length; end++) {
      const char = source[end];
      if (quote) {
        if (char === quote) quote = "";
      } else if (char === '"' || char === "'") quote = char;
      else if (char === ">") break;
    }
    if (end === source.length) break;
    const tag = /^<(\/?)([a-z][a-z0-9-]*)(?=[\s/>])/i.exec(
      source.slice(start, end + 1),
    );
    cursor = end + 1;
    if (!tag) continue;
    const name = tag[2].toLowerCase();
    const closing = tag[1] === "/";
    tokens.push({
      name,
      closing,
      selfClosing: /\/>$/u.test(source.slice(start, end + 1)),
      start: offset + start,
      end: offset + end + 1,
    });
    // CommonMark raw-text blocks are already one authored HTML node; their
    // body is not a second stream of tags that can close an enclosing region.
    if (!closing && /^(?:script|style|textarea|pre)$/u.test(name)) {
      const close = new RegExp("</" + name + "\\s*>", "ig");
      close.lastIndex = cursor;
      const match = close.exec(source);
      if (!match) break;
      tokens.push({
        name,
        closing: true,
        selfClosing: false,
        start: offset + match.index,
        end: offset + match.index + match[0].length,
      });
      cursor = match.index + match[0].length;
    }
  }
  return tokens;
}

function isBlockEmbed(node: Node): node is AuthoredFigure | AuthoredYoutube {
  return node.type === "authoredFigure" || node.type === "authoredYoutube";
}

/** Lift typed blocks through phrasing wrappers and split paragraphs around them. */
function liftBlockEmbeds(parent: Parent) {
  const splitContainers = new Set([
    "paragraph",
    "heading",
    "emphasis",
    "strong",
    "delete",
    "link",
    "linkReference",
  ]);
  parent.children = (parent.children as RootContent[]).flatMap(
    (node): RootContent[] => {
      if (!("children" in node) || isBlockEmbed(node)) return [node];
      liftBlockEmbeds(node);
      const children = node.children as RootContent[];
      if (!splitContainers.has(node.type) || !children.some(isBlockEmbed))
        return [node];
      const output: RootContent[] = [];
      let phrasing: RootContent[] = [];
      const flush = () => {
        if (
          phrasing.some((child) => child.type !== "text" || child.value.trim())
        ) {
          output.push({ ...node, children: phrasing } as RootContent);
        }
        phrasing = [];
      };
      for (const child of children) {
        if (isBlockEmbed(child)) {
          flush();
          output.push(child);
        } else phrasing.push(child);
      }
      flush();
      return output;
    },
  );
}

/** Parse first; only source spans belonging to ordinary AST text may start an embed. */
export function prepareAuthoredMarkdownAst(markdown: string): Root {
  const tree = parser.parse(markdown);
  const htmlNodes: Html[] = [];
  visit(tree, "html", (node) => {
    htmlNodes.push(node);
  });
  const tags = htmlNodes.flatMap(htmlTagTokens);
  let literalUntil = 0;
  const htmlRegionEnd = (opening: HtmlTagToken): number => {
    let depth = 0;
    for (const tag of tags) {
      if (
        tag.start < opening.start ||
        tag.name !== opening.name ||
        tag.selfClosing
      )
        continue;
      depth += tag.closing ? -1 : 1;
      if (depth === 0) return tag.end;
    }
    // An orphan pseudo-tag is literal on its own; it cannot claim later
    // headings, lists, tables or images as an authored HTML region.
    return 0;
  };
  // Partial text spans need the parser's entity/escape decoding, not raw source.
  const textSlice = (value: string): Text => {
    const fragment = parser.parse("x" + value + "x");
    const text = (node: Node): string => {
      if ("value" in node && typeof node.value === "string") return node.value;
      return "children" in node
        ? (node as Parent).children.map(text).join("")
        : "";
    };
    return { type: "text", value: text(fragment).slice(1, -1) };
  };
  const walk = (parent: Parent) => {
    const children = parent.children as RootContent[];
    const output: RootContent[] = [];
    for (let index = 0; index < children.length; index++) {
      const node = children[index];
      const nodeStart = node.position?.start.offset;
      const nodeEnd = node.position?.end.offset;
      if (
        nodeStart !== undefined &&
        nodeEnd !== undefined &&
        nodeStart < literalUntil
      ) {
        if ("children" in node && nodeEnd > literalUntil) {
          walk(node);
          output.push(node);
        } else output.push(literal(markdown.slice(nodeStart, nodeEnd)));
        continue;
      }
      if (excluded.has(node.type)) {
        output.push(node);
        continue;
      }
      if (node.type === "html") {
        const opening = tags.find((tag) => tag.start === nodeStart);
        if (
          opening &&
          !opening.closing &&
          !opening.selfClosing &&
          !voidTags.test(opening.name)
        ) {
          literalUntil = htmlRegionEnd(opening);
        }
        output.push(literal(node.value));
        continue;
      }
      if (
        node.type !== "text" ||
        node.position?.start.offset === undefined ||
        node.position.end.offset === undefined
      ) {
        if ("children" in node) walk(node);
        output.push(node);
        continue;
      }
      const start = node.position.start.offset;
      const raw = markdown.slice(start, node.position.end.offset);
      const candidates = /\{\{<\s*(?:figure|youtube)\b|!\[\[/gu;
      let cursor = 0;
      let transformed = false;
      for (const match of raw.matchAll(candidates)) {
        if (match.index < cursor) continue;
        const preceding =
          raw.slice(0, match.index).match(/\\+$/u)?.[0].length ?? 0;
        if (preceding % 2) continue;
        const tokenStart = start + match.index;
        let tokenEnd: number;
        let replacement: RootContent;
        if (match[0].startsWith("!")) {
          const close = markdown.indexOf("]]", tokenStart + 3);
          if (close < 0) continue;
          tokenEnd = close + 2;
          const inner = markdown.slice(tokenStart + 3, close);
          const separator = inner.indexOf("|");
          const src = separator < 0 ? inner : inner.slice(0, separator);
          replacement = {
            type: "image",
            url: src.startsWith("./")
              ? imageSource(src)
              : `./${imageSource(src)}`,
            alt: separator < 0 ? "" : inner.slice(separator + 1),
            data: { authoredMedia: true },
          };
        } else {
          tokenEnd = shortcodeEnd(markdown, tokenStart);
          replacement = shortcode(markdown.slice(tokenStart, tokenEnd));
        }
        let last = index;
        while (
          last < children.length &&
          (children[last].position?.end.offset ?? 0) < tokenEnd
        )
          last++;
        if (last >= children.length || children[last].type !== "text")
          invalidEmbed();
        if (match.index > cursor)
          output.push(textSlice(raw.slice(cursor, match.index)));
        output.push(replacement);
        transformed = true;
        if (last > index) {
          const tail = children[last] as Text;
          const tailEnd = tail.position!.end.offset!;
          const suffix = markdown.slice(tokenEnd, tailEnd);
          if (suffix) {
            children[last] = {
              ...textSlice(suffix),
              position: {
                start: { ...tail.position!.start, offset: tokenEnd },
                end: tail.position!.end,
              },
            };
            index = last - 1;
          } else index = last;
          cursor = raw.length;
          break;
        }
        cursor = tokenEnd - start;
      }
      if (!transformed) output.push(node);
      else if (cursor < raw.length) output.push(textSlice(raw.slice(cursor)));
    }
    parent.children = output;
  };
  walk(tree);
  liftBlockEmbeds(tree);
  return tree;
}
