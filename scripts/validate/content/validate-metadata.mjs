import fs from "node:fs";
import { parseYamlFrontmatter as matter } from "../../lib/docs/yaml-frontmatter.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { selectContent } from "../../lib/content/content-selection.mjs";
import { publicInputFindings } from "../../lib/content/public-input-rules.mjs";
import { CONTENT_ROOT as CONTENT_DIR } from "../../lib/workspace/repository-layout.mjs";

function collectMarkdownFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...collectMarkdownFiles(fullPath));
    } else if (entry.name.endsWith(".md") && entry.name !== "README.md") {
      files.push(fullPath);
    }
  }
  return files;
}

// YAML turns an unquoted 2026-02-30 into March 2, so check the authored text.
function isCalendarDate(source, value) {
  const raw =
    typeof value === "string" ? value : (source.match(/^date:\s*["']?([^"'\s]+)/m)?.[1] ?? "");
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ]|$)/);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function validateMetadata({ contentDir = CONTENT_DIR, quiet = false } = {}) {
  if (!quiet) console.log("Starting metadata validation...");
  const files = collectMarkdownFiles(contentDir);
  const errors = [];
  const warnings = [];

  for (const file of files) {
    try {
      const content = fs.readFileSync(file, "utf8");
      const { data, content: body } = matter(content, {});
      const relativePath = path.relative(contentDir, file).split(path.sep).join("/");

      // Skip drafts for error reporting, but maybe show as warning. The shared
      // selector throws on a missing or non-boolean draft, which lands as
      // [FATAL] below.
      const { effectiveDraft } = selectContent(data, {
        profile: "development",
        sourcePath: relativePath,
      });
      if (effectiveDraft) {
        warnings.push(`[DRAFT] ${relativePath}`);
        continue;
      }

      // CNT-04 R1-R3 bind every published content file.
      for (const finding of publicInputFindings({ data, body })) {
        errors.push(`[PUBLIC_INPUT] ${relativePath}: ${finding}`);
      }

      const missingRequired = [];
      const fileName = path.basename(file);
      const isIndex =
        fileName === "_index.md" ||
        fileName === "index.md" ||
        fileName.match(/^(index|_index)\.[a-z]{2}\.md$/); // README.md is already excluded from collectMarkdownFiles

      // Organizational files that shouldn't require strict metadata
      const isOrganizational =
        isIndex ||
        (relativePath.startsWith("About Me") &&
          (fileName === "experiences.md" || fileName === "skills.md"));

      // Every bundle is an index file, so entries still need a date: the site
      // would otherwise publish its fallback date as datePublished.
      const needsDate = !isOrganizational || relativePath.startsWith("entries/");
      if (!data.title) missingRequired.push("title");
      if ((data.date == null || data.date === "") && needsDate) missingRequired.push("date");
      if (data.date != null && data.date !== "" && !isCalendarDate(content, data.date)) {
        errors.push(`[CRITICAL] ${relativePath}: date is not a real calendar date`);
      }

      if (missingRequired.length > 0) {
        errors.push(`[CRITICAL] ${relativePath}: Missing ${missingRequired.join(", ")}`);
      }

      // Descriptions and categories are optional for organizational/index files
      if (!data.description && !isOrganizational) {
        warnings.push(`[SEO] ${relativePath}: Missing description`);
      }

      if (
        !isOrganizational &&
        (!data.categories || !Array.isArray(data.categories) || data.categories.length === 0)
      ) {
        warnings.push(`[TAXONOMY] ${relativePath}: No categories defined`);
      }
    } catch (err) {
      errors.push(`[FATAL] ${file}: Failed to parse frontmatter - ${err.message}`);
    }
  }

  if (!quiet && warnings.length > 0) {
    console.warn("\n--- Metadata Warnings ---");
    warnings.forEach((w) => console.warn(w));
  }

  if (errors.length > 0) {
    if (!quiet) {
      console.error("\n--- Metadata Errors ---");
      errors.forEach((e) => console.error(e));
      console.error(`\nValidation FAILED: ${errors.length} critical errors found.`);
    }
    return { files, errors, warnings };
  }

  if (!quiet) {
    console.log(`\nValidation PASSED: ${files.length} files checked. ${warnings.length} warnings.`);
  }
  return { files, errors, warnings };
}

export { validateMetadata };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const result = validateMetadata();
  if (result.errors.length > 0) process.exit(1);
}
