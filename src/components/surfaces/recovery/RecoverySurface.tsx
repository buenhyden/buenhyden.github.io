import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import Link from "next/link";
import type { ReactNode } from "react";
import { registerForFamily } from "@/lib/design/surface-register";

export type RecoveryState =
  "loading" | "empty" | "error" | "not-found" | "missing-media";

export interface RecoveryRoute {
  href: string;
  label: string;
  description?: string;
}

export interface RecoverySurfaceProps {
  language: "en" | "ko";
  state?: RecoveryState;
  title: string;
  description: string;
  routes: RecoveryRoute[];
  /** Leads the routes with site search; off where the site has no search. */
  includeSearch?: boolean;
  children?: ReactNode;
}

const stateLabels: Record<RecoveryState, { en: string; ko: string }> = {
  loading: { en: "Loading", ko: "불러오는 중" },
  empty: { en: "No content", ko: "비어 있음" },
  error: { en: "Error", ko: "오류" },
  "not-found": { en: "404", ko: "404" },
  "missing-media": { en: "Missing media", ko: "미디어 없음" },
};

export function RecoverySurface({
  language,
  state = "empty",
  title,
  description,
  routes,
  includeSearch = true,
  children,
}: RecoverySurfaceProps) {
  const stateLabel = stateLabels[state][language];
  const searchRoute = {
    href: language === "ko" ? "/search/" : "/en/search/",
    label: language === "ko" ? "전체 글 검색" : "Search all writing",
    description:
      language === "ko"
        ? "제목, 주제, 태그, 카테고리로 찾기"
        : "Search by title, topic, tag, or category",
  };
  const recoveryRoutes = includeSearch
    ? [
        searchRoute,
        ...routes.filter((route) => route.href !== searchRoute.href),
      ]
    : routes;
  const childContent = children ? (
    <div className="space-y-4" data-recovery-slot="children">
      {children}
    </div>
  ) : null;
  const routeNavigation = (
    <nav aria-label={language === "ko" ? "계속 읽는 방법" : "Ways to continue"}>
      <ul className="divide-y divide-border/70 border-y border-border/70">
        {recoveryRoutes.map((route) => (
          <li key={`${route.href}-${route.label}`}>
            <Link
              href={route.href}
              aria-label={route.label}
              className="flex min-h-11 min-w-0 flex-col items-start gap-1 py-3 text-sm leading-6 text-foreground transition-colors hover:text-primary focus-ring sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                {route.label}
              </span>
              {route.description ? (
                <span className="min-w-0 max-w-full text-left text-muted-foreground [overflow-wrap:anywhere] sm:max-w-[18rem] sm:text-right">
                  {route.description}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <section
      data-surface="recovery"
      data-testid="recovery-surface"
      data-recovery-state={state}
      data-recovery-presentation={state === "not-found" ? "index" : "state"}
      data-layout-family="recovery"
      data-surface-register={registerForFamily("recovery")}
      aria-busy={state === "loading" ? "true" : undefined}
      lang={language}
      className="layout-ledger-column space-y-8"
    >
      <header className="space-y-3 border-b border-border/75 pb-6">
        <SectionEyebrow>{stateLabel}</SectionEyebrow>
        <h1 className="type-page-title break-keep text-foreground">{title}</h1>
        {description ? (
          <p className="type-page-deck max-w-3xl text-foreground/72">
            {description}
          </p>
        ) : null}
      </header>

      {state === "not-found" ? routeNavigation : childContent}
      {state === "not-found" ? childContent : routeNavigation}
    </section>
  );
}
