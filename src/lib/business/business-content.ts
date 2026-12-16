import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../../../scripts/lib/workspace/repository-layout.mjs";
import { selectContent } from "../../../scripts/lib/content/content-selection.mjs";
import type { LanguageCode } from "../config/site-config.ts";
import { parseContentSource } from "../content/content-date-policy.ts";
import { editorialProfile } from "../content/editorial-selection.ts";

/** The business site's own pages, each one Markdown file per language. */
export type BusinessPageName = "_index" | "privacy";

export type BusinessDocument = {
  title?: string;
  description?: string;
  body: string;
  sourcePath: string;
  sourceDir: string;
};

/**
 * `business-content/` at the repository root, outside `content/`, which holds
 * only published blog posts. The business site stays here until it moves to
 * its own private repository.
 */
export const BUSINESS_CONTENT_DIR = "business-content";

export function businessSourcePath(
  name: BusinessPageName,
  lang: LanguageCode,
  defaultLanguage: LanguageCode,
) {
  const suffix = lang === defaultLanguage ? "" : `.${lang}`;
  return `${BUSINESS_CONTENT_DIR}/${name}${suffix}.md`;
}

function optionalText(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

/**
 * Reads one business page under the shared draft policy. A missing file or a
 * draft in a production build gives `undefined`, and the page then shows only
 * the site's own title, description and mail link.
 */
export function readBusinessDocument(
  name: BusinessPageName,
  lang: LanguageCode,
  defaultLanguage: LanguageCode,
  contentRoot: string = REPO_ROOT,
): BusinessDocument | undefined {
  const sourcePath = businessSourcePath(name, lang, defaultLanguage);
  const absolutePath = path.join(contentRoot, sourcePath);
  if (!fs.existsSync(absolutePath)) return undefined;
  const { data, content } = parseContentSource(
    fs.readFileSync(absolutePath, "utf8"),
    sourcePath,
  );
  const { included } = selectContent(data, {
    profile: editorialProfile(),
    sourcePath,
  });
  if (!included) return undefined;
  return {
    title: optionalText(data.title),
    description: optionalText(data.description),
    body: content,
    sourcePath,
    sourceDir: path.dirname(absolutePath),
  };
}
