import { validateReviewMetadata } from "./content-review-metadata.mjs";
import { WEB_ROOT } from "../workspace/repository-layout.mjs";
import { selectContent } from "./content-selection.mjs";
import {
  areaProjection,
  isSourceRequired,
  newTaxonomySlugProblem,
  normalizeEditorialForm,
  topicAreaCategories,
  topicCategoryFor,
} from "./classification-dictionary.mjs";
import path from "node:path";
import { createRequire } from "node:module";

const requireFromWeb = createRequire(path.join(WEB_ROOT, "package.json"));
const yaml = requireFromWeb("js-yaml");

const DEFAULT_SOURCE_REQUIRED_KINDS = new Set([
  "technical",
  "research",
  "instructional",
  "project",
  "review",
]);

/*
 * Source-resolution evidence is caller-owned and explicit:
 *
 * classification: {
 *   permanent_sources: ["Zettelkasten/existing-permanent-source.md"],
 * }
 *
 * Each entry must be the exact zk_sources element string for a permanent source
 * whose existence the caller has already resolved. This module performs no Vault,
 * audit-ledger, workspace, or compatibility-file reads. Consequently, every
 * supplied zk_sources element fails closed unless it is present in
 * permanent_sources. zk_sources[0] is the representative source.
 */

class ContentMaterializationError extends Error {
  constructor(findings) {
    super(findings.map((finding) => finding.message).join("; "));
    this.name = "ContentMaterializationError";
    this.findings = findings;
  }
}

function profilesFrom(registry) {
  if (Array.isArray(registry)) return registry;
  if (Array.isArray(registry?.profiles)) return registry.profiles;
  throw new TypeError("registry must provide a profiles array");
}

function profileType(profile) {
  return profile?.frontmatter?.properties?.type?.const ?? null;
}

function profileMatches(profile, targetPath, type) {
  const pathRegexes = profile?.match?.path_regexes ?? [];
  const typeValues = profile?.match?.frontmatter_types ?? [];
  const pathMatch =
    pathRegexes.length === 0 ||
    pathRegexes.some((pattern) => new RegExp(pattern, "u").test(targetPath));
  if (!pathMatch) return false;

  const constType = profileType(profile);
  if (type && constType && type !== constType) return false;
  if (type && typeValues.length > 0 && !typeValues.includes(type)) return false;
  return true;
}

function resolveContentProfile({ registry, targetPath, type }) {
  if (typeof targetPath !== "string" || targetPath.length === 0) {
    throw new TypeError("targetPath must be a non-empty repository path");
  }
  const matches = profilesFrom(registry).filter((profile) =>
    profileMatches(profile, targetPath.replaceAll("\\", "/"), type),
  );
  if (matches.length !== 1) {
    throw new Error(
      `expected exactly one content profile for ${targetPath}; resolved ${matches.length}`,
    );
  }
  return matches[0];
}

function frontmatterContract(profile) {
  const contract = profile?.frontmatter;
  if (!contract || !Array.isArray(contract.order)) {
    throw new TypeError("profile.frontmatter.order is required");
  }
  return {
    required: contract.required ?? [],
    optional: contract.optional ?? [],
    forbidden: contract.forbidden ?? [],
    order: contract.order,
    properties: contract.properties ?? {},
  };
}

function categoryVocabulary(profile, classification) {
  if (Array.isArray(classification?.categories)) {
    return new Set(classification.categories);
  }
  if (Array.isArray(classification?.subject_categories)) {
    return new Set(classification.subject_categories);
  }
  // The profile's type constant decides the vocabulary; the id text is only a
  // fallback for fixture profiles that declare no type constant.
  const typeConst = profile?.frontmatter?.properties?.type?.const;
  const isTopic =
    typeConst !== undefined
      ? typeConst === "content/topic"
      : String(profile?.id ?? "").includes("topic");
  // Topic categories are knowledge-area slugs; Blog/TIL categories are the blog_til vocabulary.
  if (isTopic) return new Set(topicAreaCategories(classification));
  const scoped =
    classification?.blog_til_categories ?? classification?.category_vocabularies?.blog_til;
  if (Array.isArray(scoped)) return new Set(scoped);
  const candidate = classification?.categories?.blog_til;
  return new Set(Array.isArray(candidate) ? candidate : []);
}

function allowedSubkinds(classification, kind) {
  const direct = classification?.kinds?.[kind];
  if (Array.isArray(direct)) return direct;
  if (Array.isArray(direct?.subkinds)) return direct.subkinds;
  if (Array.isArray(direct?.allowed_subkinds)) {
    return direct.allowed_subkinds;
  }
  const normalized = classification?.content_kinds?.[kind];
  if (Array.isArray(normalized)) return normalized;
  return normalized?.subkinds ?? normalized?.allowed_subkinds ?? [];
}

// Dictionary v3 classifications normalize legacy ten-kind input through
// legacy_kind_map; older fixture classifications keep the direct subkind lookup.
function resolveEditorialForm(classification, kind, subkind) {
  if (classification?.legacy_kind_map) {
    return normalizeEditorialForm(classification, kind, subkind);
  }
  return allowedSubkinds(classification, kind).includes(subkind)
    ? { kind, subkind, legacy: false }
    : null;
}

function requiresSource(profile, classification, data, form) {
  if (Array.isArray(classification?.source_recommended_subkinds)) {
    return form !== null && isSourceRequired(classification, form.subkind);
  }
  return sourceRequiredKinds(profile, classification).has(data.content_kind);
}

function sourceRequiredKinds(profile, classification) {
  const configured =
    profile?.conditional?.source_required_kinds ??
    profile?.conditions?.source_required_kinds ??
    classification?.source_required_kinds;
  return new Set(configured ?? DEFAULT_SOURCE_REQUIRED_KINDS);
}

function permanentSources(classification) {
  const configured = classification?.permanent_sources;
  return new Set(Array.isArray(configured) ? configured : []);
}

function canonicalPermanentPath(value) {
  if (typeof value !== "string" || !value.startsWith("20_ZK/23_Permanent/") || !value.endsWith(".md")) return false;
  return value.split("/").every((segment) =>
    segment && segment !== "." && segment !== ".." && segment.trim() === segment &&
    !/[. ]$/u.test(segment) &&
    ![...segment].some((character) =>
      (character.codePointAt(0) < 32 || character.codePointAt(0) === 127 ||
        (character.codePointAt(0) >= 128 && character.codePointAt(0) <= 159) ||
        '\\:|#?%[]<>"*'.includes(character))) &&
    !/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/iu.test(segment));
}

function pushFinding(findings, code, message, key = null) {
  findings.push({ code, key, message });
}

function validateProperty(findings, key, value, property) {
  if (property.const !== undefined && value !== property.const) {
    pushFinding(
      findings,
      "invalid-const",
      `${key} must equal ${JSON.stringify(property.const)}`,
      key,
    );
  }
  if (Array.isArray(property.enum) && !property.enum.includes(value)) {
    pushFinding(findings, "invalid-enum", `${key} must be one of ${property.enum.join(", ")}`, key);
  }
  if (property.type === "array" && !Array.isArray(value)) {
    pushFinding(findings, "invalid-type", `${key} must be an array`, key);
  } else if (property.type === "array") {
    if (Number.isInteger(property.minItems) && value.length < property.minItems) {
      pushFinding(
        findings,
        "array-too-short",
        `${key} must contain at least ${property.minItems} item(s)`,
        key,
      );
    }
    if (
      property.uniqueItems === true &&
      new Set(value.map((item) => JSON.stringify(item))).size !== value.length
    ) {
      pushFinding(findings, "duplicate-array-items", `${key} must contain unique items`, key);
    }
    if (property.items?.type) {
      for (const item of value) {
        if (typeof item !== property.items.type) {
          pushFinding(
            findings,
            "invalid-array-item-type",
            `${key} items must be ${property.items.type} values`,
            key,
          );
        }
      }
    }
  } else if (
    property.type === "object" &&
    (value === null || typeof value !== "object" || Array.isArray(value))
  ) {
    pushFinding(findings, "invalid-type", `${key} must be an object`, key);
  } else if (
    property.type &&
    !["array", "object"].includes(property.type) &&
    typeof value !== property.type
  ) {
    pushFinding(findings, "invalid-type", `${key} must be a ${property.type}`, key);
  }
}

function slugifyRouteSegment(value) {
  const slug = value
    .toLowerCase()
    .replace(/^\d{1,2}[\s.-]+/u, "")
    .replaceAll("&", "and")
    .replace(/[ _]+/gu, "-")
    .replace(/[^a-z0-9-]/gu, "")
    .replace(/-{2,}/gu, "-")
    .replace(/^-+|-+$/gu, "");
  return slug || null;
}

function normalizeContentRoutePath(value) {
  if (
    typeof value !== "string" ||
    value.length === 0 ||
    value !== value.trim() ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[?#\\]/u.test(value)
  ) {
    return null;
  }
  const rawSegments = value.replace(/^\/+|\/+$/gu, "").split("/");
  if (rawSegments.length === 0 || rawSegments.some((segment) => !segment)) {
    return null;
  }
  const segments = rawSegments.map(slugifyRouteSegment);
  if (segments.some((segment) => segment === null)) return null;
  return `/${segments.join("/")}/`.toLowerCase();
}

function validateAliases(findings, data) {
  if (data.aliases === undefined || !Array.isArray(data.aliases)) return;
  if (data.aliases.length === 0) {
    pushFinding(
      findings,
      "empty-route-aliases",
      "aliases must contain at least one historical route",
      "aliases",
    );
    return;
  }

  const canonicalRoute = normalizeContentRoutePath(data.url);
  const seen = new Set();
  for (const alias of data.aliases) {
    const normalized = normalizeContentRoutePath(alias);
    if (!normalized || !normalized.startsWith("/posts/")) {
      pushFinding(
        findings,
        "invalid-route-alias",
        `route alias must be a root-relative /posts/ path without a query or hash: ${JSON.stringify(alias)}`,
        "aliases",
      );
      continue;
    }
    if (normalized === canonicalRoute) {
      pushFinding(
        findings,
        "self-route-alias",
        `route alias must differ from canonical url: ${alias}`,
        "aliases",
      );
    }
    if (seen.has(normalized)) {
      pushFinding(
        findings,
        "duplicate-route-alias",
        `route aliases must be unique after route normalization: ${alias}`,
        "aliases",
      );
    }
    seen.add(normalized);
  }
}

function validateGeo(findings, data) {
  // LOC-02=A: a valid geo alone shows a map, so it does not need a location.
  if (data.geo === undefined) return;
  if (data.geo === null || typeof data.geo !== "object" || Array.isArray(data.geo)) {
    pushFinding(findings, "invalid-geo", "geo must be an object", "geo");
    return;
  }
  const keys = Object.keys(data.geo);
  const extras = keys.filter((key) => !["latitude", "longitude", "zoom"].includes(key));
  if (extras.length > 0) {
    pushFinding(
      findings,
      "invalid-geo-keys",
      `geo contains unsupported keys: ${extras.join(", ")}`,
      "geo",
    );
  }
  const { latitude, longitude, zoom } = data.geo;
  if (
    typeof latitude !== "number" ||
    !Number.isFinite(latitude) ||
    latitude < -90 ||
    latitude > 90
  ) {
    pushFinding(
      findings,
      "invalid-latitude",
      "geo.latitude must be a finite number between -90 and 90",
      "geo",
    );
  }
  if (
    typeof longitude !== "number" ||
    !Number.isFinite(longitude) ||
    longitude < -180 ||
    longitude > 180
  ) {
    pushFinding(
      findings,
      "invalid-longitude",
      "geo.longitude must be a finite number between -180 and 180",
      "geo",
    );
  }
  if (zoom !== undefined && (!Number.isInteger(zoom) || zoom < 0 || zoom > 22)) {
    pushFinding(findings, "invalid-zoom", "geo.zoom must be an integer between 0 and 22", "geo");
  }
}

function collectMaterializationFindings({ profile, data, classification, sourcePath, verifiedHistorical, sourceSha256 }) {
  const contract = frontmatterContract(profile);
  const findings = [];
  // zk_source here is the historical public key, read only from immutable Git-history bytes.
  const retired = classification?.legacy_public_provenance?.retired_sources?.find(
    (row) => row.source_path === data.zk_source,
  );
  const binding = verifiedHistorical?.get(sourcePath);
  const canonical = classification?.legacy_public_provenance?.bindings?.find(
    (row) => row.content_path === sourcePath,
  );
  const historical = retired && canonical && binding &&
    typeof sourceSha256 === "string" && /^[a-f0-9]{64}$/u.test(sourceSha256) &&
    sourceSha256 === binding.contentSha256 && sourceSha256 === canonical.content_sha256 &&
    ["Path", "Id", "Revision", "Sha256"].every((field) =>
      binding["source" + field] === retired["source_" + field.toLowerCase()] &&
      canonical["source_" + field.toLowerCase()] === retired["source_" + field.toLowerCase()]);
  // Verified historical bytes keep their historical key outside the current profile.
  const dataKeys = Object.keys(data).filter((key) => !(historical && key === "zk_source"));
  const allowed = new Set([...contract.required, ...contract.optional]);

  for (const key of contract.required) {
    if (!Object.hasOwn(data, key) || data[key] === undefined) {
      pushFinding(findings, "missing-required-key", `missing required key: ${key}`, key);
    }
  }
  for (const key of dataKeys) {
    if (!allowed.has(key)) {
      pushFinding(findings, "unexpected-key", `key is not allowed by profile: ${key}`, key);
    }
    if (contract.forbidden.includes(key)) {
      pushFinding(findings, "forbidden-key", `key is forbidden by profile: ${key}`, key);
    }
  }
  if (Object.hasOwn(data, "category")) {
    pushFinding(
      findings,
      "singular-category",
      "singular category is forbidden; use categories[0] as the representative category",
      "category",
    );
  }

  const expectedOrder = contract.order.filter((key) => dataKeys.includes(key));
  if (
    expectedOrder.length !== dataKeys.length ||
    expectedOrder.some((key, index) => key !== dataKeys[index])
  ) {
    pushFinding(
      findings,
      "invalid-key-order",
      `frontmatter keys must follow profile order: ${expectedOrder.join(", ")}`,
    );
  }

  findings.push(...validateReviewMetadata(data));

  for (const [key, property] of Object.entries(contract.properties)) {
    if (Object.hasOwn(data, key)) {
      // YAML calendar dates are Date values; adapt only this validation input,
      // leaving the authored frontmatter object and every other field unchanged.
      const value = key === "reviewed" && data[key] instanceof Date && Number.isFinite(data[key].getTime())
        ? data[key].toISOString().slice(0, 10)
        : data[key];
      validateProperty(findings, key, value, property);
    }
  }

  if (Object.hasOwn(data, "categories")) {
    if (!Array.isArray(data.categories) || data.categories.length === 0) {
      pushFinding(
        findings,
        "invalid-categories",
        "categories must be a non-empty array",
        "categories",
      );
    } else {
      if (new Set(data.categories).size !== data.categories.length) {
        pushFinding(
          findings,
          "duplicate-categories",
          "categories must contain unique values",
          "categories",
        );
      }
      const vocabulary = categoryVocabulary(profile, classification);
      for (const category of data.categories) {
        if (typeof category !== "string" || !vocabulary.has(category)) {
          pushFinding(
            findings,
            "uncontrolled-category",
            `category is not controlled for this profile: ${category}`,
            "categories",
          );
        }
      }
    }
  }

  if (Array.isArray(data.tags)) {
    for (const tag of data.tags) {
      const problem = newTaxonomySlugProblem(classification, tag, { namespace: "tags" });
      if (problem) {
        pushFinding(findings, "invalid-taxonomy-slug", `tag ${tag}: ${problem}`, "tags");
      }
    }
  }

  const hasKind = Object.hasOwn(data, "content_kind");
  const hasSubkind = Object.hasOwn(data, "content_subkind");
  if (hasKind !== hasSubkind) {
    pushFinding(
      findings,
      "incomplete-kind-subkind",
      "content_kind and content_subkind must appear together",
    );
  }
  const form = hasKind && hasSubkind
    ? resolveEditorialForm(classification, data.content_kind, data.content_subkind)
    : null;
  if (hasKind && hasSubkind) {
    if (form === null) {
      pushFinding(
        findings,
        "invalid-kind-subkind",
        `content_subkind=${data.content_subkind} is not allowed for content_kind=${data.content_kind}`,
        "content_subkind",
      );
    }
  }

  // A Permanent source is recommended for technical explanatory subkinds; its absence
  // warns and never blocks the write. zk_sources[0] is the representative source.
  if (hasKind && requiresSource(profile, classification, data, form) &&
      !(Array.isArray(data.zk_sources) && data.zk_sources.length > 0)) {
    findings.push({
      code: "missing-source",
      key: "zk_sources",
      message: `content_subkind=${data.content_subkind} recommends zk_sources`,
      severity: "warning",
    });
  }
  if (Object.hasOwn(data, "zk_source") && !historical) {
    pushFinding(
      findings,
      "unresolved-source",
      `zk_source is not current input; use zk_sources with the representative first: ${data.zk_source}`,
      "zk_source",
    );
  }
  if (Object.hasOwn(data, "zk_sources")) {
    if (!Array.isArray(data.zk_sources) || data.zk_sources.length === 0 ||
        new Set(data.zk_sources).size !== data.zk_sources.length) {
      pushFinding(findings, "invalid-sources", "zk_sources must be a non-empty unique array", "zk_sources");
    }
    if (Array.isArray(data.zk_sources)) {
      const approved = permanentSources(classification);
      for (const source of data.zk_sources) {
        if (!canonicalPermanentPath(source) || !approved.has(source) ||
            classification?.legacy_public_provenance?.retired_sources?.some((row) => row.source_path === source)) {
          pushFinding(findings, "unresolved-source", `zk_sources contains an ineligible permanent source: ${JSON.stringify(source)}`, "zk_sources");
        }
      }
    }
  }

  if (data.content_subkind === "coding-test-solution" && !data.solved_date) {
    pushFinding(
      findings,
      "missing-solved-date",
      "coding-test-solution requires solved_date",
      "solved_date",
    );
  }
  if (data.solved_date !== undefined && data.content_subkind !== "coding-test-solution") {
    pushFinding(
      findings,
      "unexpected-solved-date",
      "solved_date is allowed only for coding-test-solution",
      "solved_date",
    );
  }

  // Location metadata is independent of the editorial form; LOC-02=A lets
  // valid coordinates stand without a place name.
  validateGeo(findings, data);
  validateAliases(findings, data);

  return findings;
}

function assertMaterializedContent({
  profile,
  data,
  classification,
  sourcePath = profile?.id,
  verifiedHistorical,
  sourceSha256,
}) {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new TypeError("data must be a frontmatter object");
  }
  const findings = collectMaterializationFindings({
    profile,
    data,
    classification,
    sourcePath, verifiedHistorical, sourceSha256,
  });
  const errors = findings.filter((finding) => finding.severity !== "warning");
  if (errors.length > 0) {
    throw new ContentMaterializationError(errors);
  }
  // Content needs a boolean draft regardless of profile omissions. Not a filter.
  selectContent(data, { profile: "development", sourcePath });
  return true;
}

function buildContentFrontmatter({ profile, input, classification, sourcePath }) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("input must be a frontmatter object");
  }
  const contract = frontmatterContract(profile);
  const data = {};
  for (const key of contract.order) {
    if (Object.hasOwn(input, key) && input[key] !== undefined) {
      data[key] = input[key];
    }
  }
  for (const key of Object.keys(input)) {
    if (!contract.order.includes(key)) {
      data[key] = input[key];
    }
  }
  assertMaterializedContent({ profile, data, classification, sourcePath });
  return data;
}

function serializeContentDocument({ data, body, keyOrder }) {
  if (typeof body !== "string") {
    throw new TypeError("body must be a string");
  }
  if (!Array.isArray(keyOrder)) {
    throw new TypeError("keyOrder must be an array");
  }
  const dataKeys = Object.keys(data);
  const orderedKeys = keyOrder.filter((key) => Object.hasOwn(data, key));
  const extras = dataKeys.filter((key) => !keyOrder.includes(key));
  if (extras.length > 0) {
    throw new Error(`data contains keys absent from keyOrder: ${extras.join(", ")}`);
  }
  const ordered = {};
  for (const key of orderedKeys) ordered[key] = data[key];
  const frontmatter = yaml.dump(ordered, {
    noCompatMode: true,
    noRefs: true,
    lineWidth: -1,
    sortKeys: false,
    quotingType: '"',
  });
  return `---\n${frontmatter}---\n${body}`;
}

// Not vault-routing's canonicalSlug: this drops a leading "NN. " and spells "&"
// as "and" for profile tags and categories.
function asciiProfileSlug(value) {
  return String(value)
    .normalize("NFKC")
    .trim()
    .replace(/^\d+\.\s*/, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toTitleCaseFolder(value) {
  const normalized = String(value).normalize("NFKC").trim().replace(/\s+/g, " ");
  if (!normalized) throw new Error("topic title is required");
  return normalized
    .split(" ")
    .map((word) =>
      /^[A-Z0-9&/-]+$/.test(word) ? word : `${word.slice(0, 1).toUpperCase()}${word.slice(1)}`,
    )
    .join(" ");
}

// A new topic is content/entries/<slug>/index.md under its parent topic url; its
// segment and subkind come from that url, its category from its source note's area. The key
// must not already name a folder in any storage root (`keyFolders`).
const STORAGE_ROOTS = ["entries", "collections", "pages"];
// A parent is a collections `_index` list page; an entries `index` article has no children.
const TOPIC_PARENT_DOCUMENT_RE = /^content\/collections\/[^/]+\/_index\.md$/u;
const TOPIC_PARENT_URL_RE = /^\/posts\/(?:[^/]+\/)+$/u;

function listTopicParents(files, frontmatterOf) {
  return files
    .filter((file) => TOPIC_PARENT_DOCUMENT_RE.test(file.path))
    .map((file) => ({ file, frontmatter: frontmatterOf(file) ?? {} }))
    .filter(
      ({ frontmatter }) =>
        frontmatter.type === "content/topic" && TOPIC_PARENT_URL_RE.test(String(frontmatter.url)),
    )
    .map(({ file, frontmatter }) => ({ path: file.path, url: frontmatter.url }))
    .sort((left, right) => left.url.localeCompare(right.url, "en"));
}

// The slug a topic title derives, or "" when the title has no [a-z0-9] characters.
function topicSlugFromTitle(title) {
  return asciiProfileSlug(title ?? "");
}

const TOPIC_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

function resolveStoredTopicPath({ parentUrl: givenParentUrl, title, slug: requestedSlug, classification, zkSource }) {
  // A stored area index is located at /posts/entries/<area>/; new topics under it use
  // the canonical /posts/areas/<area>/ namespace, as areaPostRoute does.
  const locator = /^\/posts\/entries\/([a-z0-9-]+)\/$/u.exec(String(givenParentUrl));
  const parentUrl =
    locator && (classification?.knowledge_areas ?? []).some((area) => area.slug === locator[1])
      ? `/posts/areas/${locator[1]}/`
      : givenParentUrl;
  if (!TOPIC_PARENT_URL_RE.test(String(parentUrl))) {
    throw new Error(`topic parent must be a /posts/areas/<area-slug>/… url: ${parentUrl}`);
  }
  if (typeof title !== "string" || !title.trim()) throw new Error("topic title is required");
  if (requestedSlug !== undefined && !TOPIC_SLUG_RE.test(String(requestedSlug))) {
    throw new Error(`topic slug must be lowercase [a-z0-9] words joined by single hyphens: ${requestedSlug}`);
  }
  const slug = requestedSlug === undefined ? topicSlugFromTitle(title) : String(requestedSlug);
  if (!slug) throw new Error("topic title did not produce a [a-z0-9-] slug; set an explicit slug");
  const segments = [...parentUrl.split("/").filter(Boolean).slice(1), slug];
  const category = topicCategoryFor(classification, {
    segment: segments[0], areaSegment: segments[1], zkSource,
  });
  if (!category) {
    throw new Error(
      `cannot resolve controlled topic category for ${parentUrl}: give its source note a document_assignments row`,
    );
  }
  const depth = segments.length;
  return {
    folderPath: `content/entries/${slug}`,
    targetPath: `content/entries/${slug}/index.md`,
    keyFolders: STORAGE_ROOTS.map((root) => `content/${root}/${slug}`),
    slug,
    title: toTitleCaseFolder(title),
    url: `${parentUrl}${slug}/`,
    category,
    contentSubkind:
      depth <= 1 ? "knowledge-area-index" : depth === 2 ? "topic-index" : "concept-reference",
  };
}

// Only the tags the author supplied; no tags given means no tags (never slug or title words).
function deriveTopicReferenceTags({ requestedTags } = {}) {
  const suppliedTags = Array.isArray(requestedTags)
    ? requestedTags
    : typeof requestedTags === "string"
      ? requestedTags.split(",")
      : [];
  return [...new Set(suppliedTags.map(asciiProfileSlug).filter(Boolean))];
}

// The knowledge area a ZK note is assigned to in the dictionary, or "" when it has none.
function knowledgeAreaLabel(classification, sourcePath) {
  const id = areaProjection(classification, sourcePath)?.primary_area;
  const area = classification?.knowledge_areas?.find((entry) => entry.id === id);
  return area ? `${area.labels.ko} (${area.notation})` : "";
}

function buildTopicReferenceBody({ templateSource, knowledgeArea, title }) {
  if (typeof templateSource === "string" && templateSource.trim()) {
    return templateSource
      .replace(/^---[\s\S]*?---\r?\n/, "")
      .trim()
      .replace(/\{\{KNOWLEDGE_AREA\}\}/g, String(knowledgeArea || ""));
  }
  return `# ${title}\n\n## Overview\n\n- \n\n## References\n\n- `;
}

function buildContentDocument({ targetPath, input, authorities, profileFamily }) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("input must be a document input object");
  }
  if (typeof input.body !== "string") {
    throw new TypeError("input.body must be a string");
  }
  if (!authorities || typeof authorities !== "object") {
    throw new TypeError("authorities must provide registry and classification");
  }

  const registry = {
    profiles: profilesFrom(authorities.registry).filter(profileFamily),
  };
  const { body, ...frontmatterInput } = input;
  const profile = resolveContentProfile({
    registry,
    targetPath,
    type: frontmatterInput.type,
  });
  const data = buildContentFrontmatter({
    profile,
    input: frontmatterInput,
    classification: authorities.classification,
    sourcePath: targetPath,
  });
  assertMaterializedContent({
    profile,
    data,
    classification: authorities.classification,
    sourcePath: targetPath,
  });
  return serializeContentDocument({
    data,
    body,
    keyOrder: profile.frontmatter.order,
  });
}

function buildBlogTilDocument({ targetPath, input, authorities }) {
  return buildContentDocument({
    targetPath,
    input,
    authorities,
    profileFamily: (profile) =>
      profile.id.startsWith("content:blog/") || profile.id.startsWith("content:til/"),
  });
}

function buildTopicReferenceDocument({ targetPath, input, authorities }) {
  return buildContentDocument({
    targetPath,
    input,
    authorities,
    profileFamily: (profile) => profile.id.startsWith("content:topic/reference"),
  });
}

export {
  ContentMaterializationError,
  assertMaterializedContent,
  canonicalPermanentPath,
  buildBlogTilDocument,
  buildContentFrontmatter,
  buildTopicReferenceBody,
  knowledgeAreaLabel,
  buildTopicReferenceDocument,
  deriveTopicReferenceTags,
  normalizeContentRoutePath,
  resolveContentProfile,
  listTopicParents,
  resolveStoredTopicPath,
  serializeContentDocument,
  topicSlugFromTitle,
};
