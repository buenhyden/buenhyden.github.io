import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { JsonLdScript } from "@/components/JsonLdScript";
import { ExperiencesView } from "@/components/ProfileViews";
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
  const [dict, bundle] = await Promise.all([
    getDictionary(locale),
    getCachedLocaleBundle(locale),
  ]);
  return buildLocalizedMetadata({
    locale,
    title: bundle.experiencesPage?.title || dict.about.experiencesTitle,
    description:
      bundle.experiencesPage?.description || dict.about.experiencesDesc,
    canonicalPath: `/${locale}/pages/about/experiences/`,
    counterpartCheck: {
      kind: "experiences",
      slug: "",
      koPath: "/ko/pages/about/experiences/",
      enPath: "/en/pages/about/experiences/",
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "15" }),
    ogType: "website",
  });
}

export default async function ExperiencesPage({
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
  if (!bundle.experiencesPage) notFound();

  const manifest = getCachedImageManifest();

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "buenhyden", path: `/${locale}/` },
    { name: dict.about.title, path: `/${locale}/pages/about/` },
    {
      name: bundle.experiencesPage.title || dict.about.experiencesTitle,
      path: `/${locale}/pages/about/experiences/`,
    },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <Suspense fallback={null}>
        <ExperiencesView
          locale={locale}
          dict={dict}
          manifest={manifest}
          page={bundle.experiencesPage}
          experiences={bundle.experiences}
        />
      </Suspense>
    </>
  );
}
