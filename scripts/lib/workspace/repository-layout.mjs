import path from "node:path";
import { fileURLToPath } from "node:url";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = path.resolve(moduleDirectory, "../../..");
export const SITE_ROOT = REPO_ROOT;
export const WEB_ROOT = SITE_ROOT;
export const CONFIG_ROOT = path.join(SITE_ROOT, "config");
export const IMAGES_ROOT = path.join(SITE_ROOT, "images");
export const STATIC_ROOT = path.join(SITE_ROOT, "root-files");
export const CONTENT_ROOT = path.join(REPO_ROOT, "content");
export const OBSIDIAN_OPERATOR_DECISIONS_PATH = path.join(
  REPO_ROOT,
  "scripts/validate/content/records/obsidian-operator-decisions.json",
);
