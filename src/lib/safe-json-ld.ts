/**
 * XSS-safe JSON-LD serialization & Schema.org / AEO builders (`src/lib/safe-json-ld.ts`).
 * Strictly escapes `<` to `\u003c` (plus `>`, `&`, U+2028, U+2029) so untrusted strings
 * can never break out of `<script type="application/ld+json">`.
 */

import type { LocaleCode } from "./content-loader";

export const SITE_ORIGIN = "https://buenhyden.github.io";

export function serializeSafeJsonLd(payload: unknown): string {
  return JSON.stringify(payload)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function buildBreadcrumbJsonLd(
  items: readonly BreadcrumbItem[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${SITE_ORIGIN}${item.path}`,
    })),
  };
}

export function buildPersonJsonLd(locale: LocaleCode): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "buenhyden",
    url: `${SITE_ORIGIN}/${locale}/pages/about/`,
    sameAs: ["https://github.com/buenhyden"],
    jobTitle:
      locale === "en"
        ? "AI, Backend, Data & DevOps Engineer, FDE"
        : "AI·백엔드·데이터·DevOps 엔지니어, FDE",
    description:
      locale === "en"
        ? "Personal editorial archive covering software systems, AI agents, learning notes, and everyday reflections."
        : "소프트웨어 시스템, AI 에이전트, 학습 노트와 일상의 기록을 모으는 개인 서재.",
  };
}

export function buildBlogPostingJsonLd(input: {
  locale: LocaleCode;
  url: string;
  title: string;
  description: string;
  datePublished: string;
  dateModified?: string;
  tags: readonly string[];
  topic: string;
  imageUrl: string;
  wordCount?: number;
}): Record<string, unknown> {
  const canonicalUrl = `${SITE_ORIGIN}${input.url}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    headline: input.title,
    description: input.description,
    abstract: input.description,
    keywords: input.tags.join(", "),
    articleSection: input.topic,
    inLanguage: input.locale,
    datePublished: input.datePublished,
    dateModified: input.dateModified ?? input.datePublished,
    image: input.imageUrl.startsWith("http")
      ? input.imageUrl
      : `${SITE_ORIGIN}${input.imageUrl}`,
    author: {
      "@type": "Person",
      name: "buenhyden",
      url: `${SITE_ORIGIN}/${input.locale}/pages/about/`,
    },
    publisher: {
      "@type": "Person",
      name: "buenhyden",
      url: SITE_ORIGIN,
    },
    ...(input.wordCount ? { wordCount: input.wordCount } : {}),
  };
}

export function buildProjectJsonLd(input: {
  locale: LocaleCode;
  url: string;
  title: string;
  description: string;
  domain: string;
  stack: readonly string[];
  codeRepository?: string;
  datePublished?: string;
}): Record<string, unknown> {
  const isSoftware = Boolean(input.codeRepository);
  return {
    "@context": "https://schema.org",
    "@type": isSoftware ? "SoftwareSourceCode" : "CreativeWork",
    name: input.title,
    description: input.description,
    url: `${SITE_ORIGIN}${input.url}`,
    inLanguage: input.locale,
    keywords: [input.domain, ...input.stack].join(", "),
    ...(input.codeRepository ? { codeRepository: input.codeRepository } : {}),
    ...(input.datePublished ? { datePublished: input.datePublished } : {}),
    author: {
      "@type": "Person",
      name: "buenhyden",
      url: `${SITE_ORIGIN}/${input.locale}/pages/about/`,
    },
  };
}
