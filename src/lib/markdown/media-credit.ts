import type { Element } from "hast";

/** One authored `media` frontmatter entry (CNT-04 R3). */
export type MediaEntry = {
  src?: unknown;
  origin?: unknown;
  author?: unknown;
  source_url?: unknown;
  license?: unknown;
};

/** R2: an author marks a purely decorative image with this alt value. */
export const DECORATIVE_ALT = "decorative";

const text = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";
const normalizeSrc = (src: string) => src.trim().replace(/^\.\//u, "");

/**
 * The reader-facing attribution line for a body image, or null when its media
 * entry carries nothing to credit. Values stay hast text, so authored markup
 * renders literally; only an http(s) source becomes a link.
 */
export function mediaCreditNode(
  src: string,
  media: readonly MediaEntry[] | undefined,
  lang?: string,
): Element | null {
  const key = normalizeSrc(src);
  const entry = media?.find((item) => normalizeSrc(text(item.src)) === key);
  if (!entry) return null;
  const isKo = lang !== "en";
  const author = text(entry.author);
  const license = text(entry.license);
  const sourceUrl = text(entry.source_url);
  const aiGenerated = entry.origin === "ai-generated";
  if (!author && !license && !aiGenerated) return null;

  const children: Element["children"] = [
    { type: "text", value: isKo ? "이미지: " : "Image: " },
  ];
  if (author) {
    children.push(
      /^https?:\/\/\S+$/u.test(sourceUrl)
        ? {
            type: "element",
            tagName: "a",
            properties: { href: sourceUrl, rel: ["noopener", "noreferrer"] },
            children: [{ type: "text", value: author }],
          }
        : { type: "text", value: author },
    );
  }
  const rest = [
    license,
    aiGenerated ? (isKo ? "AI 생성" : "AI-generated") : "",
  ].filter(Boolean);
  if (rest.length > 0) {
    children.push({
      type: "text",
      value: `${author ? " · " : ""}${rest.join(" · ")}`,
    });
  }
  return {
    type: "element",
    tagName: "span",
    properties: {
      className: ["notebook-media-credit"],
      "data-media-credit": "",
    },
    children,
  };
}
