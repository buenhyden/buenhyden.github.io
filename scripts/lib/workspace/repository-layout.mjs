import path from "node:path";

const moduleDirectory = import.meta.dirname;

export const REPO_ROOT = path.resolve(moduleDirectory, "../../..");
export const SITE_ROOT = REPO_ROOT;
export const WEB_ROOT = SITE_ROOT;
