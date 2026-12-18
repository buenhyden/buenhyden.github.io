import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { JsonLdScript } from "@/components/JsonLdScript";
import { SkillsHubView } from "@/components/ProfileViews";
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
    title: dict.about.skillsTitle,
    description: dict.about.skillsDesc,
    canonicalPath: `/${locale}/pages/skills/`,
    staticAlternates: {
      koPath: "/ko/pages/skills/",
      enPath: "/en/pages/skills/",
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "19" }),
    ogType: "website",
  });
}

export default async function SkillsPage({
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
    { name: dict.about.skillsTitle, path: `/${locale}/pages/skills/` },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <SkillsHubView
        locale={locale}
        dict={dict}
        manifest={manifest}
        skills={bundle.skills}
      />
    </>
  );
}
