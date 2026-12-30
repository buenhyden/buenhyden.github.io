import React from "react";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/get-dictionary";
import { BlogShell } from "@/components/BlogShell";
import { HomeLandingView } from "@/components/HomeLandingView";
import { JsonLdScript } from "@/components/JsonLdScript";
import { buildPersonJsonLd } from "@/lib/safe-json-ld";
import { buildLocalizedMetadata, resolveOgImageUrl } from "@/lib/seo";
import {
  computeTopicCounts,
  getAuthorGithubUrl,
  getCachedImageManifest,
  getCachedLocaleBundle,
} from "@/lib/site-data";

export async function generateMetadata(): Promise<Metadata> {
  const dict = await getDictionary("ko");
  return buildLocalizedMetadata({
    locale: "ko",
    title: dict.home.heroTitle,
    description: dict.home.heroDescription,
    canonicalPath: "/",
    staticAlternates: { koPath: "/ko/", enPath: "/en/" },
    ogImage: resolveOgImageUrl({ pageAssetId: "01" }),
    ogType: "website",
  });
}

export default async function RootHomePage() {
  const [dict, bundle] = await Promise.all([
    getDictionary("ko"),
    getCachedLocaleBundle("ko"),
  ]);
  const manifest = getCachedImageManifest();
  const topicCounts = computeTopicCounts(bundle.entries);
  const featuredProjects = bundle.projects
    .filter((p) => typeof p.featuredRank === "number")
    .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99));

  const githubUrl = getAuthorGithubUrl();

  return (
    <BlogShell
      locale="ko"
      dict={dict}
      topicCounts={topicCounts}
      githubUrl={githubUrl}
    >
      <JsonLdScript data={buildPersonJsonLd("ko")} />
      <HomeLandingView
        locale="ko"
        dict={dict}
        manifest={manifest}
        entries={bundle.entries}
        series={bundle.series}
        featuredProjects={featuredProjects}
        topicCounts={topicCounts}
      />
    </BlogShell>
  );
}
