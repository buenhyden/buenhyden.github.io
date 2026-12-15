/** Native Skill wrapper to the declared semantic envelope; raw parsing stays unchanged. */
export function projectSkillMetadata(parsed, profile, sourcePath) {
  if (profile.frontmatter?.serialization !== "skill-metadata") return parsed;
  const { frontmatter: native } = parsed;
  const problems = [];
  if (
    !native.metadata ||
    typeof native.metadata !== "object" ||
    Array.isArray(native.metadata)
  )
    problems.push("Native Skill requires one metadata mapping");
  if (parsed.frontmatterKeys.join(",") !== "name,description,metadata")
    problems.push(
      "Native Skill permits only name, description, metadata in that order; flat/duplicate envelopes rejected",
    );
  if (
    Object.hasOwn(native.metadata ?? {}, "name") ||
    Object.hasOwn(native.metadata ?? {}, "description")
  )
    problems.push("Native name and description cannot be copied into metadata");
  const envelope = {
    ...(native.metadata ?? {}),
    name: native.name,
    description: native.description,
  };
  const lines = parsed.frontmatterLines ?? [];
  return {
    ...parsed,
    frontmatter: envelope,
    frontmatterKeys: Object.keys(envelope),
    frontmatterLines: [
      ...lines
        .filter((line) => /^ {2}[A-Za-z_]/u.test(line))
        .map((line) => line.slice(2)),
      ...lines.filter((line) => /^(?:name|description):/u.test(line)),
    ],
    findings: [
      ...parsed.findings,
      ...problems.map((message) => ({
        code: "DCP_SKILL_METADATA",
        path: sourcePath,
        message,
      })),
    ],
  };
}
