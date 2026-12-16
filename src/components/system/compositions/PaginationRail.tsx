import { cn } from "@/lib/utils";
import Link from "next/link";

export function PaginationRail({
  currentPage,
  totalPages,
  previousHref,
  nextHref,
  language,
  className,
}: {
  currentPage: number;
  totalPages: number;
  previousHref?: string;
  nextHref?: string;
  language: string;
  className?: string;
}) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label={language === "ko" ? "페이지 이동" : "Pagination"}
      data-pagination-style="quiet"
      className={cn(
        "flex flex-col gap-3 border-y border-border/70 py-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <p className="type-meta text-foreground/60">
        {language === "ko" ? "페이지" : "Page"} {currentPage} / {totalPages}
      </p>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
        {previousHref ? (
          <Link
            href={previousHref}
            prefetch={false}
            className="hit-area-standard inline-flex grow items-center justify-center border-b border-border/80 text-center text-sm font-semibold text-foreground/72 transition-colors hover:border-primary hover:text-primary focus-ring sm:grow-0"
          >
            {language === "ko" ? "이전 페이지" : "Previous page"}
          </Link>
        ) : null}
        {nextHref ? (
          <Link
            href={nextHref}
            prefetch={false}
            className="hit-area-standard inline-flex grow items-center justify-center border-b border-border/80 text-center text-sm font-semibold text-foreground/72 transition-colors hover:border-primary hover:text-primary focus-ring sm:grow-0"
          >
            {language === "ko" ? "다음 페이지" : "Next page"}
          </Link>
        ) : null}
      </div>
    </nav>
  );
}
