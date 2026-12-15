import { BlogLayout } from "@/components/layout/BlogLayout";
import { PaginationRail } from "@/components/system/compositions/PaginationRail";
import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import { formatContentDate } from "@/lib/date";
import { registerForFamily } from "@/lib/design/surface-register";
import Link from "next/link";
import type { CollectionSurfaceModel } from "./CollectionSurface.types";
import type { LanguageCode } from "@/lib/config/site-config";

/**
 * The essay index sits in the brand register, which is what entitles it to
 * documentary imagery. Technical and TIL indexes resolve to the product
 * register and therefore never reach this branch.
 */
const LAYOUT_FAMILY = "essay-index" as const;

function entryContext(
  model: CollectionSurfaceModel,
  entry: CollectionSurfaceModel["entries"][number],
) {
  const subject = entry.subjectLabel ?? entry.categories[0] ?? entry.tags[0];
  const date = formatContentDate(entry.date, model.language);
  if (!subject && !date) return null;

  const subjectLabel = model.language === "ko" ? "주제" : "Subject";
  return (
    <p className="type-meta mt-4 text-foreground/62">
      {subject ? `${subjectLabel}: ${subject}` : null}
      {subject && date ? " · " : null}
      {date ? <time dateTime={date.dateTime}>{date.label}</time> : null}
    </p>
  );
}

export function BlogIndexSurface({
  model,
  landingBody,
}: {
  model: CollectionSurfaceModel;
  landingBody?: { html: string; sourceLocale: LanguageCode } | null;
}) {
  const isKorean = model.language === "ko";
  const homeHref = isKorean ? "/" : `/${model.language}/`;
  const searchHref = isKorean ? "/search/" : `/${model.language}/search/`;
  const kicker = isKorean ? "에세이와 기록" : "Essays and journal";
  // The kicker names the collection; when the page title already says the
  // same words, a second copy above it only repeats itself.
  const showKicker = model.title.trim() !== kicker;

  return (
    <BlogLayout>
      <section
        data-surface="blog-index"
        data-layout-family={LAYOUT_FAMILY}
        data-surface-register={registerForFamily(LAYOUT_FAMILY)}
        aria-labelledby="blog-index-title"
        className="layout-reading-column space-y-10"
        lang={model.language}
      >
        <div data-blog-index-flow className="min-w-0 space-y-10">
          <header className="border-b border-border/80 pb-8">
            {showKicker ? <SectionEyebrow>{kicker}</SectionEyebrow> : null}
            <h1
              id="blog-index-title"
              className={`type-page-title ${showKicker ? "mt-2" : ""}`}
            >
              {model.title}
            </h1>
            <p className="type-page-deck mt-4 text-foreground/72">
              {model.description}
            </p>
          </header>
          {/* Empty collections say so before any landing prose or
            hierarchy, so the reader is not scrolled past scaffolding. */}
          {model.entries.length === 0 ? (
            <p data-index-empty className="border-y border-border/70 py-10">
              {isKorean ? (
                <>
                  아직 에세이가 없습니다.{" "}
                  <Link
                    className="recovery-link"
                    href={homeHref}
                    prefetch={false}
                  >
                    홈의 읽는 방식
                  </Link>
                  이나{" "}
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
                  No essays yet. Return to the{" "}
                  <Link
                    className="recovery-link"
                    href={homeHref}
                    prefetch={false}
                  >
                    Home reading paths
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

          {landingBody ? (
            <div
              data-blog-landing-body
              lang={landingBody.sourceLocale}
              className="type-reader-prose notebook-prose prose prose-slate min-w-0 wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary prose-strong:text-foreground/90 dark:prose-invert"
              dangerouslySetInnerHTML={{ __html: landingBody.html }}
            />
          ) : null}

          {/*
           * One representative per rendered page, chosen by the model builder
           * from the current page only. Guarded rather than left to the
           * primitive's null return, so a page with nothing to show does not
           * serialise this client boundary into its payload.
           */}
          {model.representative ? (
            <ContentThumbnail
              thumbnail={model.representative.thumbnail}
              presentation={getThumbnailPresentation("blog-representative")}
              data-blog-representative={model.representative.entryKey}
            />
          ) : null}

          {model.entries.length === 0 ? null : (
            <ol className="divide-y divide-border/75" data-blog-index-list>
              {model.entries.map((post) => (
                <li key={post.href} data-blog-entry-row>
                  <article className="min-w-0 py-9">
                    <div className="min-w-0">
                      <h2
                        className="type-entry-title [overflow-wrap:anywhere]"
                        data-blog-index-title
                      >
                        <Link
                          className="inline-block min-h-11 py-1 transition-colors hover:text-primary focus-ring"
                          href={post.href}
                          prefetch={false}
                        >
                          {post.title}
                        </Link>
                      </h2>
                      {post.description ? (
                        <p
                          className="mt-3 max-w-[65ch] leading-7 text-foreground/72 [overflow-wrap:anywhere]"
                          data-blog-index-excerpt
                        >
                          {post.description}
                        </p>
                      ) : null}
                      {entryContext(model, post)}
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          )}

          <PaginationRail
            currentPage={model.pagination.page}
            totalPages={model.pagination.totalPages}
            previousHref={model.pagination.previousHref}
            nextHref={model.pagination.nextHref}
            language={model.language}
          />
        </div>
      </section>
    </BlogLayout>
  );
}
