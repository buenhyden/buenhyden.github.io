import { createRequire } from "node:module";
import { TOOLING_PACKAGE } from "../workspace/tooling-require.mjs";
import { posix } from "node:path";
import { parseMarkdownDocument } from "./governed-markdown-parsing.mjs";
import { projectRolePayload } from "./common-document-contract.mjs";

const require = createRequire(TOOLING_PACKAGE);
const { unified } = require("unified");
const { default: remarkParse } = require("remark-parse");
const { default: remarkGfm } = require("remark-gfm");
const { parseFragment } = require("parse5");
const parser = unified().use(remarkParse).use(remarkGfm);

/** Validate navigation using supplied tracked children; never follow links on disk. */
export function validateReadmeNavigation({
  sourcePath,
  text,
  profile,
  entries,
  onTarget,
  onLink,
}) {
  const findings = [];
  const report = (line, message, code = "DCP_README_NAVIGATION") =>
    findings.push({ code, path: sourcePath, line, message });
  if (!profile || Array.isArray(profile)) {
    report(1, "README requires one resolved profile.", "DCP_README_PROFILE");
    return findings;
  }
  if (!profile.navigation) return findings;
  const ignored = new Set([
    posix.basename(sourcePath),
    ...(profile.navigation.ignored_names ?? []),
  ]);
  const children = new Map(
    entries
      .filter(({ name }) => !ignored.has(name))
      .map((entry) => [entry.name, entry]),
  );
  const parent = posix.dirname(sourcePath);
  const definitions = new Map();
  const htmlNavigationRanges = [];
  const htmlCodeRanges = [];
  const htmlLiteralCodeRanges = [];
  const htmlAnchorRanges = [];
  const collectHtmlRanges = (node, inPre = false) => {
    if (
      node.tagName === "code" &&
      !inPre &&
      node.sourceCodeLocation &&
      (node.childNodes ?? []).every((child) => child.nodeName === "#text")
    )
      htmlLiteralCodeRanges.push([
        node.sourceCodeLocation.startOffset,
        node.sourceCodeLocation.endOffset,
      ]);
    if (node.tagName === "a" && node.sourceCodeLocation)
      htmlAnchorRanges.push([
        node.sourceCodeLocation.startOffset,
        node.sourceCodeLocation.endOffset,
      ]);
    if (["code", "pre"].includes(node.tagName) && node.sourceCodeLocation)
      htmlCodeRanges.push([
        node.sourceCodeLocation.startOffset,
        node.sourceCodeLocation.endOffset,
      ]);
    if (
      ["ul", "ol", "li", "table", "details", "nav"].includes(node.tagName) &&
      node.sourceCodeLocation
    ) {
      htmlNavigationRanges.push([
        node.sourceCodeLocation.startOffset,
        node.sourceCodeLocation.endOffset,
      ]);
    }
    for (const child of node.childNodes ?? [])
      collectHtmlRanges(child, inPre || node.tagName === "pre");
  };
  collectHtmlRanges(parseFragment(text, { sourceCodeLocationInfo: true }));
  const root = parser.parse(text);
  const roleHeadings = new Map(
    projectRolePayload(parseMarkdownDocument(text, sourcePath)).headings.map(
      ({ line, level }) => [line, level],
    ),
  );
  const walk = (node, visit) => {
    if (visit(node) === false) return;
    for (const child of node.children ?? []) walk(child, visit);
  };
  walk(root, (node) => {
    if (node.type === "definition")
      definitions.set(node.identifier.toLowerCase(), node.url);
  });
  const check = (raw, line, wiki = false, receipt = null) => {
    if (/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/iu.test(raw)) return;
    let target;
    try {
      target = decodeURIComponent(raw.split(/[?#]/u)[0]);
    } catch {
      report(line, `Invalid encoded navigation target: ${raw}`);
      return;
    }
    if (!target) return;
    const rootRelative =
      target.startsWith("/") ||
      (wiki && !target.startsWith("./") && !target.startsWith("../"));
    const absolute = posix.normalize(
      rootRelative ? target.replace(/^\//u, "") : posix.join(parent, target),
    );
    if (absolute === ".." || absolute.startsWith("../")) {
      report(line, `Navigation escapes the repository: ${raw}`);
      return;
    }
    const normalized = absolute.replace(/\/$/u, "");
    if (receipt) onLink?.({ target: normalized, line, ...receipt });
    if (receipt?.navigation === false) return;
    onTarget?.(normalized, { wiki });
    const relative = posix.relative(parent, absolute);
    // Ancestor/sibling entrypoints belong to workflow navigation, not this catalog.
    if (relative === ".." || relative.startsWith("../") || !relative) return;
    const [first, ...rest] = relative.split("/").filter(Boolean);
    const child = children.get(first);
    if (!child) return; // Existence belongs to the cross-link validator.
    if (rest.length === 0) return;
    if (
      child.kind === "directory" &&
      rest.length === 1 &&
      /^README(?:\.md)?$/iu.test(rest[0]) &&
      (wiki || /\.md$/iu.test(rest[0])) &&
      (child.readmeNames ?? []).includes(
        wiki && !/\.md$/iu.test(rest[0]) ? `${rest[0]}.md` : rest[0],
      )
    )
      return;
    report(line, `List the direct child entry instead of its member: ${raw}`);
  };
  const localRelativeTarget = (raw, wiki = false) => {
    if (!raw || /^(?:[a-z][a-z\d+.-]*:|\/\/|#)/iu.test(raw)) return null;
    let target;
    try {
      target = decodeURIComponent(raw.split(/[?#]/u)[0]);
    } catch {
      return null;
    }
    const rooted =
      target.startsWith("/") ||
      (wiki && !target.startsWith("./") && !target.startsWith("../"));
    const absolute = rooted
      ? posix.normalize(target.replace(/^\//u, ""))
      : posix.join(parent, target);
    return posix.relative(parent, absolute).replace(/\/$/u, "");
  };
  const rowDirectory = (raw, wiki = false) => {
    const name = localRelativeTarget(raw, wiki);
    return children.get(name)?.kind === "directory" ? name : null;
  };
  const checkRowNames = (value, directories, line) => {
    for (const name of value.split(/[,;]/u).map((part) => part.trim())) {
      if (children.has(name)) continue;
      const directory = directories.find((dir) =>
        children.get(dir).descendantNames?.includes(name),
      );
      if (directory) check(`${directory}/${name}`, line);
    }
  };
  const textOf = (node) =>
    node.value ?? (node.children ?? node.childNodes ?? []).map(textOf).join("");
  const htmlEvidence = (element) => {
    if (
      element.nodeName === "#comment" ||
      ["code", "pre"].includes(element.tagName)
    )
      return { count: 0, prose: "" };
    if (
      element.tagName === "a" &&
      element.attrs?.some(({ name }) => name === "href")
    )
      return { count: 1, prose: "" };
    return (element.childNodes ?? []).reduce(
      (result, child) => {
        const evidence = htmlEvidence(child);
        return {
          count: result.count + evidence.count,
          prose: result.prose + evidence.prose,
        };
      },
      { count: 0, prose: element.nodeName === "#text" ? element.value : "" },
    );
  };
  const isMemberCatalog = (node) => {
    const groups = new Map();
    const collect = (raw, wiki = false) => {
      const relative = localRelativeTarget(raw, wiki);
      if (!relative) return;
      const [first, ...rest] = relative.split("/");
      const child = children.get(first);
      if (child?.kind !== "directory" || !rest.length) return;
      let name = rest.at(-1);
      if (wiki && !posix.extname(name)) name += ".md";
      if (rest.length === 1 && (child.readmeNames ?? []).includes(name)) return;
      if (!(child.descendantNames ?? []).includes(name)) return;
      const targets = groups.get(first) ?? new Set();
      targets.add([...rest.slice(0, -1), name].join("/"));
      groups.set(first, targets);
    };
    const collectHtml = (element, baseOffset) => {
      if (
        element.nodeName === "#comment" ||
        ["code", "pre"].includes(element.tagName)
      )
        return;
      if (element.tagName === "a") {
        const offset =
          baseOffset + (element.sourceCodeLocation?.startOffset ?? 0);
        if (
          !htmlCodeRanges.some(
            ([start, end]) => offset >= start && offset < end,
          )
        )
          collect(element.attrs?.find(({ name }) => name === "href")?.value);
      }
      for (const child of element.childNodes ?? [])
        collectHtml(child, baseOffset);
    };
    walk(node, (part) => {
      const offset = part.position?.start.offset;
      if (
        ["link", "linkReference", "text"].includes(part.type) &&
        htmlCodeRanges.some(([start, end]) => offset >= start && offset < end)
      )
        return false;
      if (["code", "inlineCode"].includes(part.type)) return false;
      if (part.type === "link") {
        collect(part.url);
        return false;
      }
      if (part.type === "linkReference") {
        collect(definitions.get(part.identifier.toLowerCase()));
        return false;
      }
      if (part.type === "text")
        for (const match of part.value.matchAll(
          /\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/gu,
        ))
          collect(match[1], true);
      if (part.type === "html")
        collectHtml(
          parseFragment(part.value, { sourceCodeLocationInfo: true }),
          offset ?? 0,
        );
    });
    return [...groups.values()].some((targets) => targets.size > 1);
  };
  const sentenceCitation = (count, prose) =>
    count === 1 && /[.!?。]\s*$/u.test(prose) && /\p{L}+\s+\p{L}+/u.test(prose);
  const html = (node, inNavigation, context) => {
    const fragment = parseFragment(node.value, {
      sourceCodeLocationInfo: true,
    });
    const evidence = htmlEvidence(fragment);
    if (
      !context.withinParagraph &&
      evidence.count &&
      !sentenceCitation(evidence.count, evidence.prose)
    )
      inNavigation = true;
    const visit = (
      element,
      navigation,
      cells = context.cells,
      directories = [],
    ) => {
      if (element.nodeName === "#comment" || element.tagName === "pre") return;
      if (element.tagName === "code") {
        if (
          navigation &&
          directories.length &&
          (element.childNodes ?? []).every(
            (child) => child.nodeName === "#text",
          )
        )
          checkRowNames(
            textOf(element),
            directories,
            (node.position?.start.line ?? 1) +
              (element.sourceCodeLocation?.startLine ?? 1) -
              1,
          );
        return;
      }
      const bounded =
        navigation ||
        ["ul", "ol", "li", "table", "details", "nav"].includes(element.tagName);
      if (element.tagName === "tr") {
        cells = (element.childNodes ?? [])
          .filter(({ tagName }) => ["td", "th"].includes(tagName))
          .map((cell) => textOf(cell).trim());
        directories = [];
        const collect = (part) => {
          if (part.nodeName === "#comment" || part.tagName === "pre") return;
          if (
            part.tagName === "code" &&
            !(part.childNodes ?? []).every(
              (child) => child.nodeName === "#text",
            )
          )
            return;
          const raw =
            part.tagName === "a"
              ? part.attrs?.find(({ name }) => name === "href")?.value
              : part.tagName === "code"
                ? textOf(part).trim()
                : part.nodeName === "#text"
                  ? part.value.trim()
                  : null;
          const directory = rowDirectory(raw);
          if (directory && !directories.includes(directory))
            directories.push(directory);
          if (part.tagName !== "a")
            for (const child of part.childNodes ?? []) collect(child);
        };
        collect(element);
      }
      if (bounded && element.nodeName === "#text" && directories.length)
        checkRowNames(
          element.value,
          directories,
          (node.position?.start.line ?? 1) +
            (element.sourceCodeLocation?.startLine ?? 1) -
            1,
        );
      if (element.tagName === "a") {
        const offset =
          (node.position?.start.offset ?? 0) +
          (element.sourceCodeLocation?.startOffset ?? 0);
        if (
          htmlCodeRanges.some(([start, end]) => offset >= start && offset < end)
        )
          return;
        const href = element.attrs?.find(({ name }) => name === "href")?.value;
        if (href)
          check(
            href,
            (node.position?.start.line ?? 1) +
              (element.sourceCodeLocation?.startLine ?? 1) -
              1,
            false,
            {
              kind: "html",
              navigation: bounded,
              section: context.section,
              cells,
            },
          );
      }
      if (element.tagName === "a") return;
      for (const child of element.childNodes ?? [])
        visit(child, bounded, cells, directories);
    };
    visit(fragment, inNavigation);
  };
  let section = "";
  const visit = (
    node,
    navigation = false,
    cells = [],
    withinParagraph = false,
    rowDirectories = [],
    memberCatalog = false,
  ) => {
    memberCatalog ||= node.type === "list" && isMemberCatalog(node);
    const depth = roleHeadings.get(node.position?.start.line) ?? node.depth;
    if (
      node.type === "heading" &&
      (depth === 2 ||
        (depth === 3 &&
          /^(?:Active|Review|Completed|Retired) (?:Documents|Packages)(?: Awaiting Retirement)?$/u.test(
            textOf(node),
          )))
    )
      section = textOf(node);
    // A Stage README names its index groups as label lines (`Active Documents:`).
    const label =
      node.type === "paragraph" &&
      /^((?:Active|Review|Completed|Retired) (?:Documents|Packages)(?: Awaiting Retirement)?):$/u.exec(
        textOf(node).trim(),
      )?.[1];
    if (label) section = label;
    if (node.type === "tableRow") {
      cells = node.children.map((cell) => textOf(cell).trim());
      rowDirectories = [];
      walk(node, (part) => {
        const raw =
          part.type === "link"
            ? part.url
            : part.type === "linkReference"
              ? definitions.get(part.identifier.toLowerCase())
              : ["text", "inlineCode"].includes(part.type)
                ? part.value.trim()
                : null;
        const names = [rowDirectory(raw)];
        if (part.type === "text")
          for (const match of part.value.matchAll(
            /\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/gu,
          ))
            names.push(rowDirectory(match[1], true));
        for (const name of names)
          if (name && !rowDirectories.includes(name)) rowDirectories.push(name);
        if (["link", "linkReference"].includes(part.type)) return false;
      });
    }
    const offset = node.position?.start.offset;
    if (
      ["link", "linkReference", "text", "inlineCode"].includes(node.type) &&
      htmlCodeRanges.some(([start, end]) => offset >= start && offset < end)
    ) {
      if (
        node.type === "text" &&
        rowDirectories.length &&
        htmlLiteralCodeRanges.some(
          ([start, end]) => offset >= start && offset < end,
        )
      )
        checkRowNames(
          node.value,
          rowDirectories,
          node.position?.start.line ?? 1,
        );
      return;
    }
    const inHtml = htmlNavigationRanges.some(
      ([start, end]) => offset >= start && offset < end,
    );
    let bounded = navigation || inHtml || ["list", "table"].includes(node.type);
    if (node.type === "paragraph" && !inHtml) {
      let prose = (node.children ?? [])
        .filter(
          (child) =>
            child.type === "text" &&
            !htmlAnchorRanges.some(
              ([start, end]) =>
                child.position?.start.offset >= start &&
                child.position.start.offset < end,
            ),
        )
        .map((child) => child.value)
        .join("");
      const citations = (node.children ?? []).filter((child) =>
        ["link", "linkReference"].includes(child.type),
      );
      const wikiCitations = [...prose.matchAll(/\[\[[^\]]+\]\]/gu)];
      prose = prose.replace(/\[\[[^\]]+\]\]/gu, "");
      const htmlCitations = (node.children ?? [])
        .filter((child) => child.type === "html")
        .reduce(
          (sum, child) => sum + htmlEvidence(parseFragment(child.value)).count,
          0,
        );
      const count = citations.length + wikiCitations.length + htmlCitations;
      if (count) bounded = true;
      // A single citation embedded in a complete explanatory sentence is prose,
      // while bare link labels and multi-member paragraphs remain navigation.
      if (!memberCatalog && sentenceCitation(count, prose)) bounded = false;
    }
    const line = node.position?.start.line ?? 1;
    if (node.type === "html") {
      html(node, bounded, { section, cells, withinParagraph });
      return;
    }
    if (node.type === "code") {
      // Only concrete trees rooted at an actual tracked child count as membership.
      if (!node.lang || ["text", "plaintext"].includes(node.lang)) {
        let parentDepth = null;
        for (const [index, row] of node.value.split("\n").entries()) {
          const stripped = row.replace(/^[\s│├└─+`|]+/u, "");
          const depth = row.length - stripped.length;
          if (parentDepth !== null && depth <= parentDepth) parentDepth = null;
          if (children.get(stripped.replace(/\/$/u, ""))?.kind === "directory")
            parentDepth = depth;
          else if (
            parentDepth !== null &&
            /[\w.-]+\.\w+(?:\s|$)/u.test(stripped)
          )
            report(
              line + index + 1,
              "Concrete descendant filenames must not be expanded in a router tree.",
            );
        }
      }
      return;
    }
    if (
      bounded &&
      ["inlineCode", "text"].includes(node.type) &&
      rowDirectories.length
    )
      checkRowNames(node.value, rowDirectories, line);
    if (node.type === "inlineCode") {
      if (bounded && !/\s|<[^>]+>|\*/u.test(node.value))
        check(node.value, line);
      return;
    }
    if (node.type === "definition") return;
    if (node.type === "link")
      check(node.url, line, false, {
        kind: "markdown",
        navigation: bounded,
        section,
        cells,
      });
    if (node.type === "linkReference") {
      const target = definitions.get(node.identifier.toLowerCase());
      if (target)
        check(target, line, false, {
          kind: "reference",
          navigation: bounded,
          section,
          cells,
        });
    }
    if (["link", "linkReference"].includes(node.type)) return;
    if (node.type === "text") {
      for (const match of node.value.matchAll(
        /\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/gu,
      ))
        check(match[1], line, true, {
          kind: "wiki",
          navigation: bounded,
          section,
          cells,
        });
      if (bounded)
        for (const match of node.value.matchAll(
          /(?:^|\s)((?:\.\/)?[^\s<>]+\/[^\s<>]+\.\w+)(?=\s|$)/gu,
        ))
          check(match[1], line);
    }
    for (const child of node.children ?? [])
      visit(
        child,
        bounded,
        cells,
        withinParagraph || node.type === "paragraph",
        rowDirectories,
        memberCatalog,
      );
  };
  visit(root);
  return findings;
}

/** Parsed actual links for index consumers; code samples are not membership. */
export function collectReadmeLinks({ sourcePath, text }) {
  const links = [];
  const findings = validateReadmeNavigation({
    sourcePath,
    text,
    entries: [],
    profile: {
      navigation: { mode: "immediate-children", ignored_names: [".gitkeep"] },
    },
    onLink: (link) => links.push(link),
  });
  return { links, findings };
}

/** Project a supplied Git path/mode inventory; no filesystem traversal or content reads. */
export function immediateReadmeEntries(sourcePath, trackedEntries) {
  const parent = posix.dirname(sourcePath);
  const prefix = parent === "." ? "" : `${parent}/`;
  const entries = new Map();
  for (const record of trackedEntries) {
    const { path, mode = "100644" } =
      typeof record === "string" ? { path: record } : record;
    if (!path.startsWith(prefix)) continue;
    const [name, ...rest] = path.slice(prefix.length).split("/");
    if (!name) continue;
    const readmeNames = entries.get(name)?.readmeNames ?? [];
    const descendantNames = entries.get(name)?.descendantNames ?? new Set();
    if (rest.length && mode !== "160000") descendantNames.add(rest.at(-1));
    if (
      rest.length === 1 &&
      /^README\.md$/iu.test(rest[0]) &&
      ["100644", "100755"].includes(mode)
    )
      readmeNames.push(rest[0]);
    entries.set(name, {
      ...(rest.length ? { readmeNames, descendantNames } : {}),
      name,
      path: `${prefix}${name}`,
      kind: rest.length
        ? "directory"
        : mode === "120000"
          ? "symlink"
          : mode === "160000"
            ? "submodule"
            : "file",
    });
  }
  return [...entries.values()]
    .map((entry) =>
      entry.kind === "directory"
        ? { ...entry, descendantNames: [...entry.descendantNames] }
        : entry,
    )
    .sort((a, b) => a.name.localeCompare(b.name, "en"));
}

/** Decode NUL-delimited ls-files --stage records, never quoted display paths. */
export function parseReadmeGitEntries(raw) {
  return raw
    .split("\0")
    .filter(Boolean)
    .map((record) => {
      const match = /^(\d{6}) [^ ]+ ([0-3])\t([\s\S]+)$/u.exec(record);
      if (!match || match[2] !== "0")
        throw new Error("Invalid or unmerged Git stage inventory");
      return { mode: match[1], path: match[3] };
    });
}
