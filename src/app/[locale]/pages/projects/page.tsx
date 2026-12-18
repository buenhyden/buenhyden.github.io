import React, { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { JsonLdScript } from "@/components/JsonLdScript";
import { ProjectsHubView } from "@/components/ProfileViews";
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
    title: dict.about.projectsTitle,
    description: dict.about.projectsDesc,
    canonicalPath: `/${locale}/pages/projects/`,
    staticAlternates: {
      koPath: "/ko/pages/projects/",
      enPath: "/en/pages/projects/",
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "17" }),
    ogType: "website",
  });
}

export default async function ProjectsPage({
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
    { name: dict.about.title, path: `/${locale}/pages/about/` },
    { name: dict.about.projectsTitle, path: `/${locale}/pages/projects/` },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <Suspense fallback={null}>
        <ProjectsHubView
          locale={locale}
          dict={dict}
          manifest={manifest}
          projects={bundle.projects}
        />
      </Suspense>
    </>
  );
}
