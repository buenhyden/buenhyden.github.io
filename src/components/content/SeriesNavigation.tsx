import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import type { SeriesNavigation as SeriesNavigationData } from "@/lib/posts";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

interface SeriesNavigationProps extends SeriesNavigationData {
  lang?: string;
}

export function SeriesNavigation({
  seriesTitle,
  currentIndex,
  total,
  prev,
  next,
  lang,
}: SeriesNavigationProps) {
  const isKo = lang === "ko";

  return (
    <section
      className="space-y-4 border-t border-border/60 pt-12"
      aria-label={isKo ? "시리즈 탐색" : "Series navigation"}
    >
      <div className="flex items-baseline justify-between gap-4">
        <SectionEyebrow
          as="h3"
          className="min-w-0 flex-1 [overflow-wrap:anywhere]"
        >
          {seriesTitle}
        </SectionEyebrow>
        <span className="type-folio shrink-0 text-foreground/60">
          {currentIndex} / {total}
        </span>
      </div>

      <nav
        className="grid grid-cols-1 gap-x-8 sm:grid-cols-2"
        aria-label={isKo ? "이전/다음 포스트" : "Previous / next in series"}
      >
        {prev ? (
          <Link
            href={prev.urlPath}
            className="group flex min-h-[72px] flex-col justify-center gap-1.5 border-b border-border/70 py-4 transition-colors focus-ring sm:border-b-0 sm:py-5"
          >
            <span className="type-meta flex items-center gap-1.5 text-foreground/60">
              <ChevronLeft className="h-3 w-3" />
              {isKo ? "이전" : "Previous"}
            </span>
            <span className="text-sm font-semibold leading-snug text-foreground transition-colors [overflow-wrap:anywhere] group-hover:text-primary">
              {prev.meta.title}
            </span>
          </Link>
        ) : (
          <div aria-hidden="true" />
        )}

        {next ? (
          <Link
            href={next.urlPath}
            className="group flex min-h-[72px] flex-col items-end justify-center gap-1.5 border-b border-border/70 py-4 text-right transition-colors focus-ring sm:border-b-0 sm:py-5"
          >
            <span className="type-meta flex items-center gap-1.5 text-foreground/60">
              {isKo ? "다음" : "Next"}
              <ChevronRight className="h-3 w-3" />
            </span>
            <span className="text-sm font-semibold leading-snug text-foreground transition-colors [overflow-wrap:anywhere] group-hover:text-primary">
              {next.meta.title}
            </span>
          </Link>
        ) : (
          <div aria-hidden="true" />
        )}
      </nav>
    </section>
  );
}
