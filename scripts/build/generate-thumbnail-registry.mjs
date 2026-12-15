import { IMAGES_ROOT, WEB_ROOT } from "../lib/workspace/repository-layout.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { deriveThumbnailTaxonomy } from "../lib/media/thumbnail-catalogue.mjs";
import { inspectCurrentMediaRegistrations } from "./current-media-registrations.mjs";

const manifestPath = path.join(
  WEB_ROOT,
  "src/generated/thumbnail-registry.json",
);
// Forms and knowledge areas the runtime needs;
// derived from the dictionary here so the site never copies that data.
const taxonomyPath = path.join(
  WEB_ROOT,
  "src/generated/thumbnail-taxonomy.json",
);
const cliUsage =
  "Usage: node web/scripts/build/generate-thumbnail-registry.mjs <--emit|--check>";

export async function generateThumbnailRegistry(options) {
  const entries = await inspectCurrentMediaRegistrations(options);
  return `${JSON.stringify(Object.fromEntries(entries.map(({ key, record }) => [key, record])), null, 2)}\n`;
}

export function generateThumbnailTaxonomy() {
  return `${JSON.stringify(deriveThumbnailTaxonomy(), null, 2)}
`;
}

export async function runGenerator({
  mode = "emit",
  manifestPath: targetManifestPath = manifestPath,
  taxonomyPath: targetTaxonomyPath = taxonomyPath,
  imagesRoot = IMAGES_ROOT,
  entries,
} = {}) {
  if (mode !== "emit" && mode !== "check") {
    throw new Error(`Unsupported thumbnail registry mode: ${mode}`);
  }
  const generated = await generateThumbnailRegistry({ entries, imagesRoot });
  const taxonomy = generateThumbnailTaxonomy();
  if (mode === "check") {
    for (const [target, expected] of [
      [targetManifestPath, generated],
      [targetTaxonomyPath, taxonomy],
    ]) {
      if (
        !fs.existsSync(target) ||
        fs.readFileSync(target, "utf8") !== expected
      ) {
        throw new Error(
          "Thumbnail registry manifest is stale. Run generate:thumbnail-registry.",
        );
      }
    }
    return generated;
  }
  fs.mkdirSync(path.dirname(targetManifestPath), { recursive: true });
  fs.writeFileSync(targetManifestPath, generated);
  fs.writeFileSync(targetTaxonomyPath, taxonomy);
  return generated;
}

export function parseRegistryArguments(argumentsList) {
  if (
    argumentsList.length !== 1 ||
    (argumentsList[0] !== "--emit" && argumentsList[0] !== "--check")
  ) {
    throw new Error(cliUsage);
  }
  return { mode: argumentsList[0].slice(2) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const options = parseRegistryArguments(process.argv.slice(2));
  await runGenerator(options);
}
