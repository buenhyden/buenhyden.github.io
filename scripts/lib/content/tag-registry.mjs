import { readFileSync } from "node:fs";
import path from "node:path";

// Promoted public tags: open input, a registry only for tags that earned an entry.
export const TAG_REGISTRY_REL = "config/content/tag-registry.json";
export const TAG_STATUSES = Object.freeze(["active", "deprecated", "internal"]);
const LANGUAGES = ["ko", "en"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);

export function loadTagRegistry(repoRoot) {
  return JSON.parse(readFileSync(path.join(repoRoot, TAG_REGISTRY_REL), "utf8"));
}

// Plural/hyphen-insensitive key: "Dev-Ops", "devops" and "devop" share one.
// ponytail: trailing-"s" stemming only; a real stemmer if irregular plurals start drifting.
export const nearDuplicateKey = (tag) =>
  String(tag).toLowerCase().replace(/[^a-z0-9]/gu, "").replace(/ies$/u, "y").replace(/s$/u, "");

// { code, id } for every integrity problem: alias != id, one label per language,
// replaced_by resolves to an active entry.
export function tagRegistryDiagnostics(registry) {
  const out = [];
  const report = (code, id = "") => out.push({ code, id });
  if (!isRecord(registry) || !Array.isArray(registry.tags)) {
    report("invalid-shape");
    return out;
  }
  const byId = new Map();
  for (const entry of registry.tags) {
    if (!isRecord(entry) || typeof entry.id !== "string" || !SLUG.test(entry.id)) report("invalid-id", entry?.id);
    else if (byId.has(entry.id)) report("duplicate-id", entry.id);
    else byId.set(entry.id, entry);
  }
  const aliasOwner = new Map();
  for (const entry of byId.values()) {
    const { id } = entry;
    if (!TAG_STATUSES.includes(entry.status)) report("invalid-status", id);
    if (entry.labels !== undefined) {
      const keys = isRecord(entry.labels) ? Object.keys(entry.labels) : null;
      if (!keys || keys.some((lang) => !LANGUAGES.includes(lang)) ||
          keys.some((lang) => typeof entry.labels[lang] !== "string")) report("invalid-labels", id);
    } else if (entry.status === "active") report("missing-labels", id);
    for (const alias of entry.aliases ?? []) {
      if (typeof alias !== "string" || !SLUG.test(alias)) report("invalid-alias", id);
      else if (byId.has(alias)) report("alias-is-id", `${id}:${alias}`);
      else if (aliasOwner.has(alias)) report("duplicate-alias", `${id}:${alias}`);
      aliasOwner.set(alias, id);
    }
    if (entry.replaced_by !== undefined) {
      const target = byId.get(entry.replaced_by);
      if (entry.status !== "deprecated") report("replaced-by-on-live-entry", id);
      if (!target || target.status !== "active") report("replaced-by-unresolved", id);
    }
  }
  return out;
}

export function tagIndex(registry) {
  const entries = new Map((registry?.tags ?? []).map((entry) => [entry.id, entry]));
  const aliases = new Map();
  const near = new Map();
  for (const entry of entries.values()) {
    for (const alias of entry.aliases ?? []) aliases.set(alias, entry.id);
    if (entry.status === "active") near.set(nearDuplicateKey(entry.id), entry.id);
  }
  return { entries, aliases, near };
}

// One document's tag findings. `known` holds existing (legacy) tag values that need no
// warning; `reserved` holds category and knowledge-area ids.
export function tagFindings({ index, tags, slug, known = new Set(), reserved = new Set() }) {
  const errors = [];
  const warnings = [];
  for (const tag of Array.isArray(tags) ? tags : []) {
    const entry = index.entries.get(tag);
    if (index.aliases.has(tag)) errors.push(`tag ${tag} is an alias of ${index.aliases.get(tag)}`);
    else if (entry?.status === "deprecated")
      errors.push(`tag ${tag} is deprecated${entry.replaced_by ? `; use ${entry.replaced_by}` : ""}`);
    else if (entry?.status === "internal") errors.push(`tag ${tag} is internal and cannot be published`);
    if (slug && tag === slug) errors.push(`tag ${tag} repeats the document's own slug`);
    if (!entry && !index.aliases.has(tag)) {
      const twin = index.near.get(nearDuplicateKey(tag));
      if (twin) warnings.push(`tag ${tag} is a plural/hyphen near-duplicate of ${twin}`);
      else if (!known.has(tag)) warnings.push(`tag ${tag} is new and unregistered`);
    }
    if (reserved.has(tag)) warnings.push(`tag ${tag} equals a category or knowledge-area id`);
  }
  return { errors, warnings };
}
