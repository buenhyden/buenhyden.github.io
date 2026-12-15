import {
  WEB_ROOT,
  CONFIG_ROOT,
} from "../../lib/workspace/repository-layout.mjs";
import fs from "node:fs";
import path from "node:path";

const root = WEB_ROOT;
const targets = [
  path.join(WEB_ROOT, "src/app"),
  path.join(WEB_ROOT, "src/components"),
  path.join(CONFIG_ROOT, "_default/attributes.toml"),
  path.join(CONFIG_ROOT, "_default/params.toml"),
];

const bannedPublicCopy = [
  "sys.",
  "THE_LAB",
  "high-precision",
  "Search Technical Knowledge",
  "Config-driven editorial archive",
  "archive-first discovery",
  "CAT_INDEX",
  "TAG_REGISTRY",
  "Archive identity",
  "Identity surface",
  "frontmatter series",
  "Sequential knowledge paths",
  "Archive index",
  "Series registry",
  "technical data transmission",
  "Knowledge search",
];

const extensions = new Set([".ts", ".tsx", ".toml"]);

function listFiles(entry) {
  if (!fs.existsSync(entry)) return [];
  const stat = fs.statSync(entry);
  if (stat.isFile()) {
    return extensions.has(path.extname(entry)) ? [entry] : [];
  }

  return fs.readdirSync(entry, { withFileTypes: true }).flatMap((dirent) => {
    const next = path.join(entry, dirent.name);
    if (dirent.isDirectory()) return listFiles(next);
    return extensions.has(path.extname(next)) ? [next] : [];
  });
}

const findings = [];

for (const file of targets.flatMap(listFiles)) {
  const text = fs.readFileSync(file, "utf8");
  const lines = text.split(/\r?\n/);

  lines.forEach((line, index) => {
    for (const phrase of bannedPublicCopy) {
      if (line.includes(phrase)) {
        findings.push({
          file: path.relative(root, file),
          line: index + 1,
          phrase,
        });
      }
    }
  });
}

if (findings.length > 0) {
  console.error("Public UI copy contains internal or machine-like wording:");
  for (const finding of findings) {
    console.error(
      `- ${finding.file}:${finding.line} contains "${finding.phrase}"`,
    );
  }
  process.exit(1);
}

console.log("Public UI copy scan passed.");
