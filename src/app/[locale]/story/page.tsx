import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryView } from "@/components/StoryView";
import { getDictionary } from "@/i18n/get-dictionary";
import { buildLocalizedMetadata } from "@/lib/seo";
import { isValidLocale } from "@/lib/site-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { story } = await getDictionary(locale);
  return {
    ...buildLocalizedMetadata({
      locale,
      title: story.title,
      description: story.description,
      canonicalPath: `/${locale}/story/`,
      staticAlternates: { koPath: "/ko/story/", enPath: "/en/story/" },
      ogImage: "/images/parallax/story/s1-scene-day-1600w.webp",
    }),
    // A trial page (SPEC-0010): also absent from the menu, the sitemap and the search index.
    robots: { index: false, follow: true },
  };
}

export default async function StoryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  return <StoryView locale={locale} dict={await getDictionary(locale)} />;
}
