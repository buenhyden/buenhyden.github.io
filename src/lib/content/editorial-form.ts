import {
  loadClassificationDictionary,
  normalizeEditorialForm,
} from "../../../scripts/lib/content/classification-dictionary.mjs";
import type { ContentKind } from "@/lib/content/content-metadata";

let dictionary: ReturnType<typeof loadClassificationDictionary> | undefined;

/**
 * Reads legacy ten-kind frontmatter as the canonical six forms; canonical input
 * passes through. Unknown or incomplete pairs stay unresolved for the content
 * validator to report; stored files are never rewritten here.
 */
export function normalizeContentForm(
  kind: unknown,
  subkind: unknown,
): { kind: ContentKind; subkind: string } | null {
  if (typeof kind !== "string" || typeof subkind !== "string") return null;
  dictionary ??= loadClassificationDictionary();
  const form = normalizeEditorialForm(dictionary, kind, subkind);
  return form ? { kind: form.kind as ContentKind, subkind: form.subkind } : null;
}
