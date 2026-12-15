import {
  isNodeSelected,
  resolveEditorialProfile,
} from "../../../scripts/lib/content/content-selection.mjs";

export type EditorialProfile = "development" | "production";

let cachedProfile: EditorialProfile | undefined;

/** BLOG_ENV, resolved once per process. Throws when unset or not exactly development/production. */
export function editorialProfile(): EditorialProfile {
  cachedProfile ??= resolveEditorialProfile(process.env) as EditorialProfile;
  return cachedProfile;
}

/** Test-only: forget the resolved profile so one process can exercise both profiles. */
export function resetEditorialProfileForTests(): void {
  cachedProfile = undefined;
}

/** Select a route node, or a post read from one, under the same shared draft policy every build-time generator uses. */
export function isSelected(node: {
  meta?: Readonly<Record<string, unknown>>;
  sourcePath?: string;
}): boolean {
  return isNodeSelected(node, editorialProfile());
}
