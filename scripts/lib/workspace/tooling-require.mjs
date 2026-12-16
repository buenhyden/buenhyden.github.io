import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../..",
);

// The root tooling package is blog-data's own environment. While site/ still
// lives here, a run that installed only site/web (the current Pages delivery)
// resolves the same packages from there. The fallback leaves with site/.
export const TOOLING_PACKAGE =
  [
    path.join(repoRoot, "package.json"),
    path.join(repoRoot, "site/web/package.json"),
  ].find((manifest) =>
    fs.existsSync(path.join(path.dirname(manifest), "node_modules")),
  ) ?? path.join(repoRoot, "package.json");

export const toolingRequire = createRequire(TOOLING_PACKAGE);
