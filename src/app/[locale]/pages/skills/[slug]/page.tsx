import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { JsonLdScript } from "@/components/JsonLdScript";
import { SkillDetailView } from "@/components/ProfileViews";
import { loadLocaleContent } from "@/lib/content-loader";
import { buildBreadcrumbJsonLd } from "@/lib/safe-json-ld";
import { buildLocalizedMetadata, resolveOgImageUrl } from "@/lib/seo";
import {
  getCachedImageManifest,
  getCachedLocaleBundle,
  isValidLocale,
} from "@/lib/site-data";

export async function generateStaticParams() {
  const [ko, en] = await Promise.all([
    loadLocaleContent("ko"),
    loadLocaleContent("en"),
  ]);
  return [
    ...ko.skills.map((s) => ({ locale: "ko", slug: s.slug })),
    ...en.skills.map((s) => ({ locale: "en", slug: s.slug })),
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
  const skill = bundle.skills.find((s) => s.slug === slug);
  if (!skill) return {};

  return buildLocalizedMetadata({
    locale,
    title: skill.title,
    description: skill.description,
    canonicalPath: `/${locale}/pages/skills/${skill.slug}/`,
    counterpartCheck: {
      kind: "skill",
      slug: skill.slug,
      koPath: `/ko/pages/skills/${skill.slug}/`,
      enPath: `/en/pages/skills/${skill.slug}/`,
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "19" }),
    ogType: "website",
  });
}

export default async function SkillDetailPage({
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
  const skill = bundle.skills.find((s) => s.slug === slug);
  if (!skill) notFound();

  const manifest = getCachedImageManifest();

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "buenhyden", path: `/${locale}/` },
    { name: dict.about.skillsTitle, path: `/${locale}/pages/skills/` },
    { name: skill.title, path: `/${locale}/pages/skills/${skill.slug}/` },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumb} />
      <SkillDetailView
        locale={locale}
        dict={dict}
        manifest={manifest}
        skill={skill}
      />
    </>
  );
}
