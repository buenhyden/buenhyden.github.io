// Public content boundary.
//
// A general explanation of tool paths such as `.claude/` or `.codex/`, and an
// example from another repository, may be published. A reference that
// identifies an actual file of this workspace may not, wherever it is written:
// a link, image, HTML attribute, wiki target, frontmatter value, this
// repository's GitHub file URL, this checkout's absolute path, or code naming
// such a file. Private Vault roots, `.workspace/` and `file:`/`obsidian:`
// locators stay private in any text.
//
// `classifyPublicContent` returns one structured finding per judged reference;
// `publicContentReferenceErrors` keeps the earlier string-list interface.
import { parseYamlFrontmatter } from "../docs/yaml-frontmatter.mjs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT, WEB_ROOT } from "../workspace/repository-layout.mjs";
import { assertAuthoredImageSource } from "./authored-image-policy.mjs";

export const PUBLIC_BOUNDARY_POLICY = "Q-04/D14-1.2.0";

const require = createRequire(path.join(WEB_ROOT, "package.json"));
// The renderer's Markdown grammar loads on first use, so importing this module
// does not require the web package.
let markdown = null;
function markdownGrammar() {
  if (!markdown) {
    const { unified } = require("unified");
    markdown = {
      parser: unified().use(require("remark-parse").default).use(require("remark-gfm").default),
      parseFragment: require("parse5").parseFragment,
      prepareAuthoredMarkdownAst: require(path.join(WEB_ROOT, "src/lib/markdown/authored-ast.ts"))
        .prepareAuthoredMarkdownAst,
    };
  }
  return markdown;
}

// Personal Vault roots and run scratch are this workspace's own private
// namespaces: no public text names them. Tool and repository roots are general
// conventions: prose and code may explain them, but no reference may target them.
const PRIVATE_ROOTS = ["00_System", "10_Inbox", "20_ZK", "30_PARA", "40_Journal", "50_Calendar", "60_Assets", ".workspace"];
const INTERNAL_ROOTS = new Set([
  ...PRIVATE_ROOTS.map((root) => root.toLowerCase()),
  ".agents", ".claude", ".codex", ".obsidian", ".rtk", ".github", ".git",
  "docs", "scripts", "tests", "site",
]);
const privateRootText = new RegExp(`(?:^|[^a-z0-9_-])(?:${PRIVATE_ROOTS.join("|")})[\\\\/]`, "iu");
// Absolute locators remain private in any text, literal code included.
const absoluteLocator = /(?:^|[^a-z0-9+.-])(?:file|obsidian):[\\/]/iu;
const metadataLocator = /^\s*(?:file|obsidian):[^\s"'<>()[\]`]+\s*$/iu;
// A sentence that points the reader at this workspace's own file.
const workspaceDeixis = /\b(?:this|our) (?:workspace|repository|repo|checkout)\b|이 (?:워크스페이스|저장소|리포지토리)/iu;
// Frontmatter prose fields. Every other string that looks like a location
// (a separator or a scheme) is judged as a reference, so a field a renderer
// resolves (thumbnail, featuredImage, links.code, ...) needs no list entry.
const TEXT_FIELDS = new Set([
  "title", "subtitle", "description", "summary", "excerpt", "lead", "tags", "tag",
  "categories", "category", "series", "keywords", "aliases", "author", "authors",
  "alt", "caption", "label", "name", "note", "notes", "question", "answer",
]);
const locationLike = (value) => /[\\/]|^\s*[a-z][a-z0-9+.-]*:/iu.test(value);

const hasControl = (value) =>
  Array.from(value).some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127);
const sha256 = (value) => createHash("sha256").update(value).digest("hex");

function git(root, args) {
  return execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
    maxBuffer: 64 << 20,
  });
}

/** `owner/repo` of a GitHub remote URL, lowercased; null for anything else. */
export function githubRepository(remote) {
  const match =
    /^(?:github:|git@github\.com[\w.-]*:|ssh:\/\/git@github\.com[\w.-]*\/|(?:git\+)?https?:\/\/(?:[^@/]+@)?(?:www\.)?github\.com\/)([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/iu.exec(
      String(remote).trim(),
    );
  return match ? `${match[1]}/${match[2]}`.toLowerCase() : null;
}

// The site package declares its own repository, so an isolated build without
// Git still knows which repository's files are internal.
function declaredRepository() {
  try {
    const declared = JSON.parse(fs.readFileSync(path.join(WEB_ROOT, "package.json"), "utf8")).repository;
    return githubRepository(typeof declared === "string" ? declared : declared?.url ?? "");
  } catch {
    return null;
  }
}

const contexts = new Map();

/**
 * The judging context of one checkout, computed once per process: its root in
 * each spelling, the GitHub repositories its remotes name and its tracked file
 * inventory. None of it is ever written to public output.
 */
export function publicBoundaryContext(repoRoot = REPO_ROOT) {
  const key = path.resolve(repoRoot);
  if (contexts.has(key)) return contexts.get(key);
  let origins = [];
  let inventory = new Set();
  try {
    origins = [...new Set(git(key, ["remote", "-v"]).split("\n").map((line) => githubRepository(line.split(/\s+/u)[1] ?? "")).filter(Boolean))];
    inventory = new Set(git(key, ["ls-files", "-z"]).split("\0").filter(Boolean));
  } catch {
    // An isolated build workspace has no Git; the declared repository still applies.
  }
  const declared = declaredRepository();
  if (declared && !origins.includes(declared)) origins.push(declared);
  const context = createPublicBoundaryContext({ root: key, origins, inventory });
  contexts.set(key, context);
  return context;
}

/**
 * A context from explicit inputs (tests and isolated callers).
 * @param {{ root?: string | null, origins?: string[], inventory?: string[] }} [options]
 */
export function createPublicBoundaryContext({ root = null, origins = [], inventory = [] } = {}) {
  const roots = [];
  if (root) {
    const posix = root.replaceAll("\\", "/").replace(/\/+$/u, "");
    roots.push(posix);
    const drive = /^([a-z]):\/(.*)$/iu.exec(posix);
    if (drive) {
      const letter = drive[1].toLowerCase();
      roots.push(`${drive[1]}:\\${drive[2].replaceAll("/", "\\")}`);
      roots.push(`${drive[1]}:\\\\${drive[2].replaceAll("/", "\\\\")}`);
      roots.push(`/mnt/${letter}/${drive[2]}`, `/${letter}/${drive[2]}`, `/cygdrive/${letter}/${drive[2]}`);
    }
  }
  const files = new Set(inventory);
  return {
    roots: roots.filter((value) => value.length > 3),
    origins: new Set(origins.map((origin) => origin.toLowerCase())),
    inventory: files,
    digest: sha256(
      JSON.stringify([PUBLIC_BOUNDARY_POLICY, roots, [...new Set(origins)].sort(), sha256([...files].sort().join("\n"))]),
    ),
  };
}

function opaqueRasterImage(reference) {
  if (!reference.image || !/^data:/iu.test(reference.value)) return false;
  try {
    assertAuthoredImageSource(reference.value);
    return true;
  } catch {
    return false;
  }
}

function authoredReferences(body) {
  // Reuse the renderer's grammar, including positional/multiline typed embeds.
  const { parser, parseFragment, prepareAuthoredMarkdownAst } = markdownGrammar();
  const prepared = prepareAuthoredMarkdownAst(body);
  const references = [];
  function html(node) {
    for (const attribute of node.attrs ?? []) {
      if (["href", "src", "poster", "action", "formaction", "data"].includes(attribute.name))
        references.push({ value: attribute.value.trim(), image: node.tagName === "img" && attribute.name === "src", kind: "html" });
      if (attribute.name === "srcset")
        for (const candidate of attribute.value.split(","))
          references.push({ value: candidate.trim().split(/\s/u)[0], image: false, kind: "html" });
      if (attribute.name === "style")
        for (const match of attribute.value.matchAll(/url\(\s*(['"]?)(.*?)\1\s*\)/giu))
          references.push({ value: match[2].trim(), image: false, kind: "css" });
    }
    for (const child of node.childNodes ?? []) html(child);
    if (node.content) html(node.content);
  }
  function inspectTree(tree) {
    const imageDefinitions = new Set();
    const linkDefinitions = new Set();
    function kinds(node) {
      if (node.type === "imageReference") imageDefinitions.add(node.identifier);
      if (node.type === "linkReference") linkDefinitions.add(node.identifier);
      for (const child of node.children ?? []) kinds(child);
    }
    kinds(tree);
    function visit(node) {
      if (["code", "inlineCode", "math", "inlineMath"].includes(node.type)) return;
      if (["link", "image", "definition"].includes(node.type)) references.push({
        value: node.url,
        image: node.type === "image" || (node.type === "definition" && imageDefinitions.has(node.identifier) && !linkDefinitions.has(node.identifier)),
        kind: "markdown",
      });
      if (node.type === "html") html(parseFragment(node.value));
      if (node.type === "text") {
        for (const match of node.value.matchAll(/!?\[\[([^|\]]+)(?:\|[^\]]*)?\]\]/gu))
          references.push({ value: match[1].trim(), image: false, kind: "wiki" });
      }
      for (const child of node.children ?? []) visit(child);
    }
    visit(tree);
  }
  inspectTree(parser.parse(body));
  inspectTree(prepared);
  return references;
}

// The privacy scan of free text only: unique private names may hide behind
// escapes, so it unwraps them. It never resolves a reference target.
function unwrapText(value) {
  const once = (text) =>
    text.replace(/\\u([0-9a-f]{4})/giu, (_match, hex) => String.fromCharCode(parseInt(hex, 16)))
      .replace(/&#(?:x([0-9a-f]+)|([0-9]+));?/giu, (match, hex, decimal) => {
        const point = parseInt(hex ?? decimal, hex ? 16 : 10);
        return point <= 0x10ffff ? String.fromCodePoint(point) : match;
      })
      .replace(/&(sol|bsol|period|lowbar|colon|percnt);/giu, (_match, name) => ({ sol: "/", bsol: "\\", period: ".", lowbar: "_", colon: ":", percnt: "%" })[name.toLowerCase()])
      .replace(/%(?:25)+(?=[0-9a-f]{2})/giu, "%")
      .replace(/(?:%[0-9a-f]{2})+/giu, (sequence) => {
        try { return decodeURIComponent(sequence); } catch {
          // A malformed UTF-8 suffix must not hide a valid ASCII private root.
          return sequence.replace(/%([0-7][0-9a-f])/giu, (_match, hex) => String.fromCharCode(parseInt(hex, 16)));
        }
      });
  for (let pass = 0; pass < 8; pass += 1) {
    const next = once(value);
    if (next === value) return value;
    value = next;
  }
  return value;
}

/** First path segment of a relative or root-relative target, lowercased. */
const segments = (target) => target.split(/[\\/]+/u).filter((part) => part && part !== ".");

/**
 * Classify one reference target as its consumer would resolve it. `value` is
 * the parser's destination (entities already decoded); percent-encoding is
 * decoded exactly once, never to a fixed point.
 */
function classifyTarget(raw, { sourcePath, context, depth = 0 }) {
  const result = (verdict, reason, namespace) => ({ verdict, reason, namespace });
  if (hasControl(raw)) return result("DENY_INVALID", "control-character", "unknown");
  let value;
  try {
    value = decodeURIComponent(raw);
  } catch {
    return result("DENY_INVALID", "malformed-encoding", "unknown");
  }
  if (hasControl(value)) return result("DENY_INVALID", "control-character", "unknown");
  const target = value.trim();
  // This repository's file, in any URL form or nested in a relay.
  if (mentionsRepositoryFile(target, context))
    return result("DENY_INTERNAL", "current-repository-file", "repository");
  // A Windows drive path or a UNC share is a local file, not a one-letter scheme.
  // Markdown may already have consumed one backslash of the share prefix.
  // Any one-letter scheme is a drive, including a drive-relative C:notes.md.
  if (/^[a-z]:/iu.test(target) || /^(?:\\|\/\\)/u.test(target))
    return result("DENY_INTERNAL", "local-path", "local-file");
  const scheme = /^([a-z][a-z0-9+.-]*):/iu.exec(target)?.[1]?.toLowerCase();
  if (scheme === "file" || scheme === "obsidian")
    return result("DENY_INTERNAL", "private-locator", "local-file");
  if (scheme === "http" || scheme === "https" || target.startsWith("//")) {
    let url;
    try {
      url = new URL(target.startsWith("//") ? `https:${target}` : target);
    } catch {
      return result("DENY_INVALID", "invalid-url", "external");
    }
    if (depth >= 8) return result("NEEDS_TARGET_REVIEW", "nested-wrapped-target", "external");
    // A known relay names its real target in the query.
    for (const part of url.searchParams.values()) {
      if (!/^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu.test(part.trim())) continue;
      const inner = classifyTarget(encodeURIComponent(part), { sourcePath, context, depth: depth + 1 });
      if (inner.verdict.startsWith("DENY") || inner.verdict === "NEEDS_TARGET_REVIEW") return inner;
    }
    return result("ALLOW_EXTERNAL", "external-url", "external");
  }
  if (scheme) return result("ALLOW_EXTERNAL", `scheme-${scheme}`, "external");
  const pathPart = target.split(/[?#]/u)[0];
  if (!pathPart) return result("ALLOW_PUBLIC", "fragment-only", "public");
  const base = path.posix.dirname(String(sourcePath).replaceAll("\\", "/"));
  // Judged on the once-decoded path; `\` and a trailing dot or space on a
  // segment are spellings of the same name on some file systems.
  const internalAt = (candidate) => {
    const parts = segments(candidate).map((part) => part.replace(/[. ]+$/u, "").toLowerCase());
    if (candidate.startsWith("/") && !candidate.startsWith("//")) {
      // A root-relative target is a public site route, unless it dresses an
      // internal root as a route.
      return INTERNAL_ROOTS.has(parts[0]) ? "internal-root-as-route" : null;
    }
    if (parts.some((part) => INTERNAL_ROOTS.has(part))) return "internal-root-target";
    const resolved = path.posix.normalize(path.posix.join(base, candidate.replaceAll("\\", "/")));
    if (base.startsWith("content") ? !resolved.startsWith("content/") : resolved.startsWith(".."))
      return "escapes-public-content";
    return null;
  };
  const reason = internalAt(pathPart);
  if (reason) return result("DENY_INTERNAL", reason, "workspace");
  // A target that only becomes internal after a second decode is not resolved
  // by guessing: consumers differ, so this reference alone needs review.
  if (/%[0-9a-f]{2}/iu.test(pathPart)) {
    let again;
    try { again = decodeURIComponent(pathPart); } catch { again = pathPart; }
    if (internalAt(again) || privateRootText.test(unwrapText(pathPart)) || mentionsRepositoryFile(unwrapText(target), context))
      return result("NEEDS_TARGET_REVIEW", "ambiguous-encoding", "unknown");
  }
  return pathPart.startsWith("/")
    ? result("ALLOW_PUBLIC", "site-route", "public")
    : result("ALLOW_PUBLIC", "content-relative", "public");
}

// Hosts that serve a repository's files, and the path views that name a file,
// a revision or the whole tree. Another repository on the same hosts is external.
const REPOSITORY_HOSTS =
  /(?<![a-z0-9-])(github\.com|raw\.githubusercontent\.com|media\.githubusercontent\.com|api\.github\.com|codeload\.github\.com|github\.dev|vscode\.dev|(?:[a-z0-9-]+\.)?jsdelivr\.net)\.?(?=[\\/])/giu;
// On github.com any path below owner/repo names a file or revision unless it is one
// of these non-file pages. A host that relays github.com (raw.github.com,
// sourcegraph.com/github.com/...) is matched at its inner github.com.
const NON_FILE_VIEWS = new Set(["issues", "pulls", "discussions", "wiki", "actions", "projects", "milestones", "labels", "security", "pulse", "graphs", "network", "stargazers", "watchers", "forks"]);

function repositoryFileAt(host, parts, context) {
  const repo = (owner, name) =>
    owner && name && context.origins.has(`${owner}/${String(name).replace(/\.git$/iu, "")}`.toLowerCase());
  const view = (part) => !NON_FILE_VIEWS.has(String(part).toLowerCase());
  switch (host) {
    case "github.com":
    case "github.dev":
      return parts.length > 2 && repo(parts[0], parts[1]) && view(parts[2]);
    case "vscode.dev":
      return parts[0]?.toLowerCase() === "github" && repo(parts[1], parts[2]);
    case "raw.githubusercontent.com":
    case "codeload.github.com":
      return parts.length > 2 && repo(parts[0], parts[1]);
    case "media.githubusercontent.com":
      return parts.length > 3 && repo(parts[1], parts[2]);
    case "api.github.com":
      return parts[0]?.toLowerCase() === "repos" && parts.length > 3 && repo(parts[1], parts[2]);
    default:
      // jsDelivr and its mirrors (cdn., fastly., gcore., testingcf.).
      return (
        host.endsWith("jsdelivr.net") &&
        parts[0]?.toLowerCase() === "gh" &&
        repo(parts[1], String(parts[2] ?? "").split("@")[0])
      );
  }
}

/**
 * Whether any text names a file of this repository through a repository host:
 * every host occurrence is checked, so a URL nested in a relay's path, query
 * key or fragment, a scheme-less or backslashed form and a trailing-dot host
 * are all seen.
 */
function mentionsRepositoryFile(text, context) {
  if (!context.origins.size) return false;
  const value = String(text);
  for (const match of value.matchAll(REPOSITORY_HOSTS)) {
    const rest = value.slice(match.index + match[0].length).split(/[\s<>"'`)\]]/u)[0];
    const parts = rest.split(/[?#]/u)[0].split(/[\\/]+/u).filter(Boolean).map((part) => {
      try {
        return decodeURIComponent(part);
      } catch {
        return part;
      }
    });
    if (repositoryFileAt(match[1].toLowerCase(), parts, context)) return true;
  }
  return false;
}

/**
 * The rules that also apply to generated public output: a URL naming a file of
 * this repository, or this checkout's absolute path. Reasons only.
 */
export function repositoryReferenceReasons(text, context = publicBoundaryContext()) {
  const reasons = [];
  if (mentionsRepositoryFile(text, context)) reasons.push("current-repository-file");
  const lower = String(text).toLowerCase();
  if (context.roots.some((root) => lower.includes(root.toLowerCase()))) reasons.push("checkout-root-path");
  return reasons;
}

/** Text-level findings: these hold in prose and in literal code alike. */
function textFindings(text, context) {
  const findings = [];
  const add = (verdict, reason, namespace, syntax) => findings.push({ syntax_kind: syntax, namespace, target_class: namespace, verdict, reason });
  const unwrapped = unwrapText(text);
  if (privateRootText.test(unwrapped)) add("DENY_INTERNAL", "private-root-in-text", "vault", "text");
  if (absoluteLocator.test(unwrapped)) add("DENY_INTERNAL", "private-locator-in-text", "local-file", "text");
  for (const reason of repositoryReferenceReasons(unwrapped, context))
    add("DENY_INTERNAL", reason, reason === "checkout-root-path" ? "workspace" : "repository", "text");
  // A line that tells the reader a path is this workspace's own file.
  if (context.inventory.size)
    for (const line of unwrapped.split("\n")) {
      if (!workspaceDeixis.test(line)) continue;
      // Root files such as AGENTS.md count too, not only paths with a folder.
      const named = line.match(/[\w.-]+(?:\/[\w.-]+)*\.[\w-]+/gu) ?? [];
      if (named.some((candidate) => context.inventory.has(candidate.replace(/^\.\//u, "").replace(/[.]+$/u, "")))) {
        add("DENY_INTERNAL", "workspace-file-named", "workspace", "text");
        break;
      }
    }
  return findings;
}

/**
 * Judge every reference of one authored public file. Each finding carries
 * `syntax_kind`, `namespace`, `target_class`, `verdict`, `reason` and the
 * context digest; none carries the target or any private path.
 */
export function classifyPublicContent(raw, { sourcePath = "content", context = publicBoundaryContext() } = {}) {
  const text = String(raw);
  const findings = [];
  const finish = () => ({
    context_digest: context.digest,
    findings: findings.map((finding) => ({ ...finding, context_digest: context.digest })),
  });
  let parsed;
  try {
    parsed = parseYamlFrontmatter(text);
  } catch {
    findings.push({ syntax_kind: "frontmatter", namespace: "unknown", target_class: "unknown", verdict: "DENY_INVALID", reason: "frontmatter-parse" });
    return finish();
  }
  // YAML escapes and line continuations can hide a path from the raw text, so
  // every parsed key and string is judged; repeated/cyclic aliases once each.
  const seen = new WeakSet();
  const metadata = [];
  const walk = (value, key, parent) => {
    if (typeof value === "string") {
      metadata.push({
        value,
        field: key,
        reference: !TEXT_FIELDS.has(String(key)) && locationLike(value),
        image:
          (parent === null &&
            ["thumbnail", "thumbnail_source", "image", "featured", "featuredImage"].includes(key)) ||
          key === "src",
      });
      return;
    }
    if (!value || typeof value !== "object" || seen.has(value)) return;
    seen.add(value);
    for (const [childKey, child] of Object.entries(value)) {
      metadata.push({ value: childKey, field: null, reference: false, image: false });
      walk(child, Array.isArray(value) ? key : childKey, Array.isArray(value) ? parent : key);
    }
  };
  walk(parsed.data, null, null);
  let references;
  try {
    references = authoredReferences(parsed.content);
  } catch {
    findings.push({ syntax_kind: "markdown", namespace: "unknown", target_class: "unknown", verdict: "DENY_INVALID", reason: "reference-parse" });
    return finish();
  }
  const judge = (reference, syntax) => {
    if (opaqueRasterImage(reference)) return;
    const verdict = classifyTarget(reference.value, { sourcePath, context });
    findings.push({ syntax_kind: syntax, namespace: verdict.namespace, target_class: verdict.namespace, verdict: verdict.verdict, reason: verdict.reason });
  };
  for (const reference of references) judge(reference, reference.kind);
  for (const entry of metadata) {
    // A control inside a locator (raw or percent-encoded once) does not hide it.
    let once = entry.value;
    try {
      once = decodeURIComponent(entry.value);
    } catch {
      // Malformed encoding is judged as a reference below.
    }
    if ([entry.value, once].some((value) => metadataLocator.test(value.replace(/[\t\r\n]/gu, ""))))
      findings.push({ syntax_kind: "frontmatter", namespace: "local-file", target_class: "local-file", verdict: "DENY_INTERNAL", reason: "private-locator" });
    else if (entry.reference) judge(entry, "frontmatter");
  }
  findings.push(...textFindings([text, ...metadata.map((entry) => entry.value)].join("\n"), context));
  return finish();
}

const ERROR_CODES = {
  "frontmatter-parse": "CONTENT_FRONTMATTER_PARSE",
  "reference-parse": "CONTENT_AUTHORED_REFERENCE",
};

/**
 * The earlier interface: at most one error per file, naming only the code and
 * the source path, never the target.
 */
export function publicContentReferenceErrors(raw, sourcePath = "content", { context } = {}) {
  const { findings } = classifyPublicContent(raw, {
    sourcePath,
    ...(context ? { context } : {}),
  });
  // A private target is named first; an invalid one next; then review.
  const refused = findings.find((finding) => finding.verdict === "DENY_INTERNAL") ??
    findings.find((finding) => finding.verdict === "DENY_INVALID") ??
    findings.find((finding) => finding.verdict === "NEEDS_TARGET_REVIEW");
  if (!refused) return [];
  if (refused.verdict === "DENY_INTERNAL")
    return [`[CONTENT_PRIVATE_REFERENCE] ${sourcePath}: authored public input references an internal workspace file or private locator (${refused.reason})`];
  if (refused.verdict === "NEEDS_TARGET_REVIEW")
    return [`[CONTENT_REFERENCE_REVIEW] ${sourcePath}: a reference target cannot be decided without review (${refused.reason})`];
  const code = ERROR_CODES[refused.reason] ?? "CONTENT_REFERENCE_ENCODING";
  return [`[${code}] ${sourcePath}: authored public references cannot be safely inspected (${refused.reason})`];
}
