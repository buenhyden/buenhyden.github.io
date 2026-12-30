import matter from "gray-matter";

/**
 * Reads YAML front matter only. gray-matter runs the code of a file that starts with `---js`,
 * so any opening line but a plain `---` is refused before it is parsed.
 */
export function parseFrontMatter(raw: string) {
  const first = raw.replace(/^\uFEFF/u, "").split(/\r?\n/u, 1)[0];
  if (/^---[^-]/u.test(first) && first.slice(3).trim())
    throw new Error(`front matter must open with a plain "---": ${first}`);
  return matter(raw);
}
