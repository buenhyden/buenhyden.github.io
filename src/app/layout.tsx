import React from "react";
import type { Metadata, Viewport } from "next";
import {
  DESIGN_SYSTEM_FONT_PRECONNECTS,
  LATIN_MONO_CDN_STYLESHEET_URL,
  MARUBURI_FONT_FACE_CSS,
  PRETENDARD_CDN_STYLESHEET_INTEGRITY,
  PRETENDARD_CDN_STYLESHEET_URL,
} from "@buenhyden/design-system/core/fonts";
import { createThemeBootstrapScript } from "@buenhyden/design-system/core/theme-bootstrap";
import { THEME_SKIN_TOKENS } from "@buenhyden/design-tokens";
import { SITE_METADATA_BASE } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_METADATA_BASE,
  title: {
    default: "buenhyden · 안주하지 않는 학습과 일상의 기록",
    template: "%s · buenhyden",
  },
  description:
    "AI·백엔드·데이터·DevOps 엔지니어이자 FDE의 기술 기록, 학습 노트, 일상의 소회와 프로젝트 아카이브.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
  },
  alternates: {
    types: {
      "application/rss+xml": [
        { url: "/rss.ko.xml", title: "buenhyden RSS (한국어)" },
        { url: "/rss.en.xml", title: "buenhyden RSS (English)" },
      ],
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  colorScheme: "light dark",
  themeColor: [
    {
      media: "(prefers-color-scheme: light)",
      color: THEME_SKIN_TOKENS.blog.light.canvas,
    },
    {
      media: "(prefers-color-scheme: dark)",
      color: THEME_SKIN_TOKENS.blog.dark.canvas,
    },
  ],
};

/**
 * Synchronous before-paint theme hydration script from `@buenhyden/design-system/core/theme-bootstrap`.
 * Reads `buenhyden-spatial-theme` or `prefers-color-scheme` and sets `data-color-mode`, `data-skin`,
 * and `documentElement.style.colorScheme` without mutating `<meta name="color-scheme">` (React 19 safe).
 */
const THEME_INIT_SCRIPT = createThemeBootstrapScript({
  storageKey: "buenhyden-spatial-theme",
  skin: "blog",
});

/** Tells `BlogShell` whether the reader has moved the page, also before its code arrives. */
const READER_MOVED_SCRIPT = `["wheel","touchmove","keydown","pointerdown"].forEach(function(type){addEventListener(type,function(){window.__readerMoved=true},{once:true,passive:true,capture:true})})`;

/**
 * The exported archive page shows every entry. `globals.css` hides the page under this mark until `ArchiveHubView`
 * has applied the filter of the address, so that the list does not change and move in front of the reader.
 */
const ARCHIVE_FILTER_SCRIPT = `if(/\\/archive\\/?$/.test(location.pathname)&&/[?&](tab|topic|facet|tag|sort|view|q|page)=/.test(location.search))document.documentElement.setAttribute("data-archive-filter","")`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteSignature = process.env.BLOG_HTML_SIGNATURE || undefined;
  const sourceSha = process.env.BLOG_SOURCE_SHA || undefined;

  return (
    <html
      lang="ko"
      data-skin="blog"
      data-scroll-behavior="smooth"
      data-color-mode="light"
      data-site-signature={siteSignature}
      data-source-sha={sourceSha}
      suppressHydrationWarning
    >
      <head>
        {DESIGN_SYSTEM_FONT_PRECONNECTS.map((href) => (
          <link
            key={href}
            rel="preconnect"
            href={href}
            crossOrigin={
              href === "https://fonts.googleapis.com" ? undefined : "anonymous"
            }
          />
        ))}
        <style dangerouslySetInnerHTML={{ __html: MARUBURI_FONT_FACE_CSS }} />
        <link
          rel="stylesheet"
          href={PRETENDARD_CDN_STYLESHEET_URL}
          integrity={PRETENDARD_CDN_STYLESHEET_INTEGRITY}
          crossOrigin="anonymous"
        />
        <link rel="stylesheet" href={LATIN_MONO_CDN_STYLESHEET_URL} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: READER_MOVED_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: ARCHIVE_FILTER_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased selection:bg-accent-soft selection:text-ink">
        {children}
      </body>
    </html>
  );
}
