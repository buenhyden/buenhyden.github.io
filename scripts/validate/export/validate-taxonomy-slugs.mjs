import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const webDir = path.resolve(__dirname, "../../..");
const taxonomyIndexPath = path.join(webDir, "public", "taxonomy-index.json");
const asciiSlugPattern = /^[a-z0-9-]+$/;

function collectIndexSlugViolations(value, violations = []) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectIndexSlugViolations(item, violations));
    return violations;
  }

  if (!value || typeof value !== "object") return violations;

  if (typeof value.slug === "string" && !asciiSlugPattern.test(value.slug)) {
    violations.push(`taxonomy-index slug: ${value.slug}`);
  }

  Object.values(value).forEach((item) =>
    collectIndexSlugViolations(item, violations),
  );
  return violations;
}

function collectExportSlugViolations() {
  const violations = [];
  for (const taxonomy of ["tags", "categories"]) {
    const dir = path.join(webDir, "out", taxonomy);
    if (!fs.existsSync(dir)) continue;

    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      // Next writes its own segment-prefetch folders (`__next.<segment>`) into the export.
      if (!entry.isDirectory() || entry.name.startsWith("__next.")) continue;
      if (!asciiSlugPattern.test(entry.name)) {
        violations.push(`export route /${taxonomy}/${entry.name}/`);
      }
    }
  }
  return violations;
}

function main() {
  if (!fs.existsSync(taxonomyIndexPath)) {
    console.error(
      "public/taxonomy-index.json not found. Run generate-taxonomy-index first.",
    );
    process.exit(1);
  }

  const taxonomyIndex = JSON.parse(fs.readFileSync(taxonomyIndexPath, "utf8"));
  const violations = [
    ...collectIndexSlugViolations(taxonomyIndex),
    ...collectExportSlugViolations(),
  ];

  if (violations.length > 0) {
    console.error("Non-ASCII taxonomy slugs found:");
    for (const violation of violations) console.error(`- ${violation}`);
    process.exit(1);
  }

  console.log("Taxonomy slug scan passed.");
}

main();
