"use client";

import type { MenuItem, SiteConfig } from "@/lib/config/site-config";
import { TechHeaderBar } from "@/components/system/compositions/TechHeaderBar";

export function Header({
  menuItems,
  siteConfig,
  languageAltTitle,
}: {
  menuItems: MenuItem[];
  siteConfig: SiteConfig;
  languageAltTitle?: string;
}) {
  return (
    <TechHeaderBar
      menuItems={menuItems}
      siteConfig={siteConfig}
      languageAltTitle={languageAltTitle}
    />
  );
}
