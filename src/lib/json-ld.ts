import { parseFrontmatterDateToUtc } from "@/lib/date";

export function serializeJsonLd(value: Record<string, unknown>): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function schemaUrl(baseUrl: string, path: string): string {
  return new URL(path, baseUrl).toString();
}

type PageInput = {
  title: string;
  description?: string;
  baseUrl: string;
  path: string;
  language?: string;
  breadcrumbs?: ReadonlyArray<{ label: string; href: string }>;
};

export function buildWebPageJsonLd(
  input: PageInput,
  type:
    | "WebPage"
    | "AboutPage"
    | "CollectionPage"
    | "SearchResultsPage" = "WebPage",
) {
  const url = schemaUrl(input.baseUrl, input.path);
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": url,
    name: input.title,
    ...(input.description ? { description: input.description } : {}),
    url,
    ...(input.language ? { inLanguage: input.language } : {}),
    isPartOf: { "@id": schemaUrl(input.baseUrl, "/#website") },
    ...(input.breadcrumbs && input.breadcrumbs.length >= 2
      ? {
          breadcrumb: {
            "@type": "BreadcrumbList",
            itemListElement: input.breadcrumbs.map((item, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: item.label,
              item: schemaUrl(input.baseUrl, item.href),
            })),
          },
        }
      : {}),
  };
}

export function buildCollectionPageJsonLd(
  input: PageInput & {
    entries: ReadonlyArray<{ title: string; href: string }>;
  },
) {
  return {
    ...buildWebPageJsonLd(input, "CollectionPage"),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: input.entries.map((entry, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: schemaUrl(input.baseUrl, entry.href),
        name: entry.title,
      })),
    },
  };
}

export function buildReaderJsonLd(
  input: PageInput & {
    section: string;
    date?: unknown;
    showDate?: boolean;
    author?: string;
    image?: { src: string; semanticRole: string } | null;
    contentLocation?: Record<string, unknown>;
  },
) {
  const page = buildWebPageJsonLd(input);
  if (input.section === "about")
    return {
      ...page,
      ...(input.contentLocation
        ? { contentLocation: input.contentLocation }
        : {}),
    };
  const date = input.showDate ? parseFrontmatterDateToUtc(input.date) : null;
  const { name, breadcrumb, ...properties } = page;
  return {
    ...properties,
    "@type": "BlogPosting",
    "@id": `${page.url}#article`,
    headline: name,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": page.url,
      ...(breadcrumb ? { breadcrumb } : {}),
    },
    ...(date ? { datePublished: date.toISOString() } : {}),
    ...(input.author
      ? { author: { "@type": "Person", name: input.author } }
      : {}),
    ...(input.image?.semanticRole === "informative"
      ? { image: schemaUrl(input.baseUrl, input.image.src) }
      : {}),
    ...(input.contentLocation
      ? { contentLocation: input.contentLocation }
      : {}),
  };
}
