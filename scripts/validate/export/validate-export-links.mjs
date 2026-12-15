import fs from "node:fs/promises";
import { constants } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { isIP } from "node:net";
import { fileURLToPath } from "node:url";
import { assertSafeAssetPath } from "../../build/asset-copy-path.mjs";
import { readExportFile } from "./export-file.mjs";
import {
  publicBoundaryContext,
  repositoryReferenceReasons,
} from "../../lib/content/public-content-boundary.mjs";

const scriptPath = fileURLToPath(import.meta.url);
const defaultOutDir = path.resolve(path.dirname(scriptPath), "../../../out");
const defaultSourceRoot = path.resolve(path.dirname(scriptPath), "../../..");
const privateDictionaryPath =
  "config/content/content-classification-dictionary.json";
const exportOrigin = "https://static-export.local";
const hrefPattern = /\bhref\s*=\s*(["'])(.*?)\1/gi;

function toPublicFilePath(rootDir, filePath) {
  const relative = path.relative(path.resolve(rootDir), path.resolve(filePath));
  return `/${relative.split(path.sep).join("/")}`;
}

export function routePathFromHtmlFile(rootDir, filePath) {
  const publicFilePath = toPublicFilePath(rootDir, filePath);
  if (publicFilePath === "/index.html") return "/";
  if (publicFilePath.endsWith("/index.html")) {
    return publicFilePath.slice(0, -"index.html".length);
  }
  return publicFilePath;
}

async function collectFiles(directory) {
  assertSafeAssetPath(directory, true);
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFiles(entryPath)));
    } else if (entry.isFile()) {
      files.push(entryPath);
    } else {
      throw new Error("Export contains an unsupported directory entry.");
    }
  }

  return files;
}

function decodeHtmlAttribute(value) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&#38;", "&")
    .replaceAll("&#x26;", "&");
}

function normalizePublicPath(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function resolveInternalTarget(href, sourceRoute) {
  const decodedHref = decodeHtmlAttribute(href.trim());
  if (
    decodedHref.startsWith("#") ||
    /^(?:data|javascript|mailto|sms|tel):/i.test(decodedHref)
  ) {
    return null;
  }

  let target;
  try {
    target = new URL(decodedHref, `${exportOrigin}${sourceRoute}`);
  } catch {
    return null;
  }
  if (target.origin !== exportOrigin) return null;

  return normalizePublicPath(target.pathname);
}

export async function collectBrokenInternalLinks(rootDir = defaultOutDir) {
  const absoluteRoot = path.resolve(rootDir);
  const files = await collectFiles(absoluteRoot);
  const htmlFiles = files.filter((filePath) => filePath.endsWith(".html"));
  const publishedPaths = new Set(
    files.map((filePath) =>
      normalizePublicPath(toPublicFilePath(absoluteRoot, filePath)),
    ),
  );

  for (const htmlFile of htmlFiles) {
    publishedPaths.add(
      normalizePublicPath(routePathFromHtmlFile(absoluteRoot, htmlFile)),
    );
  }

  const broken = new Map();
  for (const htmlFile of htmlFiles) {
    const source = routePathFromHtmlFile(absoluteRoot, htmlFile);
    const html = (await readExportFile(htmlFile)).toString("utf8");

    for (const match of html.matchAll(hrefPattern)) {
      const target = resolveInternalTarget(match[2], source);
      if (target === null || publishedPaths.has(target)) continue;
      broken.set(`${source}\u0000${target}`, { source, target });
    }
  }

  return [...broken.values()].sort(
    (left, right) =>
      left.source.localeCompare(right.source) ||
      left.target.localeCompare(right.target),
  );
}

const vaultRootPathPattern =
  /(?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets)\/[^\s<>"'`)\\\ufffd]*/giu;

function isLocalHost(hostname) {
  if (/(?:^|\.)(?:localhost|local|internal)$/iu.test(hostname)) return true;
  const version = isIP(hostname);
  if (version === 4) {
    const [a, b] = hostname.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  return version === 6 && /^(?:::|f[cd]|fe[89ab])/iu.test(hostname);
}

function decodeVaultPathForms(value) {
  let decoded = value;
  for (let index = 0; index <= 8; index += 1) {
    const next = decoded
      .replace(/(?:%[a-f\d]{2})+/giu, (encoded) => {
        try {
          return decodeURIComponent(encoded);
        } catch {
          return Buffer.from(encoded.replaceAll("%", ""), "hex")
            .toString("utf8")
            .replaceAll("\ufffd", "?");
        }
      })
      .replace(
        /&#(?:x([a-f\d]{1,6})|([0-9]{1,7}));/giu,
        (entity, hex, decimal) => {
          const codePoint = Number.parseInt(hex ?? decimal, hex ? 16 : 10);
          return codePoint <= 0x10ffff
            ? String.fromCodePoint(codePoint)
            : entity;
        },
      )
      .replace(
        /&(sol|bsol|percnt|lowbar);/giu,
        (_, name) =>
          ({ sol: "/", bsol: "\\", percnt: "%", lowbar: "_" })[
            name.toLowerCase()
          ],
      )
      .replace(/\\u([a-f\d]{4})/giu, (_, digits) =>
        String.fromCharCode(Number.parseInt(digits, 16)),
      )
      .replace(/\\+\//gu, "/")
      .replace(/\\+/gu, "/");
    if (next === decoded) break;
    if (index === 8)
      throw new Error("Encoded reference exceeds normalization limit.");
    decoded = next;
  }
  return decoded;
}

// No exported page or RSC payload names a private Vault path or provenance.
async function scanVaultPathLeaks(
  rootDir = defaultOutDir,
  { privateMarkers = [], knownPrivatePaths, boundaryContext = null } = {},
) {
  if (
    !Array.isArray(privateMarkers) ||
    privateMarkers.some((value) => typeof value !== "string" || !value)
  ) {
    throw new TypeError("Private provenance markers must be nonempty strings.");
  }
  const normalizedMarkers = privateMarkers.map(decodeVaultPathForms);
  if (
    knownPrivatePaths !== undefined &&
    (!Array.isArray(knownPrivatePaths) ||
      knownPrivatePaths.some((value) => typeof value !== "string" || !value))
  )
    throw new TypeError("Invalid private path inventory.");
  const privatePaths =
    knownPrivatePaths === undefined
      ? null
      : new Set(knownPrivatePaths.map((value) => value.toLowerCase()));
  const markerPattern = normalizedMarkers.length
    ? new RegExp(
        normalizedMarkers
          .map((marker) => marker.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&"))
          .join("|"),
        "u",
      )
    : null;
  const absoluteRoot = path.resolve(rootDir);
  const files = (await collectFiles(absoluteRoot)).sort();
  const leaks = [];
  for (const filePath of files) {
    const file = toPublicFilePath(absoluteRoot, filePath).slice(1);
    const filename = decodeVaultPathForms(file);
    const bytes = await readExportFile(filePath);
    const evenBytes = bytes.subarray(0, bytes.length - (bytes.length % 2));
    const swapped = Buffer.from(evenBytes).swap16();
    const contents = [
      bytes.toString("utf8"),
      bytes.toString("utf16le"),
      swapped.toString("utf16le"),
    ].map(decodeVaultPathForms);
    const matches = new Set([
      ...(filename.match(vaultRootPathPattern) ?? []),
      ...contents.flatMap((text) => {
        const localSpans =
          privatePaths === null
            ? []
            : [
                ...text.matchAll(
                  /(?:file|obsidian):(?:\s*https?:\/\/[^\s<>"'`)]*|\s*\/[^\r\n<>"'`)]*|[^\s<>"'`)][^\r\n<>"'`)]*|)/giu,
                ),
              ].map((match) => ({
                start: match.index,
                end: match.index + match[0].length,
              }));
        let spanIndex = 0;
        const eligibleText =
          privatePaths === null
            ? text
            : text.replace(
                /https?:\/\/[^\s<>"'`)\\\ufffd]+/giu,
                (candidate, offset) => {
                  try {
                    while (
                      spanIndex < localSpans.length &&
                      localSpans[spanIndex].end < offset
                    )
                      spanIndex += 1;
                    if (
                      (spanIndex < localSpans.length &&
                        localSpans[spanIndex].start <= offset &&
                        offset <= localSpans[spanIndex].end) ||
                      (offset > 0 && /[a-z0-9+._:-]/iu.test(text[offset - 1]))
                    )
                      return candidate;
                    const url = new URL(candidate);
                    const hostname = url.hostname
                      .replace(/^\[|\]$/gu, "")
                      .replace(/\.$/u, "");
                    if (
                      !hostname ||
                      isLocalHost(hostname) ||
                      /(?:file|obsidian):/iu.test(candidate)
                    )
                      return candidate;
                    const normalizedLocator = decodeVaultPathForms(
                      `${url.pathname}${url.search}${url.hash}`,
                    );
                    const references = normalizedLocator.matchAll(
                      /(?:^|[/?#=&])((?:00_System|10_Inbox|20_ZK|30_PARA|40_Journal|50_Calendar|60_Assets)\/)/giu,
                    );
                    for (const match of references) {
                      const reference = normalizedLocator
                        .slice(match.index + match[0].length - match[1].length)
                        .toLowerCase();
                      for (let end = 1; end <= reference.length; end += 1) {
                        if (
                          (end === reference.length ||
                            "/?#&".includes(reference[end])) &&
                          privatePaths.has(
                            path.posix.normalize(reference.slice(0, end)),
                          )
                        )
                          return candidate;
                      }
                    }
                    return "";
                  } catch {
                    return candidate;
                  }
                },
              );
        return eligibleText.match(vaultRootPathPattern) ?? [];
      }),
    ]);
    if (
      markerPattern &&
      (markerPattern.test(filename) ||
        contents.some((text) => markerPattern.test(text)))
    ) {
      matches.add("[private provenance]");
    }
    // Q-04: a page may cite this repository's site, never one of its files or
    // the checkout's absolute path, even when the renderer generated it.
    // Leaks are counted per file and kind. A file already flagged as private provenance (the
    // source root is one of its markers) is not counted again as a checkout path; it still fails.
    // Every decoding is scanned, as for Vault paths, so a UTF-16 artifact is seen too.
    if (boundaryContext)
      for (const reason of new Set(
        contents.flatMap((decoded) =>
          repositoryReferenceReasons(decoded, boundaryContext),
        ),
      ))
        if (!(
          reason === "checkout-root-path" && matches.has("[private provenance]")
        ))
          matches.add(
            reason === "checkout-root-path"
              ? "[checkout path]"
              : "[repository file]",
          );
    for (const match of matches) {
      leaks.push({
        file,
        path: match,
      });
    }
  }
  return { leaks, scannedFileCount: files.length };
}

export async function collectVaultPathLeaks(rootDir = defaultOutDir, options) {
  return (await scanVaultPathLeaks(rootDir, options)).leaks;
}

function contained(root, candidate) {
  const relative = path.relative(root, candidate);
  return (
    relative === "" ||
    (!path.isAbsolute(relative) &&
      relative !== ".." &&
      !relative.startsWith(`..${path.sep}`))
  );
}

// Hash every current Permanent Markdown file and the dictionary in memory.
// Neither private input bytes nor their identifiers enter logs or output files.
async function collectPrivateSourceMarkers(sourceRoot) {
  if (typeof sourceRoot !== "string" || !path.isAbsolute(sourceRoot))
    throw new TypeError("Source root must be absolute.");
  const root = path.resolve(sourceRoot);
  assertSafeAssetPath(root, true);
  const rootInfo = await fs.lstat(root);
  if (rootInfo.isSymbolicLink() || !rootInfo.isDirectory())
    throw new TypeError("Source root must be a regular directory.");
  const realRoot = await fs.realpath(root);

  async function checkedEntry(candidate) {
    if (!contained(root, candidate))
      throw new TypeError("Invalid source entry.");
    const info = await fs.lstat(candidate);
    if (
      info.isSymbolicLink() ||
      (!info.isDirectory() && !info.isFile()) ||
      (info.isFile() && info.nlink !== 1) ||
      !contained(realRoot, await fs.realpath(candidate))
    )
      throw new TypeError("Invalid source entry.");
    return info;
  }

  async function checkedPath(relative) {
    let candidate = root;
    for (const segment of relative.split("/")) {
      candidate = path.join(candidate, segment);
      await checkedEntry(candidate);
    }
    return candidate;
  }

  const markers = new Set([root, realRoot].map(decodeVaultPathForms));
  const knownPrivatePaths = [];
  let sourceInputCount = 0;
  async function addFile(file) {
    const handle = await fs.open(
      file,
      constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0),
    );
    try {
      const opened = await handle.stat();
      if (!opened.isFile() || opened.nlink !== 1)
        throw new TypeError("Invalid source file.");
      const bytes = await handle.readFile();
      const after = await checkedEntry(file);
      if (
        opened.dev !== after.dev ||
        opened.ino !== after.ino ||
        opened.size !== after.size ||
        opened.mtimeMs !== after.mtimeMs
      )
        throw new TypeError("Source changed during validation.");
      markers.add(createHash("sha256").update(bytes).digest("hex"));
      sourceInputCount += 1;
    } finally {
      await handle.close();
    }
  }

  async function walk(directory) {
    const entries = (await fs.readdir(directory, { withFileTypes: true })).sort(
      (left, right) => left.name.localeCompare(right.name, "en"),
    );
    for (const entry of entries) {
      const candidate = path.join(directory, entry.name);
      const info = await checkedEntry(candidate);
      if (info.isDirectory()) await walk(candidate);
      else if (/\.md$/iu.test(entry.name)) await addFile(candidate);
    }
  }

  // This repository holds no Vault; a private source checkout that has one is
  // still read for its note markers.
  let permanent = null;
  try {
    permanent = await checkedPath("20_ZK/23_Permanent");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  if (permanent) {
    if (!(await checkedEntry(permanent)).isDirectory())
      throw new TypeError("Invalid Permanent source directory.");
    await walk(permanent);
  }
  const dictionary = await checkedPath(privateDictionaryPath);
  await addFile(dictionary);
  async function walkNames(directory) {
    for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
      const candidate = path.join(directory, entry.name);
      const info = await checkedEntry(candidate);
      if (info.isDirectory()) await walkNames(candidate);
      else
        knownPrivatePaths.push(
          path.relative(root, candidate).split(path.sep).join("/"),
        );
    }
  }
  for (const name of [
    "00_System",
    "10_Inbox",
    "20_ZK",
    "30_PARA",
    "40_Journal",
    "50_Calendar",
    "60_Assets",
  ]) {
    const candidate = path.join(root, name);
    try {
      await checkedEntry(candidate);
    } catch (error) {
      if (error.code === "ENOENT") continue;
      throw error;
    }
    await walkNames(candidate);
  }
  return { privateMarkers: [...markers], knownPrivatePaths, sourceInputCount };
}

function cliInputs(args, env) {
  let outDir;
  let explicitRoot;
  let profile;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--profile") {
      if (
        profile !== undefined ||
        !["development", "production"].includes(args[index + 1])
      )
        throw new TypeError("Invalid profile.");
      profile = args[++index];
    } else if (argument === "--source-root") {
      if (explicitRoot !== undefined || !args[index + 1])
        throw new TypeError("Invalid source root argument.");
      explicitRoot = args[++index];
    } else if (argument.startsWith("-") || outDir !== undefined) {
      throw new TypeError("Invalid artifact arguments.");
    } else outDir = argument;
  }
  if (profile && env.BLOG_ENV && env.BLOG_ENV !== profile)
    throw new TypeError("Conflicting profile.");
  const envRoot = env.CONTENT_SOURCE_ROOT;
  for (const root of [explicitRoot, envRoot])
    if (root !== undefined && !path.isAbsolute(root))
      throw new TypeError("Source root must be absolute.");
  if (
    explicitRoot !== undefined &&
    envRoot !== undefined &&
    path.relative(path.resolve(explicitRoot), path.resolve(envRoot)) !== ""
  )
    throw new TypeError("Conflicting source roots.");
  return {
    outDir: outDir === undefined ? defaultOutDir : path.resolve(outDir),
    sourceRoot: explicitRoot ?? envRoot ?? defaultSourceRoot,
    profile,
  };
}

async function main() {
  const { outDir, sourceRoot, profile } = cliInputs(
    process.argv.slice(2),
    process.env,
  );
  const { privateMarkers, knownPrivatePaths, sourceInputCount } =
    await collectPrivateSourceMarkers(sourceRoot);
  const broken = await collectBrokenInternalLinks(outDir);
  const { leaks, scannedFileCount } = await scanVaultPathLeaks(outDir, {
    privateMarkers,
    knownPrivatePaths,
    boundaryContext: publicBoundaryContext(sourceRoot),
  });
  if (profile) {
    if (
      (await fs.realpath(sourceRoot)) !== (await fs.realpath(defaultSourceRoot))
    )
      throw new TypeError(
        "Profile source root differs from validator checkout.",
      );
    const { validateExportProfile } = await import("./export-profile.mjs");
    const routeMapPath = path.join(sourceRoot, "src/generated/route-map.json");
    assertSafeAssetPath(routeMapPath);
    const routeMap = JSON.parse(
      (await readExportFile(routeMapPath)).toString("utf8"),
    );
    const receipt = await validateExportProfile({
      contentRoot: path.join(sourceRoot, "content"),
      routeMap,
      exportDir: outDir,
      profile,
    });
    console.log(
      `Publication identity: ${receipt.sourceCount} sources, ${receipt.selectedCount} selected, ${receipt.searchCount} search entries; scope ${receipt.scope}.`,
    );
    const { validateExportProjection } =
      await import("./export-projection.mjs");
    const { loadSiteConfig } =
      await import("../../../src/lib/config/site-config-loader.ts");
    const projection = await validateExportProjection({
      exportDir: outDir,
      expectations: receipt.expectations,
      expectedOrigin: loadSiteConfig({ env: profile }).baseURL,
    });
    console.log(
      `Publication projection: ${projection.sitemapCount} sitemap entries; ${projection.selectedSourceCount} selected pages; ${projection.imageReferences} image references.`,
    );
    if (profile === "production") {
      const { validateDraftRsc } = await import("./export-rsc-drafts.mjs");
      const draftRsc = await validateDraftRsc({
        contentRoot: path.join(sourceRoot, "content"),
        publicConfigRoot: path.join(sourceRoot, "config"),
        exportDir: outDir,
        routeMap,
        expectations: receipt.expectations,
        profile,
      });
      console.log(
        `Draft text probes: ${draftRsc.excludedSources} excluded sources, ${draftRsc.sourcesWithProbes} with probes, ${draftRsc.holdSources} HOLD, ${draftRsc.ambiguousSources} shared-text overlaps, ${draftRsc.rscFiles} RSC text files, ${draftRsc.htmlFiles} HTML files, ${draftRsc.leaks} affected sources.`,
      );
      console.log(
        "Draft probe limits: cross-token and non-plain-text content NOT_RUN.",
      );
      if (draftRsc.leaks > 0) {
        console.error(`DRAFT_RSC_LEAK: ${draftRsc.leaks}`);
        process.exitCode = 1;
      }
    } else {
      console.log("Draft RSC probes: NOT_RUN (development profile).");
    }
    console.log(
      "Publication output completeness: NOT_RUN (RSC contents, full assets and app routes).",
    );
  } else
    console.log(
      "Publication identity validation: NOT_RUN (profile not specified).",
    );
  console.log(
    `Private provenance validation: ${sourceInputCount} source input(s), ${scannedFileCount} artifact file(s), ${leaks.length} private leak(s).`,
  );
  if (leaks.length > 0) {
    console.error(
      `Vault path check failed: ${leaks.length} private path(s) in the export.`,
    );
    const countsByFile = new Map();
    for (const leak of leaks) {
      countsByFile.set(leak.file, (countsByFile.get(leak.file) ?? 0) + 1);
    }
    for (const [index, [, count]] of [...countsByFile].entries()) {
      if (index === 100) break;
      console.error(`- file #${index + 1}: ${count} private path(s)`);
    }
    process.exitCode = 1;
  }

  if (broken.length === 0) {
    console.log("Internal link validation passed: 0 broken destinations.");
    return;
  }

  console.error(
    `Internal link validation failed: ${broken.length} broken source/destination pairs.`,
  );
  console.error(
    `- ${Math.min(broken.length, 100)} pair(s) shown by count only`,
  );
  if (broken.length > 100) {
    console.error(`- … ${broken.length - 100} more`);
  }
  process.exitCode = 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === scriptPath) {
  try {
    await main();
  } catch {
    console.error(
      "Artifact validation failed: invalid inputs or unable to read source/export.",
    );
    process.exitCode = 1;
  }
}
