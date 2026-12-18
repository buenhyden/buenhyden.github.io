import React from "react";
import type { Metadata, Viewport } from "next";
import { SITE_METADATA_BASE } from "@/lib/seo";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_METADATA_BASE,
  title: {
    default: "buenhyden — 안주하지 않는 학습과 일상의 기록",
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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf7f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0e14" },
  ],
};

/**
 * Tiny synchronous before-paint theme hydration script preventing FOUC
 * (reads `buenhyden-spatial-theme` or `prefers-color-scheme` before first paint).
 */
const THEME_INIT_SCRIPT = `(function(){try{var k="buenhyden-spatial-theme";var t=localStorage.getItem(k);if(t!=="light"&&t!=="dark"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";}document.documentElement.setAttribute("data-theme",t);document.documentElement.setAttribute("data-skin","blog");document.documentElement.style.colorScheme=t;}catch(e){}})();`;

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
        <meta name="color-scheme" content="light dark" />
        <link rel="preconnect" href="https://hangeul.pstatic.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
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
