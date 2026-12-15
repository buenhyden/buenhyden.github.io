import {
  REPO_ROOT as repoRoot,
  WEB_ROOT as webDir,
  CONFIG_ROOT,
  CONTENT_ROOT,
} from "../lib/workspace/repository-layout.mjs";
import fs from "node:fs";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { assertSafeAssetPath } from "./asset-copy-path.mjs";

const fontsDir = path.join(webDir, "src/app/fonts");

const SOURCE_ROOTS = [CONFIG_ROOT, CONTENT_ROOT, path.join(webDir, "src")].map(
  (root) => path.relative(repoRoot, root),
);
const TEXT_EXTENSIONS = new Set([
  ".css",
  ".json",
  ".md",
  ".mdx",
  ".ts",
  ".tsx",
  ".yaml",
  ".yml",
]);
const EXCLUDED_DIRECTORIES = new Set([".next", "fonts", "node_modules", "out"]);
const FONT_TARGETS = [
  ["IBMPlexSansKR-Regular.ttf", "IBMPlexSansKR-Regular.woff2"],
  ["IBMPlexSansKR-SemiBold.ttf", "IBMPlexSansKR-SemiBold.woff2"],
  ["JetBrainsMono-Regular.ttf", "JetBrainsMono-Regular.woff2"],
  ["JetBrainsMono-SemiBold.ttf", "JetBrainsMono-SemiBold.woff2"],
  ["SourceSerif4-Variable.ttf", "SourceSerif4-Variable.woff2"],
];
const BODY_FACE_MARKER = "IBMPlexSansKR";
const MAX_FACE_BYTES = 200 * 1024;
const MAX_BODY_FACE_BYTES = 340 * 1024;
const MAX_TOTAL_FACE_BYTES = 600 * 1024;

function readFontFile(file) {
  try {
    assertSafeAssetPath(file);
    const before = fs.lstatSync(file);
    if (!before.isFile() || before.nlink !== 1) throw new Error();
    const fd = fs.openSync(
      file,
      fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
    );
    try {
      const opened = fs.fstatSync(fd);
      if (
        !opened.isFile() ||
        opened.nlink !== 1 ||
        opened.dev !== before.dev ||
        opened.ino !== before.ino
      )
        throw new Error();
      const bytes = fs.readFileSync(fd);
      const after = fs.lstatSync(file);
      if (
        !after.isFile() ||
        after.nlink !== 1 ||
        opened.dev !== after.dev ||
        opened.ino !== after.ino ||
        opened.size !== after.size ||
        opened.mtimeMs !== after.mtimeMs
      )
        throw new Error();
      return bytes;
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    throw new Error("Font file validation failed.");
  }
}

function assertFontTarget(file) {
  try {
    assertSafeAssetPath(file);
    let info;
    try {
      info = fs.lstatSync(file);
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    if (!info.isFile() || info.nlink !== 1) throw new Error();
  } catch {
    throw new Error("Font file validation failed.");
  }
}

export function collectRequiredCodePoints(
  roots = SOURCE_ROOTS.map((root) => path.join(repoRoot, root)),
) {
  const codePoints = new Set();

  const visit = (entryPath, realRoot) => {
    assertSafeAssetPath(entryPath, true);
    const relative = path.relative(realRoot, fs.realpathSync(entryPath));
    if (
      path.isAbsolute(relative) ||
      relative === ".." ||
      relative.startsWith(`..${path.sep}`)
    )
      throw new Error("Invalid font input directory.");
    for (const entry of fs.readdirSync(entryPath, { withFileTypes: true })) {
      if (EXCLUDED_DIRECTORIES.has(entry.name)) continue;

      const absolutePath = path.join(entryPath, entry.name);
      if (entry.isSymbolicLink()) throw new Error("Invalid font input entry.");
      if (entry.isDirectory()) {
        visit(absolutePath, realRoot);
        continue;
      }
      if (!TEXT_EXTENSIONS.has(path.extname(entry.name))) continue;
      assertSafeAssetPath(absolutePath);
      const before = fs.lstatSync(absolutePath);
      if (!before.isFile() || before.nlink !== 1)
        throw new Error("Invalid font input file.");
      const actual = path.relative(realRoot, fs.realpathSync(absolutePath));
      if (
        path.isAbsolute(actual) ||
        actual === ".." ||
        actual.startsWith(`..${path.sep}`)
      )
        throw new Error("Invalid font input file.");
      const fd = fs.openSync(
        absolutePath,
        fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0),
      );
      let content;
      try {
        const opened = fs.fstatSync(fd);
        if (
          !opened.isFile() ||
          opened.nlink !== 1 ||
          opened.dev !== before.dev ||
          opened.ino !== before.ino
        )
          throw new Error("Invalid font input file.");
        content = fs.readFileSync(fd, "utf8");
        const after = fs.lstatSync(absolutePath);
        if (
          !after.isFile() ||
          after.nlink !== 1 ||
          opened.dev !== after.dev ||
          opened.ino !== after.ino ||
          opened.size !== after.size ||
          opened.mtimeMs !== after.mtimeMs
        )
          throw new Error("Font input changed during reading.");
      } finally {
        fs.closeSync(fd);
      }
      for (const character of content) {
        const codePoint = character.codePointAt(0);
        if (
          codePoint !== undefined &&
          codePoint >= 0x20 &&
          codePoint !== 0x7f
        ) {
          codePoints.add(codePoint);
        }
      }
    }
  };

  try {
    for (const root of roots) {
      assertSafeAssetPath(root, true);
      visit(root, fs.realpathSync(root));
    }
  } catch {
    throw new Error("Font input validation failed.");
  }

  return [...codePoints].sort((left, right) => left - right);
}

// Reads the five committed `.woff2` outputs and the subset manifest, without
// invoking pyftsubset, so budget and staleness can be checked on every run
// without regenerating fonts.
export function checkFontDelivery() {
  const faces = FONT_TARGETS.map(([, outputName]) => {
    const content = readFontFile(path.join(fontsDir, outputName));
    return {
      file: outputName,
      bytes: content.length,
      sha256: createHash("sha256").update(content).digest("hex"),
    };
  });

  const maxFaceBytes = Math.max(...faces.map((face) => face.bytes));
  const bodyFaceBytes = faces
    .filter((face) => face.file.includes(BODY_FACE_MARKER))
    .reduce((total, face) => total + face.bytes, 0);
  const totalFaceBytes = faces.reduce((total, face) => total + face.bytes, 0);

  let manifest;
  try {
    manifest = JSON.parse(
      readFontFile(path.join(fontsDir, "subset-codepoints.json")).toString(
        "utf8",
      ),
    );
  } catch {
    throw new Error("Font file validation failed.");
  }
  const requiredCodePoints = collectRequiredCodePoints();
  const manifestStale =
    JSON.stringify(manifest.codePoints) !== JSON.stringify(requiredCodePoints);

  return {
    faces,
    maxFaceBytes,
    bodyFaceBytes,
    totalFaceBytes,
    manifestVersion: manifest.version,
    manifestStale,
    manifestFontFilesStale:
      !Array.isArray(manifest.fonts) ||
      manifest.fonts.length !== FONT_TARGETS.length ||
      FONT_TARGETS.some(([source, output], index) => {
        const entry = manifest.fonts[index];
        return (
          entry?.source !== source ||
          entry?.output !== output ||
          entry?.bytes !== faces[index].bytes ||
          entry?.sha256 !== faces[index].sha256
        );
      }),
  };
}

function subsetFont(pyftsubset, source, output, textFile) {
  const result = spawnSync(
    pyftsubset,
    [
      source,
      `--output-file=${output}`,
      "--flavor=woff2",
      `--text-file=${textFile}`,
      "--layout-features=*",
      "--name-IDs=*",
      "--name-legacy",
      "--name-languages=*",
      "--notdef-glyph",
      "--notdef-outline",
      "--recommended-glyphs",
    ],
    {
      encoding: "utf8",
      env: process.env,
    },
  );

  if (result.error) {
    throw new Error("Unable to run font subsetting tool.");
  }
  if (result.status !== 0) {
    throw new Error("Font subsetting failed.");
  }
}

function runCheck() {
  const report = checkFontDelivery();
  console.log(
    `Checked ${report.faces.length} font subsets against their delivery budget.`,
  );
  for (const face of report.faces) {
    console.log(`${face.file}: ${face.bytes} B`);
  }

  const errors = [];
  if (report.maxFaceBytes > MAX_FACE_BYTES) {
    errors.push(
      `Largest face is ${report.maxFaceBytes} B, exceeding the ${MAX_FACE_BYTES} B budget.`,
    );
  }
  if (report.bodyFaceBytes > MAX_BODY_FACE_BYTES) {
    errors.push(
      `Body face pair is ${report.bodyFaceBytes} B, exceeding the ${MAX_BODY_FACE_BYTES} B budget.`,
    );
  }
  if (report.totalFaceBytes > MAX_TOTAL_FACE_BYTES) {
    errors.push(
      `Total of all faces is ${report.totalFaceBytes} B, exceeding the ${MAX_TOTAL_FACE_BYTES} B budget.`,
    );
  }
  if (report.manifestFontFilesStale)
    errors.push("Font manifest does not match delivered files.");
  if (report.manifestStale) {
    errors.push(
      "subset-codepoints.json is stale. Run generate-font-subsets.mjs to regenerate it.",
    );
  }

  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    process.exitCode = 1;
  }
}

function publishFontFiles(outputs) {
  let stageDir;
  const staged = [];
  const backups = [];
  const published = [];
  let preserveBackups = false;
  let failure;
  try {
    assertSafeAssetPath(fontsDir, true);
    stageDir = fs.mkdtempSync(path.join(fontsDir, ".font-stage-"));
    for (const [index, output] of outputs.entries()) {
      assertFontTarget(output.target);
      const stagedPath = path.join(stageDir, `new-${index}`);
      fs.writeFileSync(stagedPath, output.bytes, { flag: "wx" });
      staged.push(stagedPath);
      let exists = true;
      try {
        fs.lstatSync(output.target);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        exists = false;
      }
      if (exists) {
        const backupPath = path.join(stageDir, `old-${index}`);
        fs.writeFileSync(backupPath, readFontFile(output.target), {
          flag: "wx",
        });
        backups.push(backupPath);
      } else backups.push(null);
    }
    for (const [index, output] of outputs.entries()) {
      assertFontTarget(output.target);
      fs.renameSync(staged[index], output.target);
      published.push(index);
    }
  } catch {
    for (const index of published.reverse()) {
      try {
        assertFontTarget(outputs[index].target);
        if (backups[index])
          fs.renameSync(backups[index], outputs[index].target);
        else fs.unlinkSync(outputs[index].target);
      } catch {
        preserveBackups = true;
      }
    }
    failure = new Error(
      preserveBackups
        ? "Font publication failed; rollback incomplete."
        : "Font file validation failed.",
    );
  }
  if (stageDir && !preserveBackups) {
    try {
      for (const file of [...staged, ...backups.filter(Boolean)]) {
        try {
          fs.unlinkSync(file);
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
      fs.rmdirSync(stageDir);
    } catch {
      failure = new Error("Font file validation failed.");
    }
  }
  if (failure) throw failure;
}

function main() {
  if (process.argv[2] === "--check") {
    runCheck();
    return;
  }

  const pyftsubset = process.env.PYFTSUBSET_BIN?.trim() || "pyftsubset";
  const codePoints = collectRequiredCodePoints();
  const sourceBytes = FONT_TARGETS.map(([sourceName]) =>
    readFontFile(path.join(fontsDir, sourceName)),
  );
  const targetFiles = FONT_TARGETS.map(([, outputName]) =>
    path.join(fontsDir, outputName),
  );
  const manifestTarget = path.join(fontsDir, "subset-codepoints.json");
  for (const target of [...targetFiles, manifestTarget])
    assertFontTarget(target);
  const subsetText = codePoints
    .map((codePoint) => String.fromCodePoint(codePoint))
    .join("");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "blog-font-subsets-"));
  const textFile = path.join(tempDir, "required-characters.txt");

  try {
    fs.writeFileSync(textFile, subsetText, "utf8");

    const generated = FONT_TARGETS.map(([sourceName, outputName], index) => {
      const source = path.join(tempDir, sourceName);
      fs.writeFileSync(source, sourceBytes[index], { flag: "wx" });
      const temporaryOutput = path.join(tempDir, outputName);
      const finalOutput = path.join(fontsDir, outputName);

      subsetFont(pyftsubset, source, temporaryOutput, textFile);
      const content = readFontFile(temporaryOutput);

      return {
        source: sourceName,
        output: outputName,
        temporaryOutput,
        finalOutput,
        bytes: content.length,
        content,
      };
    });

    const manifest = {
      version: 1,
      sourceRoots: SOURCE_ROOTS,
      codePoints,
      fonts: generated.map(({ source, output, bytes, content }) => ({
        source,
        output,
        bytes,
        sha256: createHash("sha256").update(content).digest("hex"),
      })),
    };
    for (const [index, [sourceName]] of FONT_TARGETS.entries()) {
      if (
        !readFontFile(path.join(fontsDir, sourceName)).equals(
          sourceBytes[index],
        )
      )
        throw new Error("Font file validation failed.");
    }
    const outputs = generated.map((font) => ({
      target: font.finalOutput,
      bytes: font.content,
    }));
    outputs.push({
      target: manifestTarget,
      bytes: Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, "utf8"),
    });
    publishFontFiles(outputs);

    console.log(
      `Generated ${generated.length} font subsets for ${codePoints.length} code points.`,
    );
    for (const font of generated) {
      console.log(`${font.output}: ${font.bytes} B`);
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // existing CLI entry
  main();
}
