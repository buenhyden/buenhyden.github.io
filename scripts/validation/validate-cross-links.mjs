#!/usr/bin/env node
/** Validate current document links from the checkout. */
import fs from "node:fs";
import { createHash } from "node:crypto";
import { buildKnowledgeDisclosure } from "../lib/content/content-knowledge-disclosure.mjs";
import { loadClassificationDictionary } from "../lib/content/classification-dictionary.mjs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { sanitizedGitEnv } from "../lib/git/git-env.mjs";
import {
  decodeDocumentPath,
  parseRepositoryIdentity,
  repositoryDocumentPath,
} from "../lib/docs/document-link-targets.mjs";
import {
  parseGovernedMarkdownBody,
  splitMarkdownFrontmatter,
} from "../lib/docs/governed-markdown-parsing.mjs";
import { RELATIONS } from "../lib/docs/common-document-contract.mjs";
import { crossLinkSelectable } from "../lib/docs/cross-link-scope.mjs";

const repo = process.cwd();
const sourceArgs = process.argv.slice(2);
const filesFlag = sourceArgs.indexOf("--files");
const selectedFiles = filesFlag < 0 ? null : sourceArgs.slice(filesFlag + 1);
if (selectedFiles?.some((file) => !crossLinkSelectable(file)))
  throw new Error("Cross-link scope must contain repository-relative paths");
const sourceFlag = sourceArgs.indexOf("--source-root");
const sourceValue = sourceFlag < 0 ? undefined : sourceArgs[sourceFlag + 1];
if (
  sourceFlag >= 0 &&
  (!sourceValue ||
    sourceValue.startsWith("--") ||
    !path.isAbsolute(sourceValue) ||
    sourceArgs.filter((value) => value === "--source-root").length !== 1)
) {
  console.error("usage: --source-root <absolute repository path>");
  process.exit(2);
}
const historicalSourceRoot = sourceValue ?? repo;
const errors = [];
// Parser tooling belongs to this checkout, even while a test supplies a fixture cwd.
const toolRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const require = createRequire(path.join(toolRoot, "package.json"));
const linkPattern = /\]\(([^)]+)\)/gu;
const wikilinkPattern = /\[\[([^\]\n]+)\]\]/gu;
const referenceDefinitionPattern =
  /^ {0,3}\[(?!\^)[^\]\n]+\]:[ \t]*(?:<([^>\n]+)>|(\S+))/gmu;
const governanceAuthorityPattern =
  /`?\b(?:ADR|SPEC|REQ|POL|RUN|GDE|AUD|RES|MIG|DATA)-[0-9]{4}(?:\/[0-9]{4})*`?\s+(?:decides|owns|requires|makes|names|sets|binds|approves|defines|states|explains|supplied|adopted|forbids|excludes|recorded)\b/gu;
const stageDocumentCitationPattern =
  /`\[{0,2}((?:\.\.\/)*docs\/(?:0[1235]|90|99)\.[^`\n\]]+\.md)\]{0,2}`/gu;
const scanRoots = [
  "docs",
  ".agents/governance",
  ".agents/roles",
  ".agents/skills",
  ".agents/knowledge",
  ".agents/prompts",
  ".claude/agents",
  ".claude/hooks",
  ".codex/agents",
  ".codex/hooks",
];
const explicitFiles = [
  "README.md",
  "AGENTS.md",
  "CLAUDE.md",
  ".agents/README.md",
  ".claude/README.md",
  ".claude/CLAUDE.md",
  ".claude/provider.md",
  ".codex/README.md",
  ".codex/provider.md",
  ".agents/evaluations/README.md",
  "docs/README.md",
  "site/static/README.md",
];
const excludedParts = new Set([
  "node_modules",
  ".next",
  "out",
  "vendor",
  "sessions",
  "projects",
  "logs",
  "synthetic-root",
]);
const excludedNames = new Set([
  "auth.json",
  "settings.local.json",
  "package-lock.json",
  "pnpm-lock.yaml",
]);
const sourceExtensions = new Set([
  ".md",
  ".toml",
  ".json",
  ".yml",
  ".yaml",
  ".html",
  ".mjs",
  ".js",
  ".ts",
  ".tsx",
  ".jsx",
  ".py",
  ".sh",
]);
const isFile = (target) => {
  try {
    return fs.statSync(target).isFile();
  } catch {
    return false;
  }
};
const isDirectory = (target) => {
  try {
    return fs.statSync(target).isDirectory();
  } catch {
    return false;
  }
};
const exists = (target) => fs.existsSync(target);
const rel = (target) => path.relative(repo, target).split(path.sep).join("/");
const within = (target, root) =>
  target === root || target.startsWith(`${root}${path.sep}`);
const startsPath = (value, prefix) =>
  value === prefix || value.startsWith(`${prefix}/`);
// Python Path.read_text used universal newlines; preserve that authored-input view.
const read = (target) =>
  new TextDecoder("utf-8", { fatal: true })
    .decode(fs.readFileSync(target))
    .replace(/\r\n?/gu, "\n");
function gitEnvironment() {
  const env = sanitizedGitEnv();
  env.GIT_NO_REPLACE_OBJECTS = "1";
  env.GIT_NO_LAZY_FETCH = "1";
  env.GIT_OPTIONAL_LOCKS = "0";
  return env;
}
function physicalRepository() {
  const physicalRepo = fs.realpathSync(repo);
  if (physicalRepo !== path.resolve(repo))
    throw new Error("Git repository is redirected");
  return physicalRepo;
}
const git = (args, { binary = false, allowFailure = false } = {}) => {
  const physicalRepo = physicalRepository();
  const result = spawnSync(
    "git",
    [
      "--no-replace-objects",
      "--no-optional-locks",
      "-C",
      physicalRepo,
      ...args,
    ],
    {
      cwd: physicalRepo,
      env: gitEnvironment(),
      encoding: binary ? undefined : "utf8",
      timeout: 30000,
      maxBuffer: 128 * 1024 * 1024,
    },
  );
  if (result.error || result.status !== 0) {
    if (allowFailure) return null;
    throw new Error(
      `git ${args[0]} failed: ${result.error?.message ?? String(result.stderr).trim()}`,
    );
  }
  return result.stdout;
};
function physical(target) {
  // Path.resolve alone does not detect a symlinked parent leaving the checkout.
  let ancestor = path.resolve(target);
  const suffix = [];
  while (!exists(ancestor)) {
    const parent = path.dirname(ancestor);
    if (parent === ancestor) break;
    suffix.unshift(path.basename(ancestor));
    ancestor = parent;
  }
  return path.resolve(fs.realpathSync(ancestor), ...suffix);
}
function gitPaths(args, errorLabel) {
  try {
    const output = git(
      [
        "ls-files",
        "--cached",
        "--others",
        "--exclude-standard",
        "-z",
        "--",
        ...args,
      ],
      { binary: true },
    );
    return output
      .toString("utf8")
      .split("\0")
      .filter(Boolean)
      .map((entry) => path.join(repo, entry));
  } catch (error) {
    errors.push(`${errorLabel}: ${error.message}`);
    return [];
  }
}
function scanTree(root, suffixes) {
  const files = [];
  if (!exists(root)) return files;
  const pending = [root];
  while (pending.length) {
    const dir = pending.pop();
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const target = path.join(dir, entry.name);
      if (entry.isDirectory()) pending.push(target);
      else if (
        (entry.isFile() || (entry.isSymbolicLink() && isFile(target))) &&
        suffixes.has(path.extname(entry.name))
      )
        files.push(target);
    }
  }
  return files;
}
function executableSurfaceFiles() {
  const roots = [
    "scripts",
    "tests",
    "site",
    ".github",
    ".agents",
    ".claude",
    ".codex",
  ];
  const specs = roots.flatMap((root) =>
    [...sourceExtensions].flatMap((extension) => [
      `${root}/*${extension}`,
      `${root}/**/*${extension}`,
    ]),
  );
  specs.push(":(glob)*.md");
  return gitPaths(
    specs,
    "unable to enumerate executable-surface Markdown",
  ).filter((target) => {
    const parts = rel(target).split("/");
    if (parts.some((part) => excludedParts.has(part))) return false;
    if (excludedNames.has(path.basename(target))) return false;
    if (parts[0] === "tests" && path.extname(target) !== ".md") return false;
    if (parts.includes("fixtures") && path.basename(target) !== "README.md")
      return false;
    if (
      parts.slice(0, 3).join("/") === ".agents/evaluations/harnesses" &&
      path.basename(target) !== "README.md"
    )
      return false;
    if (
      parts.slice(0, 5).join("/") ===
      ".agents/skills/context-handoff-validation/assets/cases"
    )
      return false;
    try {
      return fs.lstatSync(target).isFile();
    } catch {
      return false;
    }
  });
}
const registry = JSON.parse(
  read(path.join(repo, "docs/99.templates/registry.json")),
);
const vaultRegistryPath = path.join(
  repo,
  "config/contracts/document-profile-registry.json",
);
const vaultRegistry = exists(vaultRegistryPath)
  ? JSON.parse(read(vaultRegistryPath))
  : { profiles: [], scope_roots: [] };
const vaultSourcePatterns = vaultRegistry.profiles
  .filter((profile) => ["vault", "system"].includes(profile.layer))
  .flatMap((profile) =>
    profile.match.path_regexes.map((pattern) => new RegExp(pattern, "u")),
  );
const isVaultSource = (source) =>
  vaultRegistry.scope_roots.some((root) => startsPath(rel(source), root)) &&
  vaultSourcePatterns.some((pattern) => pattern.test(rel(source)));
let verifiedPublicHistory = new Map();
function candidateFiles() {
  if (selectedFiles)
    return selectedFiles
      .map((file) => {
        const target = path.join(repo, file);
        if (
          physical(target) !== path.resolve(target) ||
          !fs.statSync(target).isFile()
        )
          throw new Error(
            `Cross-link scope is redirected or not a regular file: ${file}`,
          );
        return target;
      })
      .sort();
  const files = new Set();
  for (const root of scanRoots)
    for (const file of scanTree(
      path.join(repo, root),
      new Set([".md", ".toml"]),
    ))
      files.add(file);
  for (const file of explicitFiles)
    if (exists(path.join(repo, file))) files.add(path.join(repo, file));
  for (const file of executableSurfaceFiles()) files.add(file);
  for (const contentPath of verifiedPublicHistory.keys())
    files.add(path.join(repo, contentPath));
  return [...files].sort();
}
function decodedPath(value) {
  return decodeDocumentPath(value, errors);
}
function repositoryIdentity() {
  const remote =
    git(["config", "--get", "remote.origin.url"], {
      allowFailure: true,
    })?.trim() ?? "";
  return parseRepositoryIdentity(remote);
}
const repository = repositoryIdentity();
function repositoryUrlPath(link) {
  return repositoryDocumentPath(link, repository, decodedPath);
}
function skipLink(link) {
  return (
    !link ||
    /\{\{[^{}]+\}\}|__[A-Z][A-Z0-9_]*__/u.test(link) ||
    (/^https?:\/\//iu.test(link) && repositoryUrlPath(link) === null) ||
    /^(?:file:|mailto:|#|\/#|\/posts\/|\/blog\/|\/til\/|app:\/\/)/u.test(link)
  );
}
const activeToken =
  /^ {0,3}(?<fence>`{3,}|~{3,})(?<info>[^\n]*)|<!--|(?<inline>`+)/gmu;
const paragraphBreak = /\n[ \t]*\n/gu;
const closingFenceCache = new Map();
function activeText(text, keepInlineCode = false, preserveLines = false) {
  const parts = [];
  let cursor = 0;
  let paragraphEnd = -1;
  while (true) {
    activeToken.lastIndex = cursor;
    const marker = activeToken.exec(text);
    if (!marker) break;
    parts.push(text.slice(cursor, marker.index));
    let backslashes = 0;
    while (
      marker.index - backslashes > 0 &&
      text[marker.index - backslashes - 1] === "\\"
    )
      backslashes += 1;
    if (backslashes % 2) {
      parts.push(marker[0]);
      cursor = activeToken.lastIndex;
      continue;
    }
    const fence = marker.groups.fence;
    if (fence && (fence[0] !== "`" || !marker.groups.info.includes("`"))) {
      const key = `${fence[0]}:${fence.length}`;
      if (!closingFenceCache.has(key))
        closingFenceCache.set(
          key,
          new RegExp(`^ {0,3}${fence[0]}{${fence.length},}[ \\t]*$`, "gmu"),
        );
      const closing = closingFenceCache.get(key);
      closing.lastIndex = activeToken.lastIndex;
      const end = closing.exec(text);
      cursor = end ? closing.lastIndex : text.length;
    } else if (marker[0] === "<!--") {
      const end = text.indexOf("-->", activeToken.lastIndex);
      cursor = end >= 0 ? end + 3 : text.length;
    } else {
      const ticks = fence || marker.groups.inline;
      const start = fence
        ? marker.index + marker[0].indexOf(fence)
        : marker.index;
      const end = start + ticks.length;
      if (paragraphEnd < end) {
        paragraphBreak.lastIndex = end;
        paragraphEnd = paragraphBreak.exec(text)?.index ?? text.length;
      }
      const close = new RegExp(
        `(?<!\x60)${"`".repeat(ticks.length)}(?!\x60)`,
        "gu",
      );
      close.lastIndex = end;
      const found = close.exec(text);
      if (!found || found.index >= paragraphEnd) {
        parts.push(text.slice(marker.index, end));
        cursor = end;
        continue;
      }
      cursor = close.lastIndex;
      if (keepInlineCode) {
        parts.push(text.slice(marker.index, cursor));
        continue;
      }
    }
    parts.push(
      preserveLines
        ? text.slice(marker.index, cursor).replace(/[^\n]/gu, " ")
        : "\n",
    );
  }
  parts.push(text.slice(cursor));
  return parts.join("");
}
const linkPath = (link) =>
  repositoryUrlPath(link) ??
  decodedPath(link.split("#", 1)[0].split("?", 1)[0].trim());
function normalizeTarget(source, link) {
  const target = linkPath(link);
  if (!target || skipLink(target)) return null;
  return physical(
    target.startsWith("/")
      ? path.join(repo, target.replace(/^\/+/, ""))
      : path.join(path.dirname(source), target),
  );
}
function shouldCheckWikilink(source, link) {
  if (verifiedPublicHistory.has(rel(source))) return true;
  const target = linkPath(link);
  if (
    path.basename(source) !== "README.md" &&
    ![".agents", ".claude", ".codex"].includes(rel(source).split("/")[0]) &&
    !["AGENTS.md", "CLAUDE.md"].includes(path.basename(source))
  )
    return false;
  if (
    !target ||
    target.startsWith("#") ||
    skipLink(target) ||
    /[<>]/u.test(target)
  )
    return false;
  return (
    /^(?:\.\.?\/|\/)/u.test(target) ||
    target.includes("/") ||
    path.extname(target) !== "" ||
    ["README.md", "AGENTS.md", "CLAUDE.md"].includes(target)
  );
}
function normalizeWikilinkTarget(source, link) {
  const target = linkPath(link);
  if (
    !target ||
    target.startsWith("#") ||
    skipLink(target) ||
    /[<>]/u.test(target)
  )
    return null;
  if (target.startsWith("/"))
    return physical(path.join(repo, target.replace(/^\/+/, "")));
  if (/^\.\.?\//u.test(target))
    return physical(path.join(path.dirname(source), target));
  return physical(path.join(repo, target));
}
function wikilinkTargetExists(target) {
  return (
    exists(target) ||
    (!path.extname(target) && isFile(`${target}.md`)) ||
    isFile(path.join(target, "README.md"))
  );
}
const extractWikilinkTarget = (raw) =>
  raw.split("|", 1)[0].replace(/\\+$/u, "").trim();
const stageBoundaryDirectory = /^(?:0[1235]|90|99)\./u;
const machineDocumentConsumers = {
  "docs/99.templates/registry.json": new Set([
    "docs/00.workspace/03.process/0003-documentation.md",
    "docs/00.workspace/03.process/0002-document-lifecycle.md",
    ".agents/prompts/documentation-impact.md",
    ".github/repository-surface.md",
    "scripts/lib/docs/document-registry.mjs",
    "scripts/lib/docs/document-retention.mjs",
    "scripts/validation/audit-doc-template-consumers.mjs",
    "scripts/validation/audit-lifecycle-transitions.mjs",
    "scripts/validation/validate-cross-links.sh",
    "scripts/validation/validate-cross-links.mjs",
  ]),
};
// Stage 02 (current-development product design) and Stage 03 (change packages)
// are temporary. A durable document does not depend on their content: only the
// stage root, its README or AGENTS without an anchor is navigation. Stage 02
// links within itself; a Stage 03 package links within itself, and the stage
// router lists its packages. Stage 90 holds evidence, not durable rules.
const TEMPORARY_STAGES = new Set(["02.architecture", "03.specs"]);
const STAGE_ENTRY_FILES = new Set(["README.md", "AGENTS.md"]);
function temporaryArtifactLinkError(source, target, hasAnchor) {
  const t = rel(target).split("/");
  if (t[0] !== "docs" || !TEMPORARY_STAGES.has(t[1])) return null;
  if (
    !hasAnchor &&
    (t.length === 2 || (t.length === 3 && STAGE_ENTRY_FILES.has(t[2])))
  )
    return null;
  const s = rel(source).split("/");
  if (s[0] === "docs" && s[1] === "90.references") return null;
  if (s[0] === "docs" && s[1] === t[1]) {
    if (t[1] === "02.architecture") return null;
    if (s.length === 3 && STAGE_ENTRY_FILES.has(s[2])) return null;
    if (s.length > 3 && s[2] === t[2]) return null;
  }
  return "depends on temporary Stage 02/03 content; cite its durable owner, or link the stage root without an anchor";
}

function stageDocumentLinkError(source, target, link = "") {
  return (
    individualStageDocumentError(source, target) ??
    temporaryArtifactLinkError(source, target, link.includes("#"))
  );
}

function individualStageDocumentError(source, target) {
  if (rel(source).startsWith("docs/")) return null;
  const parts = rel(target).split("/");
  if (
    parts.length < 3 ||
    parts[0] !== "docs" ||
    !stageBoundaryDirectory.test(parts[1])
  )
    return null;
  if (parts.at(-1) === "README.md" || isDirectory(target)) return null;
  const targetRelative = parts.join("/");
  const sourceRelative = rel(source);
  const profiles = registry.profiles.filter((profile) =>
    (profile.match?.path_regexes ?? []).some((pattern) =>
      new RegExp(pattern, "u").test(sourceRelative),
    ),
  );
  if (profiles.length) {
    const priority = Math.max(
      ...profiles.map((profile) => profile.priority ?? 0),
    );
    const bound = profiles.filter(
      (profile) => (profile.priority ?? 0) === priority,
    );
    if (bound.length === 1 && bound[0].template === targetRelative) return null;
  }
  if (machineDocumentConsumers[targetRelative]?.has(sourceRelative))
    return null;
  return "links an individual stage document; route through the stage README or docs/README.md";
}
const isRetiredGovernanceTarget = (target) =>
  within(target, path.join(repo, "docs/00.agent-governance"));
const headingCache = new Map();
function headingData(text) {
  if (headingCache.has(text)) return headingCache.get(text);
  const slugs = new Set();
  const titles = new Set();
  const seen = new Map();
  const inlineText = (node) =>
    node.type === "html"
      ? ""
      : (node.value ??
        node.alt ??
        (node.children ?? []).map(inlineText).join(""));
  const body =
    splitMarkdownFrontmatter(text, { allowAdjacentClosing: true })?.body ??
    text;
  const visit = (node) => [node, ...(node.children ?? []).flatMap(visit)];
  for (const node of parseGovernedMarkdownBody(body).blocks.flatMap(visit)) {
    if (node.type === "html") {
      for (const [, id] of node.value.matchAll(
        /\bid\s*=\s*["']([^"']+)["']/gu,
      )) {
        if (slugs.has(id)) errors.push(`Duplicate rendered anchor: ${id}`);
        slugs.add(id);
      }
    }
    if (node.type !== "heading") continue;
    const title = inlineText(node).normalize("NFC");
    const slug = title
      .trim()
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu, "")
      .replaceAll(" ", "-");
    let count = seen.get(slug) ?? 0;
    let rendered = count ? `${slug}-${count}` : slug;
    while (slugs.has(rendered)) rendered = `${slug}-${++count}`;
    slugs.add(rendered);
    seen.set(slug, count + 1);
    titles.add(title.replaceAll("`", "").trim());
  }
  const data = { slugs, titles };
  headingCache.set(text, data);
  return data;
}

function semanticRelationLinks(text, yaml, source) {
  const prefix = frontmatterBlock(text);
  if (!prefix) return [];
  try {
    const metadata = yaml.load(prefix, { schema: yaml.JSON_SCHEMA });
    if (!metadata || !Object.hasOwn(metadata, "relations")) return [];
    const { relations } = metadata;
    if (
      !Array.isArray(relations) ||
      relations.some(
        (relation) =>
          !relation ||
          !RELATIONS.has(relation.type) ||
          typeof relation.target !== "string" ||
          !relation.target.trim() ||
          (/^[a-z][a-z0-9+.-]*:/iu.test(relation.target) &&
            relation.type !== "cites"),
      )
    )
      throw new Error("invalid semantic relation");
    return relations.map(({ target }) => target);
  } catch {
    errors.push(`${rel(source)}: invalid semantic relations`);
    return [];
  }
}

function exactLocalPathIssue(source, link) {
  const spelling = linkPath(link);
  if (!spelling) return null;
  const absolute = path.resolve(
    spelling.startsWith("/") ? repo : path.dirname(source),
    spelling.replace(/^\/+/, ""),
  );
  if (!within(absolute, repo)) return null;
  let directory = repo;
  for (const part of path.relative(repo, absolute).split(path.sep)) {
    if (!part || !isDirectory(directory)) break;
    const names = fs.readdirSync(directory);
    const normalized = names.filter(
      (name) => name.normalize("NFC") === part.normalize("NFC"),
    );
    if (normalized.length > 1) return "has an ambiguous NFC path";
    if (
      part !== part.normalize("NFC") ||
      (normalized.length && normalized[0] !== part)
    )
      return "does not use the exact NFC path";
    if (
      !names.includes(part) &&
      names.some((name) => name.toLowerCase() === part.toLowerCase())
    )
      return "does not use the exact path case";
    directory = path.join(directory, part);
  }
  return null;
}
function documentLinks(text, parseFragment) {
  const links = [...text.matchAll(linkPattern)].map((match) => match[1].trim());
  links.push(
    ...[...text.matchAll(referenceDefinitionPattern)].map((match) =>
      (match[1] ?? match[2]).trim(),
    ),
  );
  if (!/href/iu.test(text)) return links;
  const fragment = parseFragment(text);
  const visit = (node) => {
    for (const attr of node.attrs ?? [])
      if (attr.name === "href" && attr.value) links.push(attr.value);
    for (const child of node.childNodes ?? []) visit(child);
    if (node.content) visit(node.content);
  };
  visit(fragment);
  return links;
}
const frontmatterBlock = (text) =>
  /^---\n([\s\S]*?)\n---(?:\n|$)/u.exec(text)?.[1] ?? "";
function stringValues(value, seen = new Set()) {
  if (typeof value === "string") return [value];
  if (!value || typeof value !== "object" || seen.has(value)) return [];
  seen.add(value);
  return Object.values(value).flatMap((item) => stringValues(item, seen));
}
const hashCommentTexts = (text) =>
  text
    .split(/\r?\n/u)
    .map((line) => line.trimStart())
    .filter((line) => line.startsWith("#"))
    .map((line) => line.slice(1));
function parsedCodeAndYamlSources(sources, ts, yaml) {
  const selected = sources.filter((source) =>
    /\.(?:mjs|js|ts|tsx|jsx|ya?ml)$/u.test(source),
  );
  const output = new Map();
  for (const source of selected) {
    const name = rel(source);
    const text = read(source);
    try {
      if (/\.ya?ml$/u.test(name)) {
        const document = yaml.load(text, { schema: yaml.JSON_SCHEMA });
        if (startsPath(name, ".github/workflows"))
          for (const job of Object.values(document?.jobs ?? {}))
            for (const step of job?.steps ?? [])
              if (typeof step?.run === "string")
                step.run = hashCommentTexts(step.run);
        output.set(name, stringValues(document));
        continue;
      }
      const parsed = ts.createSourceFile(
        name,
        text,
        ts.ScriptTarget.Latest,
        true,
      );
      if (parsed.parseDiagnostics.length)
        throw new Error("Invalid source syntax");
      const ranges = new Map();
      const jsxText = [];
      function collect(node) {
        if (ts.isJsxText(node)) jsxText.push([node.pos, node.end]);
        const comments = [
          ...(ts.getLeadingCommentRanges(text, node.pos) ?? []),
          ...(ts.getTrailingCommentRanges(text, node.end) ?? []),
        ];
        for (const range of comments) ranges.set(range.pos, range);
        for (const child of node.getChildren(parsed)) collect(child);
      }
      collect(parsed);
      output.set(
        name,
        [...ranges.values()]
          .filter(
            (range) =>
              !jsxText.some(
                ([start, end]) => range.pos >= start && range.pos < end,
              ),
          )
          .sort((a, b) => a.pos - b.pos)
          .map(({ pos, end, kind }) =>
            text.slice(
              pos + 2,
              kind === ts.SyntaxKind.MultiLineCommentTrivia ? end - 2 : end,
            ),
          ),
      );
    } catch {
      errors.push(`${name}: unable to parse authored source`);
      output.set(name, []);
    }
  }
  return output;
}
function authoredSourceTexts(source, parsed, toml) {
  const name = rel(source);
  if (
    name.startsWith("scripts/validation/records/") &&
    path.extname(source) === ".json"
  )
    return [];
  const raw = read(source);
  if (registry.profiles.some((profile) => profile.template === name))
    return [raw];
  if ([".json", ".toml"].includes(path.extname(source))) {
    try {
      return stringValues(
        path.extname(source) === ".json"
          ? JSON.parse(raw)
          : toml.parse(raw, { joiner: "\n" }),
      );
    } catch {
      errors.push(`${name}: unable to parse authored source`);
      return [];
    }
  }
  if (/\.(?:mjs|js|ts|tsx|jsx|ya?ml)$/u.test(source))
    return parsed.get(name) ?? [];
  if ([".py", ".sh"].includes(path.extname(source)))
    return hashCommentTexts(raw);
  return [raw];
}

function historicalGit(args, { binary = false, repoRoot } = {}) {
  const physicalRepo = repoRoot ?? physicalRepository();
  const result = spawnSync(
    "git",
    [
      "--no-replace-objects",
      "--no-optional-locks",
      "-C",
      physicalRepo,
      ...args,
    ],
    {
      cwd: physicalRepo,
      env: gitEnvironment(),
      encoding: binary ? undefined : "utf8",
      timeout: 30000,
      maxBuffer: 32 * 1024 * 1024,
    },
  );
  if (result.error || result.status !== 0)
    throw new Error(`historical git ${args[0]} failed`);
  return result.stdout;
}
const historicalCache = new Map();
function historicalObject(revision, target, repoRoot) {
  const key = JSON.stringify([repoRoot ?? null, revision, target]);
  if (historicalCache.has(key)) return historicalCache.get(key);
  const listing = historicalGit(["ls-tree", "-z", revision, "--", target], {
    binary: true,
    repoRoot,
  })
    .toString("utf8")
    .split("\0");
  const entry = listing.find(
    (item) => item && item.split("\t").at(-1) === target,
  );
  if (!entry) {
    historicalCache.set(key, null);
    return null;
  }
  const [metadata] = entry.split("\t");
  const [mode, kind, oid] = metadata.split(" ");
  if (kind === "tree") {
    const result = ["tree", ""];
    historicalCache.set(key, result);
    return result;
  }
  if (kind !== "blob" || !["100644", "100755"].includes(mode))
    throw new Error(`unsupported historical object at ${target}`);
  const blob = historicalGit(["cat-file", "blob", oid], {
    binary: true,
    repoRoot,
  });
  const result = [
    "blob",
    target.endsWith(".md")
      ? new TextDecoder("utf-8", { fatal: true }).decode(blob)
      : "",
    createHash("sha256").update(blob).digest("hex"),
  ];
  historicalCache.set(key, result);
  return result;
}
function boundHistoricalLinkError(source, link, target) {
  const binding = verifiedPublicHistory.get(rel(source));
  if (!binding || rel(target) !== binding.sourcePath) return undefined;
  try {
    const document = historicalObject(
      binding.sourceRevision,
      binding.sourcePath,
      historicalSourceRoot,
    );
    if (!document || document[0] !== "blob")
      return "bound historical target is missing";
    if (document[2] !== binding.sourceSha256)
      return "bound historical source bytes changed";
    const fragment = link.includes("#")
      ? decodedPath(link.split("#", 2)[1])
      : "";
    if (fragment) {
      const { slugs, titles } = headingData(document[1]);
      if (!slugs.has(fragment) && !titles.has(fragment))
        return `has no anchor #${fragment} at ${binding.sourceRevision}:${binding.sourcePath}`;
    }
    return null;
  } catch (error) {
    return `cannot verify bound historical target: ${error.message}`;
  }
}
function validateAuthoredSources(parseFragment, ts, yaml, toml) {
  const sources = candidateFiles();
  const parsed = parsedCodeAndYamlSources(sources, ts, yaml);
  for (const source of sources)
    for (const sourceText of authoredSourceTexts(source, parsed, toml)) {
      const sourceRelative = rel(source);
      const deliveryEvidence =
        startsPath(sourceRelative, "docs/03.specs") &&
        /^type:\s*(['"]?)sdlc\/(?:plan|task)\1\s*$/gmu.test(
          frontmatterBlock(sourceText),
        );
      const active = activeText(sourceText);
      if (
        !isVaultSource(source) &&
        !verifiedPublicHistory.has(sourceRelative)
      ) {
        for (const match of active.matchAll(wikilinkPattern))
          errors.push(
            `${sourceRelative} -> [[${extractWikilinkTarget(match[1])}]] WikiLinks require a registered Vault source; use a relative Markdown link`,
          );
      }
      for (const link of [
        ...documentLinks(active, parseFragment),
        ...semanticRelationLinks(sourceText, yaml, source),
      ]) {
        if (link.startsWith("#")) {
          const fragment = decodedPath(link.slice(1)).normalize("NFC");
          if (fragment && !headingData(sourceText).slugs.has(fragment))
            errors.push(`${sourceRelative} -> ${link} has no current anchor`);
          continue;
        }
        if (verifiedPublicHistory.has(sourceRelative) && link.startsWith("#")) {
          const fragment = decodedPath(link.slice(1));
          const { slugs, titles } = headingData(sourceText);
          if (fragment && !slugs.has(fragment) && !titles.has(fragment))
            errors.push(`${sourceRelative} -> ${link} has no current anchor`);
          continue;
        }
        if (skipLink(link)) continue;
        const target = normalizeTarget(source, link);
        if (target === null) continue;
        if (!within(target, repo)) {
          if (!deliveryEvidence)
            errors.push(
              `${sourceRelative} -> ${link} resolves outside repository`,
            );
          continue;
        }
        const spellingIssue = exactLocalPathIssue(source, link);
        if (spellingIssue)
          errors.push(`${sourceRelative} -> ${link} ${spellingIssue}`);
        if (deliveryEvidence) continue;
        const boundaryError = stageDocumentLinkError(source, target, link);
        if (boundaryError) {
          errors.push(`${sourceRelative} -> ${link} ${boundaryError}`);
          continue;
        }
        if (isRetiredGovernanceTarget(target)) {
          errors.push(
            `${sourceRelative} -> ${link} references the retired governance root`,
          );
          continue;
        }
        const historicalError = boundHistoricalLinkError(source, link, target);
        if (historicalError !== undefined) {
          if (historicalError)
            errors.push(`${sourceRelative} -> ${link} ${historicalError}`);
          continue;
        }
        if (!exists(target))
          errors.push(
            `${sourceRelative} -> ${link} is broken (resolved: ${path.relative(repo, target)})`,
          );
        else if (
          isFile(target) &&
          target.endsWith(".md") &&
          link.includes("#")
        ) {
          const fragment = decodedPath(
            link.slice(link.indexOf("#") + 1),
          ).normalize("NFC");
          if (fragment && !headingData(read(target)).slugs.has(fragment))
            errors.push(`${sourceRelative} -> ${link} has no current anchor`);
        }
      }
      for (const match of active.matchAll(wikilinkPattern)) {
        const link = extractWikilinkTarget(match[1]);
        if (verifiedPublicHistory.has(sourceRelative) && link.startsWith("#")) {
          const fragment = decodedPath(link.slice(1));
          const { slugs, titles } = headingData(sourceText);
          if (fragment && !slugs.has(fragment) && !titles.has(fragment))
            errors.push(
              `${sourceRelative} -> [[${link}]] has no current anchor`,
            );
          continue;
        }
        const check = shouldCheckWikilink(source, link);
        const target = normalizeWikilinkTarget(source, link);
        if (target === null) continue;
        if (!within(target, repo)) {
          if (!deliveryEvidence && check)
            errors.push(
              `${sourceRelative} -> [[${link}]] resolves outside repository`,
            );
          continue;
        }
        if (deliveryEvidence) continue;
        const boundaryError = stageDocumentLinkError(source, target, link);
        if (boundaryError) {
          errors.push(`${sourceRelative} -> [[${link}]] ${boundaryError}`);
          continue;
        }
        if (!check) continue;
        if (isRetiredGovernanceTarget(target)) {
          errors.push(
            `${sourceRelative} -> [[${link}]] references the retired governance root`,
          );
          continue;
        }
        const historicalError = boundHistoricalLinkError(source, link, target);
        if (historicalError !== undefined) {
          if (historicalError)
            errors.push(`${sourceRelative} -> [[${link}]] ${historicalError}`);
          continue;
        }
        if (!wikilinkTargetExists(target))
          errors.push(
            `${sourceRelative} -> [[${link}]] is broken (resolved: ${path.relative(repo, target)})`,
          );
      }
      if (
        deliveryEvidence ||
        sourceRelative.startsWith("docs/") ||
        sourceRelative.startsWith(".agents/evaluations/harnesses/")
      )
        continue;
      for (const match of activeText(sourceText, true).matchAll(
        stageDocumentCitationPattern,
      )) {
        if (match[1].includes("*")) continue;
        const target = normalizeWikilinkTarget(source, match[1]);
        if (target !== null && stageDocumentLinkError(source, target, match[1]))
          errors.push(
            `${sourceRelative} -> \`${match[1]}\` cites an individual stage document; route through the stage README or docs/README.md`,
          );
      }
      if (!sourceRelative.startsWith(".agents/")) continue;
      for (const match of activeText(sourceText, true).matchAll(
        governanceAuthorityPattern,
      )) {
        errors.push(
          `${sourceRelative} states "${match[0].trim()}"; shared governance states the rule it owns rather than delegating authority to an individual stage document`,
        );
      }
    }
}
async function main() {
  const { parseFragment } = await import(
    pathToFileURL(require.resolve("parse5")).href
  );
  const ts = require("typescript");
  const yaml = require("js-yaml");
  const toml = require("@ltd/j-toml");
  // Historical public links verify against the operator's classification pins. Without
  // them this one check cannot reach a verdict, so it is reported BLOCKED (exit 3)
  // unless another check fails.
  const revision = process.env.CONTENT_PREVIOUS_DICTIONARY_REVISION ?? "";
  const digest = process.env.CONTENT_EXPECTED_CLASSIFICATION_SHA256 ?? "";
  const pinsGiven =
    /^[a-f0-9]{40}$/u.test(revision) && /^[a-f0-9]{64}$/u.test(digest);
  // A supplied pin that is malformed, or one pin without the other, is an input
  // error rather than a missing input.
  if (!pinsGiven && (revision || digest))
    errors.push(
      "historical public links: classification pins malformed (need 40 and 64 lowercase hex characters)",
    );
  if (pinsGiven && !selectedFiles)
    try {
      const sourceStat = fs.lstatSync(historicalSourceRoot);
      if (
        !sourceStat.isDirectory() ||
        sourceStat.isSymbolicLink() ||
        fs.realpathSync(historicalSourceRoot) !==
          path.resolve(historicalSourceRoot)
      )
        throw new Error(
          "historical source root is redirected or not a regular directory",
        );
      const classification = loadClassificationDictionary(historicalSourceRoot);
      buildKnowledgeDisclosure({
        repoRoot: repo,
        sourceRoot: historicalSourceRoot,
        classification,
        previousDictionaryRevision:
          process.env.CONTENT_PREVIOUS_DICTIONARY_REVISION,
        expectedClassificationSha256:
          process.env.CONTENT_EXPECTED_CLASSIFICATION_SHA256,
        verificationOnly: true,
        onVerifiedHistorical(verified) {
          verifiedPublicHistory = verified.historicalByContent;
        },
      });
      if (!(verifiedPublicHistory instanceof Map))
        throw new Error("historical verification did not complete");
      for (const [contentPath, binding] of verifiedPublicHistory) {
        const currentHash = createHash("sha256")
          .update(fs.readFileSync(path.join(repo, contentPath)))
          .digest("hex");
        if (currentHash !== binding.contentSha256)
          throw new Error(`public content changed: ${contentPath}`);
      }
    } catch (error) {
      errors.push(`historical public links: ${error.message}`);
      verifiedPublicHistory = new Map();
    }
  validateAuthoredSources(parseFragment, ts, yaml, toml);
  if (errors.length) {
    process.stderr.write(
      `Cross-link validation failed:\n${errors.map((item) => `- ${item}`).join("\n")}\n`,
    );
    // A failure outranks the blocked check, but the blocked cause stays visible.
    if (!revision && !digest)
      process.stderr.write(
        "Cross-link validation BLOCKED: historical public links need CONTENT_PREVIOUS_DICTIONARY_REVISION and CONTENT_EXPECTED_CLASSIFICATION_SHA256.\n",
      );
    process.exitCode = 1;
  } else if (!pinsGiven && !selectedFiles) {
    process.stderr.write(
      "Cross-link validation BLOCKED: historical public links need CONTENT_PREVIOUS_DICTIONARY_REVISION and CONTENT_EXPECTED_CLASSIFICATION_SHA256.\n",
    );
    process.exitCode = 3;
  } else process.stdout.write("Cross-link validation passed.\n");
}
main().catch((error) => {
  process.stderr.write(`Cross-link validation failed: ${error.message}\n`);
  process.exitCode = 1;
});
