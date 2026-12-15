import { REPO_ROOT, WEB_ROOT } from "../lib/workspace/repository-layout.mjs";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

import { generateRouteMap } from "../../src/lib/indexer.ts";

const OUTPUT_FILE = path.resolve(WEB_ROOT, "src/generated/route-map.json");
const PRETTIER_BIN = path.resolve(
  WEB_ROOT,
  "node_modules/prettier/bin/prettier.cjs",
);
const PRETTIER_CONFIG = path.resolve(REPO_ROOT, ".prettierrc.json");
const PRETTIER_IGNORE = path.resolve(REPO_ROOT, ".prettierignore");

export class UsageError extends Error {}

function parseMode(args) {
  if (args.length !== 1 || !["--write", "--check"].includes(args[0])) {
    throw new UsageError("Usage: generate-route-map.mjs --write|--check");
  }
  return args[0] === "--write" ? "write" : "check";
}

function persist({ mode, outputFile, rendered }) {
  if (mode !== "check" && mode !== "write")
    throw new UsageError("use exactly --write or --check");

  function checkPath() {
    const absolute = path.resolve(outputFile);
    const parts = absolute
      .slice(path.parse(absolute).root.length)
      .split(path.sep);
    let current = path.parse(absolute).root;
    let exists = false;
    for (const [index, part] of parts.entries()) {
      current = path.join(current, part);
      let stat;
      try {
        stat = fs.lstatSync(current);
      } catch (error) {
        if (error.code === "ENOENT") continue;
        throw error;
      }
      const last = index === parts.length - 1;
      if (
        stat.isSymbolicLink() ||
        (last ? !stat.isFile() || stat.nlink !== 1 : !stat.isDirectory())
      )
        throw new Error("Unsafe generated output path");
      if (last) exists = true;
    }
    return exists;
  }

  const current = checkPath() ? fs.readFileSync(outputFile, "utf8") : null;
  const changed = current !== rendered;
  if (mode === "check" || !changed) return { changed };
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  checkPath();
  const temporary = path.join(
    path.dirname(outputFile),
    `.${path.basename(outputFile)}.${randomUUID()}.tmp`,
  );
  let created = false;
  try {
    const fd = fs.openSync(temporary, "wx");
    created = true;
    try {
      fs.writeFileSync(fd, rendered, "utf8");
    } finally {
      fs.closeSync(fd);
    }
    checkPath();
    fs.renameSync(temporary, outputFile);
    created = false;
  } finally {
    if (created) fs.unlinkSync(temporary);
  }
  return { changed };
}

export function formatRouteMap({
  outputFile,
  routeMap,
  prettierBin = PRETTIER_BIN,
  configFile = PRETTIER_CONFIG,
  ignoreFile = PRETTIER_IGNORE,
}) {
  const formatted = spawnSync(
    process.execPath,
    [
      prettierBin,
      "--config",
      configFile,
      "--ignore-path",
      ignoreFile,
      "--stdin-filepath",
      outputFile,
    ],
    {
      input: `${JSON.stringify(routeMap, null, 2)}\n`,
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
    },
  );
  if (formatted.error) throw formatted.error;
  if (formatted.status !== 0) {
    throw new Error(formatted.stderr || "Route map formatting failed.");
  }
  return formatted.stdout;
}

export function runRouteMap({
  mode = /** @type {"write" | "check" | undefined} */ (undefined),
  outputFile = OUTPUT_FILE,
  generate = generateRouteMap,
  format = formatRouteMap,
  log = console.log,
} = {}) {
  const routeMap = generate();
  const result = persist({
    mode,
    outputFile,
    rendered: format({ outputFile, routeMap }),
  });
  log(`Route map ${result.changed ? "is stale" : "is current"}.`);
  return result;
}

export function runRouteMapCli({
  args = process.argv.slice(2),
  reportError = console.error,
} = {}) {
  try {
    const mode = parseMode(args);
    const { changed } = runRouteMap({ mode });
    if (mode === "check" && changed) {
      reportError(
        "src/generated/route-map.json is stale. Run npm run generate-route-map.",
      );
      return 1;
    }
    return 0;
  } catch (error) {
    reportError(error.message);
    return error instanceof UsageError ? 2 : 1;
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.exit(runRouteMapCli());
}
