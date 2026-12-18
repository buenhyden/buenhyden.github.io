import React from "react";
import { notFound } from "next/navigation";
import { getDictionary } from "@/i18n/get-dictionary";
import { BlogShell } from "@/components/BlogShell";
import {
  computeTopicCounts,
  getCachedLocaleBundle,
  isValidLocale,
} from "@/lib/site-data";

export function generateStaticParams() {
  return [{ locale: "ko" }, { locale: "en" }];
}

export default async function LocaleLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const [dict, bundle] = await Promise.all([
    getDictionary(locale),
    getCachedLocaleBundle(locale),
  ]);
  const topicCounts = computeTopicCounts(bundle.entries);

  return (
    <BlogShell locale={locale} dict={dict} topicCounts={topicCounts}>
      {children}
    </BlogShell>
  );
}
