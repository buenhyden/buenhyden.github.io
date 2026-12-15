import type { LanguageCode } from "@/lib/config/site-config";
import { PaginationRail } from "@/components/system/compositions/PaginationRail";
import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import { registerForFamily } from "@/lib/design/surface-register";
import { taxonomySlugFor } from "@/lib/content/taxonomy-slug";
import Link from "next/link";
import type {
  CollectionEntry,
  CollectionSurfaceModel,
} from "./CollectionSurface.types";

interface NormalizedTilDate {
  raw: string;
  day: string;
  group: string;
  timestamp: number;
}

function normalizeTilDate(value: unknown): NormalizedTilDate | null {
  const raw =
    value instanceof Date
      ? Number.isNaN(value.getTime())
        ? ""
        : value.toISOString()
      : typeof value === "string"
        ? value.trim()
        : "";
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const day = `${match[1]}-${match[2]}-${match[3]}`;
  const timestamp = Date.parse(`${day}T00:00:00Z`);
  if (
    Number.isNaN(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== day
  ) {
    return null;
  }

  return {
    raw,
    day,
    group: `${match[1]} · ${match[2]}`,
    timestamp,
  };
}

function compareText(left: string, right: string) {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function sortTilEntries(entries: CollectionEntry[]): CollectionEntry[] {
  return [...entries].sort((left, right) => {
    const leftDate = normalizeTilDate(left.date);
    const rightDate = normalizeTilDate(right.date);

    if (leftDate && rightDate && leftDate.timestamp !== rightDate.timestamp) {
      return rightDate.timestamp - leftDate.timestamp;
    }
    if (leftDate && !rightDate) return -1;
    if (!leftDate && rightDate) return 1;

    const titleResult = compareText(String(left.title), String(right.title));
    if (titleResult !== 0) return titleResult;
    return compareText(left.href, right.href);
  });
}

export function groupTilEntries(entries: CollectionEntry[]) {
  const dated = new Map<string, CollectionEntry[]>();
  const undated: CollectionEntry[] = [];

  for (const post of sortTilEntries(entries)) {
    const date = normalizeTilDate(post.date);
    if (!date) {
      undated.push(post);
      continue;
    }
    dated.set(date.group, [...(dated.get(date.group) ?? []), post]);
  }

  return { dated: [...dated.entries()], undated };
}

function codePreview(content: string): string | null {
  const lines = content.split(/\r?\n/);
  const openingFence = lines.findIndex((line) => line.trim().startsWith("```"));
  if (openingFence < 0) return null;
  const fenceLanguage = lines[openingFence]
    .trim()
    .slice(3)
    .trim()
    .toLowerCase();
  const hasDocumentSeparators = ["yaml", "yml", "markdown", "md"].includes(
    fenceLanguage,
  );

  for (const line of lines.slice(openingFence + 1)) {
    const candidate = line.trim();
    if (candidate.startsWith("```")) return null;
    if (hasDocumentSeparators && (candidate === "---" || candidate === "...")) {
      continue;
    }
    if (candidate) return candidate;
  }

  return null;
}

function taxonomyHref(
  language: CollectionSurfaceModel["language"],
  hub: "categories" | "tags",
  term: string,
) {
  const prefix = language === "ko" ? "" : `/${language}`;
  return `${prefix}/${hub}/${taxonomySlugFor(term, hub)}/?scope=til`;
}

function hasTaxonomyDestination(
  destinations: CollectionSurfaceModel["taxonomyDestinations"],
  hub: "categories" | "tags",
  term: string,
): boolean {
  if (!destinations) return true;
  return destinations[hub].includes(taxonomySlugFor(term, hub));
}

function TilEntryRow({
  post,
  language,
  taxonomyDestinations,
}: {
  post: CollectionEntry;
  language: CollectionSurfaceModel["language"];
  taxonomyDestinations: CollectionSurfaceModel["taxonomyDestinations"];
}) {
  const date = normalizeTilDate(post.date);
  const preview = codePreview(post.content);
  const categories = post.categories.slice(0, 1);
  const tags = post.tags.slice(0, 3);
  const taxonomyTerms = [
    ...categories.map((term) => ({
      hub: "categories" as const,
      term,
    })),
    ...tags.map((term) => ({ hub: "tags" as const, term })),
  ];
  const hasLinkedTaxonomy = taxonomyTerms.some(({ hub, term }) =>
    hasTaxonomyDestination(taxonomyDestinations, hub, term),
  );

  return (
    <li className="min-w-0" data-til-index-row>
      <article className="grid min-w-0 grid-cols-1 gap-2 py-5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-5">
        <time className="type-meta text-foreground/62" dateTime={date?.raw}>
          {date?.day ?? "—"}
        </time>
        <div className="min-w-0">
          <h3
            className="type-entry-title min-w-0 [overflow-wrap:anywhere]"
            data-til-index-title
          >
            <Link
              className="block min-h-11 rounded-sm py-1 transition-colors hover:text-primary focus-ring"
              href={post.href}
              prefetch={false}
            >
              {post.title}
            </Link>
          </h3>
          {preview ? (
            <code
              className="type-code-block mt-3 block min-w-0 whitespace-pre-wrap rounded-sm bg-panel px-3 py-2 [overflow-wrap:anywhere]"
              data-til-code-preview
            >
              {preview}
            </code>
          ) : null}
          {taxonomyTerms.length > 0 ? (
            <div
              role={hasLinkedTaxonomy ? "navigation" : undefined}
              aria-label={
                hasLinkedTaxonomy && language === "ko"
                  ? `${post.title} 주제`
                  : hasLinkedTaxonomy
                    ? `Topics for ${post.title}`
                    : undefined
              }
              className="mt-3 flex min-w-0 flex-wrap items-center gap-1.5"
            >
              {taxonomyTerms.map(({ hub, term }) =>
                hasTaxonomyDestination(taxonomyDestinations, hub, term) ? (
                  <Link
                    key={`${hub}:${term}`}
                    className="hit-area-standard inline-flex max-w-full rounded-sm px-2 text-xs text-foreground/68 underline decoration-border underline-offset-4 [overflow-wrap:anywhere] focus-ring"
                    data-til-entry-taxonomy-link
                    href={taxonomyHref(language, hub, term)}
                    prefetch={false}
                  >
                    {term}
                  </Link>
                ) : (
                  <span
                    key={`${hub}:${term}`}
                    className="inline-flex max-w-full px-2 py-1 text-xs text-foreground/72 [overflow-wrap:anywhere]"
                    data-til-entry-taxonomy-label
                  >
                    {term}
                  </span>
                ),
              )}
            </div>
          ) : null}
        </div>
      </article>
    </li>
  );
}

export function TilIndexSurface({
  model,
  landingBody,
}: {
  model: CollectionSurfaceModel;
  landingBody?: { html: string; sourceLocale: LanguageCode } | null;
}) {
  const isKorean = model.language === "ko";
  const groups = groupTilEntries(model.entries);
  const searchHref = model.language === "ko" ? "/search/" : "/en/search/";
  const taxonomyRecoveryHref =
    model.taxonomyLinks?.find((link) => link.href.includes("/categories/"))
      ?.href ??
    model.taxonomyLinks?.[0]?.href ??
    (isKorean ? "/categories/?scope=til" : "/en/categories/?scope=til");

  return (
    <section
      aria-labelledby="til-index-title"
      className="layout-ledger-column"
      data-layout-family="learning-ledger"
      data-surface="til-index"
      data-surface-register={registerForFamily("learning-ledger")}
      lang={model.language}
    >
      <div className="min-w-0 space-y-10" data-til-index-flow>
        {/*
         * One representative per rendered page, chosen by the model builder in
         * rendered ledger order. Guarded so a page with nothing to show does
         * not serialise this client boundary into its payload.
         */}
        {model.representative ? (
          <ContentThumbnail
            thumbnail={model.representative.thumbnail}
            presentation={getThumbnailPresentation("til-representative")}
            data-til-representative={model.representative.entryKey}
          />
        ) : null}

        <header className="min-w-0 border-b border-border/80 pb-8">
          <SectionEyebrow>
            {isKorean ? "학습 기록" : "Learning notes"}
          </SectionEyebrow>
          <h1 id="til-index-title" className="type-page-title mt-2">
            {model.title}
          </h1>
          <p className="type-page-deck mt-4 text-foreground/72">
            {model.description}
          </p>
          <nav
            aria-label={isKorean ? "TIL 둘러보기" : "Browse TIL"}
            className="mt-5 flex min-w-0 flex-wrap gap-x-5 gap-y-1"
          >
            {(model.taxonomyLinks ?? []).map((link) => (
              <Link
                key={link.href}
                className="hit-area-standard inline-flex max-w-full rounded-sm border-b border-border/75 px-1 text-sm text-foreground/72 transition-colors [overflow-wrap:anywhere] hover:border-primary hover:text-foreground focus-ring"
                data-til-reentry-link
                href={link.href}
                prefetch={false}
              >
                {link.label}
              </Link>
            ))}
            <Link
              className="hit-area-standard inline-flex max-w-full rounded-sm border-b border-border/75 px-1 text-sm text-foreground/72 transition-colors [overflow-wrap:anywhere] hover:border-primary hover:text-foreground focus-ring"
              data-til-reentry-link
              href={searchHref}
              prefetch={false}
            >
              {isKorean ? "검색" : "Search"}
            </Link>
          </nav>
        </header>
        {/* Empty collections say so before any landing prose or
            hierarchy, so the reader is not scrolled past scaffolding. */}
        {model.entries.length === 0 ? (
          <p
            className="border-y border-border/75 py-8 text-sm text-foreground/72"
            data-index-empty
          >
            {isKorean ? (
              <>
                아직 TIL 항목이 없습니다.{" "}
                <Link
                  className="recovery-link"
                  href={taxonomyRecoveryHref}
                  prefetch={false}
                >
                  카테고리
                </Link>
                나{" "}
                <Link
                  className="recovery-link"
                  href={searchHref}
                  prefetch={false}
                >
                  검색
                </Link>
                으로 이동하세요.
              </>
            ) : (
              <>
                No TIL entries yet. Browse by{" "}
                <Link
                  className="recovery-link"
                  href={taxonomyRecoveryHref}
                  prefetch={false}
                >
                  categories
                </Link>{" "}
                or use{" "}
                <Link
                  className="recovery-link"
                  href={searchHref}
                  prefetch={false}
                >
                  Search
                </Link>
                .
              </>
            )}
          </p>
        ) : null}

        {model.pagination.page === 1 && landingBody ? (
          <div
            data-til-landing-body
            lang={landingBody.sourceLocale}
            className="type-reader-prose notebook-prose prose prose-slate min-w-0 wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary-strong prose-strong:text-foreground/90 dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: landingBody.html }}
          />
        ) : null}

        {model.entries.length === 0 ? null : (
          <>
            {groups.dated.map(([label, posts]) => (
              <section
                className="min-w-0 border-t border-border/75 pt-5"
                data-til-date-group
                key={label}
              >
                <h2 className="type-meta font-semibold text-foreground/78">
                  {label}
                </h2>
                <ol className="mt-3 min-w-0 divide-y divide-border/60">
                  {posts.map((post) => (
                    <TilEntryRow
                      key={post.href}
                      language={model.language}
                      post={post}
                      taxonomyDestinations={model.taxonomyDestinations}
                    />
                  ))}
                </ol>
              </section>
            ))}

            {groups.undated.length > 0 ? (
              <section
                className="min-w-0 border-t border-border/75 pt-5"
                data-til-undated-group
              >
                <h2 className="type-meta font-semibold text-foreground/78">
                  {isKorean ? "날짜 없음" : "Undated"}
                </h2>
                <ol className="mt-3 min-w-0 divide-y divide-border/60">
                  {groups.undated.map((post) => (
                    <TilEntryRow
                      key={post.href}
                      language={model.language}
                      post={post}
                      taxonomyDestinations={model.taxonomyDestinations}
                    />
                  ))}
                </ol>
              </section>
            ) : null}
          </>
        )}

        <PaginationRail
          currentPage={model.pagination.page}
          language={model.language}
          nextHref={model.pagination.nextHref}
          previousHref={model.pagination.previousHref}
          totalPages={model.pagination.totalPages}
        />
      </div>
    </section>
  );
}
