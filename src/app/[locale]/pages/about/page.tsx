import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { JsonLdScript } from "@/components/JsonLdScript";
import { AboutView } from "@/components/ProfileViews";
import { buildBreadcrumbJsonLd, buildPersonJsonLd } from "@/lib/safe-json-ld";
import { buildLocalizedMetadata, resolveOgImageUrl } from "@/lib/seo";
import {
  getAuthorGithubUrl,
  getCachedAuthorConfig,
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
    title: bundle.about?.title || dict.about.title,
    description: bundle.about?.description || dict.about.description,
    canonicalPath: `/${locale}/pages/about/`,
    counterpartCheck: {
      kind: "about",
      slug: "",
      koPath: "/ko/pages/about/",
      enPath: "/en/pages/about/",
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "15" }),
    ogType: "website",
  });
}

export default async function AboutPage({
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
  if (!bundle.about) notFound();

  const manifest = getCachedImageManifest();
  const author = getCachedAuthorConfig();

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "buenhyden", path: `/${locale}/` },
    {
      name: bundle.about.title || dict.about.title,
      path: `/${locale}/pages/about/`,
    },
  ]);

  return (
    <>
      <JsonLdScript data={buildPersonJsonLd(locale)} />
      <JsonLdScript data={breadcrumb} />
      <AboutView
        locale={locale}
        dict={dict}
        manifest={manifest}
        page={bundle.about}
        emailParts={author.antiHarvesting.emailParts}
        githubUrl={getAuthorGithubUrl()}
        // The page data must not carry the dates of the studies either.
        experiences={bundle.experiences.filter(
          ({ track }) => track === "career",
        )}
      />
    </>
  );
}
