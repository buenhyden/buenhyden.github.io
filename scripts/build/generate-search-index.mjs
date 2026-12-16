import {
  WEB_ROOT as webDir,
  CONTENT_ROOT as contentDir,
} from "../lib/workspace/repository-layout.mjs";
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { readContainedAsset } from "../../src/lib/media/asset-path.ts";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";
import {
  selectCommonSearchMedia,
  projectPublicThumbnail,
} from "../lib/media/common-search-media.mjs";

import {
  isNodeSelected,
  resolveEditorialProfile,
  selectContent,
} from "../lib/content/content-selection.mjs";
import { publicContentReferenceErrors } from "../lib/content/public-content-boundary.mjs";
import {
  parseContentSource,
  normalizeSourceDate,
} from "../../src/lib/content/content-date-policy.ts";
import { processThumbnail } from "../../src/lib/indexer.ts";
import { selectDiscoverableNodes } from "./discovery-index-policy.mjs";
import { getDefaultLanguage } from "../lib/utils.mjs";
import {
  buildWikilinkIndex,
  resolveWikilink,
  wikilinksToText,
} from "../lib/content/wikilinks.mjs";
import {
  canonicalFormFields,
  loadClassificationDictionary,
  viewsForAreas,
} from "../lib/content/classification-dictionary.mjs";
import { createCheckedAreaProjection } from "../lib/content/checked-classification-assignment.mjs";

const routeMapPath = path.join(webDir, "src", "generated", "route-map.json");
const publicDir = path.join(webDir, "public");

const maskPrivatePaths = (text) =>
  text.replace(
    /(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar)\/[^\s<>"'`)]*/giu,
    "[internal reference]",
  );

function resolveEnv() {
  return resolveEditorialProfile(process.env);
}

function resolveSourcePath(sourcePath, contentRoot) {
  if (
    typeof sourcePath !== "string" ||
    path.isAbsolute(sourcePath) ||
    path.win32.isAbsolute(sourcePath) ||
    sourcePath.includes("\\") ||
    sourcePath.includes(":") ||
    sourcePath
      .split("/")
      .some((part) => !part || part === "." || part === "..") ||
    path.extname(sourcePath) !== ".md"
  )
    throw new Error("Search source must be a relative Markdown path");

  assertSafeAssetPath(contentRoot, true);
  const root = fs.realpathSync(contentRoot);
  let current = root;
  for (const [index, part] of sourcePath.split("/").entries()) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current);
    if (
      stat.isSymbolicLink() ||
      (index < sourcePath.split("/").length - 1
        ? !stat.isDirectory()
        : !stat.isFile())
    ) {
      throw new Error(
        "Search source must be a regular Markdown file without links",
      );
    }
  }
  const relative = path.relative(root, fs.realpathSync(current));
  if (
    !relative ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  )
    throw new Error("Search source is outside the content root");
  return current;
}

function readSource(sourcePath, contentRoot) {
  const filePath = resolveSourcePath(sourcePath, contentRoot);
  const before = fs.lstatSync(filePath);
  if (!before.isFile() || before.nlink !== 1)
    throw new Error(
      "Search source must be a regular Markdown file without links",
    );
  const fd = fs.openSync(
    filePath,
    fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
  );
  try {
    const opened = fs.fstatSync(fd);
    const current = fs.lstatSync(resolveSourcePath(sourcePath, contentRoot));
    if (
      !opened.isFile() ||
      opened.nlink !== 1 ||
      [before, current].some(
        (stat) =>
          stat.nlink !== 1 ||
          stat.dev !== opened.dev ||
          stat.ino !== opened.ino,
      )
    )
      throw new Error("Search source changed before reading");
    const source = fs.readFileSync(fd, "utf8");
    const after = fs.lstatSync(resolveSourcePath(sourcePath, contentRoot));
    const finalOpened = fs.fstatSync(fd);
    if (
      [after, finalOpened].some(
        (stat) =>
          !stat.isFile() ||
          stat.nlink !== 1 ||
          stat.dev !== opened.dev ||
          stat.ino !== opened.ino ||
          stat.size !== opened.size ||
          stat.mtimeMs !== opened.mtimeMs,
      )
    )
      throw new Error("Search source changed while reading");
    // Refuse gray-matter language selectors before dispatching any engine.
    if (!/^(?:\uFEFF)?---\r?\n/u.test(source))
      throw new Error("Search source requires YAML frontmatter opening");
    if (publicContentReferenceErrors(source, `content/${sourcePath}`).length)
      throw new Error("Search source violates the public content boundary");
    return { filePath, ...parseContentSource(source, `content/${sourcePath}`) };
  } finally {
    fs.closeSync(fd);
  }
}

export function writeSearchIndex(output, entries) {
  const temporary = `${output}.${randomUUID()}.tmp`;
  assertSafeAssetPath(path.dirname(output), true);
  assertSafeAssetPath(output);
  assertSafeAssetPath(temporary);
  try {
    fs.writeFileSync(temporary, JSON.stringify(entries, null, 2), {
      flag: "wx",
    });
    assertSafeAssetPath(output);
    assertSafeAssetPath(temporary);
    fs.renameSync(temporary, output);
  } finally {
    if (fs.existsSync(temporary)) fs.unlinkSync(temporary);
  }
}

/**
 * Build the search entries for one editorial profile from the route map.
 * @param {Record<string, any>} routeMap
 * @param {{profile: "development" | "production", contentRoot?: string, projectArea?: Function}} options
 */
export function buildSearchIndex(
  routeMap,
  { profile, contentRoot = contentDir, projectArea },
) {
  if (profile !== "development" && profile !== "production")
    throw new TypeError("Search profile must be development or production");
  assertSafeAssetPath(contentRoot, true);
  if (!fs.statSync(contentRoot).isDirectory())
    throw new TypeError("Search content root must be a directory");
  const classificationDictionary = loadClassificationDictionary();
  const candidates = selectDiscoverableNodes(routeMap, {
    profile: "development",
    excludedSections: ["about"],
  });
  const fields = [
    "type",
    "title",
    "description",
    "draft",
    "date",
    "content_kind",
    "content_subkind",
    "categories",
    "tags",
    "domain",
    "thumbnail",
    "thumbnail_source",
    "thumbnail_origin",
    "thumbnail_alt",
    "zk_sources",
    "url",
    "slug",
    "locale",
  ];
  const sources = new Map();
  for (const node of candidates) {
    const source = readSource(node.sourcePath, contentRoot);
    const fresh = { ...source.data };
    selectContent(fresh, {
      profile: "development",
      sourcePath: `content/${node.sourcePath}`,
    });
    fresh.date = normalizeSourceDate(fresh, node.sourcePath);
    fresh.thumbnail = processThumbnail(
      fresh,
      node.routePath,
      node.mediaBasePath,
    );
    const projection = (meta) =>
      Object.fromEntries(
        fields
          .filter((field) => meta[field] !== undefined)
          .map((field) => [field, meta[field]]),
      );
    if (!isDeepStrictEqual(projection(fresh), projection(node.meta)))
      throw new Error(
        "Search source metadata differs from route map; regenerate it",
      );
    sources.set(node, source);
  }
  const nodes = candidates.filter((node) => isNodeSelected(node, profile));

  // Wikilinks carry the text the page shows.
  const wikilinkIndex = buildWikilinkIndex(routeMap, {
    defaultLang: getDefaultLanguage(),
    profile,
  });

  return nodes.map((node) => {
    const { filePath, content: sourceContent } = sources.get(node);
    const content = wikilinksToText(
      sourceContent,
      (inner) =>
        resolveWikilink(inner, wikilinkIndex, { lang: node.lang }).text,
    );

    let knowledgeAreas = [];
    let views = [];
    const form = canonicalFormFields(
      classificationDictionary,
      node.meta.content_kind,
      node.meta.content_subkind,
    );
    if (node.segments[0] === "posts") {
      if (!form.contentKind)
        throw new Error("Search source has no registered form");
      projectArea ??= createCheckedAreaProjection(classificationDictionary);
      const assignment = projectArea(
        Array.isArray(node.meta.zk_sources) &&
          typeof node.meta.zk_sources[0] === "string"
          ? node.meta.zk_sources[0]
          : undefined,
        `content/${node.sourcePath}`,
      );
      const sourceAreas = node.meta.categories;
      const primary = classificationDictionary.knowledge_areas.find(
        (area) => area.slug === sourceAreas?.[0],
      );
      if (!primary)
        throw new Error("Search source has no registered primary Area");
      if (!assignment) {
        if (node.meta.draft !== true)
          throw new Error(
            "Published search entry has no checked Area assignment",
          );
        knowledgeAreas = [primary.slug];
      } else {
        const ids = [
          assignment.primary_area,
          ...(assignment.related_areas ?? []),
        ];
        knowledgeAreas = ids.map((id) => {
          const area = classificationDictionary.knowledge_areas.find(
            (candidate) => candidate.id === id,
          );
          if (!area) throw new Error("Unknown assigned search Area");
          return area.slug;
        });
        if (
          knowledgeAreas[0] !== primary.slug ||
          sourceAreas.some((area) => !knowledgeAreas.includes(area))
        )
          throw new Error("Search source Area differs from checked assignment");
        views = viewsForAreas(classificationDictionary, ids);
      }
    }

    return {
      title: maskPrivatePaths(
        node.meta.title || path.basename(filePath, ".md"),
      ),
      description: maskPrivatePaths(node.meta.description || ""),
      content: maskPrivatePaths(content),
      url: node.routePath,
      urlPath: node.routePath,
      section: node.segments[0] || "archive",
      lang: node.lang,
      // Media is attached from this same selected corpus before the atomic write.
      // Legacy ten-kind frontmatter is indexed as its canonical form.
      ...form,
      date: node.meta.date ? String(node.meta.date) : undefined,
      categories: node.meta.categories || [],
      knowledgeArea: knowledgeAreas[0],
      knowledgeAreas,
      views,
      tags: node.meta.tags || [],
      segments: node.segments,
    };
  });
}

export async function attachSearchMedia(
  entries,
  routeMap,
  { publicRoot = publicDir, mediaRecords },
) {
  const seen = new Set();
  const measured = new Map();
  const output = [];
  for (const entry of entries) {
    const key = `${entry.lang}::${entry.urlPath}`;
    if (seen.has(key)) throw new Error("Duplicate Search media identity");
    seen.add(key);
    const node = routeMap[entry.urlPath];
    if (!node || node.routePath !== entry.urlPath || node.lang !== entry.lang)
      throw new Error("Search media identity differs from selected corpus");
    const input = {
      sourceIdentity: node.sourcePath,
      locale: entry.lang,
      form: entry.contentKind ?? null,
      role: entry.contentSubkind ?? null,
      primaryArea: entry.knowledgeArea ?? null,
      domain: node.meta.domain ?? null,
      surface: "search",
    };
    const exact = mediaRecords.find(
      ({ registration }) =>
        registration.identity &&
        Object.entries(input).every(
          ([field, value]) => registration.identity[field] === value,
        ),
    );
    const registered = exact ?? selectCommonSearchMedia(input, mediaRecords);
    const explicit = node.meta.thumbnail;
    if (explicit !== undefined && (typeof explicit !== "string" || !explicit))
      throw new TypeError("Invalid explicit Search thumbnail");
    const selected = explicit
      ? {
          src: explicit,
          alt: node.meta.thumbnail_alt ?? "",
          semanticRole: node.meta.thumbnail_alt ? "informative" : "decorative",
        }
      : registered;
    if (!selected) {
      throw new Error("Search entry has no eligible representative");
    }
    // Validate containment before reading even a registered delivered image.
    projectPublicThumbnail(
      { ...selected, width: 1, height: 1 },
      explicit ? "authored" : "registered",
    );
    const target = path.resolve(publicRoot, selected.src.slice(1));
    if (!target.startsWith(path.resolve(publicRoot) + path.sep))
      throw new TypeError("Search media escapes public root");
    assertSafeAssetPath(publicRoot, true);
    assertSafeAssetPath(target);
    if (!measured.has(target)) {
      const bytes = readContainedAsset(path.resolve(publicRoot), target);
      const { info } = await sharp(bytes)
        .raw()
        .toBuffer({ resolveWithObject: true });
      measured.set(target, { width: info.width, height: info.height });
    }
    const dimensions = measured.get(target);
    if (
      !explicit &&
      (selected.width !== dimensions.width ||
        selected.height !== dimensions.height)
    )
      throw new Error(
        "Search registered media dimensions differ from delivery",
      );
    const thumbnail = projectPublicThumbnail(
      { ...selected, ...dimensions },
      explicit ? "authored" : "registered",
    );
    output.push({ ...entry, thumbnail });
  }
  return output;
}

export function readSearchRouteMap(root, candidate) {
  return JSON.parse(readContainedAsset(root, candidate).toString("utf8"));
}

async function main() {
  if (!fs.existsSync(routeMapPath)) {
    throw new Error("Route map not found");
  }

  const routeMap = readSearchRouteMap(webDir, routeMapPath);

  console.log("Starting search index generation...");

  const { inspectCurrentMediaRegistrations } =
    await import("./current-media-registrations.mjs");

  const searchIndex = await attachSearchMedia(
    buildSearchIndex(routeMap, { profile: resolveEnv() }),
    routeMap,
    {
      mediaRecords: (await inspectCurrentMediaRegistrations()).map(
        ({ record }) => record,
      ),
    },
  );

  assertSafeAssetPath(publicDir, true);
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  writeSearchIndex(path.join(publicDir, "search-index.json"), searchIndex);

  console.log(
    `Generated search index with ${searchIndex.length} items from SSOT.`,
  );
}

export async function runSearchIndexCli({
  run = main,
  reportError = console.error,
} = {}) {
  try {
    await run();
    return 0;
  } catch {
    reportError("[SEARCH_INDEX_FAILED] Search index generation failed.");
    return 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exitCode = await runSearchIndexCli();
}
