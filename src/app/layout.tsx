import { BackToTop } from "@/components/layout/BackToTop";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SkipNavLink } from "@/components/layout/SkipNavLink";
import { LanguageProvider } from "@/components/layout/LanguageContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { LegacyServiceWorkerCleanup } from "@/components/system/LegacyServiceWorkerCleanup";
import { MobileMenuProvider } from "@/contexts/MobileMenuContext";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { resolveBuildIdentity } from "@/lib/runtime/build-identity";
import "katex/dist/katex.min.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import React from "react";
import "./globals.css";

const bodySans = localFont({
  src: [
    {
      path: "./fonts/IBMPlexSansKR-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/IBMPlexSansKR-SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-body-sans",
  display: "swap",
  preload: false,
});

const displayMono = localFont({
  src: [
    {
      path: "./fonts/JetBrainsMono-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/JetBrainsMono-SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-display-mono",
  display: "swap",
  preload: false,
});

// Metadata digits and Latin come from JetBrains Mono, but its 0.6em space
// glyph pulls Korean metadata ("2026년 10월 21일") apart. The same files are
// declared again without the space, so the space falls through to the body
// sans while digits keep tabular mono widths.
const metaMono = localFont({
  src: [
    {
      path: "./fonts/JetBrainsMono-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/JetBrainsMono-SemiBold.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-meta-mono",
  display: "swap",
  preload: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+0021-007E, U+00A1-00FF, U+2010-2027, U+2030-205E",
    },
  ],
});

// Editorial serif for Latin headings; Korean headings fall back to
// IBM Plex Sans KR via the CSS font stack (no heavy KR serif webfont).
const displaySerif = localFont({
  src: "./fonts/SourceSerif4-Variable.woff2",
  weight: "400 700",
  variable: "--font-display-serif",
  display: "swap",
  preload: false,
});

const siteConfig = loadSiteConfig();
const buildIdentity = resolveBuildIdentity();
const defaultLanguageCode = siteConfig.params.defaultLanguageCode;
const supportedLanguages = siteConfig.params.supportedLanguages;
const languageAlternates = Object.fromEntries(
  supportedLanguages.map((lang) => [
    lang,
    lang === defaultLanguageCode ? "/" : `/${lang}/`,
  ]),
) as Record<string, string>;
const googleMeasurementId = siteConfig.analytics.googleAnalyticsId;
const adsensePublisherId = siteConfig.ads.googleAdsenseId;
const adsEnabled = siteConfig.ads.enabled;
const siteVerificationTag = siteConfig.analytics.siteVerificationTag;
const headerMenuItems = siteConfig.menus?.main ?? [];

function requireSiteAsset(value: string | undefined, key: string): string {
  if (value) return value;
  throw new Error(`Missing required site asset config: ${key}`);
}

const favicon = requireSiteAsset(
  siteConfig.params.assets?.favicon,
  "params.assets.favicon",
);
const favicon16x16 = requireSiteAsset(
  siteConfig.params.assets?.favicon16x16,
  "params.assets.favicon16x16",
);
const favicon32x32 = requireSiteAsset(
  siteConfig.params.assets?.favicon32x32,
  "params.assets.favicon32x32",
);
const appleTouchIcon = requireSiteAsset(
  siteConfig.params.assets?.apple_touch_icon,
  "params.assets.apple_touch_icon",
);

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.baseURL),
  title: {
    default: siteConfig.title.default,
    template: `%s | ${siteConfig.title.default}`,
  },
  description: siteConfig.description?.default,
  other: {
    "blog-source-sha": buildIdentity.sourceSha,
    "blog-html-signature": buildIdentity.htmlSignature,
    ...(siteVerificationTag
      ? { "google-site-verification": siteVerificationTag }
      : {}),
    ...(adsensePublisherId
      ? { "google-adsense-account": adsensePublisherId }
      : {}),
  },
  alternates: {
    canonical: "/",
    languages: languageAlternates,
  },
  openGraph: {
    type: "website",
    url: siteConfig.baseURL,
    siteName: siteConfig.title.default,
    title: siteConfig.title.default,
    description: siteConfig.description?.default,
    locale: defaultLanguageCode === "ko" ? "ko_KR" : "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.title.default,
    description: siteConfig.description?.default,
  },
  icons: {
    icon: [
      {
        url: favicon,
      },
      {
        url: favicon16x16,
        sizes: "16x16",
        type: "image/png",
      },
      {
        url: favicon32x32,
        sizes: "32x32",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: appleTouchIcon,
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const defaultTheme =
    siteConfig.params.defaultTheme === "light"
      ? "light"
      : siteConfig.params.defaultTheme === "dark"
        ? "dark"
        : "system";
  const layoutVars = {
    "--layout-max-width": siteConfig.layout.maxWidth,
    "--layout-gutter-x": siteConfig.layout.gutterX,
    "--sidebar-width": siteConfig.layout.sidebarWidth,
    "--toc-width": siteConfig.layout.tocWidth,
    "--content-max": siteConfig.layout.contentMaxWidth,
    "--content-shell-max": siteConfig.layout.contentMaxWidth ?? "720px",
  } as React.CSSProperties;
  return (
    <html
      lang={defaultLanguageCode}
      style={layoutVars}
      data-site-signature={buildIdentity.htmlSignature}
      data-source-sha={buildIdentity.sourceSha}
      data-legacy-cleanup-release="1"
      suppressHydrationWarning
      data-scroll-behavior="smooth"
    >
      <body
        className={`${bodySans.variable} ${displayMono.variable} ${metaMono.variable} ${displaySerif.variable} notebook-body antialiased min-h-screen bg-background flex flex-col`}
      >
        <LegacyServiceWorkerCleanup />
        <ThemeProvider
          attribute="class"
          defaultTheme={defaultTheme}
          enableSystem
          storageKey="theme"
        >
          <LanguageProvider
            defaultLanguage={defaultLanguageCode}
            supportedLanguages={supportedLanguages}
          >
            <MobileMenuProvider>
              <div className="site-chassis relative flex min-h-screen flex-col">
                <SkipNavLink />
                <Header
                  menuItems={headerMenuItems}
                  siteConfig={siteConfig}
                  languageAltTitle={siteConfig.params.languageAltTitle}
                />
                <main
                  id="main-content"
                  className="notebook-main layout-safe-gutter flex-1 w-full max-w-(--layout-max-width) mx-auto min-w-0"
                >
                  {children}
                </main>
                <Footer
                  measurementId={
                    process.env.NODE_ENV !== "development"
                      ? googleMeasurementId
                      : undefined
                  }
                  adsensePublisherId={
                    process.env.NODE_ENV !== "development"
                      ? adsensePublisherId
                      : undefined
                  }
                  adsEnabled={
                    process.env.NODE_ENV !== "development" ? adsEnabled : false
                  }
                />
                <BackToTop />
              </div>
            </MobileMenuProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
