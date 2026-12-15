import {
  loadClassificationDictionary,
  slugAliases,
} from "../../../scripts/lib/content/classification-dictionary.mjs";
import { isTaxonomyNamespace } from "../../../scripts/lib/content/public-slug.mjs";
import { normalizeTaxonomySlug, type TaxonomyNamespace } from "./slugify";

// Server-only: reads the classification dictionary (node:fs). Client code must
// receive slugs computed here instead of importing this module.
let aliases: [string, string][] | undefined;

function dictionaryAliases(): [string, string][] {
  if (aliases) return aliases;
  const dictionary = loadClassificationDictionary();
  const loaded: [string, string][] = slugAliases(dictionary);
  aliases = loaded;
  return loaded;
}

/** The one route slug for a category, tag or series value on the server. */
export function taxonomySlugFor(value: string, namespace: TaxonomyNamespace): string {
  if (!isTaxonomyNamespace(namespace))
    throw new TypeError("Unknown taxonomy namespace.");
  return normalizeTaxonomySlug(value, { namespace, aliases: dictionaryAliases() });
}
