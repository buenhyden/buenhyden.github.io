import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

type PostNavLink = { urlPath: string; meta: { title: string } };

/**
 * Section-level previous/next reading navigation at the foot of an article.
 * Series posts use `SeriesNavigation` (with its series header); standalone
 * posts use this so the reading journey never dead-ends at a single back-link.
 */
export function PostNavigation({
  prev,
  next,
  lang,
}: {
  prev?: PostNavLink;
  next?: PostNavLink;
  lang?: string;
}) {
  const isKo = lang === "ko";
  if (!prev && !next) return null;

  return (
    <nav
      className="grid grid-cols-1 gap-x-8 border-t border-border/60 pt-12 sm:grid-cols-2"
      aria-label={isKo ? "이전/다음 글" : "Previous / next article"}
    >
      {prev ? (
        <Link
          href={prev.urlPath}
          className="group flex min-h-[72px] flex-col justify-center gap-1.5 border-b border-border/70 py-4 transition-colors focus-ring sm:border-b-0 sm:py-5"
        >
          <span className="type-meta flex items-center gap-1.5 text-foreground/60">
            <ChevronLeft className="h-3 w-3" />
            {isKo ? "이전 글" : "Previous"}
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
            {isKo ? "다음 글" : "Next"}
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
  );
}
