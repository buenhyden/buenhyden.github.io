import path from "node:path";
import { createRequire } from "node:module";
import { TOOLING_PACKAGE } from "../workspace/tooling-require.mjs";
import { parseMarkdownDocument } from "../docs/governed-markdown-parsing.mjs";
import {
  decodeDocumentPath,
  repositoryDocumentPath,
} from "../docs/document-link-targets.mjs";
const { parseFragment } = createRequire(TOOLING_PACKAGE)("parse5");

// Keep one parsed document index for the selected validation run.
export function selectDocumentClosure({
  changes,
  sourceChanges = [],
  targets,
  readBefore,
  repository,
}) {
  changes = [
    ...changes,
    ...sourceChanges.filter(
      ({ status }) => status === "D" || status.startsWith("R"),
    ),
  ];
  const safe = (file) => {
    if (
      !file ||
      path.posix.isAbsolute(file) ||
      file.includes("\\") ||
      file.split("/").some((part) => !part || part === "." || part === "..") ||
      /^[A-Za-z]:/u.test(file)
    )
      throw new Error(`Unsafe document path: ${file}`);
    return file;
  };
  const selected = new Set(
    changes.flatMap(({ oldPath, newPath }) => [safe(oldPath), safe(newPath)]),
  );
  for (const change of changes.filter(
    ({ status, inbound }) => status !== "M" || inbound !== false,
  ))
    for (const file of [change.oldPath, change.newPath]) {
      selected.add(path.posix.dirname(file));
      const stage =
        /^docs\/(?:01\.requirements|03\.specs|05\.operations|90\.references)/u.exec(
          file,
        )?.[0] ??
        /^docs\/02\.architecture\/(?:01\.descriptions|02\.decisions)/u.exec(
          file,
        )?.[0];
      if (stage) selected.add(`${stage}/README.md`);
    }
  const parsed = new Map(
    targets.map(({ path: file, text }) => [
      safe(file),
      parseMarkdownDocument(text, file),
    ]),
  );
  const headingCounts = (doc) => {
    const counts = new Map();
    for (const { text } of doc.headings)
      counts.set(text, (counts.get(text) ?? 0) + 1);
    return counts;
  };
  const followInbound = changes.some((change) => {
    if (change.inbound !== false) return true;
    if (!readBefore) return false;
    const before = headingCounts(
      parseMarkdownDocument(readBefore(change.oldPath), change.oldPath),
    );
    const after = headingCounts(parsed.get(change.newPath));
    return [...before].some(
      ([heading, count]) => count > (after.get(heading) ?? 0),
    );
  });
  const byId = new Map(
    [...parsed]
      .map(([file, doc]) => [doc.frontmatter.artifact_id, file])
      .filter(([id]) => id),
  );
  const references = new Map(
    targets.map(({ path: file, text }) => {
      const refs = new Set();
      const links = (parsed.get(file).frontmatter.relations ?? []).map(
        ({ target }) => target,
      );
      const htmlLinks = (node) => {
        for (const attr of node.attrs ?? [])
          if (["href", "src"].includes(attr.name)) links.push(attr.value);
        for (const child of node.childNodes ?? []) htmlLinks(child);
        if (node.content) htmlLinks(node.content);
      };
      const visit = (node) => {
        if (["link", "image", "definition"].includes(node.type))
          links.push(node.url);
        if (node.type === "html") htmlLinks(parseFragment(node.value));
        for (const child of node.children ?? []) visit(child);
      };
      for (const block of parsed.get(file).blocks) visit(block);
      for (let link of links) {
        const errors = [];
        link =
          repositoryDocumentPath(link, repository) ??
          decodeDocumentPath(link.split(/[?#]/u)[0], errors);
        if (errors.length) throw new Error(errors.join("; "));
        if (!link || /^[a-z][a-z0-9+.-]*:/iu.test(link)) continue;
        const target = path.posix.normalize(
          link.startsWith("/")
            ? link.replace(/^\/+/, "")
            : path.posix.join(path.posix.dirname(file), link),
        );
        refs.add(target.replace(/\/$/u, ""));
        if (link.endsWith("/"))
          refs.add(`${target.replace(/\/$/u, "")}/README.md`);
      }
      for (const id of text.matchAll(
        /\b(?:(?:WS|PROD)-(?:ADR|AD)|SPEC|REQ|ADR|AD|POL|RUN|GDE)-\d{4}(?:-[A-Z0-9-]+)?\b/gu,
      ))
        if (byId.has(id[0])) refs.add(byId.get(id[0]));
      return [file, refs];
    }),
  );
  let size;
  do {
    size = selected.size;
    const packages = [...selected].flatMap(
      (file) => /^docs\/03\.specs\/[^/]+\//u.exec(file)?.[0] ?? [],
    );
    for (const [file, refs] of references)
      if (
        packages.some((prefix) => file.startsWith(prefix)) ||
        (followInbound && [...refs].some((ref) => selected.has(ref)))
      )
        selected.add(file);
  } while (selected.size !== size);
  return {
    paths: [...parsed.keys()].filter((file) => selected.has(file)).sort(),
    parsed,
  };
}
