import fs from "node:fs/promises";
import path from "node:path";
import { parseContentSource } from "../../../src/lib/content/content-date-policy.ts";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";
import { readExportFile } from "./export-file.mjs";

const utf8 = new TextDecoder("utf-8", { fatal: true });
async function readText(file) {
  return utf8.decode(await readExportFile(file));
}

// Limit this check to recognizable plain-text paragraphs: a missing candidate
// is reported as HOLD, not treated as proof that a draft cannot leak.
function normalize(value) {
  let result = value.normalize("NFC");
  for (let i = 0; i < 3; i += 1) {
    const next = result
      .replace(/\\u([a-f0-9]{4})/giu, (_, hex) =>
        String.fromCharCode(Number.parseInt(hex, 16)),
      )
      .replace(/\\(?:n|r|t)/gu, " ")
      .replace(/\\([\\"/])/gu, "$1")
      .replace(
        /&#(?:x([a-f0-9]{1,6})|([0-9]{1,7}));/giu,
        (entity, hex, decimal) => {
          const point = Number.parseInt(hex ?? decimal, hex ? 16 : 10);
          return point <= 0x10ffff ? String.fromCodePoint(point) : entity;
        },
      )
      .replace(/&(?:amp|#38|#x26);/giu, "&")
      .replace(/&(?:quot|#34|#x22);/giu, '"')
      .replace(/&(?:apos|#39|#x27);/giu, "'")
      .replace(/&nbsp;/giu, " ");
    if (next === result) break;
    result = next;
  }
  return result.normalize("NFC").replace(/\s+/gu, " ").toLocaleLowerCase("und");
}

function contained(root, relative) {
  if (
    typeof relative !== "string" ||
    !relative ||
    path.isAbsolute(relative) ||
    relative.includes("\\")
  )
    throw new TypeError("Invalid content reference.");
  const file = path.resolve(root, relative);
  const remainder = path.relative(path.resolve(root), file);
  if (
    !remainder ||
    remainder === ".." ||
    remainder.startsWith(`..${path.sep}`) ||
    path.isAbsolute(remainder)
  )
    throw new TypeError("Invalid content reference.");
  return file;
}

async function files(root, suffix) {
  const found = [];
  async function walk(dir) {
    assertSafeAssetPath(dir, true);
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const target = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(target);
      else if (entry.isFile()) {
        if (entry.name.toLowerCase().endsWith(suffix)) found.push(target);
      } else throw new TypeError("Invalid directory entry.");
    }
  }
  await walk(root);
  return found;
}

function candidates(content) {
  return content
    .split(/\n\s*\n/gu)
    .map((paragraph) => paragraph.trim())
    .filter(
      (paragraph) =>
        paragraph.length >= 80 &&
        paragraph.length <= 1000 &&
        /^[\p{L}\p{N}\p{M}\s,.!?;:'’"()-]+$/u.test(paragraph),
    )
    .map(normalize);
}

/** Limited draft-specific probes; HOLD counts drafts without a unique probe. */
export async function validateDraftRsc({
  contentRoot,
  exportDir,
  publicConfigRoot,
  routeMap,
  expectations,
  profile,
}) {
  if (
    !["production", "development"].includes(profile) ||
    !Array.isArray(expectations)
  )
    throw new TypeError("Invalid profile inputs.");
  assertSafeAssetPath(contentRoot, true);
  const selected = [],
    excluded = [];
  for (const item of expectations) {
    if (typeof item?.route !== "string" || typeof item.selected !== "boolean")
      throw new TypeError("Invalid expected source.");
    const relative = routeMap?.[item.route]?.sourcePath;
    const raw = await readText(contained(contentRoot, relative));
    const { content } = parseContentSource(raw, "content input");
    if (item.selected && !item.bucket) selected.push(content);
    else if (item.selected) continue;
    else excluded.push(content);
  }
  const config = [];
  for (const directory of ["_default", "production"]) {
    const root = path.join(publicConfigRoot, directory);
    try {
      await fs.lstat(root);
    } catch (error) {
      if (error.code !== "ENOENT" || directory === "_default") throw error;
      continue;
    }
    for (const file of await files(root, ".toml"))
      config.push(await readText(file));
  }
  const selectedParagraphs = selected.map(normalize);
  const publicConfig = config.map(normalize);
  const probes = excluded.map((content) => {
    const relevant = [...new Set(candidates(content))];
    const isShared = (probe) =>
      selectedParagraphs.some((paragraph) => paragraph.includes(probe)) ||
      publicConfig.some((text) => text.includes(probe));
    return {
      unique: relevant.filter((probe) => !isShared(probe)),
      ambiguous: relevant.filter(isShared),
    };
  });
  const rscFiles = await files(exportDir, ".txt");
  const htmlFiles = await files(exportDir, ".html");
  if (rscFiles.length === 0) throw new TypeError("No RSC files.");
  const hit = new Set(),
    ambiguousHit = new Set();
  for (const file of [...rscFiles, ...htmlFiles]) {
    const text = normalize(await readText(file));
    probes.forEach((list, index) => {
      if (!hit.has(index) && list.unique.some((probe) => text.includes(probe)))
        hit.add(index);
      if (
        !ambiguousHit.has(index) &&
        list.ambiguous.some((probe) => text.includes(probe))
      )
        ambiguousHit.add(index);
    });
  }
  const sourcesWithProbes = probes.filter(
    (list) => list.unique.length > 0,
  ).length;
  const holdSources = probes.filter(
    (list, index) => list.unique.length === 0 || ambiguousHit.has(index),
  ).length;
  return {
    excludedSources: excluded.length,
    sourcesWithProbes,
    holdSources,
    rscFiles: rscFiles.length,
    htmlFiles: htmlFiles.length,
    ambiguousSources: ambiguousHit.size,
    leaks: hit.size,
  };
}
