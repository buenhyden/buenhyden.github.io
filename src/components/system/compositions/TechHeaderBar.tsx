"use client";

import type { MenuItem, SiteConfig } from "@/lib/config/site-config";
import { useRouter } from "next/navigation";
import * as React from "react";
import { HeaderLogo } from "@/components/layout/HeaderLogo";
import { HeaderNav } from "@/components/layout/HeaderNav";
import { HeaderTools } from "@/components/layout/HeaderTools";
import { useLanguage } from "@/components/layout/LanguageContext";
import { siteHasSearch } from "@/lib/navigation/site-navigation";

export function TechHeaderBar({
  menuItems,
  siteConfig,
  languageAltTitle,
}: {
  menuItems: MenuItem[];
  siteConfig: SiteConfig;
  languageAltTitle?: string;
}) {
  const { language, defaultLanguage } = useLanguage();
  const router = useRouter();
  const searchPath =
    language === defaultLanguage ? "/search/" : `/${language}/search/`;

  // The shortcut outlived the modal it used to open. It now goes to the same
  // page the header links reach, so there is one search surface and one URL.
  const hasSearch = siteHasSearch(siteConfig.site);
  React.useEffect(() => {
    if (!hasSearch) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        router.push(searchPath);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [hasSearch, router, searchPath]);

  const toLocalizedPath = React.useCallback(
    (rawUrl: string) => {
      if (/^https?:\/\//i.test(rawUrl)) return rawUrl;
      const normalized = rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`;
      if (language === defaultLanguage) return normalized;
      if (normalized === "/") return `/${language}/`;
      if (
        normalized === `/${language}` ||
        normalized.startsWith(`/${language}/`)
      ) {
        return normalized;
      }
      return `/${language}${normalized}`;
    },
    [defaultLanguage, language],
  );

  return (
    <header
      className="notebook-header layout-safe-gutter safe-area-header sticky top-0 z-50 w-full bg-background/94 backdrop-blur-md"
      data-site-header="editorial"
    >
      <div className="mx-auto flex min-h-[4.75rem] w-full max-w-(--layout-max-width) items-center justify-between gap-4 border-b border-border/80 transition-colors duration-200 lg:min-h-[6.25rem]">
        <div className="flex min-w-0 items-center gap-8 xl:gap-16">
          <HeaderLogo
            toLocalizedPath={toLocalizedPath}
            label={siteConfig.params.label}
          />
          <HeaderNav
            menuItems={menuItems}
            language={language}
            defaultLanguage={defaultLanguage}
            site={siteConfig.site}
            crossLink={siteConfig.menus?.cross}
            toLocalizedPath={toLocalizedPath}
          />
        </div>

        <HeaderTools
          menuItems={menuItems}
          siteConfig={siteConfig}
          languageAltTitle={languageAltTitle}
        />
      </div>
    </header>
  );
}
