import React from "react";
import type { Metadata, Viewport } from "next";
import { SITE_METADATA_BASE } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_METADATA_BASE,
  title: {
    default: "buenhyden · 안주하지 않는 학습과 일상의 기록",
    template: "%s · buenhyden",
  },
  description:
    "백엔드·플랫폼·DevOps 엔지니어의 기술 기록, 학습 노트, 일상의 소회와 프로젝트 아카이브.",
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
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e14" },
  ],
};

/**
 * Tiny synchronous before-paint theme hydration script preventing FOUC
 * (reads `buenhyden-spatial-theme` or `prefers-color-scheme` before first paint).
 */
const THEME_INIT_SCRIPT = `(function(){try{var k="buenhyden-spatial-theme";var saved=localStorage.getItem(k);var sys=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";var metas=document.querySelectorAll('meta[name="color-scheme"]');if(saved==="light"||saved==="dark"){metas.forEach(function(m){m.setAttribute("content",saved);});document.documentElement.setAttribute("data-theme",saved);document.documentElement.style.colorScheme=saved;}else{metas.forEach(function(m){m.setAttribute("content","light dark");});document.documentElement.setAttribute("data-theme",sys);document.documentElement.style.colorScheme=sys;}document.documentElement.setAttribute("data-skin","blog");}catch(e){}})();`;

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
      data-theme="light"
      data-site-signature={siteSignature}
      data-source-sha={sourceSha}
      suppressHydrationWarning
    >
      <head>
        <link
          rel="preconnect"
          href="https://hangeul.pstatic.net"
          crossOrigin="anonymous"
        />
        <link
          rel="preconnect"
          href="https://cdn.jsdelivr.net"
          crossOrigin="anonymous"
        />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://hangeul.pstatic.net/maruburi/maruburi.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..500&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-canvas text-ink antialiased selection:bg-accent-soft selection:text-accent">
        {children}
      </body>
    </html>
  );
}
