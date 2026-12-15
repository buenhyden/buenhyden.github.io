import { renderSectionIndexPage } from "@/components/content/SectionIndexPage";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import type { Metadata } from "next";
import { buildSectionLandingMetadata } from "@/lib/metadata/localized-page-metadata";

export const metadata: Metadata = buildSectionLandingMetadata(
  loadSiteConfig(),
  "posts",
  {
    title: "Technical notes",
    description: "Structured technical notes and references.",
  },
);

export default async function PostsIndexPage() {
  return await renderSectionIndexPage("posts", 1);
}
