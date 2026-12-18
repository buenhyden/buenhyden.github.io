import React from "react";
import type { Metadata } from "next";
import { getDictionary } from "@/i18n/get-dictionary";
import { BlogShell } from "@/components/BlogShell";
import { NotFoundView } from "@/components/NotFoundView";
import {
  computeTopicCounts,
  getCachedImageManifest,
  getCachedLocaleBundle,
} from "@/lib/site-data";

export const metadata: Metadata = {
  title: "404 — 페이지를 찾을 수 없습니다",
  description: "요청하신 주소가 이동되었거나 존재하지 않습니다.",
  robots: { index: false, follow: true },
};

export default async function NotFoundPage() {
  const [dict, bundle] = await Promise.all([
    getDictionary("ko"),
    getCachedLocaleBundle("ko"),
  ]);
  const manifest = getCachedImageManifest();
  const topicCounts = computeTopicCounts(bundle.entries);

  return (
    <BlogShell locale="ko" dict={dict} topicCounts={topicCounts}>
      <NotFoundView locale="ko" dict={dict} manifest={manifest} />
    </BlogShell>
  );
}
