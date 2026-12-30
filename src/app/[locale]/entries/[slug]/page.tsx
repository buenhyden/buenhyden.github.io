import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import {
  EntryReaderView,
  type RelatedEntry,
} from "@/components/EntryReaderView";
import { JsonLdScript } from "@/components/JsonLdScript";
import { loadLocaleContent } from "@/lib/content-loader";
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
} from "@/lib/safe-json-ld";
import { buildLocalizedMetadata, resolveOgImageUrl } from "@/lib/seo";
import {
  getCachedImageManifest,
  getCachedLocaleBundle,
  getCachedSiteConfig,
  isValidLocale,
} from "@/lib/site-data";
import { partLabel, seriesOfEntry } from "@/lib/series";
import { sameTopicEntries, type StreamEntryStub } from "@/lib/streams";

export async function generateStaticParams() {
  const [ko, en] = await Promise.all([
    loadLocaleContent("ko"),
    loadLocaleContent("en"),
  ]);
  return [
    ...ko.entries.map((entry) => ({ locale: "ko", slug: entry.slug })),
    ...en.entries.map((entry) => ({ locale: "en", slug: entry.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) return {};
  const bundle = await getCachedLocaleBundle(locale);
  const entry = bundle.entries.find((e) => e.slug === slug);
  if (!entry) return {};

  const ogImage = resolveOgImageUrl({ cover: entry.cover, topic: entry.topic });

  return buildLocalizedMetadata({
    locale,
    title: entry.title,
    description: entry.description,
    canonicalPath: `/${locale}/entries/${entry.slug}/`,
    counterpartCheck: {
      kind: "entry",
      slug: entry.slug,
      koPath: `/ko/entries/${entry.slug}/`,
      enPath: `/en/entries/${entry.slug}/`,
    },
    ogImage,
    ogType: "article",
    publishedTime: entry.date,
    modifiedTime: entry.updated,
    tags: entry.tags,
  });
}

export default async function EntryPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) notFound();

  const [dict, bundle] = await Promise.all([
    getDictionary(locale),
    getCachedLocaleBundle(locale),
  ]);
  const entry = bundle.entries.find((e) => e.slug === slug);
  if (!entry) notFound();

  const manifest = getCachedImageManifest();
  const giscus = getCachedSiteConfig().integrations.giscus;
  const ogImage = resolveOgImageUrl({ cover: entry.cover, topic: entry.topic });

  const streamEntries: StreamEntryStub[] = bundle.entries.map((e) => ({
    slug: e.slug,
    title: e.title,
    topic: e.topic,
    date: e.date,
    url: e.url,
  }));

  const related = sameTopicEntries(slug, bundle.series, bundle.entries).map(
    (e): RelatedEntry => ({
      slug: e.slug,
      title: e.title,
      description: e.description,
      topic: e.topic,
      numberCode: e.numberCode,
      date: e.date,
      cover: e.cover,
      rendered: { readingMinutes: e.rendered.readingMinutes },
      part: partLabel(e.slug, bundle.series, bundle.entries),
    }),
  );

  const wordCount = entry.rendered.plainText
    ? entry.rendered.plainText.split(/\s+/).length
    : undefined;

  const blogPosting = buildBlogPostingJsonLd({
    locale,
    url: `/${locale}/entries/${entry.slug}/`,
    title: entry.title,
    description: entry.description,
    datePublished: entry.date,
    dateModified: entry.updated,
    tags: entry.tags,
    topic: entry.topic,
    imageUrl: ogImage,
    wordCount,
  });

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "buenhyden", path: `/${locale}/` },
    { name: dict.archive.title, path: `/${locale}/archive/` },
    { name: entry.title, path: `/${locale}/entries/${entry.slug}/` },
  ]);

  return (
    <>
      <JsonLdScript data={blogPosting} />
      <JsonLdScript data={breadcrumb} />
      <EntryReaderView
        locale={locale}
        dict={dict}
        manifest={manifest}
        entry={entry}
        streamEntries={streamEntries}
        series={seriesOfEntry(entry.slug, bundle.series, bundle.entries)}
        related={related}
        giscus={giscus}
      />
    </>
  );
}
