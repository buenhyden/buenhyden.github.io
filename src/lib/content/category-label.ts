import {
  categoryLabelFor,
  loadClassificationDictionary,
} from "../../../scripts/lib/content/classification-dictionary.mjs";

let dictionary: ReturnType<typeof loadClassificationDictionary> | undefined;

/**
 * A category's display name: the dictionary label in the page language. An
 * unregistered value shows as stored; a slug is never title-cased.
 */
export function categoryDisplayName(slug: string, lang?: string): string {
  dictionary ??= loadClassificationDictionary();
  const labels = categoryLabelFor(dictionary, slug) as {
    ko?: string;
    en?: string;
  } | null;
  return (lang === "en" ? labels?.en : labels?.ko) ?? labels?.ko ?? slug;
}
