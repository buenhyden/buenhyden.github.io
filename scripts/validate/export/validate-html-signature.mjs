#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { HTML_SIGNATURE } from "../../build/html-signature.mjs";
const FULL_GIT_SHA = /^[0-9a-f]{40}$/i;

// `/coding-test/`, `/archives/` and `/highlights/` are retired as an ordinary 404 with no redirect, alias,
// hub, or compatibility stub. `COMPATIBILITY_ROOT_PATHS` is empty, so the
// export must not contain those documents and this list must not demand them.
export const REQUIRED_HTML_FILES = [
  "index.html",
  "posts/index.html",
  "blog/index.html",
  "til/index.html",
  "search/index.html",
  "about/index.html",
  "en/index.html",
  "en/posts/index.html",
  "en/blog/index.html",
  "en/til/index.html",
  "en/search/index.html",
  "en/about/index.html",
  "404.html",
];

const moduleDirectory = dirname(fileURLToPath(import.meta.url));
const defaultOutDir = resolve(moduleDirectory, "../../../out");

function finding(code, file, message) {
  return { code, file, message };
}

function readAttribute(tag, name) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return tag.match(new RegExp(`\\b${escapedName}=(["'])(.*?)\\1`, "i"))?.[2];
}

function findNamedMetaContent(html, name) {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (readAttribute(tag, "name") === name) {
      return readAttribute(tag, "content");
    }
  }
  return undefined;
}

export function validateHtmlSignature({ outDir, manifest }) {
  const findings = [];
  const sourceSha = manifest?.source?.sha;
  const signature = manifest?.artifact?.htmlSignature;

  if (manifest?.schemaVersion !== 1) {
    findings.push(
      finding(
        "MANIFEST_SCHEMA_INVALID",
        "build-manifest.json",
        "Build manifest schemaVersion must be 1.",
      ),
    );
  }
  if (!FULL_GIT_SHA.test(typeof sourceSha === "string" ? sourceSha : "")) {
    findings.push(
      finding(
        "MANIFEST_SOURCE_SHA_INVALID",
        "build-manifest.json",
        "Build manifest must contain a full source SHA.",
      ),
    );
  }
  if (signature !== HTML_SIGNATURE) {
    findings.push(
      finding(
        "MANIFEST_SIGNATURE_INVALID",
        "build-manifest.json",
        "Build manifest must contain the fixed HTML signature.",
      ),
    );
  }

  for (const relativePath of REQUIRED_HTML_FILES) {
    const filePath = join(outDir, relativePath);
    if (!existsSync(filePath)) {
      findings.push(
        finding(
          "HTML_FILE_MISSING",
          relativePath,
          "Required exported HTML document is missing.",
        ),
      );
      continue;
    }

    const html = readFileSync(filePath, "utf8");
    const htmlTag = html.match(/<html\b[^>]*>/i)?.[0];
    if (!htmlTag) {
      findings.push(
        finding(
          "HTML_ROOT_MISSING",
          relativePath,
          "Exported document has no root html element.",
        ),
      );
      continue;
    }

    if (readAttribute(htmlTag, "data-site-signature") !== HTML_SIGNATURE) {
      findings.push(
        finding(
          "HTML_SIGNATURE_MISSING",
          relativePath,
          "Root html element is missing the fixed site signature.",
        ),
      );
    }
    if (readAttribute(htmlTag, "data-source-sha") !== sourceSha) {
      findings.push(
        finding(
          "HTML_SOURCE_SHA_MISMATCH",
          relativePath,
          "Root html source SHA does not match the build manifest.",
        ),
      );
    }
    if (findNamedMetaContent(html, "blog-source-sha") !== sourceSha) {
      findings.push(
        finding(
          "HTML_META_SHA_MISMATCH",
          relativePath,
          "Source SHA metadata does not match the build manifest.",
        ),
      );
    }

    const expectedLanguage = relativePath.startsWith("en/") ? "en" : "ko";
    if (readAttribute(htmlTag, "lang") !== expectedLanguage) {
      findings.push(
        finding(
          "HTML_LANG_MISMATCH",
          relativePath,
          `Root language must be ${expectedLanguage}.`,
        ),
      );
    }
  }

  return findings;
}

export function run({ outDir = defaultOutDir } = {}) {
  const manifestPath = join(outDir, "build-manifest.json");
  if (!existsSync(manifestPath)) {
    throw new Error(`Build manifest does not exist: ${manifestPath}`);
  }

  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const findings = validateHtmlSignature({ outDir, manifest });
  if (findings.length > 0) {
    for (const item of findings) {
      console.error(
        `[verify:html-signature] ${item.code} (${item.file}): ${item.message}`,
      );
    }
    throw new Error(
      `HTML signature validation failed with ${findings.length} finding(s).`,
    );
  }

  console.log(
    `[verify:html-signature] PASS: ${REQUIRED_HTML_FILES.length} documents match ${HTML_SIGNATURE}`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    run();
  } catch (error) {
    console.error(
      `[verify:html-signature] ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exit(1);
  }
}
