import path from "node:path";
import { fileURLToPath } from "node:url";

/** The manifest whose installed packages the validators resolve against. */
export const TOOLING_PACKAGE = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../package.json",
);
