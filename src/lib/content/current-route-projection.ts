export function projectPostsRoute({
  slug,
  lang,
  isRoot,
}: {
  slug: string;
  lang: "ko" | "en";
  isRoot: boolean;
}): string {
  const prefix = lang === "en" ? "/en" : "";
  if (isRoot) return `${prefix}/posts/`;
  if (typeof slug !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new TypeError("Posts source needs a valid ASCII slug");
  }
  return `${prefix}/posts/entries/${slug}/`;
}
