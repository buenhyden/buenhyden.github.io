"use client";

import { RecoverySurface } from "@/components/surfaces/recovery/RecoverySurface";
import {
  useLanguage,
  type Language,
} from "@/components/layout/LanguageContext";
import {
  normalizeSearchDocuments,
  type SearchDocument,
} from "@/lib/search/search-engine";
import Link from "next/link";
import { useEffect, useState } from "react";

export function localizeRecoveryPath(
  rawPath: string,
  language: Language,
  defaultLanguage: Language,
) {
  const normalized = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  if (language === defaultLanguage) return normalized;
  if (normalized === "/") return `/${language}/`;
  if (normalized === `/${language}` || normalized.startsWith(`/${language}/`)) {
    return normalized;
  }
  return `/${language}${normalized}`;
}

export function getNotFoundRecoveryRoutes(
  language: Language,
  defaultLanguage: Language,
) {
  const isKo = language === "ko";
  const localize = (path: string) =>
    localizeRecoveryPath(path, language, defaultLanguage);

  return [
    {
      href: localize("/posts/"),
      label: isKo ? "기술 노트" : "Technical notes",
      description: isKo
        ? "구조화된 설명과 참고 자료"
        : "Structured explanations and references",
    },
    {
      href: localize("/blog/"),
      label: isKo ? "에세이와 기록" : "Essays & journal",
      description: isKo
        ? "에세이와 일상 관찰 기록"
        : "Essays and everyday observations",
    },
    {
      href: localize("/til/"),
      label: "TIL",
      description: isKo
        ? "날짜별 짧은 학습 기록"
        : "Short notes arranged by date",
    },
  ];
}

export default function NotFound() {
  const { language, defaultLanguage } = useLanguage();
  const isKo = language === "ko";
  const [currentWriting, setCurrentWriting] = useState<SearchDocument[]>([]);

  useEffect(() => {
    let active = true;

    void fetch("/search-index.json")
      .then((response) => {
        if (!response.ok) throw new Error("Search index unavailable");
        return response.json();
      })
      .then((value: unknown) => {
        if (!active) return;

        const entries = normalizeSearchDocuments(value)
          .filter((item) => {
            if (item.lang !== language) return false;
            const segments = item.urlPath.split("/").filter(Boolean);
            const section =
              segments[0] === language ? segments[1] : segments[0];
            return ["posts", "blog", "til"].includes(section ?? "");
          })
          .slice(0, 3);
        setCurrentWriting(entries);
      })
      .catch(() => {
        if (active) setCurrentWriting([]);
      });

    return () => {
      active = false;
    };
  }, [language]);

  const routes = getNotFoundRecoveryRoutes(language, defaultLanguage);

  return (
    <RecoverySurface
      language={isKo ? "ko" : "en"}
      state="not-found"
      title={isKo ? "페이지를 찾을 수 없습니다" : "Page not found"}
      description={
        isKo
          ? "이 주소에는 페이지가 없습니다. 전체 글을 검색하거나 아래 읽기 경로에서 계속 둘러보세요."
          : "There’s no page at this address. Search all writing or continue from a reading path below."
      }
      routes={routes}
    >
      {currentWriting.length > 0 ? (
        <section
          className="space-y-3"
          aria-labelledby="recovery-current-writing"
        >
          <h2
            id="recovery-current-writing"
            className="type-entry-title text-foreground"
          >
            {isKo ? "이어서 읽기" : "Continue reading"}
          </h2>
          <ul className="divide-y divide-border/60 border-y border-border/60">
            {currentWriting.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.urlPath}
                  className="flex min-h-11 items-center py-2 text-sm text-foreground/76 transition-colors hover:text-primary focus-ring"
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </RecoverySurface>
  );
}
