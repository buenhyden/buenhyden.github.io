import path from "node:path";

/**
 * Whether a repository-relative file may be handed to `validate-cross-links.mjs --files`.
 * The validator owns this scope; the document composition filters its targets with the
 * same rule so a widened target set (for example Vault working-root entries) is never
 * passed to a validator that does not scan it.
 */
export function crossLinkSelectable(file) {
  return (
    !path.isAbsolute(file) &&
    !file.includes("\\") &&
    !file.split("/").includes("..") &&
    /^(?:docs\/|\.agents\/|\.claude\/|\.codex\/|scripts\/|\.github\/|site\/|[A-Z][A-Z0-9_-]*\.md$)/u.test(
      file,
    )
  );
}
