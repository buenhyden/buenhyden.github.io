"use client";

import { usePathname } from "next/navigation";
import React, { createContext, useContext, useEffect, useState } from "react";

export type Language = "en" | "ko";

interface LanguageContextType {
  language: Language;
  defaultLanguage: Language;
  setLanguage: (lang: Language) => void;
  supportedLanguages: Language[];
  mounted: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

const ALL_LANGUAGES: Language[] = ["ko", "en"];

function normalizeSupportedLanguages(
  supportedLanguages: Language[] | undefined,
  defaultLanguage: Language,
): Language[] {
  const normalized = Array.from(
    new Set(
      (supportedLanguages ?? []).filter((lang): lang is Language =>
        ALL_LANGUAGES.includes(lang),
      ),
    ),
  );

  if (normalized.length === 0) {
    return [
      defaultLanguage,
      ...ALL_LANGUAGES.filter((lang) => lang !== defaultLanguage),
    ];
  }

  if (!normalized.includes(defaultLanguage)) {
    normalized.unshift(defaultLanguage);
  }

  return normalized;
}

export function resolveLanguageFromPath(
  pathname: string,
  defaultLanguage: Language,
  supportedLanguages: Language[],
): Language {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return defaultLanguage;

  const [first] = segments;
  if (first && supportedLanguages.includes(first as Language)) {
    return first as Language;
  }

  return defaultLanguage;
}

export function LanguageProvider({
  children,
  defaultLanguage = "ko",
  supportedLanguages,
}: {
  children: React.ReactNode;
  defaultLanguage?: Language;
  supportedLanguages?: Language[];
}) {
  const pathname = usePathname();
  const normalizedSupportedLanguages = React.useMemo(
    () => normalizeSupportedLanguages(supportedLanguages, defaultLanguage),
    [supportedLanguages, defaultLanguage],
  );
  const [language, setLanguageState] = useState<Language>(defaultLanguage);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    queueMicrotask(() => setMounted(true));
  }, []);

  // Sync language with pathname during render if possible, or use a controlled pattern.
  // To avoid cascading render error, we can use the technique from React docs:
  // "Adjusting state when a prop changes"
  const resolvedLanguage = resolveLanguageFromPath(
    pathname || "/",
    defaultLanguage,
    normalizedSupportedLanguages,
  );

  // A single static 404 document is emitted in the default locale and can be
  // served at any URL. Match its existing server DOM for hydration, then use
  // the pathname normally after the provider mounts.
  const recovery =
    !mounted && typeof document !== "undefined"
      ? document.querySelector(
          '[data-surface="recovery"][data-recovery-state="not-found"]',
        )
      : null;
  const serverLanguage = documentLanguage(recovery?.getAttribute("lang"));
  const renderLanguage =
    serverLanguage && normalizedSupportedLanguages.includes(serverLanguage)
      ? serverLanguage
      : resolvedLanguage;

  if (language !== renderLanguage) {
    setLanguageState(renderLanguage);
  }

  // The root layout is statically rendered with the default locale. Keep the
  // document contract synchronized after client-side locale route changes.
  useEffect(() => {
    document.documentElement.lang = resolvedLanguage;
  }, [resolvedLanguage]);

  const setLanguage = (lang: Language) => {
    if (!normalizedSupportedLanguages.includes(lang)) return;
    setLanguageState(lang);
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        defaultLanguage,
        setLanguage,
        supportedLanguages: normalizedSupportedLanguages,
        mounted,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

function documentLanguage(value: string | null | undefined): Language | null {
  return value === "ko" || value === "en" ? value : null;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
