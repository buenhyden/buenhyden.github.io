import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import {
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
  sep,
} from "node:path";
import { WEB_ROOT } from "../workspace/repository-layout.mjs";

const require = createRequire(join(WEB_ROOT, "package.json"));
const { parse } = require("@babel/parser");
const bundles = ["scripts", "references", "assets", "examples"];
const commonRoots = [
  ".agents/governance/",
  ".agents/prompts/",
  ".agents/roles/",
  "scripts/",
  "docs/",
];
const inside = (root, target) =>
  target === root || target.startsWith(root + sep);
const portable = (path) => path.split(sep).join("/");

function documentReferences(text, entrypoint) {
  const paths = [];
  for (const match of text.matchAll(/\]\(<?([^\s)>]+)>?(?:\s+[^)]*)?\)/gu))
    paths.push(match[1]);
  for (const match of text.matchAll(/^\s*\[[^\]]+\]:\s*<?([^\s>]+)>?/gmu))
    paths.push(match[1]);
  for (const match of text.matchAll(
    /`((?:\.\.?\/|scripts\/|references\/|assets\/|examples\/)[^`\s]+)`/gu,
  )) {
    // Nested guides can quote repository commands as examples. A local helper
    // there needs a link or an explicit ./ or ../ path, not an ambiguous snippet.
    if (entrypoint || !match[1].startsWith("scripts/")) paths.push(match[1]);
  }
  return paths;
}

function scriptReferences(text, file, unresolved) {
  const paths = [];
  let source;
  try {
    source = parse(text, {
      sourceType: "unambiguous",
      allowReturnOutsideFunction: true,
      errorRecovery: true,
    });
  } catch {
    // Unrecoverable syntax; reported below.
  }
  if (!source || source.errors.length)
    unresolved("Script syntax prevents static dependency inspection.");
  const literal = (node) =>
    node?.type === "StringLiteral"
      ? node.value
      : node?.type === "TemplateLiteral" && !node.expressions.length
        ? node.quasis[0].value.cooked
        : undefined;
  const addLiteral = (node, resourceUrl = false) => {
    const value = literal(node);
    if (value === undefined)
      unresolved(
        "A dynamic dependency cannot be resolved statically; use a bounded literal path.",
      );
    else if (resourceUrl || /^(?:\.|\/|[A-Za-z]:|file:)/iu.test(value))
      paths.push(value);
  };
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (typeof node?.type !== "string") return;
    const { callee, arguments: args } = node;
    if (/^(?:Import|Export(?:Named|All))Declaration$/u.test(node.type)) {
      if (node.source) addLiteral(node.source);
    } else if (node.type === "CallExpression" && callee.type === "Import") {
      addLiteral(args[0]);
    } else if (node.type === "CallExpression" && callee.name === "require") {
      if (
        args[0]?.type === "StringLiteral" &&
        args[0].value.startsWith(".") &&
        !extname(args[0].value)
      ) {
        unresolved(
          "CommonJS resources need explicit filenames; extension and directory inference are unsupported.",
        );
      } else addLiteral(args[0]);
    } else if (
      node.type === "NewExpression" &&
      callee.name === "URL" &&
      args[1] &&
      text.slice(args[1].start, args[1].end) === "import.meta.url"
    ) {
      addLiteral(args[0], true);
    }
    Object.values(node).forEach(visit);
  };
  visit(source?.program);
  for (const match of text.matchAll(
    /^\s*\/\/\s*skill-resource:\s*(\S+)\s*$/gmu,
  ))
    paths.push(match[1]);
  return paths;
}

/** Read a closed resource graph; never import or execute a discovered resource. */
export async function validateSkillResourceGraph({ repoRoot, skillRoot }) {
  const findings = [];
  const reachable = new Set();
  const seen = new Set();
  const files = new Set();
  const root = resolve(repoRoot, skillRoot);
  const repository = resolve(repoRoot);
  const label = (file) => portable(relative(root, file)) || ".";
  const add = (code, file, message) =>
    findings.push({ code, path: label(file), message });
  let actualRepository;
  try {
    actualRepository = await realpath(repository);
    if (!inside(repository, root) || !(await lstat(root)).isDirectory()) {
      add(
        "SKILL_RESOURCE_KIND",
        root,
        "Skill root must be a real repository directory.",
      );
      return { findings, reachable: [] };
    }
    if (
      (await realpath(root)) !==
      resolve(actualRepository, relative(repository, root))
    ) {
      add("SKILL_RESOURCE_ESCAPE", root, "Skill root crosses a symbolic link.");
      return { findings, reachable: [] };
    }
  } catch {
    add(
      "SKILL_RESOURCE_MISSING",
      root,
      "Skill root is missing or inaccessible.",
    );
    return { findings, reachable: [] };
  }
  const actualRoot = await realpath(root);

  async function inspect(file, directory = false, common = false) {
    try {
      // Resolve before content reads or recursive traversal, including ancestor links.
      const actual = await realpath(file);
      const boundary = common ? actualRepository : actualRoot;
      if (!inside(boundary, actual)) {
        add(
          "SKILL_RESOURCE_ESCAPE",
          file,
          "Resource resolves outside its permitted root.",
        );
        return null;
      }
      const info = await lstat(file);
      const expected = resolve(actualRepository, relative(repository, file));
      if (
        actual !== expected ||
        info.isSymbolicLink() ||
        (directory ? !info.isDirectory() : !info.isFile())
      ) {
        add(
          "SKILL_RESOURCE_KIND",
          file,
          "Resource must have the declared regular file or directory kind.",
        );
        return null;
      }
      return info;
    } catch {
      add(
        "SKILL_RESOURCE_MISSING",
        file,
        "Resource is missing or inaccessible.",
      );
      return null;
    }
  }

  async function inventory(directory) {
    if (!(await inspect(directory, true))) return;
    const entries = await readdir(directory, { withFileTypes: true });
    if (!entries.length)
      add("SKILL_RESOURCE_EMPTY", directory, "Resource directory is empty.");
    for (const entry of entries) {
      const file = join(directory, entry.name);
      if (entry.isDirectory()) await inventory(file);
      else if (await inspect(file)) files.add(file);
    }
  }
  for (const bundle of bundles) {
    const path = join(root, bundle);
    try {
      await lstat(path);
    } catch (error) {
      if (error.code === "ENOENT") continue;
    }
    await inventory(path);
  }

  async function visit(file) {
    if (seen.has(file)) return;
    seen.add(file);
    const info = await inspect(file);
    if (!info) return;
    reachable.add(label(file));
    if (!info.size)
      add("SKILL_RESOURCE_EMPTY", file, "Resource file is empty.");
    if (![".md", ".mjs", ".js", ".cjs"].includes(extname(file))) return;
    const text = await readFile(file, "utf8");
    const references =
      extname(file) === ".md"
        ? documentReferences(text, file === join(root, "SKILL.md"))
        : scriptReferences(text, file, (message) =>
            add("SKILL_RESOURCE_UNRESOLVED", file, message),
          );
    for (const raw of new Set(references)) {
      if (/^(?:https?:|mailto:|#)/iu.test(raw)) continue;
      let target;
      try {
        target = decodeURIComponent(raw.split(/[?#]/u)[0]);
      } catch {
        add(
          "SKILL_RESOURCE_ESCAPE",
          file,
          "Resource path has malformed encoding.",
        );
        continue;
      }
      if (!target) continue;
      if (
        isAbsolute(target) ||
        // oxlint-disable-next-line no-control-regex -- reject control bytes in untrusted paths
        /[\\\x00-\x1f]|%[0-9a-f]{2}|^[a-z][a-z0-9+.-]*:/iu.test(target)
      ) {
        add(
          "SKILL_RESOURCE_ESCAPE",
          file,
          "Resource path is absolute, encoded twice or unsafe.",
        );
        continue;
      }
      const next = resolve(dirname(file), target);
      if (!inside(root, next)) {
        const repoPath = portable(relative(repository, next));
        const startsBundle =
          /^(?:\.\/)?(?:scripts|references|assets|examples)\//u.test(target);
        const common =
          inside(repository, next) &&
          !startsBundle &&
          commonRoots.some((prefix) => repoPath.startsWith(prefix));
        if (common) await inspect(next, false, true);
        else
          add(
            "SKILL_RESOURCE_ESCAPE",
            file,
            "Resource path escapes the skill bundle.",
          );
        continue;
      }
      if (
        next !== join(root, "SKILL.md") &&
        !bundles.some((bundle) => inside(join(root, bundle), next))
      ) {
        add(
          "SKILL_RESOURCE_KIND",
          file,
          "Resource is outside the admitted bundle directories.",
        );
        continue;
      }
      await visit(next);
    }
  }
  await visit(join(root, "SKILL.md"));
  for (const file of files) {
    if (!reachable.has(label(file)))
      add(
        "SKILL_RESOURCE_ORPHAN",
        file,
        "Resource is unreachable from SKILL.md.",
      );
  }
  return { findings, reachable: [...reachable].sort() };
}
