import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { ArchiveHubView } from "@/components/ArchiveHubView";
import { JsonLdScript } from "@/components/JsonLdScript";
import { buildBreadcrumbJsonLd } from "@/lib/safe-json-ld";
import { buildLocalizedMetadata, resolveOgImageUrl } from "@/lib/seo";
import {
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
    title: dict.archive.title,
    description: dict.archive.description,
    canonicalPath: `/${locale}/archive/`,
    staticAlternates: { koPath: "/ko/archive/", enPath: "/en/archive/" },
    ogImage: resolveOgImageUrl({ pageAssetId: "01" }),
    ogType: "website",
  });
}

export default async function ArchivePage({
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

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "buenhyden", path: `/${locale}/` },
    { name: dict.archive.title, path: `/${locale}/archive/` },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <Suspense fallback={null}>
        <ArchiveHubView
          locale={locale}
          dict={dict}
          manifest={manifest}
          entries={bundle.entries}
          series={bundle.series}
        />
      </Suspense>
    </>
  );
}
