"use client";

import { useLanguage } from "@/components/layout/LanguageContext";
import { RecoverySurface } from "@/components/surfaces/recovery/RecoverySurface";
import { localizeRecoveryPath } from "./not-found";

const BLOG_ORIGIN = "https://buenhyden.github.io/";

/** Recovery routes for the business site: its own pages and the blog. */
export function getBusinessRecoveryRoutes(
  language: "ko" | "en",
  defaultLanguage: "ko" | "en",
) {
  const isKo = language === "ko";
  const localize = (path: string) =>
    localizeRecoveryPath(path, language, defaultLanguage);
  return [
    {
      href: localize("/"),
      label: isKo ? "첫 화면" : "Home",
      description: isKo ? "하는 일과 문의" : "What I do and how to ask",
    },
    {
      href: localize("/privacy/"),
      label: isKo ? "개인정보 처리 안내" : "Privacy notice",
    },
    {
      href:
        language === defaultLanguage
          ? BLOG_ORIGIN
          : `${BLOG_ORIGIN}${language}/`,
      label: isKo ? "블로그" : "Blog",
    },
  ];
}

export default function BusinessNotFound() {
  const { language, defaultLanguage } = useLanguage();
  const isKo = language === "ko";
  return (
    <RecoverySurface
      language={isKo ? "ko" : "en"}
      state="not-found"
      title={isKo ? "페이지를 찾을 수 없습니다" : "Page not found"}
      description={
        isKo
          ? "이 주소에는 페이지가 없습니다. 아래에서 계속 둘러보세요."
          : "There’s no page at this address. Continue from a link below."
      }
      routes={getBusinessRecoveryRoutes(language, defaultLanguage)}
      includeSearch={false}
    />
  );
}
