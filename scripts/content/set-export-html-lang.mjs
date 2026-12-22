#!/usr/bin/env node
/**
 * Post-build step (`postbuild`): the single root layout renders `<html lang="ko">`
 * for every route, so mark the exported English documents as English.
 * `verify-static-export.mjs` fails when a document language does not match.
 */
import fs from "node:fs";
import path from "node:path";
import { WEB_ROOT } from "../lib/workspace/repository-layout.mjs";

const enDir = path.join(WEB_ROOT, "out", "en");
let changed = 0;

for (const rel of fs.readdirSync(enDir, { recursive: true })) {
  if (!rel.endsWith(".html")) continue;
  const file = path.join(enDir, rel);
  const html = fs.readFileSync(file, "utf8");
  const next = html.replace(/(<html\b[^>]*\blang=")ko"/, '$1en"');
  if (next === html) continue;
  fs.writeFileSync(file, next);
  changed += 1;
}

console.log(`[export-html-lang] ${changed} English documents set to lang="en".`);
