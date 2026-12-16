// The template-body rule family: does an authored content body reproduce the
// template it was produced from? Extracted from the content-contract validator
// so that file holds one fewer rule family and stays within its size limit.
import path from "node:path";

/** Content below the frontmatter block, or the whole source when there is none. */
export function markdownBody(source) {
  const newline = source.includes("\r\n") ? "\r\n" : "\n";
  const lines = source.split(newline);
  if (lines[0] !== "---") return source;
  const closing = lines.findIndex(
    (line, index) => index > 0 && ["---", "..."].includes(line),
  );
  return closing < 0 ? source : lines.slice(closing + 1).join(newline);
}

/** The content template paths a registry profile binds as producers. */
export function boundTemplatePaths(profile) {
  return (profile?.producer_bindings ?? [])
    .map((binding) => binding.path)
    .filter(
      (producerPath) =>
        producerPath.startsWith("00_System/Templates/Content/") &&
        producerPath.endsWith(".md"),
    );
}

/**
 * One error when the authored body is a byte copy of its template body.
 *
 * `repoRoot` is required here rather than defaulted, because the module that
 * owns the validator's root passes its own value.
 */
export function copiedTemplateBodyErrors({
  filePath,
  source,
  templatePath,
  templateSource,
  repoRoot,
}) {
  if (markdownBody(source) !== markdownBody(templateSource)) return [];
  const relative = (target) =>
    path.relative(repoRoot, target).replaceAll("\\", "/");
  return [
    `[CONTENT_TEMPLATE_BODY] ${relative(filePath)}: authored content body must not be a byte copy of ${relative(templatePath)}`,
  ];
}
