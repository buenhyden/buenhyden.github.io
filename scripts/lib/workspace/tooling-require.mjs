import path from "node:path";

/** The manifest whose installed packages the validators resolve against. */
export const TOOLING_PACKAGE = path.resolve(
  import.meta.dirname,
  "../../../package.json",
);
