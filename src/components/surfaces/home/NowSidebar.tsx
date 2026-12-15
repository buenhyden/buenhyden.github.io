import type { LanguageCode } from "@/lib/config/site-config";
import type { NowEntry } from "@/lib/content/scoped-taxonomy";
import { formatContentDate } from "@/lib/date";
import Link from "next/link";

function entryDate(value: string | undefined, language: LanguageCode) {
  const date = value ? formatContentDate(value, language) : null;
  if (!date) return null;
  return (
    <time
      className="type-meta text-foreground/66 sm:text-right"
      dateTime={date.dateTime}
    >
      {date.label}
    </time>
  );
}

function getSectionPresentation(sectionId: string, isKo: boolean) {
  switch (sectionId.toLowerCase()) {
    case "posts":
      return {
        label: isKo ? "기술 노트" : "Technical note",
        className: "text-foreground/62",
      };
    case "til":
      return {
        label: "TIL",
        className: "text-foreground/62",
      };
    case "blog":
    default:
      return {
        label: isKo ? "에세이와 기록" : "Essay & journal",
        className: "text-foreground/62",
      };
  }
}

export function NowSidebar({
  entries,
  language,
}: {
  entries: NowEntry[];
  language: LanguageCode;
}) {
  const isKo = language === "ko";

  if (entries.length === 0) {
    return (
      <section
        className="min-w-0 py-8 lg:py-7 xl:col-start-2 xl:row-start-2"
        aria-label={isKo ? "오래 남길 기록" : "Notes worth keeping"}
        data-home-now
        data-home-now-empty
      >
        <div className="border-b border-border/80 pb-4">
          <h2 className="font-display text-lg font-semibold text-foreground">
            {isKo ? "오래 남길 기록" : "Notes worth keeping"}
          </h2>
        </div>
        <div className="border-b border-border/80 py-8 text-sm text-foreground/70">
          <p>
            {isKo ? "선별한 기록이 아직 없습니다." : "No selected records yet."}
          </p>
        </div>
      </section>
    );
  }

  return (
    <section
      className="min-w-0 py-8 lg:py-7 xl:col-start-2 xl:row-start-2"
      aria-label={isKo ? "오래 남길 기록" : "Notes worth keeping"}
      data-home-now
    >
      <div className="border-b border-border/80 pb-4">
        <h2 className="font-display text-lg font-semibold text-foreground">
          {isKo ? "오래 남길 기록" : "Notes worth keeping"}
        </h2>
      </div>

      <ul
        className="divide-y divide-border/80"
        data-testid="home-record-ledger"
      >
        {entries.map((entry) => (
          <li key={entry.href}>
            <Link
              href={entry.href}
              prefetch={false}
              className="group grid min-h-11 grid-cols-1 gap-2 py-3 transition-colors hover:text-primary-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:grid-cols-[8.5rem_minmax(0,1fr)_7.5rem] sm:items-start sm:gap-5 lg:py-2.5"
            >
              {(() => {
                const section = getSectionPresentation(entry.sectionId, isKo);
                return (
                  <span
                    className={`pt-0.5 text-sm font-medium ${section.className}`}
                    data-record-type
                  >
                    {section.label}
                  </span>
                );
              })()}
              <span className="min-w-0">
                <span className="block break-keep font-display text-[1.05rem] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary-strong">
                  {entry.title}
                </span>
                {entry.description ? (
                  <span className="mt-1.5 line-clamp-2 block break-keep text-sm leading-6 text-foreground/68">
                    {entry.description}
                  </span>
                ) : null}
              </span>

              {entryDate(entry.date, language)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
