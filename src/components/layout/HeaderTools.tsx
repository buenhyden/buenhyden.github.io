"use client";

import { getLocalizedString } from "@/lib/config/localized";
import type { MenuItem, SiteConfig } from "@/lib/config/site-config";
import { Search } from "lucide-react";
import Link from "next/link";
import { siteHasSearch } from "@/lib/navigation/site-navigation";
import { useLanguage } from "./LanguageContext";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";

export function HeaderTools({
  menuItems,
  siteConfig,
  languageAltTitle,
}: {
  menuItems: MenuItem[];
  siteConfig: SiteConfig;
  languageAltTitle?: string;
}) {
  const { language, defaultLanguage, mounted } = useLanguage();
  // Named from the page it opens rather than a separate label, so the icon and
  // its destination cannot drift apart.
  const searchLabel = getLocalizedString(
    siteConfig.params.uiText.searchPage.title,
    language,
  );
  const searchPath =
    language === defaultLanguage ? "/search/" : `/${language}/search/`;

  return (
    <div className="flex items-center gap-1.5" data-global-tools>
      {siteHasSearch(siteConfig.site) ? (
        <Link
          href={searchPath}
          prefetch={false}
          className="inline-flex min-h-11 min-w-11 items-center justify-center text-foreground/62 transition-colors hover:text-primary-strong focus-ring lg:hidden"
          aria-label={searchLabel}
          data-search-trigger=""
        >
          <Search className="h-[1.15rem] w-[1.15rem]" aria-hidden="true" />
        </Link>
      ) : null}

      <div className="hidden lg:block">
        <LanguageSwitcher languageAltTitle={languageAltTitle} />
      </div>

      {mounted ? (
        // One theme control everywhere: the same light/system/dark radiogroup
        // the mobile menu shows.
        <ThemeToggle
          labels={siteConfig.params.uiText.mobileMenu}
          language={language}
          layoutId="theme-thumb-desktop"
          className="hidden lg:flex"
        />
      ) : null}

      <div className="flex items-center gap-1 lg:hidden">
        <MobileMenu items={menuItems} siteConfig={siteConfig} />
      </div>
    </div>
  );
}
