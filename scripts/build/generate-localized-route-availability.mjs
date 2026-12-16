#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveEditorialProfile } from "../lib/content/content-selection.mjs";
import {
  loadClassificationDictionary,
  topicAreaCategories,
} from "../lib/content/classification-dictionary.mjs";
import { loadSiteConfig } from "../../src/lib/config/site-config-loader.ts";
import { buildLocalizedRouteAvailability } from "../../src/lib/content/localized-route-availability.ts";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(scriptDir, "../..");
const routeMapPath = path.join(webRoot, "src", "generated", "route-map.json");
const outputPath = path.join(
  webRoot,
  "public",
  "localized-route-availability.json",
);

if (!fs.existsSync(routeMapPath)) {
  throw new Error("Route map not found. Run generate-route-map first.");
}

const routeMap = JSON.parse(fs.readFileSync(routeMapPath, "utf8"));
const config = loadSiteConfig();
const availability = buildLocalizedRouteAvailability(routeMap, {
  defaultLanguage: config.params.defaultLanguageCode,
  supportedLanguages: config.params.supportedLanguages,
  profile: resolveEditorialProfile(process.env),
  areaSlugs: topicAreaCategories(loadClassificationDictionary()),
});

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, `${JSON.stringify(availability, null, 2)}\n`);
console.log(
  `Generated localized route availability: ${Object.keys(availability.routes).length} route identities.`,
);
