import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  buildKnowledgeDisclosure,
  readLivePermanentSource,
} from "../../lib/content/content-knowledge-disclosure.mjs";
import { reviewChangeWarnings } from "../../lib/content/content-review-metadata.mjs";
import { selectContent } from "../../lib/content/content-selection.mjs";
import { parseContentDateToUtc, normalizeContentDate } from "../../lib/content/content-date.mjs";
import { isIsoCalendarDate } from "../../lib/workspace/dates.mjs";
import { publicContentReferenceErrors } from "../../lib/content/public-content-boundary.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { REPO_ROOT } from "../../lib/workspace/repository-layout.mjs";
import { readProfileRegistry } from "../../lib/docs/document-registry.mjs";
import { parseMarkdownDocument } from "../../lib/docs/governed-markdown-parsing.mjs";

import {
  areaProjection,
  dictionaryIdentityDiagnostics,
  knowledgeAreaIds,
  loadClassificationDictionary,
  resolveAreaId,
  seriesLookupKey,
  topicAreaCategories,
} from "../../lib/content/classification-dictionary.mjs";
import {
  loadTagRegistry,
  nearDuplicateKey,
  tagFindings,
  tagIndex,
  tagRegistryDiagnostics,
} from "../../lib/content/tag-registry.mjs";

import { loadSiteConfig } from "../../../src/lib/config/site-config-loader.ts";

import {
  ContentMaterializationError,
  canonicalPermanentPath,
  assertMaterializedContent,
  resolveContentProfile,
} from "../../lib/content/content-profile-materializer.mjs";

import {
  boundTemplatePaths,
  copiedTemplateBodyErrors,
} from "../../lib/content/content-template-bodies.mjs";

const CONTENT_ROOT = path.join(REPO_ROOT, "content");
const CLASSIFICATION_REL =
  "config/content/content-classification-dictionary.json";
const RENDERING_REL = "config/content/content-rendering-profile.json";
const ROUTE_MAP_REL = "src/generated/route-map.json";
const HOME_FEATURED_LANGUAGES = ["ko", "en"];
const GENERATED_PLACEHOLDER_RE = /__[A-Z0-9_]+__|\{\{[A-Z0-9_]+\}\}|\(TBD\)/u;
// eslint-disable-next-line no-control-regex -- the control range is what this pattern exists to detect in a path segment
const WINDOWS_UNSAFE_PATH_SEGMENT_RE = /[<>:"\\|?*\x00-\x1F]/u;
const RETIRED_PUBLIC_TARGET = ["Coding", "Test"].join(" ");
const RETIRED_CONTENT_TYPE = ["content", "coding-test"].join("/");
const EXACT_CONTENT_PROFILE_IDS = new Set([
  "content:blog/leaf",
  "content:blog/landing",
  "content:blog/leaf/locale-en",
  "content:blog/landing/locale-en",
  "content:til/leaf",
  "content:til/landing",
  "content:til/landing/locale-en",
  "content:topic/reference",
  "content:topic/reference/locale-en",
]);
const RETIRED_FINAL_CONTENT_KEYS = new Set([
  "category",
  "public_target",
  "content_format",
  "sync_status",
  "agent_last_sync",
  "icon",
  "thumbnail_color",
  "public_readiness",
  "audience",
  "claim",
  "evidence",
  "completed",
  "keywords",
  "summary",
  "lastmod",
  "authored_by",
  "bookCollapseSection",
  "cascade",
  "sidebar",
  "zk_stage",
]);

export function retiredFinalContentFieldErrors(data, fileRel = "content") {
  return Object.keys(data ?? {}).flatMap((key) =>
    RETIRED_FINAL_CONTENT_KEYS.has(key)
      ? [`${fileRel}: retired final-content field is forbidden: ${key}`]
      : [],
  );
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, "utf8"));
}

function parsePublicDocument(raw, sourcePath) {
  const parsed = parseMarkdownDocument(raw, sourcePath);
  if (parsed.findings.length) {
    throw new Error(parsed.findings.map(({ code, message }) => `${code}: ${message}`).join("; "));
  }
  return { data: parsed.frontmatter, content: parsed.body };
}

// A fixture content root reports its files as content/….
// ponytail: one override at a time; thread contentRoot if validation ever runs concurrently
let pathOverride = null;

function relFrom(filePath, repoRoot = REPO_ROOT) {
  if (pathOverride) {
    const inside = path.relative(pathOverride, filePath);
    if (!inside.startsWith("..") && !path.isAbsolute(inside)) {
      return `content/${inside}`.replaceAll("\\", "/").replace(/\/$/u, "");
    }
  }
  return path.relative(repoRoot, filePath).replaceAll("\\", "/");
}

function rel(filePath) {
  return relFrom(filePath, REPO_ROOT);
}

function hasOwn(data, key) {
  return Object.prototype.hasOwnProperty.call(data, key);
}

function collectMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectMarkdownFiles(absolute));
    } else if (entry.isFile() && entry.name.endsWith(".md") && entry.name !== "README.md") {
      files.push(absolute);
    }
  }
  return files.sort((left, right) => left.localeCompare(right, "en"));
}

function collectPermanentSources(repoRoot = REPO_ROOT, classification) {
  return collectMarkdownFiles(path.join(repoRoot, "20_ZK/23_Permanent"))
    .map((filePath) => relFrom(filePath, repoRoot))
    .filter((sourcePath) => {
      try {
        readLivePermanentSource(repoRoot, sourcePath, classification);
        return true;
      } catch {
        return false;
      }
    });
}

function loadContentRegistry({ repoRoot = REPO_ROOT } = {}) {
  return readProfileRegistry(repoRoot);
}

function loadContentAuthorities({
  repoRoot = REPO_ROOT,
  sourceRoot = repoRoot,
  contentRoot = path.join(repoRoot, "content"),
  verifyHistorical = false,
} = {}) {
  if (
    !fs
      .readFileSync(path.join(repoRoot, CLASSIFICATION_REL))
      .equals(fs.readFileSync(path.join(sourceRoot, CLASSIFICATION_REL)))
  )
    throw new Error("receiver/source classification dictionary mismatch");
  const classification = loadClassificationDictionary(sourceRoot);
  let previousDictionary;
  let historicalByContent = new Map();
  let activeByContent = new Map();
  if (verifyHistorical) {
    // Provenance against the Vault is verified in blog-data before publication;
    // here the shipped disclosure is checked against the posts and the public
    // dictionary, which carries no provenance to compare historically.
    buildKnowledgeDisclosure({ repoRoot, contentRoot });
    previousDictionary = classification;
  }
  classification.permanent_sources = collectPermanentSources(sourceRoot, classification);
  for (const row of classification.document_assignments ?? [])
    areaProjection(classification, row.source_path);
  return {
    registry: loadContentRegistry({ repoRoot }),
    classification,
    rendering: readJson(path.join(repoRoot, RENDERING_REL)),
    tagRegistry: loadTagRegistry(repoRoot),
    previousDictionary,
    historicalByContent,
    activeByContent,
    sourceRoot,
  };
}

function semanticProfiles(registry) {
  return registry.profiles.filter(
    (profile) => profile.layer === "content" && profile.enforcement === "semantic-enforced",
  );
}

function resolveRegistryProfile({ filePath, data, registry, repoRoot = REPO_ROOT }) {
  const fileRel = relFrom(filePath, repoRoot);
  return resolveContentProfile({
    registry: { profiles: semanticProfiles(registry) },
    targetPath: fileRel,
    type: data?.type,
  });
}

function materializationErrors({
  filePath,
  data,
  profile,
  classification,
  verifiedHistorical,
  sourceSha256,
  repoRoot = REPO_ROOT,
  sourceRoot = repoRoot,
}) {
  const fileRel = relFrom(filePath, repoRoot);
  const errors = [];
  for (const key of profile.frontmatter.forbidden) {
    if (hasOwn(data, key)) {
      errors.push(`[CONTENT_PROFILE] ${fileRel}: ${key} is forbidden by ${profile.id}`);
    }
  }
  try {
    assertMaterializedContent({
      profile,
      data,
      classification,
      sourcePath: fileRel,
      verifiedHistorical,
      sourceSha256,
    });
  } catch (error) {
    if (!(error instanceof ContentMaterializationError)) throw error;
    for (const finding of error.findings) {
      errors.push(`[CONTENT_CLASSIFICATION] ${fileRel}: ${finding.message}`);
    }
  }
  if (Array.isArray(data.zk_sources)) {
    for (const sourcePath of data.zk_sources) {
      try {
        readLivePermanentSource(sourceRoot, sourcePath, classification);
      } catch (error) {
        errors.push(
          `[CONTENT_CLASSIFICATION] ${fileRel}: zk_sources ${JSON.stringify(sourcePath)}: ${error.code ? "source read failed" : error.message}`,
        );
      }
    }
  }
  return [...new Set(errors)];
}

function validateContentProfile({
  filePath,
  data,
  registry,
  classification,
  verifiedHistorical,
  sourceSha256,
  repoRoot = REPO_ROOT,
  sourceRoot = repoRoot,
}) {
  const fileRel = relFrom(filePath, repoRoot);
  let profile;
  try {
    profile = resolveRegistryProfile({ filePath, data, registry, repoRoot });
  } catch (error) {
    return {
      profile: null,
      errors: [`[CONTENT_PROFILE] ${fileRel}: ${error.message}`],
    };
  }
  const errors = [];
  if (hasOwn(data, "date") && !parseContentDateToUtc(data.date)) {
    errors.push(
      `[CONTENT_DATE] ${fileRel}: date must be a valid calendar date or UTC/offset timestamp`,
    );
  }
  if (EXACT_CONTENT_PROFILE_IDS.has(profile.id)) {
    errors.push(
      ...materializationErrors({
        filePath,
        data,
        profile,
        classification,
        verifiedHistorical,
        sourceSha256,
        repoRoot,
        sourceRoot,
      }),
    );
  }
  return { profile, errors };
}

function isRetiredPublicSource(classification, sourcePath) {
  return (classification?.legacy_public_provenance?.retired_sources ?? []).some(
    (row) => row.source_path === sourcePath,
  );
}

function hasVerifiedHistoricalBinding(verifiedHistorical, fileRel, sourcePath, sourceSha256) {
  const bound = verifiedHistorical?.get(fileRel);
  return bound?.sourcePath === sourcePath && bound?.contentSha256 === sourceSha256;
}

function validateContentPublishBoundary({
  filePath,
  data,
  profile,
  classification,
  verifiedHistorical,
  sourceSha256,
  repoRoot = REPO_ROOT,
  sourceRoot = repoRoot,
}) {
  if (!profile || !EXACT_CONTENT_PROFILE_IDS.has(profile.id)) return [];
  const fileRel = relFrom(filePath, repoRoot);
  const errors = [];
  if (typeof data.draft !== "boolean") {
    errors.push(`[CONTENT_PUBLISH_BOUNDARY] ${fileRel}: draft must be boolean`);
  }
  if (
    profile.id.startsWith("content:topic/") &&
    data.draft === false &&
    data.knowledge_stage !== "evergreen"
  ) {
    errors.push(
      `[POST_INDEX_CONTRACT] ${fileRel}: published posts require knowledge_stage=evergreen`,
    );
  }
  const representative = representativeSource(data);
  if (representative) {
    if (!isPermanentZkSource(representative.value)) {
      errors.push(
        `[POST_INDEX_CONTRACT] ${fileRel}: ${representative.key} must be a 20_ZK/23_Permanent/**/*.md path`,
      );
    } else if (
      (isRetiredPublicSource(classification, representative.value) ||
        !fs.existsSync(path.join(sourceRoot, representative.value))) &&
      !hasVerifiedHistoricalBinding(verifiedHistorical, fileRel, representative.value, sourceSha256)
    ) {
      errors.push(
        `[POST_INDEX_CONTRACT] ${fileRel}: ${representative.key} is unavailable for active content: ${representative.value}`,
      );
    }
  }
  return errors;
}

// zk_sources[0] is the current representative. zk_source is the historical public key: it is
// read only so that bytes verified against Git history still resolve, and a stray current
// zk_source is refused by the materializer and the public disclosure guard.
function representativeSource(data) {
  if (Array.isArray(data?.zk_sources) && data.zk_sources.length > 0)
    return { key: "zk_sources[0]", value: data.zk_sources[0] };
  if (data?.zk_source !== undefined) return { key: "zk_source", value: data.zk_source };
  return null;
}

function isContentContractPostIndex(data) {
  return (
    data?.type === "content/topic" ||
    ["content_kind", "content_subkind", "categories", "zk_sources", "zk_source"].some((field) =>
      hasOwn(data ?? {}, field),
    )
  );
}

function isPermanentZkSource(value) {
  return canonicalPermanentPath(value);
}

function validatePostIndexFile({
  filePath,
  data,
  errors,
  requireContract = false,
  repoRoot = REPO_ROOT,
  authorities = null,
}) {
  if (!requireContract && !isContentContractPostIndex(data)) return;
  const loaded = authorities ?? loadContentAuthorities({ repoRoot });
  const sourceSha256 = fs.existsSync(filePath)
    ? createHash("sha256").update(fs.readFileSync(filePath)).digest("hex")
    : undefined;
  const result = validateContentProfile({
    filePath,
    data,
    registry: loaded.registry,
    classification: loaded.classification,
    verifiedHistorical: loaded.historicalByContent,
    sourceSha256,
    repoRoot,
    sourceRoot: loaded.sourceRoot ?? repoRoot,
  });
  errors.push(...result.errors);
  errors.push(
    ...validateContentPublishBoundary({
      filePath,
      data,
      profile: result.profile,
      classification: loaded.classification,
      verifiedHistorical: loaded.historicalByContent,
      sourceSha256,
      repoRoot,
      sourceRoot: loaded.sourceRoot ?? repoRoot,
    }),
  );
}

function validateBlogTilFile({ filePath, data, errors, repoRoot = REPO_ROOT, authorities = null }) {
  validatePostIndexFile({
    filePath,
    data,
    errors,
    requireContract: true,
    repoRoot,
    authorities,
  });
}

function validatePublicContentExampleFile({ filePath, data, errors }) {
  if (data.is_example !== true) return;
  errors.push(
    `[CONTENT_EXAMPLE_CONTRACT] ${rel(filePath)}: public content roots must not contain template examples; move examples to 00_System/Templates/Content/Examples/**`,
  );
}

function validateNoCopiedTemplateBody({
  filePath,
  source,
  templatePath,
  templateSource,
  repoRoot = REPO_ROOT,
}) {
  return copiedTemplateBodyErrors({
    filePath,
    source,
    templatePath,
    templateSource,
    repoRoot,
  });
}

function validateRegistryDrivenTemplateBodies({
  filePath,
  source,
  registry,
  data = null,
  repoRoot = REPO_ROOT,
}) {
  const parsedData = data ?? parsePublicDocument(source, filePath).data;
  let profile;
  try {
    profile = resolveRegistryProfile({
      filePath,
      data: parsedData,
      registry,
      repoRoot,
    });
  } catch {
    return [];
  }
  return boundTemplatePaths(profile).flatMap((templateRel) => {
    const templatePath = path.join(repoRoot, templateRel);
    return validateNoCopiedTemplateBody({
      filePath,
      source,
      templatePath,
      templateSource: fs.readFileSync(templatePath, "utf8"),
      repoRoot,
    });
  });
}

function validateRegistryDrivenContentTemplateBodies({ repoRoot = REPO_ROOT } = {}) {
  const registry = loadContentRegistry({ repoRoot });
  return ["content/collections", "content/entries"].flatMap((root) =>
    collectMarkdownFiles(path.join(repoRoot, root)).flatMap((filePath) => {
      const source = fs.readFileSync(filePath, "utf8");
      return validateRegistryDrivenTemplateBodies({
        filePath,
        source,
        registry,
        repoRoot,
      });
    }),
  );
}

function collectContentDirs(dir) {
  if (!fs.existsSync(dir)) return [];
  const dirs = [dir];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      dirs.push(...collectContentDirs(path.join(dir, entry.name)));
    }
  }
  return dirs;
}

function hasWindowsUnsafePathSegment(filePath, root = CONTENT_ROOT) {
  return path
    .relative(root, filePath)
    .split(path.sep)
    .filter(Boolean)
    .some((segment) => WINDOWS_UNSAFE_PATH_SEGMENT_RE.test(segment));
}

function directMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => path.join(dir, entry.name));
}

function isAboutPipelineRoutePath(filePath, contentRoot = CONTENT_ROOT) {
  const parts = path.relative(contentRoot, filePath).split(path.sep).filter(Boolean);
  return parts[0] === "pages" && /^about-pipeline(?:[-.]|$)/iu.test(parts[1] ?? "");
}

function validateContentStructure({ contentRoot = CONTENT_ROOT, repoRoot = REPO_ROOT } = {}) {
  const errors = [];
  if (!fs.existsSync(contentRoot)) return errors;
  const aboutPipelineErrors = new Set();
  const retiredRoot = path.join(contentRoot, "Coding Test");
  if (fs.existsSync(retiredRoot)) {
    errors.push(
      "[CONTENT_STRUCTURE] content/Coding Test: independent Coding Test content root is retired",
    );
  }
  for (const directory of collectContentDirs(contentRoot)) {
    if (hasWindowsUnsafePathSegment(directory, contentRoot)) {
      errors.push(
        `[CONTENT_STRUCTURE] ${relFrom(directory, repoRoot)}: path segment is not Windows-safe`,
      );
    }
    if (isAboutPipelineRoutePath(directory, contentRoot)) {
      aboutPipelineErrors.add(
        `[CONTENT_STRUCTURE] ${relFrom(directory, repoRoot)}: About pages are author/site introduction only; move pipeline policy to 00_System/** or governed docs`,
      );
    }
    for (const filePath of directMarkdownFiles(directory)) {
      const fileRel = relFrom(filePath, repoRoot);
      const raw = fs.readFileSync(filePath, "utf8");
      let data = {};
      try {
        data = parsePublicDocument(raw, fileRel).data;
      } catch (error) {
        if (raw.startsWith("---"))
          errors.push(
            `[CONTENT_STRUCTURE] ${fileRel}: frontmatter parse failed - ${error.message}`,
          );
      }
      if (data.public_target === RETIRED_PUBLIC_TARGET) {
        errors.push(
          `[CONTENT_STRUCTURE] ${fileRel}: public_target ${RETIRED_PUBLIC_TARGET} is retired`,
        );
      }
      if (data.type === RETIRED_CONTENT_TYPE) {
        errors.push(`[CONTENT_STRUCTURE] ${fileRel}: type ${RETIRED_CONTENT_TYPE} is retired`);
      }
      if (hasWindowsUnsafePathSegment(filePath, contentRoot)) {
        errors.push(`[CONTENT_STRUCTURE] ${fileRel}: path segment is not Windows-safe`);
      }
      if (path.basename(filePath) === "README.md") {
        errors.push(
          `[CONTENT_STRUCTURE] ${fileRel}: content README files are not allowed; move operating guidance to 00_System/** or governed docs`,
        );
      }
      if (isAboutPipelineRoutePath(filePath, contentRoot)) {
        aboutPipelineErrors.add(
          `[CONTENT_STRUCTURE] ${fileRel}: About pages are author/site introduction only; move pipeline policy to 00_System/** or governed docs`,
        );
      }
    }
  }
  errors.push(...aboutPipelineErrors);
  return errors;
}

/**
 * @param {{
 *   repoRoot?: string;
 *   featuredPost?: Record<string, string>;
 *   routeMap?: Record<string, {
 *     lang?: string;
 *     routePath?: string;
 *     sourcePath?: string;
 *   }>;
 * }} [options]
 */
function validateHomeFeaturedPublication({ repoRoot = REPO_ROOT, featuredPost, routeMap } = {}) {
  const resolvedFeaturedPost =
    featuredPost ??
    loadSiteConfig({
      env: "production",
      configDir: path.join(repoRoot, "config"),
    }).params.home?.featuredPost;
  if (resolvedFeaturedPost === undefined) return [];
  const resolvedRouteMap = routeMap ?? readJson(path.join(repoRoot, ROUTE_MAP_REL));
  const contentRoot = path.resolve(repoRoot, "content");
  const errors = [];

  for (const language of HOME_FEATURED_LANGUAGES) {
    const routePath = resolvedFeaturedPost?.[language];
    if (typeof routePath !== "string" || routePath.length === 0) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language}: home.featuredPost.${language} is required`,
      );
      continue;
    }

    const routeNode = resolvedRouteMap[routePath];
    if (!routeNode) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language} ${routePath}: configured route is missing from ${ROUTE_MAP_REL}`,
      );
      continue;
    }
    if (routeNode.routePath !== routePath || routeNode.lang !== language) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language} ${routePath}: route-map ownership must match the configured locale and canonical route`,
      );
      continue;
    }

    const sourcePath = routeNode.sourcePath;
    if (typeof sourcePath !== "string" || sourcePath.length === 0) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language} ${routePath}: route-map entry must identify a content source`,
      );
      continue;
    }

    const contentPath = path.resolve(contentRoot, sourcePath);
    const contentRel = relFrom(contentPath, repoRoot);
    if (contentPath !== contentRoot && !contentPath.startsWith(`${contentRoot}${path.sep}`)) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language} ${routePath}: source path escapes content/: ${sourcePath}`,
      );
      continue;
    }
    if (!fs.existsSync(contentPath)) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language} ${routePath}: ${contentRel} does not exist`,
      );
      continue;
    }

    let data;
    try {
      data = parsePublicDocument(fs.readFileSync(contentPath, "utf8"), contentRel).data;
    } catch (error) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language} ${routePath}: ${contentRel} frontmatter parse failed - ${error.message}`,
      );
      continue;
    }
    if (data.draft !== false) {
      errors.push(
        `[HOME_FEATURED_PUBLICATION] ${language} ${routePath}: ${contentRel} must set draft: false`,
      );
    }
  }

  return errors;
}

// Posts-Workflow: a stored document never keeps a /zk-reverse-sync/ route.
// Routes are slugified and lowercased, so match the segment in any case or separator.
const REVERSE_SYNC_SEGMENT_RE = /(?:^|\/)zk[-_]reverse[-_]sync(?:\/|$)/iu;
function reverseSyncRouteErrors(fileRel, data) {
  const aliases = Array.isArray(data.aliases) ? data.aliases : [];
  return [
    ["url", [data.url]],
    ["aliases", aliases],
  ]
    .filter(([, values]) =>
      values.some((value) => typeof value === "string" && REVERSE_SYNC_SEGMENT_RE.test(value)),
    )
    .map(([field]) => `[ROUTE] ${fileRel}: ${field} must not contain a /zk-reverse-sync/ path`);
}

function validatePublishReadiness({
  repoRoot = REPO_ROOT,
  files = ["content/collections", "content/entries"].flatMap((root) =>
    collectMarkdownFiles(path.join(repoRoot, root)),
  ),
  readFile = (filePath) => fs.readFileSync(filePath, "utf8"),
  pathExists = fs.existsSync,
  retiredFieldErrors = retiredFinalContentFieldErrors,
  authorities = null,
  contentRoot = path.join(repoRoot, "content"),
  sourceRoot = authorities?.sourceRoot ?? repoRoot,
} = {}) {
  const errors = [];
  for (const filePath of files) {
    const insideContent = path.relative(contentRoot, filePath);
    const fileRel =
      insideContent !== "" && !insideContent.startsWith("..") && !path.isAbsolute(insideContent)
        ? `content/${insideContent.replaceAll("\\", "/")}`
        : relFrom(filePath, repoRoot);
    let data;
    let sourceSha256;
    try {
      const raw = readFile(filePath);
      sourceSha256 = createHash("sha256").update(raw).digest("hex");
      data = parsePublicDocument(raw, fileRel).data;
    } catch (error) {
      errors.push(`${fileRel}: frontmatter read or parse failed - ${error.message}`);
      continue;
    }
    errors.push(...retiredFieldErrors(data, fileRel));
    if (
      data.type === "content/topic" &&
      data.draft === false &&
      data.knowledge_stage !== "evergreen"
    ) {
      errors.push(`${fileRel}: published topic references require knowledge_stage: evergreen`);
    }
    const representative = representativeSource(data);
    if (
      representative &&
      (!isPermanentZkSource(representative.value) ||
        ((isRetiredPublicSource(authorities?.classification, representative.value) ||
          !pathExists(path.join(sourceRoot, representative.value))) &&
          !hasVerifiedHistoricalBinding(
            authorities?.historicalByContent,
            fileRel,
            representative.value,
            sourceSha256,
          )))
    ) {
      errors.push(
        `${fileRel}: ${representative.key} must point to an existing 20_ZK/23_Permanent/**/*.md`,
      );
    }
  }
  return errors;
}

// A series member that names no file silently loses its authored order
// (series-catalog.ts matches member.source_path).
function validateSeriesMembers({ classification, repoRoot = REPO_ROOT }) {
  const errors = [];
  for (const series of classification.series ?? []) {
    for (const member of series.members ?? []) {
      if (typeof member.source_path !== "string" || member.source_path.length === 0) {
        errors.push(`[SERIES_MEMBER] ${series.id}: source_path is missing`);
        continue;
      }
      if (!fs.existsSync(path.join(repoRoot, member.source_path))) {
        errors.push(
          `[SERIES_MEMBER] ${series.id}: source_path does not exist: ${member.source_path}`,
        );
      }
    }
  }
  return errors;
}

// A document's series value must name one catalog record that lists the document,
// and members of one locale must not share an authored order.
function validateSeriesValues({ classification, documents }) {
  const errors = [];
  const byKey = new Map();
  for (const record of classification.series ?? []) {
    const names = [
      record.title,
      record.slug,
      ...Object.values(record.localized_titles ?? {}),
      ...(record.aliases ?? []),
    ];
    for (const key of new Set(names.map(seriesLookupKey))) {
      const owners = byKey.get(key) ?? new Set();
      owners.add(record);
      byKey.set(key, owners);
    }
    const seen = new Map();
    for (const member of record.members ?? []) {
      const slot = `${member.locale} order ${member.authored_order}`;
      if (seen.has(slot)) {
        errors.push(
          `[SERIES_ORDER] ${record.id}: ${slot} is shared by ${seen.get(slot)} and ${member.source_path}`,
        );
      } else seen.set(slot, member.source_path);
    }
  }
  for (const { rel, series } of documents) {
    const owners = [...(byKey.get(seriesLookupKey(series)) ?? [])];
    if (owners.length !== 1) {
      const why = owners.length
        ? `${owners.length} catalog series match`
        : "no catalog series matches";
      errors.push(`[SERIES_VALUE] ${rel}: ${why} ${series}`);
      continue;
    }
    const [record] = owners;
    if (!record.members?.some((member) => member.source_path === rel)) {
      errors.push(`[SERIES_VALUE] ${rel}: not a listed member of ${record.id}`);
      continue;
    }
    // The stored value is the human title, not the slug or an alias.
    if (![record.title, ...Object.values(record.localized_titles ?? {})].includes(series)) {
      errors.push(`[SERIES_VALUE] ${rel}: store the catalog title ${record.title}, not ${series}`);
    }
  }
  return errors;
}

// An English translation carries its Korean original's date when the original has one.
// documents: [{ rel, date }] for every content markdown file; date is undefined when absent.
function validateTranslationDates({ documents }) {
  const text = (value) => (value instanceof Date ? value.toISOString() : String(value));
  // Compare instants: a YAML timestamp without a zone is UTC, so
  // "2026-03-01 13:28:00" equals 2026-03-01T13:28:00.000Z.
  const instant = (value) => {
    try {
      return normalizeContentDate(value);
    } catch {
      return text(value);
    } // The source-date validator reports invalid present values.
  };
  const dates = new Map(documents.map(({ rel, date }) => [rel, date]));
  const errors = [];
  for (const [enRel, enDate] of dates) {
    if (!enRel.endsWith(".en.md")) continue;
    const koRel = enRel.replace(/\.en\.md$/u, ".md");
    const koDate = dates.get(koRel);
    if (koDate === undefined || koDate === null) continue;
    if (enDate === undefined || enDate === null) {
      errors.push(`[TRANSLATION_DATE] ${enRel}: date is missing; ${koRel} has ${text(koDate)}`);
    } else if (instant(enDate) !== instant(koDate)) {
      errors.push(
        `[TRANSLATION_DATE] ${enRel}: date ${text(enDate)} must equal ${text(koDate)} from ${koRel}`,
      );
    }
  }
  return errors;
}

// An English edition records its translation review apart from publication approval.
// documents: [{ rel, translation_review, sha256 }]; sha256 is the raw file hash.
// A missing record is a warning so existing pairs are not given invented reviews;
// a malformed record is an error, and a review of an older Korean hash is a warning.
const TRANSLATION_REVIEW_RESULTS = new Set(["approved", "changes-requested"]);
function validateTranslationReviews({ documents, verifiedActive }) {
  const byRel = new Map(documents.map((document) => [document.rel, document]));
  const errors = [];
  const warnings = [];
  for (const { rel: enRel, translation_review: review } of documents) {
    if (!enRel.endsWith(".en.md")) continue;
    const koRel = enRel.replace(/\.en\.md$/u, ".md");
    const ko = byRel.get(koRel);
    if (!ko) continue;
    const tag = `[TRANSLATION_REVIEW] ${enRel}:`;
    if (review === undefined || review === null) {
      warnings.push(`${tag} no translation_review record for ${koRel}`);
      continue;
    }
    if (typeof review !== "object" || Array.isArray(review)) {
      errors.push(`${tag} translation_review must be a mapping`);
      continue;
    }
    const problems = [];
    if (typeof review.reviewer !== "string" || !review.reviewer.trim()) problems.push("reviewer");
    const date =
      review.date instanceof Date && Number.isFinite(review.date.getTime())
        ? review.date.toISOString().slice(0, 10)
        : review.date;
    if (!isIsoCalendarDate(date)) problems.push("date");
    const source = typeof review.source === "string" ? review.source : "";
    if (!/^(?:[a-f0-9]{7,40}|sha256:[a-f0-9]{64})$/u.test(source)) problems.push("source");
    if (!TRANSLATION_REVIEW_RESULTS.has(review.result)) problems.push("result");
    if (problems.length) {
      errors.push(`${tag} invalid translation_review ${problems.join(", ")}`);
    } else if (source.startsWith("sha256:") && ko.sha256 && source !== `sha256:${ko.sha256}`) {
      const migrated = verifiedActive?.get(koRel);
      if (!(
        migrated?.preservesPublicMetadata === true &&
        migrated.content_sha256 === ko.sha256 &&
        source === `sha256:${migrated.predecessor?.sha256}`
      ))
        warnings.push(`${tag} translation_review covers an older ${koRel}; review again`);
    }
  }
  return { errors, warnings };
}

function collectTranslationDates(contentRoot, repoRoot) {
  const documents = [];
  for (const filePath of collectMarkdownFiles(contentRoot)) {
    try {
      const raw = fs.readFileSync(filePath, "utf8");
      const rel = relFrom(filePath, repoRoot);
      const data = parsePublicDocument(raw, rel).data;
      documents.push({
        rel,
        date: data?.date,
        translation_review: data?.translation_review,
        sha256: createHash("sha256").update(raw).digest("hex"),
      });
    } catch {
      // Parse failures are reported by the per-document checks.
    }
  }
  return documents;
}

// The dictionary's own identity faults and the areas its assignment rows name.
function validateClassificationDictionary({ classification, previousDictionary }) {
  const tag = `[CONTENT_CLASSIFICATION] ${CLASSIFICATION_REL}:`;
  const errors = dictionaryIdentityDiagnostics(classification, { previousDictionary }).map(
    ({ code, vocabulary, id }) => `${tag} ${code} ${vocabulary} ${id}`,
  );
  for (const row of classification.document_assignments ?? []) {
    for (const id of [row.primary_area, ...(row.related_areas ?? [])]) {
      if (resolveAreaId(classification, id) === "unknown") {
        errors.push(
          `${tag} unknown-value: knowledge_area ${id} is not a dictionary ID (document_assignments ${row.source_path})`,
        );
      }
    }
  }
  return errors;
}

export function auditContentContracts({
  repoRoot = REPO_ROOT,
  sourceRoot = repoRoot,
  contentRoot = path.join(repoRoot, "content"),
  quiet = false,
  previousCommit,
  previousDictionaryRevision,
  expectedClassificationSha256,
} = {}) {
  const defaultRoot = path.join(repoRoot, "content");
  pathOverride = path.resolve(contentRoot) === defaultRoot ? null : path.resolve(contentRoot);
  try {
    let result;
    try {
      const authorities = loadContentAuthorities({
        repoRoot,
        sourceRoot,
        contentRoot,
        previousDictionaryRevision,
        expectedClassificationSha256,
        verifyHistorical: true,
      });
      result = auditContentRoot({ repoRoot, contentRoot, quiet, authorities });
    } catch (error) {
      const message = `[CONTENT_CLASSIFICATION] ${error.message}`;
      if (!quiet) console.error(message);
      return {
        checked: 0,
        errors: [message],
        warnings: [],
        reviewComparison: "unobserved",
      };
    }
    const comparison = auditPublicReviewChanges({ repoRoot, contentRoot, previousCommit });
    if (!quiet) {
      for (const failure of comparison.errors) console.error(failure);
      for (const warning of comparison.warnings)
        console.warn(`[REVIEW_WARNING] ${warning.path}: ${warning.message}`);
      console.log(`Review comparison: ${comparison.reviewComparison}`);
    }
    return {
      ...result,
      errors: [...result.errors, ...comparison.errors],
      warnings: comparison.warnings,
      tagWarnings: result.tagWarnings ?? [],
      reviewComparison: comparison.reviewComparison,
    };
  } finally {
    pathOverride = null;
  }
}

export function privateValidationData(data, binding, profile) {
  // zk_sources[0] is the representative primary source; contributors follow in stored order.
  const fields = {
    zk_sources: [
      binding.primary.source_path,
      ...binding.contributors
        .map((source) => source.source_path)
        .filter((sourcePath) => sourcePath !== binding.primary.source_path),
    ],
  };
  const pending = profile.frontmatter.order.filter((key) => Object.hasOwn(fields, key));
  const result = {};
  for (const key of Object.keys(data)) {
    while (
      pending.length &&
      profile.frontmatter.order.indexOf(pending[0]) < profile.frontmatter.order.indexOf(key)
    ) {
      const next = pending.shift();
      result[next] = fields[next];
    }
    result[key] = data[key];
  }
  for (const key of pending) result[key] = fields[key];
  return result;
}

function auditContentRoot({ repoRoot, contentRoot, quiet, authorities }) {
  const errors = [
    ...validateContentStructure({ contentRoot, repoRoot }),
    ...validateHomeFeaturedPublication({ repoRoot }),
    ...validateSeriesMembers({ classification: authorities.classification, repoRoot }),
    ...validateClassificationDictionary({
      classification: authorities.classification,
      previousDictionary: authorities.previousDictionary,
    }),
  ];
  const tagAudit = createTagAudit(authorities.classification, authorities.tagRegistry);
  let checked = 0;
  const seriesDocuments = [];
  for (const filePath of collectMarkdownFiles(contentRoot)) {
    const fileRel = relFrom(filePath, repoRoot);
    // Every authored public file, root Home included, crosses the reference boundary.
    const raw = fs.readFileSync(filePath, "utf8");
    errors.push(...publicContentReferenceErrors(raw, fileRel));
    if (
      !["content/pages/", "content/collections/", "content/entries/"].some((prefix) =>
        fileRel.startsWith(prefix),
      )
    ) {
      continue;
    }
    if (
      ["content/collections/", "content/entries/"].some((prefix) => fileRel.startsWith(prefix)) &&
      GENERATED_PLACEHOLDER_RE.test(raw)
    ) {
      errors.push(`[PLACEHOLDER] ${fileRel}: generated placeholder remains`);
    }
    let data;
    try {
      data = parsePublicDocument(raw, fileRel).data;
    } catch (error) {
      errors.push(`[FATAL] ${fileRel}: frontmatter parse failed - ${error.message}`);
      continue;
    }
    // The profile admits zk_sources only as generator input; a stored manuscript never keeps it.
    for (const key of ["zk_sources", "zk_source"].filter((k) => hasOwn(data, k)))
      errors.push(
        `[CONTENT_PRIVATE_SOURCE] ${fileRel}: ${key} is private generator input and is not stored in a public manuscript`,
      );
    const privateBinding = authorities.activeByContent?.get(fileRel);
    if (privateBinding) {
      if (privateBinding.content_sha256 !== createHash("sha256").update(raw).digest("hex"))
        throw new Error("verified private content changed before contract validation");
      // Internal validation view only. Never serialize these source locators.
      data = privateValidationData(
        data,
        privateBinding,
        resolveRegistryProfile({ filePath, data, registry: authorities.registry, repoRoot }),
      );
    }
    validatePublicContentExampleFile({ filePath, data, errors });
    try {
      selectContent(data, { profile: "development", sourcePath: fileRel });
    } catch (error) {
      errors.push(`[CONTENT_INPUT] ${error.message}`);
    }
    tagAudit.check(fileRel, data);
    if (typeof data.series === "string")
      seriesDocuments.push({ rel: fileRel, series: data.series });
    errors.push(...reverseSyncRouteErrors(fileRel, data));
    const result = validateContentProfile({
      filePath,
      data,
      registry: authorities.registry,
      classification: authorities.classification,
      verifiedHistorical: authorities.historicalByContent,
      sourceSha256: createHash("sha256").update(raw).digest("hex"),
      repoRoot,
      sourceRoot: authorities.sourceRoot ?? repoRoot,
    });
    errors.push(...result.errors);
    errors.push(
      ...validateContentPublishBoundary({
        filePath,
        data,
        profile: result.profile,
        classification: authorities.classification,
        verifiedHistorical: authorities.historicalByContent,
        sourceSha256: createHash("sha256").update(raw).digest("hex"),
        repoRoot,
        sourceRoot: authorities.sourceRoot ?? repoRoot,
      }),
    );
    errors.push(
      ...validateRegistryDrivenTemplateBodies({
        filePath,
        source: raw,
        data,
        registry: authorities.registry,
        repoRoot,
      }),
    );
    checked += 1;
  }
  errors.push(
    ...validateSeriesValues({
      classification: authorities.classification,
      documents: seriesDocuments,
    }),
  );
  const translationDocuments = collectTranslationDates(contentRoot, repoRoot);
  errors.push(...validateTranslationDates({ documents: translationDocuments }));
  const translationReviews = validateTranslationReviews({
    documents: translationDocuments,
    verifiedActive: authorities.activeByContent,
  });
  errors.push(...translationReviews.errors);
  if (!quiet) {
    translationReviews.warnings.forEach((warning) => console.warn(warning));
    if (translationReviews.warnings.length) {
      console.warn(`Translation review warnings: ${translationReviews.warnings.length}`);
    }
  }
  tagAudit.finish();
  errors.push(...tagAudit.errors);
  const tagWarnings = tagAudit.warnings;
  if (!quiet) {
    tagWarnings.forEach((warning) => console.warn(warning));
    if (tagWarnings.length) console.warn(`Tag warnings: ${tagWarnings.length}`);
  }
  if (errors.length > 0) {
    if (!quiet) {
      console.error("\n--- Content Contract Errors ---");
      errors.forEach((error) => console.error(error));
      console.error(`\nContent contract validation FAILED: ${errors.length} error(s).`);
    }
    return { checked, errors, tagWarnings };
  }
  if (!quiet) {
    console.log(`Content contract validation PASSED: ${checked} governed content document(s).`);
  }
  return { checked, errors: [], tagWarnings };
}

// A document's slug: its slug field, else its folder (index files) or file name.
function documentSlug(fileRel, data) {
  if (typeof data.slug === "string") return data.slug;
  const base = path.posix.basename(fileRel).replace(/(?:\.en)?\.md$/u, "");
  return base === "index" || base === "_index"
    ? path.posix.basename(path.posix.dirname(fileRel))
    : base;
}

// Tag rules against the promoted-tag registry. Hash-pinned historical documents keep
// their bytes, so their tag errors are reported as warnings, except an internal tag:
// that one would still be published, so it stays an error.
export function createTagAudit(classification, registry) {
  const errors = tagRegistryDiagnostics(registry).map(
    ({ code, id }) => `[TAG_REGISTRY] ${code}${id ? `: ${id}` : ""}`,
  );
  const index = tagIndex(registry);
  const reserved = new Set([
    ...(classification?.category_vocabularies?.blog_til ?? []),
    ...topicAreaCategories(classification),
    ...knowledgeAreaIds(classification),
  ]);
  const pinned = new Set(
    (classification?.legacy_public_provenance?.bindings ?? []).map((row) => row.content_path),
  );
  const warnings = [];
  const siblings = new Map();
  const spellings = new Map();
  const reservedUses = new Map();
  return {
    errors,
    warnings,
    check(fileRel, data) {
      if (!Array.isArray(data.tags)) return;
      const slug = documentSlug(fileRel, data);
      const found = tagFindings({ index, tags: data.tags, slug, reserved });
      const frozen = pinned.has(fileRel);
      for (const message of found.errors) {
        if (frozen && !/ is internal /u.test(message))
          warnings.push(`[TAG_WARNING] ${fileRel}: ${message} (hash-pinned)`);
        else errors.push(`[TAG] ${fileRel}: ${message}`);
      }
      for (const message of found.warnings) {
        // One line per category-equal tag, not one per document.
        const tag = message.match(/^tag (\S+) equals a category/u)?.[1];
        if (tag) reservedUses.set(tag, (reservedUses.get(tag) ?? 0) + 1);
        else warnings.push(`[TAG_WARNING] ${fileRel}: ${message}`);
      }
      const pair = fileRel.replace(/\.en\.md$/u, ".md");
      const tags = [...new Set(data.tags)].sort();
      siblings.set(pair, [...(siblings.get(pair) ?? []), { fileRel, tags }]);
      for (const tag of data.tags) {
        const key = nearDuplicateKey(tag);
        spellings.set(key, new Set([...(spellings.get(key) ?? []), tag]));
      }
    },
    finish() {
      for (const [first, second] of siblings.values()) {
        if (second && first.tags.join() !== second.tags.join())
          errors.push(
            `[TAG] ${second.fileRel}: ko/en siblings must share tag ids with ${first.fileRel}`,
          );
      }
      for (const group of spellings.values()) {
        const live = [...group].filter((tag) => !index.aliases.has(tag));
        if (live.length > 1)
          warnings.push(`[TAG_WARNING] plural/hyphen near-duplicates: ${live.sort().join(", ")}`);
      }
      for (const [tag, count] of [...reservedUses].sort())
        warnings.push(
          `[TAG_WARNING] tag ${tag} equals a category or knowledge-area id (${count} documents)`,
        );
    },
  };
}

function validate(options = {}) {
  const result = auditContentContracts(options);
  if (result.errors.length > 0) process.exitCode = 1;
  return result;
}

export {
  isContentContractPostIndex,
  isPermanentZkSource,
  loadContentAuthorities,
  loadContentRegistry,
  resolveRegistryProfile,
  validateBlogTilFile,
  validateContentProfile,
  validateContentPublishBoundary,
  validateContentStructure,
  validateSeriesValues,
  validateTranslationDates,
  validateTranslationReviews,
  validateHomeFeaturedPublication,
  validateNoCopiedTemplateBody,
  validatePostIndexFile,
  validatePublicContentExampleFile,
  validatePublishReadiness,
  validateRegistryDrivenContentTemplateBodies,
  validateRegistryDrivenTemplateBodies,
  validateSeriesMembers,
  validate,
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sourceFlag = process.argv.indexOf("--source-root");
  const sourceValue = sourceFlag >= 0 ? process.argv[sourceFlag + 1] : undefined;
  if (
    sourceFlag >= 0 &&
    (!sourceValue || sourceValue.startsWith("--") || !path.isAbsolute(sourceValue))
  ) {
    console.error("usage: --source-root <absolute repository path>");
    process.exit(2);
  }
  const sourceRoot = sourceValue ?? REPO_ROOT;
  const rootFlag = process.argv.indexOf("--content-root");
  const rootValue = rootFlag >= 0 ? process.argv[rootFlag + 1] : undefined;
  if (rootFlag >= 0 && (!rootValue || rootValue.startsWith("--"))) {
    console.error("usage: validate-content-contracts.mjs [--content-root <path>]");
    process.exit(2);
  }
  const reviewFlag = process.argv.indexOf("--review-base");
  const previousCommit = reviewFlag >= 0 ? process.argv[reviewFlag + 1] : undefined;
  if (reviewFlag >= 0 && (!previousCommit || !/^[a-f0-9]{40}$/u.test(previousCommit))) {
    console.error("usage: --review-base <40-character commit SHA>");
    process.exit(2);
  }
  const priorFlag = process.argv.indexOf("--previous-dictionary-revision");
  const hashFlag = process.argv.indexOf("--expected-classification-sha256");
  const priorArgument = priorFlag >= 0 ? process.argv[priorFlag + 1] : undefined;
  const hashArgument = hashFlag >= 0 ? process.argv[hashFlag + 1] : undefined;
  const priorEnv = process.env.CONTENT_PREVIOUS_DICTIONARY_REVISION;
  const hashEnv = process.env.CONTENT_EXPECTED_CLASSIFICATION_SHA256;
  if (
    ([priorArgument, priorEnv].filter(Boolean).length === 2 && priorArgument !== priorEnv) ||
    ([hashArgument, hashEnv].filter(Boolean).length === 2 && hashArgument !== hashEnv)
  ) {
    console.error("conflicting private classification inputs");
    process.exit(2);
  }
  const previousDictionaryRevision = priorArgument ?? priorEnv;
  const expectedClassificationSha256 = hashArgument ?? hashEnv;
  if (
    !/^[a-f0-9]{40}$/u.test(previousDictionaryRevision ?? "") ||
    !/^[a-f0-9]{64}$/u.test(expectedClassificationSha256 ?? "")
  ) {
    console.error(
      "private validation requires an explicit prior dictionary revision and current raw dictionary hash",
    );
    process.exit(2);
  }
  const contentRoot = rootFlag >= 0 ? path.resolve(rootValue) : CONTENT_ROOT;
  const result = validate({
    sourceRoot,
    contentRoot,
    previousCommit,
    previousDictionaryRevision,
    expectedClassificationSha256,
  });
  if (
    result.errors.length === 0 &&
    (process.argv.includes("--publish-readiness") ||
      process.argv.includes("--strict-publish-readiness"))
  ) {
    const authorities = loadContentAuthorities({
      sourceRoot,
      contentRoot,
      previousDictionaryRevision,
      expectedClassificationSha256,
      verifyHistorical: true,
    });
    const readinessErrors = validatePublishReadiness({
      authorities,
      contentRoot,
      files: ["content/collections", "content/entries"].flatMap((root) =>
        collectMarkdownFiles(path.join(contentRoot, path.basename(root))),
      ),
    });
    if (readinessErrors.length > 0) {
      console.error("\n--- Publish Boundary Errors ---");
      readinessErrors.forEach((error) => console.error(error));
      process.exitCode = 1;
    } else {
      console.log("Publish boundary validation PASSED.");
    }
  }
}

export function auditPublicReviewChanges({
  repoRoot = REPO_ROOT,
  contentRoot = path.join(repoRoot, "content"),
  previousCommit,
} = {}) {
  const warnings = [];
  if (previousCommit === undefined) return { warnings, errors: [], reviewComparison: "unobserved" };
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")),
  );
  const git = (args) =>
    execFileSync("git", ["--no-optional-locks", "-C", repoRoot, ...args], {
      encoding: "utf8",
      env,
      timeout: 30000,
      stdio: ["ignore", "pipe", "pipe"],
    });
  try {
    if (
      !/^[a-f0-9]{40}$/u.test(previousCommit) ||
      git(["rev-parse", "--verify", `${previousCommit}^{commit}`]).trim() !== previousCommit
    )
      throw new Error("invalid base");
    const paths = new Set(
      git(["ls-tree", "-r", "--name-only", "-z", previousCommit, "--", "content"])
        .split("\0")
        .filter(Boolean),
    );
    for (const file of collectMarkdownFiles(contentRoot)) {
      const rel = path.relative(repoRoot, file).replaceAll("\\", "/");
      if (!rel.startsWith("content/") || !paths.has(rel)) continue;
      const current = parsePublicDocument(fs.readFileSync(file, "utf8"), rel);
      if (current.data.draft !== false || !String(current.data.type ?? "").startsWith("content/"))
        continue;
      const prior = parsePublicDocument(git(["show", `${previousCommit}:${rel}`]), rel);
      if (
        prior.data.draft !== false ||
        !["content/blog", "content/til", "content/topic"].includes(prior.data.type)
      )
        continue;
      warnings.push(
        ...reviewChangeWarnings({
          body: current.content,
          meta: current.data,
          previous: { body: prior.content, meta: prior.data },
        }).map((warning) => ({ ...warning, path: rel })),
      );
    }
    return { warnings, errors: [], reviewComparison: `observed:${previousCommit}` };
  } catch {
    return {
      warnings: [],
      errors: ["[REVIEW_COMPARISON] pinned previous snapshot lookup failed"],
      reviewComparison: "failed",
    };
  }
}
