import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoryView } from "@/components/StoryView";
import { getDictionary } from "@/i18n/get-dictionary";
import { buildLocalizedMetadata } from "@/lib/seo";
import {
  computeTopicCounts,
  getCachedLocaleBundle,
  isValidLocale,
} from "@/lib/site-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) return {};
  const { story } = await getDictionary(locale);
  return buildLocalizedMetadata({
    locale,
    title: story.title,
    description: story.description,
    canonicalPath: `/${locale}/story/`,
    staticAlternates: { koPath: "/ko/story/", enPath: "/en/story/" },
    ogImage: "/images/parallax/story/s1-scene-day-1600w.webp",
  });
}

export default async function StoryPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  const [dict, { entries }] = await Promise.all([
    getDictionary(locale),
    getCachedLocaleBundle(locale),
  ]);
  return (
    <StoryView
      locale={locale}
      dict={dict}
      topicCounts={computeTopicCounts(entries)}
    />
  );
}
