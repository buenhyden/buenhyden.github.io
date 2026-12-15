import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import type { LanguageCode, SiteConfig } from "@/lib/config/site-config";
import Link from "next/link";

interface EditorialHeaderProps {
  language: LanguageCode;
}

interface ReadingPathRailProps {
  siteConfig: SiteConfig;
  language: LanguageCode;
}

function buildReadingPaths(siteConfig: SiteConfig, language: LanguageCode) {
  const localize = (path: string) =>
    language === siteConfig.params.defaultLanguageCode
      ? path
      : `/${language}${path}`;
  const copy =
    language === "ko"
      ? {
          posts: {
            title: "기술 노트",
            posture: "문제를 찾아 해결하기",
          },
          blog: {
            title: "에세이와 기록",
            posture: "생각을 따라 깊이 읽기",
          },
          til: {
            title: "TIL",
            posture: "짧은 배움을 이어 보기",
          },
        }
      : {
          posts: {
            title: "Technical notes",
            posture: "Find a problem and work it through",
          },
          blog: {
            title: "Essays and journal",
            posture: "Follow an idea and read deeply",
          },
          til: {
            title: "TIL",
            posture: "Continue through short lessons",
          },
        };

  return (["posts", "blog", "til"] as const).map((section) => ({
    ...copy[section],
    href: localize(`/${section}/`),
  }));
}

export function EditorialHeader({ language }: EditorialHeaderProps) {
  const isKo = language === "ko";

  return (
    <div className="space-y-5 xl:col-start-1 xl:row-span-2">
      <header data-home-masthead>
        <SectionEyebrow>
          {isKo ? "개인 편집형 기록물" : "A personal edited record"}
        </SectionEyebrow>
        <p className="notebook-brand-title mt-2">
          {isKo
            ? "기술, 배움, 일상을 오래 기록합니다."
            : "Technical work, learning, and life kept over time."}
        </p>
      </header>
      <aside data-home-editor-note>
        <p className="text-sm leading-7 text-foreground/70">
          {isKo
            ? "날짜보다 읽는 목적과 오래 남길 맥락을 먼저 놓습니다."
            : "Reading intent and durable context come before chronology."}
        </p>
      </aside>
    </div>
  );
}

export function ReadingPathRail({
  siteConfig,
  language,
}: ReadingPathRailProps) {
  const paths = buildReadingPaths(siteConfig, language);

  return (
    <nav
      aria-label={language === "ko" ? "읽는 방식" : "Reading paths"}
      className="xl:col-start-3 xl:row-span-2"
      data-home-reading-paths
    >
      <ol className="divide-y divide-border/75 border-y border-border/75">
        {paths.map((path) => (
          <li key={path.href}>
            <Link
              className="block min-h-11 py-3 sm:py-5"
              href={path.href}
              prefetch={false}
            >
              <span className="font-display text-lg sm:text-xl">
                {path.title}
              </span>
              <span className="mt-1 block text-sm text-foreground/70 sm:mt-2">
                {path.posture}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}
