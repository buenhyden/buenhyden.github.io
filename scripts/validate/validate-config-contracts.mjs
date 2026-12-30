#!/usr/bin/env node
/**
 * Build-time contract validator (`scripts/validate/validate-config-contracts.mjs`).
 *
 * Validates during `prebuild`:
 * 1. `config/site/{site,navigation,author}.config.json` against `config/schemas/*.schema.json`.
 * 2. `config/taxonomy/{topics-and-facets,rendering-profiles,tag-registry}.json` against `config/schemas/*.schema.json`.
 * 3. Every Markdown frontmatter under `content/` against its canonical content schema
 *    (`content-entry`, `content-project`, `content-skill`, `content-page`) plus zero broken
 *    legacy `<img>` / `images/` references in `content/entries/`. Each file says `draft: false`,
 *    because a draft never enters this repository, and `content/` holds only its four folders.
 * 4. Client bundle isolation: verifies no `'use client'` file under `src/` imports raw
 *    `config/taxonomy/` or `config/schemas/`.
 */

import fs from "node:fs";
import path from "node:path";

export const REPO_ROOT = path.resolve(import.meta.dirname, "../..");

/** The list of the taxonomy that filters each topic. Travel has none: its regions are written in the entries. */
const TOPIC_FACETS = JSON.parse(
  fs.readFileSync(path.join(REPO_ROOT, "src/lib/topic-facets.json"), "utf8"),
);

function walkFiles(dir, filter) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, filter));
    } else if (entry.isFile() && (!filter || filter(full))) {
      out.push(full);
    }
  }
  return out.sort((a, b) => a.localeCompare(b, "en"));
}

async function createValidator(schemasDir) {
  const { default: Ajv2020 } = await import("ajv/dist/2020.js");
  const ajv = new Ajv2020({
    allErrors: true,
    strict: false,
    discriminator: true,
  });

  // Register lightweight format validators (uri, date) without requiring ajv-formats
  ajv.addFormat("uri", {
    type: "string",
    validate: (v) => /^https?:\/\/.+/i.test(v),
  });
  ajv.addFormat("date", {
    type: "string",
    validate: (v) => /^\d{4}-\d{2}-\d{2}/.test(v),
  });

  const schemaEntries = [];
  for (const file of walkFiles(schemasDir, (f) => f.endsWith(".schema.json"))) {
    const schema = JSON.parse(fs.readFileSync(file, "utf8"));
    const key = path.basename(file);
    if (!schema.$id) {
      schema.$id = key;
    }
    ajv.addSchema(schema, key);
    schemaEntries.push([key, schema]);
  }

  const validators = new Map();
  for (const [key] of schemaEntries) {
    const compiled = ajv.getSchema(key);
    if (compiled) validators.set(key, compiled);
  }
  return validators;
}

function formatAjvErrors(errors = []) {
  return errors.map((e) => `${e.instancePath || "/"} ${e.message}`).join("; ");
}

const CONTENT_ROOTS = new Set([
  "entries",
  "topics",
  "series",
  "pages",
  "_index.md",
  "_index.en.md",
]);

/** What is wrong with the `facet` of an entry, or null. */
export function facetProblem({ topic, facet }, { facets }) {
  if (facet === undefined) return null;
  const list = TOPIC_FACETS[topic];
  if (list === "techDomains") return "a tech entry uses techDomain, not facet";
  return list && !facets[list].some(({ id }) => id === facet)
    ? `facet "${facet}" is not in ${list} of the topic "${topic}"`
    : null;
}

export async function validateConfigContracts({ repoRoot = REPO_ROOT } = {}) {
  const errors = [];
  const configDir = path.join(repoRoot, "config");
  const schemasDir = path.join(configDir, "schemas");
  const contentDir = path.join(repoRoot, "content");
  const srcDir = path.join(repoRoot, "src");

  // 1. Refuse retired Hugo TOML directories
  for (const retired of [
    "_default",
    "development",
    "production",
    "business",
    "content",
    "contracts",
  ]) {
    const retiredPath = path.join(configDir, retired);
    if (fs.existsSync(retiredPath)) {
      errors.push(`Retired config directory must not exist: config/${retired}`);
    }
  }

  const validators = await createValidator(schemasDir);

  // 2. Validate config/site/* and config/taxonomy/*
  const configPairs = [
    ["config/site/site.config.json", "site-config.schema.json"],
    ["config/site/navigation.config.json", "navigation-config.schema.json"],
    ["config/site/author.config.json", "author-config.schema.json"],
    ["config/taxonomy/topics-and-facets.json", "topics-and-facets.schema.json"],
    [
      "config/taxonomy/rendering-profiles.json",
      "rendering-profiles.schema.json",
    ],
    ["config/taxonomy/tag-registry.json", "tag-registry.schema.json"],
  ];

  for (const [relJson, schemaKey] of configPairs) {
    const fullPath = path.join(repoRoot, relJson);
    if (!fs.existsSync(fullPath)) {
      errors.push(`Missing required config SSOT file: ${relJson}`);
      continue;
    }
    const validate = validators.get(schemaKey);
    if (!validate) {
      errors.push(`Missing JSON Schema: config/schemas/${schemaKey}`);
      continue;
    }
    const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
    if (!validate(parsed)) {
      errors.push(`${relJson}: ${formatAjvErrors(validate.errors)}`);
    }
  }

  // 3. Validate all Markdown frontmatter under content/
  const { parseFrontMatter } = await import("../../src/lib/front-matter.ts");
  const mdFiles = walkFiles(contentDir, (f) => f.endsWith(".md"));

  for (const name of fs.existsSync(contentDir)
    ? fs.readdirSync(contentDir)
    : [])
    if (!CONTENT_ROOTS.has(name))
      errors.push(`content/${name}: outside the content folders`);

  const taxonomy = JSON.parse(
    fs.readFileSync(
      path.join(configDir, "taxonomy", "topics-and-facets.json"),
      "utf8",
    ),
  );

  const projectFeaturedRanksByLocale = { ko: new Map(), en: new Map() };
  const legacySlugsByLocale = { ko: new Set(), en: new Set() };

  for (const filePath of mdFiles) {
    const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed = parseFrontMatter(raw);
    const data = parsed.data ?? {};
    const expectedLocale = filePath.endsWith(".en.md") ? "en" : "ko";

    if (data.draft !== false) {
      errors.push(
        `${rel}: must say "draft: false"; a draft never enters this repository`,
      );
    }

    if (data.locale !== expectedLocale) {
      errors.push(
        `${rel}: locale "${data.locale}" does not match filename locale "${expectedLocale}"`,
      );
    }

    let schemaKey = "content-page.schema.json";
    if (rel.startsWith("content/entries/")) {
      schemaKey = "content-entry.schema.json";
      if (
        /<img\b|!\[[^\]]*\]\((?:\.?\/?(?:images|static\/images)\/|[^)]+\.(?:png|jpe?g|gif|svg))\)/i.test(
          parsed.content,
        )
      ) {
        errors.push(
          `${rel}: legacy technical figure or raw <img> tag must be stripped`,
        );
      }
      const wrongFacet = facetProblem(data, taxonomy);
      if (wrongFacet) errors.push(`${rel}: ${wrongFacet}`);
      for (const forbiddenImgKey of [
        "image",
        "thumbnail",
        "heroImage",
        "coverImage",
      ]) {
        if (Object.hasOwn(data, forbiddenImgKey)) {
          errors.push(
            `${rel}: legacy frontmatter image key "${forbiddenImgKey}" must not be present`,
          );
        }
      }
    } else if (
      /^content\/pages\/projects\/[^/]+\/index(?:\.en)?\.md$/.test(rel)
    ) {
      schemaKey = "content-project.schema.json";
      if (typeof data.legacySlug === "string") {
        legacySlugsByLocale[expectedLocale].add(data.legacySlug);
      }
      if (typeof data.featuredRank === "number") {
        const domainMap = projectFeaturedRanksByLocale[expectedLocale];
        if (domainMap.has(data.featuredRank)) {
          errors.push(
            `${rel}: duplicate featuredRank ${data.featuredRank} for locale ${expectedLocale}`,
          );
        }
        domainMap.set(data.featuredRank, data.domain);
      }
    } else if (/^content\/pages\/skills\/(?!_index)[^/]+\.md$/.test(rel)) {
      schemaKey = "content-skill.schema.json";
    }

    const validate = validators.get(schemaKey);
    if (validate && !validate(data)) {
      errors.push(`${rel} (${schemaKey}): ${formatAjvErrors(validate.errors)}`);
    }
  }

  // Verify legacySlug project-1..14 coverage & cross-domain featuredRank 1..4
  for (const locale of ["ko", "en"]) {
    for (let i = 1; i <= 14; i += 1) {
      if (!legacySlugsByLocale[locale].has(`project-${i}`)) {
        errors.push(
          `content/pages/projects (${locale}): missing legacySlug "project-${i}"`,
        );
      }
    }
    const ranks = projectFeaturedRanksByLocale[locale];
    if (ranks.size !== 4 || new Set(ranks.values()).size !== 4) {
      errors.push(
        `content/pages/projects (${locale}): featuredRank 1..4 must span 4 distinct domains`,
      );
    }
  }

  // 4. Verify raw config/taxonomy/ and config/schemas/ are never imported by 'use client' modules
  const clientFiles = walkFiles(srcDir, (f) =>
    /\.(?:ts|tsx|js|jsx|mjs)$/.test(f),
  );
  for (const filePath of clientFiles) {
    const raw = fs.readFileSync(filePath, "utf8");
    const firstNonEmpty = raw.trimStart();
    if (
      !firstNonEmpty.startsWith("'use client'") &&
      !firstNonEmpty.startsWith('"use client"')
    ) {
      continue;
    }
    if (/config\/(?:taxonomy|schemas)\//u.test(raw)) {
      const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
      errors.push(
        `${rel}: client component must not import raw build-time config/taxonomy or config/schemas`,
      );
    }
  }

  return { errors, checkedFiles: mdFiles.length + configPairs.length };
}

async function main() {
  const { errors, checkedFiles } = await validateConfigContracts();
  if (errors.length > 0) {
    console.error(`[config-contracts] FAILED (${errors.length} error(s)):`);
    for (const err of errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(
    `[config-contracts] PASSED (${checkedFiles} config & content contracts validated).`,
  );
}

if (import.meta.main) {
  main().catch((err) => {
    console.error(`[config-contracts] ${err.message}`);
    process.exit(1);
  });
}
