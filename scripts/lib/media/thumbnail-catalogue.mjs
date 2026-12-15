import fs from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "../workspace/repository-layout.mjs";

const dictionaryPath = path.join(
  REPO_ROOT,
  "config/content/content-classification-dictionary.json",
);

function readClassificationDictionary() {
  return JSON.parse(fs.readFileSync(dictionaryPath, "utf8"));
}

/** Forms and knowledge areas, both read from the dictionary. */
export function deriveThumbnailTaxonomy(
  dictionary = readClassificationDictionary(),
) {
  const forms = Object.keys(dictionary.content_kinds ?? {});
  const areas = (dictionary.knowledge_areas ?? []).map(({ slug }) => slug);
  if (forms.length === 0 || areas.length === 0) {
    throw new Error(
      "Dictionary must define content kinds and knowledge areas.",
    );
  }
  return { forms, areas };
}
