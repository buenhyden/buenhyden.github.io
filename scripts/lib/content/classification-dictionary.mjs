import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, realpathSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";

import { REPO_ROOT } from "../workspace/repository-layout.mjs";
import { isTaxonomyNamespace } from "./public-slug.mjs";

export const CLASSIFICATION_DICTIONARY_REL =
  "config/content/content-classification-dictionary.json";

// Input-root context is private process state, never serialized with the dictionary.
const dictionaryRoots = new WeakMap();

export function loadClassificationDictionary(root = REPO_ROOT, options = {}) {
  const dictionary = JSON.parse(readFileSync(path.join(root, CLASSIFICATION_DICTIONARY_REL), "utf8"));
  const problems = classificationShapeDiagnostics(dictionary, options);
  if (problems.length) {
    throw new Error(`invalid classification dictionary: ${problems.map(({ code, vocabulary, id }) => `${vocabulary}/${id}: ${code}`).join("; ")}`);
  }
  dictionaryRoots.set(dictionary, realpathSync(root));
  return dictionary;
}

// Private lookup only: callers still authenticate Git/source inputs separately.
export function lookupPrivateContentProvenance(dictionary, contentPath, contentSha256) {
  const rows = (dictionary.active_content_provenance ?? []).filter(row => row.content_path === contentPath);
  if (!rows.length) return null;
  if (rows.length !== 1 || rows[0].content_sha256 !== contentSha256)
    throw new Error("private content provenance differs from current bytes or is ambiguous");
  return rows[0];
}

// Canonical six-form input passes through; legacy ten-kind input is mapped via
// legacy_kind_map; anything else is unknown (null) and must be diagnosed by the caller.
export function normalizeEditorialForm(dictionary, kind, subkind) {
  if (dictionary?.content_kinds?.[kind]?.allowed_subkinds?.includes(subkind)) {
    return { kind, subkind, legacy: false };
  }
  const mapped = dictionary?.legacy_kind_map?.[`${kind}|${subkind}`];
  return mapped ? { kind: mapped.kind, subkind: mapped.subkind, legacy: true } : null;
}

export function isSourceRequired(dictionary, subkind) {
  return (dictionary?.source_recommended_subkinds ?? []).includes(subkind);
}

export function knowledgeAreaIds(dictionary) {
  return (dictionary?.knowledge_areas ?? []).map((area) => area.id);
}

// Only canonical ids resolve; notations and aliases are converted by migration adapters.
export function resolveAreaId(dictionary, id) {
  if (id === "unassigned") return "unassigned";
  return knowledgeAreaIds(dictionary).includes(id) ? "registered" : "unknown";
}

export function viewIds(dictionary) {
  return (dictionary?.views ?? []).map((view) => view.id);
}

// Views that include any of the given areas, in dictionary order.
export function viewsForAreas(dictionary, areaIds) {
  return (dictionary?.views ?? [])
    .filter((view) => (view.members ?? []).some((member) => areaIds.includes(member)))
    .map((view) => view.id);
}

function checkedAssignment(dictionary, row) {
  if (!row) return null;
  const root = dictionaryRoots.get(dictionary);
  if (!root) throw new Error("assignment requires its loaded dictionary root context");
  const source = path.resolve(root, row.source_path);
  if (!source.startsWith(path.join(root, "20_ZK", "23_Permanent") + path.sep)) {
    throw new Error(`assignment path is outside Permanent: ${row.source_path}`);
  }
  const checkedPath = () => {
    let current = root;
    const parts = path.relative(root, source).split(path.sep);
    let stat = lstatSync(current);
    if (stat.isSymbolicLink() || !stat.isDirectory()) throw new Error("assignment root is not a regular directory");
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part);
      stat = lstatSync(current);
      if (stat.isSymbolicLink()) throw new Error(`assignment path contains a link: ${row.source_path}`);
      if (index < parts.length - 1 ? !stat.isDirectory() : !stat.isFile()) {
        throw new Error(`assignment path is not regular: ${row.source_path}`);
      }
    }
    if (realpathSync(source) !== source) throw new Error(`assignment physical path changed: ${row.source_path}`);
    return stat;
  };
  const before = checkedPath();
  const fd = openSync(source, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  let hash;
  try {
    const opened = fstatSync(fd);
    const current = checkedPath();
    if (!opened.isFile() || [before, current].some((stat) => stat.dev !== opened.dev || stat.ino !== opened.ino)) {
      throw new Error(`assignment physical file changed: ${row.source_path}`);
    }
    // Hash the checked descriptor, not a second path lookup that could follow a link.
    hash = createHash("sha256").update(readFileSync(fd)).digest("hex");
  } finally {
    closeSync(fd);
  }
  if (hash !== row.observed_sha256) {
    throw new Error(`assignment hash changed: ${row.source_path}`);
  }
  return row;
}

// Public projection of one Permanent note's knowledge classification, or null when the
// note has no assignment. The site reads this instead of the legacy Pillar segment.
export function areaProjection(dictionary, sourcePath) {
  const assignment = checkedAssignment(dictionary, (dictionary?.document_assignments ?? []).find(
    (row) => row.source_path === sourcePath,
  ));
  if (!assignment) return null;
  const related = assignment.related_areas ?? [];
  return {
    primary_area: assignment.primary_area,
    related_areas: related,
    views: viewsForAreas(dictionary, [assignment.primary_area, ...related]),
  };
}

// Search/index projection: canonical form fields, or nothing for unknown pairs.
export function canonicalFormFields(dictionary, kind, subkind) {
  const form =
    typeof kind === "string" && typeof subkind === "string"
      ? normalizeEditorialForm(dictionary, kind, subkind)
      : null;
  return { contentKind: form?.kind, contentSubkind: form?.subkind };
}

// The subject, exam, source-type, topic and purpose vocabularies. Each list keeps the dictionary's order.
const ids = (entries) => (entries ?? []).map((entry) => entry.id);
export const SUBJECT_STATUSES = Object.freeze(["active", "retired"]);

export function subjectStatus(entry, previousEntry) {
  const status = entry?.status === undefined ? "active" : entry.status;
  if (!SUBJECT_STATUSES.includes(status)) throw new Error(`invalid subject status: ${String(status)}`);
  if (previousEntry?.status === "retired" && status !== "retired") {
    throw new Error("retired subject status cannot become active or absent");
  }
  return status;
}

export const isActiveSubject = (entry) => subjectStatus(entry) === "active";
const activeSubjects = (entries) => (entries ?? []).filter(isActiveSubject);

export function subjectAreaIds(dictionary, domain) {
  return ids(activeSubjects(dictionary?.subject_areas?.[domain]));
}

export function subjectAreaDomain(dictionary, id) {
  const domains = Object.entries(dictionary?.subject_areas ?? {});
  return domains.find(([, entries]) => ids(activeSubjects(entries)).includes(id))?.[0] ?? null;
}

export function examFamilyIds(dictionary) {
  return ids(dictionary?.exam_families);
}

export function literatureSourceTypeIds(dictionary) {
  return ids(dictionary?.literature_source_types);
}

export function subjectTopicIds(dictionary, subjectArea) {
  return ids(dictionary?.subject_topics?.[subjectArea]);
}

export function researchPurposeIds(dictionary) {
  return ids(dictionary?.research_purposes);
}

// A note's purposes: its research_purpose list, then exam-X for each exam_family X.
export function purposesFor({ research_purpose: purposes, exam_family: families } = {}) {
  const list = (value) => (value == null ? [] : [value].flat());
  return [...new Set([...list(purposes), ...list(families).map((family) => `exam-${family}`)])];
}

// The closed set of note domains.
export function domainIds(dictionary) {
  return ids(dictionary?.domains);
}

// The public category a queued draft proposes for a subject area.
export function defaultCategory(dictionary, subjectArea) {
  const areas = activeSubjects(Object.values(dictionary?.subject_areas ?? {}).flat());
  return areas.find((area) => area.id === subjectArea)?.default_category ?? null;
}

// The tech-cs Permanent note tracks and the public slug aliases.
export function techCsTrackIds(dictionary) {
  return ids(dictionary?.tech_cs_tracks);
}

export function slugAliases(dictionary) {
  return (dictionary?.slug_aliases ?? []).map(({ value, slug }) => [value, slug]);
}

export function categoryLabel(dictionary, vocabulary, id) {
  if (vocabulary === "topic_area") return areaForCategory(dictionary, id)?.labels ?? null;
  return dictionary?.category_definitions?.[vocabulary]?.[id]?.labels ?? null;
}

// A category slug's display labels: its knowledge area's for a topic category,
// its stored definition's for a Blog/TIL category, otherwise null.
export function categoryLabelFor(dictionary, slug) {
  return (
    categoryLabel(dictionary, "topic_area", slug) ??
    categoryLabel(dictionary, "blog_til", slug)
  );
}

// The key a series title, slug, localized title or alias is matched by.
export const seriesLookupKey = (value) =>
  String(value).normalize("NFKC").trim().toLowerCase().replace(/[\s_-]+/gu, " ");

function seriesNames(record) {
  return [record.title, record.slug, ...Object.values(record.localized_titles ?? {}), ...(record.aliases ?? [])];
}

function seriesIdentityDiagnostics(records) {
  const out = [];
  const ids = new Set();
  const slugs = new Set();
  const keys = new Map();
  for (const [index, record] of records.entries()) {
    const report = (code) => out.push({ code, vocabulary: "series", id: record.id });
    if (ids.has(record.id)) report("duplicate-id");
    ids.add(record.id);
    if (slugs.has(record.slug)) report("duplicate-slug");
    slugs.add(record.slug);
    for (const key of new Set(seriesNames(record).map(seriesLookupKey))) {
      if (keys.has(key) && keys.get(key) !== index) report("duplicate-lookup-key");
      keys.set(key, index);
    }
  }
  return out;
}

/** One identity lookup for authored titles, localized labels, aliases and stable slugs. */
export function buildSeriesLookup(records = []) {
  const problems = seriesIdentityDiagnostics(records);
  if (problems.length) {
    throw new TypeError(`Invalid series catalog: ${problems.map(({ code, id }) => `${id}: ${code}`).join("; ")}`);
  }
  const byKey = new Map();
  for (const record of records) {
    for (const name of seriesNames(record)) byKey.set(seriesLookupKey(name), record);
  }
  return Object.freeze({ resolve: (title) => byKey.get(seriesLookupKey(title)) ?? null });
}

// Topic categories are the knowledge areas' stored slugs; the area id stays internal.
export function topicAreaCategories(dictionary) {
  return (dictionary?.knowledge_areas ?? []).map((area) => area.slug).filter(Boolean);
}

// A topic's category: its source note's assigned area, then the registered area of an
// /posts/areas/<area-slug>/ route. Any other route segment is not a topic category.
export function topicCategoryFor(dictionary, { segment, areaSegment, zkSource } = {}) {
  if (segment !== "areas") return null;
  const routeArea = (dictionary?.knowledge_areas ?? []).find((area) => area.slug === areaSegment);
  if (!routeArea) return null;
  const note = String(zkSource ?? "").replace(/^\[\[|\]\]$/gu, "").replace(/\|.*$/u, "");
  const assigned = note
    ? checkedAssignment(dictionary, (dictionary?.document_assignments ?? []).find(
        (row) => row.source_path === note || row.source_path === `${note}.md`,
      ))?.primary_area
    : undefined;
  const id = assigned ?? routeArea.id;
  return (dictionary?.knowledge_areas ?? []).find((area) => area.id === id)?.slug ?? null;
}

export function areaForCategory(dictionary, slug) {
  return (dictionary?.knowledge_areas ?? []).find((area) => area.slug === slug) ?? null;
}

const TAXONOMY_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const collisionKey = (value) => String(value).normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/gu, "");

// Why a category or tag value may not be issued, or null. A value controlled as a
// category is an existing value, not new.
export function newTaxonomySlugProblem(dictionary, value, { namespace = "tags" } = {}) {
  if (!isTaxonomyNamespace(namespace)) return "slug-namespace";
  const existing = new Set([
    ...topicAreaCategories(dictionary),
    ...(dictionary?.category_vocabularies?.blog_til ?? []),
  ]);
  if (existing.has(value)) return null;
  if (typeof value !== "string" || !TAXONOMY_SLUG.test(value)) return "slug-grammar";
  if (value.length > 80) return "slug-length";
  const key = collisionKey(value);
  for (const other of existing) if (collisionKey(other) === key) return "slug-collision";
  return null;
}

// Identity checks over every vocabulary. Each entry is { code, vocabulary, id }.
export function dictionaryIdentityDiagnostics(dictionary, options = {}) {
  const out = classificationShapeDiagnostics(dictionary, options);
  out.push(...seriesIdentityDiagnostics(dictionary?.series ?? []));
  const base = dictionary?.provenance_base ?? {};
  const vocabularies = [];
  const add = (name, entries, baseIds, provenance = true) =>
    vocabularies.push({ name, entries, baseIds, provenance });
  for (const name of ["knowledge_areas", "domains", "exam_families", "research_purposes"]) {
    add(name, dictionary?.[name] ?? [], base[name] ?? []);
  }
  for (const [domain, entries] of Object.entries(dictionary?.subject_areas ?? {})) {
    if (!Array.isArray(entries)) {
      continue;
    }
    add(`subject_areas.${domain}`, entries, base.subject_areas?.[domain] ?? []);
  }
  add("tech_cs_tracks", dictionary?.tech_cs_tracks ?? [], base.tech_cs_tracks ?? []);
  add("literature_source_types", dictionary?.literature_source_types ?? [], [], false);
  add("views", dictionary?.views ?? [], []);
  for (const [name, definitions] of Object.entries(dictionary?.category_definitions ?? {})) {
    const entries = Object.entries(definitions).map(([id, value]) => ({ id, ...value }));
    add(`category_definitions.${name}`, entries, base.category_definitions?.[name] ?? []);
  }

  for (const { name, entries, baseIds, provenance } of vocabularies) {
    const seenIds = new Set();
    const seenLabels = new Map();
    for (const entry of entries) {
      if (!isRecord(entry)) continue;
      const report = (code) => out.push({ code, vocabulary: name, id: entry.id });
      if (seenIds.has(entry.id)) report("duplicate-id");
      seenIds.add(entry.id);

      let empty = false;
      let duplicate = false;
      const claim = (lang, value) => {
        const key = `${lang}:${String(value).toLowerCase()}`;
        if (seenLabels.has(key) && seenLabels.get(key) !== entry) duplicate = true;
        seenLabels.set(key, entry);
      };
      for (const lang of ["en", "ko"]) {
        const value = entry.labels?.[lang];
        if (value === undefined) continue;
        if (typeof value !== "string" || value.trim() === "") empty = true;
        else claim(lang, value);
      }
      for (const alias of Array.isArray(entry.aliases) ? entry.aliases : []) claim("alias", alias);
      if (empty) report("empty-label");
      if (duplicate) report("duplicate-label");

      if (provenance && !baseIds.includes(entry.id)) {
        const needsSource = !entry.source;
        const needsDate = !entry.added_on;
        if (needsSource || needsDate) report("missing-provenance");
      }
      if (name === "knowledge_areas" && !entry.source && baseIds.includes(entry.id)) {
        report("missing-provenance");
      }
      if (name === "views") {
        // A view is a labelled grouping of registered areas; it never names a primary area.
        if ("primary" in entry) report("view-primary-forbidden");
        if (!entry.labels?.en || !entry.labels?.ko) report("missing-label");
        const areas = knowledgeAreaIds(dictionary);
        if ((entry.members ?? []).some((member) => !areas.includes(member)))
          report("view-member-unknown");
      }
    }
  }
  return out;
}

const isRecord = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const nonempty = (value) => typeof value === "string" && value.trim().length > 0;
const has = (object, key) => Object.hasOwn(object, key);
const closedShape = (value, required, optional = []) =>
  isRecord(value) && required.every((key) => has(value, key)) &&
  Object.keys(value).every((key) => required.includes(key) || optional.includes(key));
const SUBJECT_REQUIRED = ["id", "number", "labels", "default_category"];
const SUBJECT_OPTIONAL = ["status", "aliases", "source", "added_on"];
const SOURCE_KEYS = ["source_path", "source_id", "source_revision", "source_sha256"];
const BINDING_KEYS = ["content_path", "content_sha256", ...SOURCE_KEYS];
const sha256 = (value) => typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
const canonicalPath = (value, root) =>
  typeof value === "string" && value.startsWith(`${root}/`) && value.endsWith(".md") &&
  ![...value].some((character) => character.codePointAt(0) < 32 || character.codePointAt(0) === 127 || '\\:|#?%[]<>"*'.includes(character)) &&
  value.split("/").every((part) => part !== "" && part !== "." && part !== ".." && part.trim() === part && !/[. ]$/u.test(part));
const sameSource = (a, b) => SOURCE_KEYS.every((key) => a?.[key] === b?.[key]);
const validSource = (row) =>
  canonicalPath(row.source_path, "20_ZK/23_Permanent") && nonempty(row.source_id) &&
  typeof row.source_revision === "string" && /^[a-f0-9]{40}$/u.test(row.source_revision) && sha256(row.source_sha256);

// Snapshot shape is usable after public stripping. Historical continuity requires
// the independently supplied previous accepted dictionary, never a manufactured base.
function classificationShapeDiagnostics(dictionary, options = {}) {
  const out = [];
  const report = (code, vocabulary, id = "") => out.push({ code, vocabulary, id });
  if (!isRecord(dictionary)) {
    report("invalid-shape", "dictionary");
    return out;
  }
  const categories = new Set([
    ...(dictionary.category_vocabularies?.blog_til ?? []),
    ...topicAreaCategories(dictionary),
  ]);
  if (dictionary.subject_areas !== undefined && !isRecord(dictionary.subject_areas)) {
    report("invalid-shape", "subject_areas");
  }
  for (const [domain, rows] of Object.entries(dictionary.subject_areas ?? {})) {
    const vocabulary = `subject_areas.${domain}`;
    if (!Array.isArray(rows)) { report("invalid-shape", "subject_areas", domain); continue; }
    const numbers = new Set();
    const ids = new Set();
    for (const row of rows) {
      if (!closedShape(row, SUBJECT_REQUIRED, SUBJECT_OPTIONAL)) report("invalid-subject-shape", vocabulary, row?.id);
      if (!isRecord(row)) continue;
      if (typeof row.id !== "string" || !TAXONOMY_SLUG.test(row.id)) report("invalid-subject-id", vocabulary, row.id);
      // Generic vocabulary diagnostics own duplicate IDs; the loader also rejects them.
      if (ids.has(row.id)) report("duplicate-subject-id", vocabulary, row.id);
      ids.add(row.id);
      if (!Number.isInteger(row.number) || row.number < 0 || row.number > 99) report("invalid-subject-number", vocabulary, row.id);
      else if (numbers.has(row.number)) report("duplicate-number", vocabulary, row.id);
      numbers.add(row.number);
      if (!closedShape(row.labels, ["en", "ko"]) || !nonempty(row.labels?.en) || !nonempty(row.labels?.ko)) report("invalid-subject-labels", vocabulary, row.id);
      if (!nonempty(row.default_category) || !categories.has(row.default_category)) report("invalid-subject-category", vocabulary, row.id);
      if (has(row, "aliases") && (!Array.isArray(row.aliases) || row.aliases.some((alias) => !nonempty(alias)) || new Set(row.aliases).size !== row.aliases.length)) report("invalid-subject-aliases", vocabulary, row.id);
      if (has(row, "source") && !nonempty(row.source)) report("invalid-subject-source", vocabulary, row.id);
      if (has(row, "added_on") && (typeof row.added_on !== "string" || !/^\d{4}-\d{2}-\d{2}$/u.test(row.added_on) || Number.isNaN(Date.parse(row.added_on)) || new Date(row.added_on).toISOString().slice(0, 10) !== row.added_on)) report("invalid-subject-date", vocabulary, row.id);
      try { subjectStatus(row); } catch { report("invalid-subject-status", vocabulary, row.id); }
    }
  }
  const compatibility = dictionary.legacy_public_provenance;
  for (const vocabulary of ["active_content_provenance", "content_provenance_intents"]) {
    if (!has(dictionary, vocabulary)) continue;
    const intent = vocabulary === "content_provenance_intents";
    if (!Array.isArray(dictionary[vocabulary])) {
      report("invalid-active-provenance-shape", vocabulary);
    } else {
      const paths = new Set();
      const proofs = new Set();
      const retired = Array.isArray(compatibility?.retired_sources) ? compatibility.retired_sources : [];
      for (const row of dictionary[vocabulary]) {
        if (
          !closedShape(row, ["content_path", "primary_source_id", "sources", ...(!intent ? ["content_sha256"] : [])], intent ? [] : ["predecessor", "successor"]) ||
          !canonicalPath(row.content_path, "content") || (!intent && !sha256(row.content_sha256)) ||
          !nonempty(row.primary_source_id) || !Array.isArray(row.sources) || !row.sources.length ||
          row.sources.some((source) => !closedShape(source, SOURCE_KEYS) || !validSource(source) ||
            source.source_id !== source.source_id.trim() || [...source.source_id].some((character) => {
              const code = character.codePointAt(0);
              return code < 32 || (code >= 127 && code <= 159);
            })) ||
          !row.sources.some((source) => source.source_id === row.primary_source_id) ||
          new Set(row.sources.map((source) => source.source_path)).size !== row.sources.length ||
          new Set(row.sources.map((source) => source.source_id)).size !== row.sources.length ||
          (has(row, "successor") && !has(row, "predecessor")) ||
          ["predecessor", "successor"].some(proof => has(row, proof) && (
            // `path` names where the proof's blob lived when the content has since been renamed.
            !closedShape(row[proof], ["revision", "blob", "sha256"], ["path"]) ||
            (has(row[proof], "path") && (!canonicalPath(row[proof].path, "content") || row[proof].path === row.content_path)) ||
            !["revision", "blob"].every((key) => typeof row[proof][key] === "string" && /^[a-f0-9]{40}$/u.test(row[proof][key])) ||
            !sha256(row[proof].sha256)
          ))
        ) {
          report("invalid-active-provenance", vocabulary, row?.content_path);
          continue;
        }
        if (paths.has(row.content_path)) report("duplicate-active-provenance", vocabulary, row.content_path);
        if (intent && Array.isArray(dictionary.active_content_provenance) && dictionary.active_content_provenance.some(active => active?.content_path === row.content_path)) report("conflicting-content-provenance-intent", vocabulary, row.content_path);
        paths.add(row.content_path);
        // A renamed row is matched to its accepted row by predecessor, so one proof binds one row.
        if (has(row, "predecessor")) {
          const proof = `${row.predecessor.revision}:${row.predecessor.blob}`;
          if (proofs.has(proof)) report("duplicate-active-provenance-predecessor", vocabulary, row.content_path);
          proofs.add(proof);
        }
        if (row.sources.some((source) => retired.some((old) => old?.source_path === source.source_path || old?.source_id === source.source_id))) {
          report("retired-active-provenance-source", vocabulary, row.content_path);
        }
      }
    }
  }
  if (has(dictionary, "legacy_public_provenance")) {
    const vocabulary = "legacy_public_provenance";
    if (!closedShape(compatibility, ["retired_sources", "bindings"]) || !Array.isArray(compatibility.retired_sources) || !Array.isArray(compatibility.bindings)) {
      report("invalid-compatibility-shape", vocabulary);
    } else {
      const sources = new Map();
      const sourceIds = new Set();
      for (const row of compatibility.retired_sources) {
        if (!closedShape(row, SOURCE_KEYS) || !validSource(row)) { report("invalid-retired-source", vocabulary, row?.source_id); continue; }
        if (sources.has(row.source_path) || sourceIds.has(row.source_id)) report("duplicate-retired-source", vocabulary, row.source_id);
        else sources.set(row.source_path, row);
        sourceIds.add(row.source_id);
      }
      const paths = new Set();
      for (const row of compatibility.bindings) {
        if (!closedShape(row, BINDING_KEYS) || !validSource(row) || !canonicalPath(row.content_path, "content") || !sha256(row.content_sha256)) { report("invalid-public-binding", vocabulary, row?.content_path); continue; }
        if (paths.has(row.content_path)) report("duplicate-public-binding", vocabulary, row.content_path);
        paths.add(row.content_path);
        if (!sameSource(row, sources.get(row.source_path))) report("unmatched-retired-source", vocabulary, row.content_path);
      }
    }
  }
  if (has(options, "previousDictionary")) {
    const previous = options.previousDictionary;
    if (!isRecord(previous)) report("previous-dictionary-required", "dictionary");
    else if (classificationShapeDiagnostics(previous).length) report("invalid-previous-dictionary", "dictionary");
    else {
      for (const [domain, rows] of Object.entries(previous.subject_areas ?? {})) {
        for (const retired of rows.filter((row) => subjectStatus(row) === "retired")) {
          const candidates = dictionary.subject_areas?.[domain];
          const current = Array.isArray(candidates) ? candidates.find((row) => row?.id === retired.id) : null;
          if (!current || current.number !== retired.number || current.status !== "retired") report("retired-subject-reservation-changed", `subject_areas.${domain}`, retired.id);
        }
      }
      for (const retired of previous.legacy_public_provenance?.retired_sources ?? []) {
        const current = compatibility?.retired_sources;
        if (!Array.isArray(current) || !current.some((row) => sameSource(row, retired))) report("retired-source-reservation-changed", "legacy_public_provenance", retired.source_id);
      }
    }
  }
  return out;
}
