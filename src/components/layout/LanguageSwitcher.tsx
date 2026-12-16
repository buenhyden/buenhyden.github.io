"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as React from "react";
import {
  resolveLocalizedRouteTarget,
  type LocalizedRouteAvailability,
  type LocalizedRouteTarget,
} from "@/lib/content/localized-route-target";
import { type Language, useLanguage } from "./LanguageContext";

let availabilityRequest: Promise<LocalizedRouteAvailability> | null = null;

function loadLocalizedRouteAvailability() {
  if (!availabilityRequest) {
    const request = fetch("/localized-route-availability.json").then(
      async (response) => {
        if (!response.ok) {
          throw new Error(
            `Route availability request failed: ${response.status}`,
          );
        }
        return (await response.json()) as LocalizedRouteAvailability;
      },
    );

    availabilityRequest = request.catch((error: unknown) => {
      availabilityRequest = null;
      throw error;
    });
  }

  return availabilityRequest;
}

type RouteNotice = LocalizedRouteTarget & {
  language: Language;
  reason: "missing" | "lookup-error";
};

export function LanguageSwitcher({
  languageAltTitle,
  availability,
}: {
  languageAltTitle?: string;
  availability?: LocalizedRouteAvailability;
}) {
  const { language, defaultLanguage, setLanguage, supportedLanguages } =
    useLanguage();
  const router = useRouter();
  const pathname = usePathname();
  const [routeNotice, setRouteNotice] = React.useState<RouteNotice | null>(
    null,
  );

  React.useEffect(() => {
    if (!routeNotice) return;

    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setRouteNotice(null);
      }
    };

    document.addEventListener("keydown", dismissOnEscape);
    return () => document.removeEventListener("keydown", dismissOnEscape);
  }, [routeNotice]);

  const labels: Record<string, string> = {
    en: languageAltTitle || "English",
    ko: "한국어",
  };

  const applyTarget = (
    newLang: Language,
    target: LocalizedRouteTarget,
  ): void => {
    if (target.status === "missing") {
      setRouteNotice({ ...target, language: newLang, reason: "missing" });
      return;
    }

    setRouteNotice(null);
    setLanguage(newLang);
    const searchPath = (lang: Language) =>
      `${lang === defaultLanguage ? "" : `/${lang}`}/search/`;
    const currentPath = `${window.location.pathname.replace(/\/+$/, "")}/`;
    const targetPath = `${target.href.replace(/\/+$/, "")}/`;
    const searchContext =
      currentPath === searchPath(language) && targetPath === searchPath(newLang)
        ? window.location.search + window.location.hash
        : "";
    router.push(target.href + searchContext);
  };

  const handleLanguageChange = (newLang: Language) => {
    if (newLang === language) return;

    if (availability) {
      applyTarget(
        newLang,
        resolveLocalizedRouteTarget(availability, pathname, newLang),
      );
      return;
    }

    void loadLocalizedRouteAvailability()
      .then((loadedAvailability) => {
        applyTarget(
          newLang,
          resolveLocalizedRouteTarget(loadedAvailability, pathname, newLang),
        );
      })
      .catch(() => {
        setRouteNotice({
          status: "missing",
          language: newLang,
          reason: "lookup-error",
          section: "",
          href: newLang === defaultLanguage ? "/" : `/${newLang}/`,
        });
      });
  };

  const noticeCopy = routeNotice
    ? routeNotice.reason === "lookup-error"
      ? routeNotice.language === "en"
        ? {
            status: "Could not verify the English route",
            link: "Open the English notebook",
            retry: "Retry English route",
            dismiss: "Dismiss language notice",
          }
        : {
            status: "한국어 경로를 확인할 수 없습니다",
            link: "한국어 기록 열기",
            retry: "한국어 경로 다시 확인",
            dismiss: "언어 안내 닫기",
          }
      : routeNotice.language === "en"
        ? {
            status: "English translation unavailable",
            link:
              routeNotice.section === "posts"
                ? "Browse English technical notes"
                : routeNotice.section === "blog"
                  ? "Browse English essays"
                  : routeNotice.section === "til"
                    ? "Browse English TIL"
                    : "Browse the English notebook",
            retry: null,
            dismiss: "Dismiss translation notice",
          }
        : {
            status: "한국어 번역이 없습니다",
            link:
              routeNotice.section === "posts"
                ? "한국어 기술 노트 보기"
                : routeNotice.section === "blog"
                  ? "한국어 에세이 보기"
                  : routeNotice.section === "til"
                    ? "한국어 TIL 보기"
                    : "한국어 기록 보기",
            retry: null,
            dismiss: "번역 안내 닫기",
          }
    : null;

  return (
    <div className="relative">
      <div className="flex items-center" role="group" aria-label="Language">
        {supportedLanguages.map((lang) => (
          <button
            key={lang}
            type="button"
            onClick={() => handleLanguageChange(lang)}
            className={`relative inline-flex min-h-11 min-w-11 items-center justify-center text-xs font-medium uppercase transition-colors after:absolute after:inset-x-2 after:bottom-1 after:h-px ${
              language === lang
                ? "text-primary-strong after:bg-primary-strong"
                : "text-foreground/72 after:bg-transparent hover:text-foreground"
            } focus-ring`}
            aria-pressed={language === lang}
            title={labels[lang] || lang}
          >
            {lang}
          </button>
        ))}
      </div>
      {routeNotice && noticeCopy ? (
        <div className="absolute right-0 z-50 mt-2 w-64 border border-border bg-background p-3 text-sm leading-6 shadow-sm">
          <button
            type="button"
            onClick={() => setRouteNotice(null)}
            aria-label={noticeCopy.dismiss}
            className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-lg text-foreground/72 hover:text-foreground focus-ring"
          >
            <span aria-hidden="true">×</span>
          </button>
          <p role="status" className="pr-9 text-foreground">
            {noticeCopy.status}
          </p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            <Link
              href={routeNotice.href}
              onClick={() => {
                setRouteNotice(null);
                setLanguage(routeNotice.language);
              }}
              className="inline-flex min-h-11 items-center text-primary-strong underline underline-offset-4 focus-ring"
            >
              {noticeCopy.link}
            </Link>
            {noticeCopy.retry ? (
              <button
                type="button"
                onClick={() => handleLanguageChange(routeNotice.language)}
                className="inline-flex min-h-11 items-center text-foreground/76 underline underline-offset-4 hover:text-foreground focus-ring"
              >
                {noticeCopy.retry}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
