export interface TocHeading {
  id: string;
  text: string;
  /** Indent level, 0-based from h2 (h2 → 0, h3 → 1). */
  level: number;
}

/**
 * Extract h2/h3 headings and their existing ids from rendered article HTML.
 * Ids are read (not recomputed) so TOC anchors match the ids produced by the
 * markdown pipeline's rehypeHeadingIds pass exactly, including dedupe suffixes.
 */
export function extractHeadings(html: string): TocHeading[] {
  const re = /<h([23])\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h\1>/gi;
  const headings: TocHeading[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    const level = Number(match[1]) - 2;
    const id = match[2];
    const text = match[3]
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (text) headings.push({ id, text, level });
  }
  return headings;
}
