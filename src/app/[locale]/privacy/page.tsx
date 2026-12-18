import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { JsonLdScript } from "@/components/JsonLdScript";
import { PrivacyView } from "@/components/ProfileViews";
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
    title: bundle.privacy?.title || dict.about.privacyTitle,
    description: bundle.privacy?.description || dict.about.privacyDesc,
    canonicalPath: `/${locale}/privacy/`,
    counterpartCheck: {
      kind: "privacy",
      slug: "",
      koPath: "/ko/privacy/",
      enPath: "/en/privacy/",
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "15" }),
    ogType: "website",
  });
}

export default async function PrivacyPage({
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
  if (!bundle.privacy) notFound();

  const manifest = getCachedImageManifest();

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "buenhyden", path: `/${locale}/` },
    {
      name: bundle.privacy.title || dict.about.privacyTitle,
      path: `/${locale}/privacy/`,
    },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <PrivacyView
        locale={locale}
        dict={dict}
        manifest={manifest}
        page={bundle.privacy}
      />
    </>
  );
}
