import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { JsonLdScript } from "@/components/JsonLdScript";
import { ProjectDetailView } from "@/components/ProfileViews";
import { loadLocaleContent } from "@/lib/content-loader";
import {
  buildBreadcrumbJsonLd,
  buildProjectJsonLd,
} from "@/lib/safe-json-ld";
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
    ...ko.projects.map((p) => ({ locale: "ko", slug: p.slug })),
    ...en.projects.map((p) => ({ locale: "en", slug: p.slug })),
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
  const project = bundle.projects.find((p) => p.slug === slug);
  if (!project) return {};

  return buildLocalizedMetadata({
    locale,
    title: project.title,
    description: project.description,
    canonicalPath: `/${locale}/pages/projects/${project.slug}/`,
    counterpartCheck: {
      kind: "project",
      slug: project.slug,
      koPath: `/ko/pages/projects/${project.slug}/`,
      enPath: `/en/pages/projects/${project.slug}/`,
    },
    ogImage: resolveOgImageUrl({ pageAssetId: "17" }),
    ogType: "article",
    tags: [project.domain, ...project.stack],
  });
}

export default async function ProjectDetailPage({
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
  const project = bundle.projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const manifest = getCachedImageManifest();
  const repoLink = project.externalLinks.find((l) => l.type === "github")?.url;

  const projectLd = buildProjectJsonLd({
    locale,
    url: `/${locale}/pages/projects/${project.slug}/`,
    title: project.title,
    description: project.description,
    domain: project.domain,
    stack: project.stack,
    codeRepository: repoLink,
    datePublished: project.date,
  });

  const breadcrumb = buildBreadcrumbJsonLd([
    { name: "buenhyden", path: `/${locale}/` },
    { name: dict.about.projectsTitle, path: `/${locale}/pages/projects/` },
    { name: project.title, path: `/${locale}/pages/projects/${project.slug}/` },
  ]);

  return (
    <>
      <JsonLdScript data={projectLd} />
      <JsonLdScript data={breadcrumb} />
      <ProjectDetailView
        locale={locale}
        dict={dict}
        manifest={manifest}
        project={project}
      />
    </>
  );
}
