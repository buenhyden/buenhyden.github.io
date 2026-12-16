import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { parseYamlFrontmatter as matter } from "../docs/yaml-frontmatter.mjs";
import { CLASSIFICATION_DICTIONARY_REL } from "./classification-dictionary.mjs";
import { canonicalPermanentPath } from "./content-profile-materializer.mjs";
const STAGES = new Set(["seedling", "growing", "evergreen"]);

const sha256 = (raw) => createHash("sha256").update(raw).digest("hex");

export function assertYamlFrontmatterOpening(source) {
  if (typeof source !== "string" || !/^(?:\uFEFF)?---\r?\n/u.test(source)) {
    throw new Error("content input requires YAML frontmatter opening");
  }
}

export function checkedBytes(root, relative) {
  if (typeof relative !== "string" || relative.includes("\\") || relative.split("/").some((part) => !part || part === "." || part === "..") || path.isAbsolute(relative)) throw new Error("invalid disclosure input path");
  const target = path.join(root, relative);
  const check = () => {
    let current = root;
    let stat = fs.lstatSync(current);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error("disclosure root is not regular");
    const parts = relative.split("/");
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part);
      stat = fs.lstatSync(current);
      if (stat.isSymbolicLink() || (index < parts.length - 1 ? !stat.isDirectory() : !stat.isFile())) throw new Error("disclosure input is not a regular file");
    }
    if (fs.realpathSync(target) !== target) throw new Error("disclosure input is redirected");
    return stat;
  };
  const before = check();
  const fd = fs.openSync(target, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0));
  try {
    const opened = fs.fstatSync(fd);
    const current = check();
    if (!opened.isFile() || [before, current].some((stat) => stat.dev !== opened.dev || stat.ino !== opened.ino)) throw new Error("disclosure input changed during read");
    const bytes = fs.readFileSync(fd);
    const after = fs.fstatSync(fd);
    if (after.size !== opened.size || after.mtimeMs !== opened.mtimeMs || check().ino !== opened.ino) throw new Error("disclosure input changed during read");
    return bytes;
  } finally { fs.closeSync(fd); }
}

export function readLivePermanentSource(repoRoot, sourcePath, classification) {
  if (!classification || typeof classification !== "object") throw new Error("live Permanent source requires classification");
  if (!canonicalPermanentPath(sourcePath)) throw new Error("invalid knowledge disclosure reference");
  if (classification?.legacy_public_provenance?.retired_sources?.some((row) => row.source_path === sourcePath)) throw new Error("retired source reference");
  const bytes = checkedBytes(repoRoot, sourcePath);
  const text = bytes.toString("utf8");
  // gray-matter closes at the first "\n---" prefix, even inside a longer line.
  const close = text.indexOf("\n---", 3);
  if (!/^---\r?\n/u.test(text) || close === -1 || !/^(?:\r?\n|$)/u.test(text.slice(close + 4))) throw new Error("live Permanent source requires a closed frontmatter header");
  const data = matter(text).data;
  if (data.type !== "vault/zk/permanent" || data.status !== "active") throw new Error("ineligible live Permanent source");
  if (typeof data.id !== "string" || !data.id.trim() || data.id !== data.id.trim() || [...data.id].some((char) => { const code = char.codePointAt(0); return code < 32 || (code >= 127 && code <= 159); })) throw new Error("live Permanent source requires a canonical id");
  if (classification?.legacy_public_provenance?.retired_sources?.some((row) => row.source_id === data.id)) throw new Error("retired source identity");
  if (data.subject_area !== undefined) {
    const subjects = Object.values(classification?.subject_areas ?? {}).flat();
    if (typeof data.subject_area !== "string" || !subjects.some((row) => row.id === data.subject_area && (row.status === undefined || row.status === "active"))) throw new Error("ineligible live Permanent subject");
  }
  if (!STAGES.has(data.zk_stage)) throw new Error("knowledge disclosure requires one recognized maturity stage");
  return { bytes, data, id: data.id, stage: data.zk_stage, sha256: sha256(bytes) };
}

export function buildKnowledgeDisclosure({ repoRoot, contentRoot = path.join(repoRoot, "content") }) {
  const realRepoRoot = fs.realpathSync(repoRoot);
  const dictionary = JSON.parse(checkedBytes(realRepoRoot, CLASSIFICATION_DICTIONARY_REL).toString("utf8"));
  for (const key of ["legacy_public_provenance", "active_content_provenance", "content_provenance_intents", "document_assignments"])
    if ([dictionary[key] ?? []].flat().length) throw new Error(`classification dictionary must be the public projection: ${key}`);
  const disclosure = JSON.parse(checkedBytes(realRepoRoot, "src/generated/knowledge-disclosure.json").toString("utf8"));
  if (Object.keys(disclosure.sources ?? {}).length) throw new Error("shipped disclosure must not name source notes");
  const realContentRoot = fs.realpathSync(contentRoot);
  for (const [ref, entry] of Object.entries(disclosure.byContent ?? {})) {
    if (!ref.startsWith("content/")) throw new Error(`shipped disclosure names a non-content path: ${ref}`);
    // A post outside the content root being built (a fixture root) is not shown.
    if (!fs.existsSync(path.join(realContentRoot, ref.slice("content/".length)))) {
      delete disclosure.byContent[ref];
      continue;
    }
    const raw = checkedBytes(realContentRoot, ref.slice("content/".length));
    if (sha256(raw) !== entry.contentSha256) throw new Error(`shipped disclosure does not match ${ref}`);
    if (/^draft:\s*true\s*$/mu.test(raw.toString("utf8"))) throw new Error(`shipped disclosure names a draft: ${ref}`);
  }
  for (const [ref, entry] of Object.entries(disclosure.historical ?? {})) {
    if (!fs.existsSync(path.join(realContentRoot, ref.slice("content/".length)))) {
      delete disclosure.historical[ref];
      continue;
    }
    const raw = checkedBytes(realContentRoot, ref.slice("content/".length));
    if (sha256(raw) !== entry.sha256) throw new Error(`shipped historical disclosure does not match ${ref}`);
  }
  return disclosure;
}

export function writeKnowledgeDisclosure(webRoot, disclosure) {
  const target = path.join(webRoot,"src/generated/knowledge-disclosure.json");
  fs.mkdirSync(path.dirname(target),{recursive:true});
  const sanitized = { sources: {}, historical: {} };
  for (const [ref, value] of Object.entries(disclosure.sources ?? {})) {
    if (!/^20_ZK\/23_Permanent\/(?:[^/]+\/)*[^/]+\.md$/u.test(ref) || !STAGES.has(value.stage) || !/^[a-f0-9]{64}$/u.test(value.sha256)) throw new Error("invalid live disclosure projection");
    sanitized.sources[ref] = { stage: value.stage, sha256: value.sha256 };
  }
  for (const [ref, value] of Object.entries(disclosure.historical ?? {})) {
    if (!/^content\/(?:entries|collections|pages)\/[^/]+\/[^/]+\.md$/u.test(ref) || !/^[a-f0-9]{64}$/u.test(value.sha256)) throw new Error("invalid historical disclosure projection");
    sanitized.historical[ref] = { sha256: value.sha256 };
  }
  if (disclosure.byContent !== undefined) {
    // Source locators remain available to the private input watcher, but never
    // accompany the content-keyed public projection into a copied build.
    sanitized.sources = {};
    sanitized.byContent = {};
    for (const [ref, value] of Object.entries(disclosure.byContent)) {
      const assignment = value.assignment;
      const slug = value => typeof value === "string" && /^[a-z][a-z0-9-]*$/u.test(value);
      if (!/^content\/(?:entries|collections|pages)\/[^/]+\/[^/]+\.md$/u.test(ref) ||
          ref.split("/").some(part => part === "." || part === ".." || /[\\%?#\p{Cc}]/u.test(part)) ||
          !/^[a-f0-9]{64}$/u.test(value.contentSha256) || !STAGES.has(value.stage) ||
          !/^[a-f0-9]{64}$/u.test(value.sourceSha256) || !Array.isArray(value.contributors) || !value.contributors.length ||
          value.contributors.some(source => !STAGES.has(source.stage) || !/^[a-f0-9]{64}$/u.test(source.sha256)) ||
          (assignment !== null && (!slug(assignment.primary_area) ||
            !Array.isArray(assignment.related_areas) || !assignment.related_areas.every(slug) ||
            !Array.isArray(assignment.views) || !assignment.views.every(slug))))
        throw new Error("invalid content disclosure projection");
      sanitized.byContent[ref] = {
        contentSha256: value.contentSha256, stage: value.stage, sourceSha256: value.sourceSha256,
        contributors: value.contributors.map(source => ({ stage: source.stage, sha256: source.sha256 })),
        assignment: assignment === null ? null : { primary_area: assignment.primary_area,
          related_areas: assignment.related_areas, views: assignment.views },
      };
    }
  }
  fs.writeFileSync(target, JSON.stringify(sanitized, null, 2) + "\n");
}
