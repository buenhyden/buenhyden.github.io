import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { loadLocaleContent } from "@/lib/content-loader";
import { SITE_METADATA_BASE } from "@/lib/seo";
import { getCachedLocaleBundle, isValidLocale } from "@/lib/site-data";

export async function generateStaticParams() {
  const [ko, en] = await Promise.all([
    loadLocaleContent("ko"),
    loadLocaleContent("en"),
  ]);
  return [
    ...ko.legacyRedirects.map((r) => ({
      locale: "ko",
      legacySlug: r.legacySlug,
    })),
    ...en.legacyRedirects.map((r) => ({
      locale: "en",
      legacySlug: r.legacySlug,
    })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; legacySlug: string }>;
}): Promise<Metadata> {
  const { locale, legacySlug } = await params;
  if (!isValidLocale(locale)) return {};
  const bundle = await getCachedLocaleBundle(locale);
  const record = bundle.legacyRedirects.find(
    (r) => r.legacySlug === legacySlug,
  );
  if (!record) return {};

  return {
    metadataBase: SITE_METADATA_BASE,
    title:
      locale === "en"
        ? "Redirecting to project..."
        : "프로젝트 페이지로 이동 중...",
    robots: { index: false, follow: true },
    alternates: {
      canonical: record.to,
    },
  };
}

export default async function LegacyProjectRedirectPage({
  params,
}: {
  params: Promise<{ locale: string; legacySlug: string }>;
}) {
  const { locale, legacySlug } = await params;
  if (!isValidLocale(locale)) notFound();

  const bundle = await getCachedLocaleBundle(locale);
  const record = bundle.legacyRedirects.find(
    (r) => r.legacySlug === legacySlug,
  );
  if (!record) notFound();

  const target = record.to;
  const safeTargetJson = JSON.stringify(target).replace(/</g, "\\u003c");

  return (
    <div className="mx-auto max-w-xl px-6 py-28 text-center">
      <meta httpEquiv="refresh" content={`0;url=${target}`} />
      <script
        dangerouslySetInnerHTML={{
          __html: `window.location.replace(${safeTargetJson});`,
        }}
      />
      <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">
        {locale === "en" ? "Moved Permanently" : "페이지 주소가 이동되었습니다"}
      </p>
      <h1 className="mt-3 font-serif text-2xl font-semibold text-ink">
        {locale === "en"
          ? "Redirecting to the updated project page..."
          : "새 프로젝트 주소로 이동하고 있습니다..."}
      </h1>
      <p className="mt-4 text-sm text-ink-secondary">
        <Link
          href={target}
          className="underline underline-offset-4 hover:text-accent"
        >
          {target}
        </Link>
      </p>
    </div>
  );
}
