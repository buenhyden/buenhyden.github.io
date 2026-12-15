"use client";

import type {
  LanguageCode,
  MenuItem,
  SiteProfile,
} from "@/lib/config/site-config";
import { cn } from "@/lib/utils";
import { getLocalizedString } from "@/lib/config/localized";
import {
  crossSiteHref,
  primaryNavigationItems,
} from "@/lib/navigation/site-navigation";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function HeaderNav({
  menuItems,
  language,
  defaultLanguage = "ko",
  site = "blog",
  crossLink,
  toLocalizedPath,
}: {
  menuItems: MenuItem[];
  language: LanguageCode;
  defaultLanguage?: LanguageCode;
  site?: SiteProfile;
  crossLink?: MenuItem;
  toLocalizedPath: (path: string) => string;
}) {
  const pathname = usePathname();
  const isKo = language === "ko";
  const orderedItems = primaryNavigationItems(menuItems, site, {
    identifier: "search",
    name: isKo ? "검색" : "Search",
    url: "/search/",
    weight: 40,
  });
  // Search is a destination, not an overlay, so this is a real link: it opens
  // in a new tab, survives a dead script, and needs no handler to work.
  const navigationItems = orderedItems.map((item) => {
    const localizedPath = toLocalizedPath(item.url);
    const normalizedLocalizedPath = localizedPath.replace(/\/+$/, "") || "/";
    const normalizedCurrentPath = pathname.replace(/\/+$/, "") || "/";
    const isActive =
      normalizedCurrentPath === normalizedLocalizedPath ||
      normalizedCurrentPath.startsWith(`${normalizedLocalizedPath}/`);
    return (
      <Link
        key={`${item.identifier ?? item.name}:${item.url}`}
        href={localizedPath}
        prefetch={false}
        title={item.title}
        data-search-trigger={item.identifier === "search" ? "" : undefined}
        aria-current={isActive ? "page" : undefined}
        className={cn(
          "relative inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-primary-strong after:transition-transform hover:text-foreground focus-ring",
          isActive
            ? "text-foreground after:scale-x-100"
            : "text-foreground/68 hover:after:scale-x-100",
        )}
      >
        {item.localizedName
          ? getLocalizedString(item.localizedName, language)
          : item.name}
      </Link>
    );
  });

  return (
    <nav
      className="hidden items-center gap-5 font-display text-[0.98rem] font-normal lg:flex xl:gap-8"
      aria-label={isKo ? "주요 탐색" : "Primary navigation"}
    >
      {navigationItems}
      {crossLink ? (
        // The other site ends the row after a hairline: one plain link, so the
        // two sites read as one author's work without merging their menus.
        <>
          <span aria-hidden="true" className="h-4 w-px bg-border" />
          <a
            href={crossSiteHref(crossLink, language, defaultLanguage)}
            title={crossLink.title}
            data-cross-site={crossLink.identifier ?? ""}
            className="inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap text-foreground/68 transition-colors hover:text-foreground focus-ring"
          >
            {crossLink.localizedName
              ? getLocalizedString(crossLink.localizedName, language)
              : crossLink.name}
          </a>
        </>
      ) : null}
    </nav>
  );
}
