import path from "node:path";
import { fileURLToPath } from "node:url";

const moduleDirectory = path.dirname(fileURLToPath(import.meta.url));

export const REPO_ROOT = path.resolve(moduleDirectory, "../../..");
export const SITE_ROOT = REPO_ROOT;
export const WEB_ROOT = SITE_ROOT;
export const CONFIG_ROOT = path.join(SITE_ROOT, "config");
export const CONTENT_ROOT = path.join(REPO_ROOT, "content");
