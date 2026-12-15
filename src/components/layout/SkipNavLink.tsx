"use client";

import { useLanguage } from "@/components/layout/LanguageContext";

export function SkipNavLink() {
  const { language } = useLanguage();
  const label = language === "en" ? "Skip to content" : "콘텐츠로 바로가기";

  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-200 focus:rounded-lg focus:bg-foreground focus:px-4 focus:py-2 focus:font-semibold focus:text-background"
    >
      {label}
    </a>
  );
}
