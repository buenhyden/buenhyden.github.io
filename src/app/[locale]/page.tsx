import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { HomeLandingView } from "@/components/HomeLandingView";
import { JsonLdScript } from "@/components/JsonLdScript";
import { buildPersonJsonLd } from "@/lib/safe-json-ld";
import { buildLocalizedMetadata, resolveOgImageUrl } from "@/lib/seo";
import {
  computeTopicCounts,
  getCachedImageManifest,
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
  const dict = await getDictionary(locale);
  return buildLocalizedMetadata({
    locale,
    title: dict.home.heroTitle,
    description: dict.home.heroDescription,
    canonicalPath: `/${locale}/`,
    counterpartCheck: {
      kind: "home",
      slug: "",
      koPath: "/ko/",
      enPath: "/en/",
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "01" }),
    ogType: "website",
  });
}

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();

  const [dict, bundle] = await Promise.all([
    getDictionary(locale),
    getCachedLocaleBundle(locale),
  ]);
  const manifest = getCachedImageManifest();
  const topicCounts = computeTopicCounts(bundle.entries);
  const featuredProjects = bundle.projects
    .filter((p) => typeof p.featuredRank === "number")
    .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99));

  return (
    <>
      <JsonLdScript data={buildPersonJsonLd(locale)} />
      <HomeLandingView
        locale={locale}
        dict={dict}
        manifest={manifest}
        entries={bundle.entries}
        series={bundle.series}
        featuredProjects={featuredProjects}
        topicCounts={topicCounts}
      />
    </>
  );
}
