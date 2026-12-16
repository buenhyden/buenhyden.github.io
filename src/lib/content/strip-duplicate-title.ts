import type { Element } from "hast";

/** Compare decoded HAST text without mistaking literal angle brackets for tags. */
export function normalizePresentedText(node: Element): string {
  const text = (item: Element | { type: string; value?: string }): string =>
    item.type === "text"
      ? item.value ?? ""
      : "children" in item
        ? (item.children as typeof node.children).map((child) => text(child as Element)).join("")
        : "";
  return text(node).replace(/\s+/g, " ").trim().toLowerCase();
}

/**
 * Removes a leading <h1> from rendered article HTML when its text repeats the
 * frontmatter title. Vault notes often start with `# <title>`, which would
 * otherwise render the title twice under the article header (and produce two
 * h1 landmarks on one page).
 */
function normalizeHeadingText(value: string): string {
  return value
    .replace(/<[^>]+>/g, "")
    .replace(/&#(?:x([0-9a-f]+)|([0-9]+));/gi, (entity, hex, decimal) => {
      const codePoint = Number.parseInt(hex ?? decimal, hex ? 16 : 10);
      return Number.isInteger(codePoint) &&
        codePoint >= 0 &&
        codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : entity;
    })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function stripDuplicateTitleHeading(
  html: string,
  title: string,
  description?: string,
): string {
  const normalizedTitle = normalizeHeadingText(title);
  if (!normalizedTitle) return html;

  const match = /^\s*<h1(?:\s[^>]*)?>([\s\S]*?)<\/h1>/.exec(html);
  if (!match) return html;
  if (normalizeHeadingText(match[1]) !== normalizedTitle) return html;

  let remainder = html.slice(match.index + match[0].length).replace(/^\s+/, "");
  const normalizedDescription = normalizeHeadingText(description ?? "");
  if (!normalizedDescription) return remainder;

  const leadParagraph = /^<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/.exec(remainder);
  if (
    leadParagraph &&
    normalizeHeadingText(leadParagraph[1]) === normalizedDescription
  ) {
    remainder = remainder
      .slice(leadParagraph.index + leadParagraph[0].length)
      .replace(/^\s+/, "");
  }

  return remainder;
}
