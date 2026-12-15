import { readFileSync } from "node:fs";

// The Registry owns profile placement and classification.
export const retentionRegistry = JSON.parse(
  readFileSync(
    new URL("../../../docs/99.templates/registry.json", import.meta.url),
    "utf8",
  ),
);

export function profileAtPath(registry, candidate) {
  const matches = registry.profiles.filter((profile) =>
    profile.match.path_regexes.some((pattern) =>
      new RegExp(pattern, "u").test(candidate),
    ),
  );
  if (matches.length !== 1)
    throw new Error(
      `${candidate}: expected one profile, found ${matches.length}`,
    );
  return matches[0];
}
