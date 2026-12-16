import type { LanguageCode } from "@/lib/config/site-config";
import type { ContentKind } from "@/lib/content/content-metadata";
import { CONTENT_KIND_CATALOGUE } from "@/lib/content/classification-catalogue";
import { cn } from "@/lib/utils";

/**
 * Catalogue classmark for the product register.
 *
 * The visible token stays a Latin code in both locales so the mark column keeps
 * one width across Korean and English rows. The localized wording is carried by
 * the accessible name instead, which keeps the mark a navigation aid rather
 * than a second title.
 */
type MarkKind = ContentKind | "til" | "about";

const routeOnlyMarks = {
  til: "TIL",
  about: "ABOUT",
} as const;

/**
 * Reading-mode aliases used by surfaces that classify by route section rather
 * than by `content_kind` — search results above all, where the reader is
 * scanning across all three reading modes at once.
 */
const sectionKinds: Record<string, MarkKind> = {
  posts: "reference",
  blog: "essay",
  til: "til",
  about: "about",
};

export function markKindForSection(section: string): MarkKind {
  return sectionKinds[section.trim().toLowerCase()] ?? "reference";
}

const routeOnlyNames = {
  til: { ko: "학습 기록", en: "Learning note" },
  about: { ko: "필자 소개", en: "Author context" },
} as const;

function getMark(kind: MarkKind) {
  if (kind === "til" || kind === "about") {
    return { code: routeOnlyMarks[kind], label: routeOnlyNames[kind] };
  }
  return CONTENT_KIND_CATALOGUE.find(({ key }) => key === kind)!;
}

function normalizeKind(kind: string | undefined): MarkKind {
  const candidate = (kind ?? "").trim().toLowerCase();
  return candidate in routeOnlyMarks ||
    CONTENT_KIND_CATALOGUE.some(({ key }) => key === candidate)
    ? (candidate as MarkKind)
    : "reference";
}

export function ContentTypeMark({
  kind,
  language = "ko",
  className,
}: {
  kind?: string;
  language?: LanguageCode;
  className?: string;
}) {
  const normalizedKind = normalizeKind(kind);
  const mark = getMark(normalizedKind);
  const localizedName = mark.label[language === "ko" ? "ko" : "en"];

  return (
    <span
      className={cn(
        "inline-flex h-14 w-14 shrink-0 items-end border-y border-border/75 pb-2 text-foreground/72",
        className,
      )}
      data-content-type-mark={normalizedKind}
    >
      {/*
       * Announced without a "Type:" / "유형:" prefix on purpose: the metadata
       * row beside this mark already owns that label for the frontmatter `type`
       * field. Two different meanings under one word is worse than none.
       */}
      <span className="sr-only">{localizedName}</span>
      <span aria-hidden="true" className="type-classmark">
        {mark.code}
      </span>
    </span>
  );
}
