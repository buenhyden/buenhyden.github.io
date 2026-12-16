import { DocumentationLayout } from "@/components/layout/DocumentationLayout";
import { PaginationRail } from "@/components/system/compositions/PaginationRail";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { ContentTypeMark } from "@/components/system/primitives/ContentTypeMark";
import {
  marksDistinguishEntries,
  registerForFamily,
} from "@/lib/design/surface-register";
import type { LanguageCode } from "@/lib/config/site-config";
import type { FolderTreeNode } from "@/lib/posts";
import Link from "next/link";
import type {
  CollectionEntry,
  CollectionSurfaceModel,
} from "./CollectionSurface.types";

interface PostsIndexSurfaceProps {
  model: CollectionSurfaceModel;
  tree: Record<string, FolderTreeNode[]>;
  landingBody?: { html: string; sourceLocale: LanguageCode } | null;
}

function PostsHierarchyLinks({
  nodes,
  emptyCopy,
  activeHref,
}: {
  nodes: FolderTreeNode[];
  emptyCopy: string;
  activeHref?: string;
}) {
  if (nodes.length === 0) {
    return <p className="text-sm text-foreground/62">{emptyCopy}</p>;
  }

  return (
    <ul className="space-y-1" role="list">
      {nodes.map((node) => (
        <li key={node.urlPath || node.slug}>
          {node.urlPath ? (
            <Link
              className={`hit-area-standard justify-start rounded-md px-3 py-2.5 text-left text-sm leading-5 text-foreground/76 transition-colors hover:bg-panel hover:text-foreground focus-ring ${node.urlPath === activeHref ? "font-semibold underline underline-offset-4" : ""}`}
              href={node.urlPath}
              prefetch={false}
              aria-current={node.urlPath === activeHref ? "page" : undefined}
            >
              {node.title || node.name}
            </Link>
          ) : (
            <span className="block px-2 py-1 text-sm font-medium text-foreground/76">
              {node.title || node.name}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function PostsIndexHierarchy({
  nodes,
  isKorean,
  activeHref,
}: {
  nodes: FolderTreeNode[];
  isKorean: boolean;
  activeHref?: string;
}) {
  const emptyCopy = isKorean
    ? "아직 탐색할 계층이 없습니다."
    : "No hierarchy yet.";

  return (
    <nav
      aria-label={isKorean ? "섹션 탐색" : "Section Navigation"}
      className="sticky top-(--header-height) hidden h-[calc(100vh-var(--header-height))] w-full shrink-0 overflow-hidden pb-8 lg:block"
      data-navigation-presentation="default"
      data-posts-index-hierarchy="desktop"
    >
      <div className="shell-rail flex h-full min-h-0 w-full flex-col overflow-hidden rounded-lg">
        <p className="shrink-0 border-b border-border/60 px-5 py-4 font-mono text-xs font-semibold text-muted-foreground">
          {isKorean ? "기술 계층" : "Technical hierarchy"}
        </p>
        <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-4">
          <PostsHierarchyLinks
            nodes={nodes}
            emptyCopy={emptyCopy}
            activeHref={activeHref}
          />
        </div>
      </div>
    </nav>
  );
}

function postMetadata(post: CollectionEntry, isKorean: boolean) {
  const series =
    typeof post.series === "string" && post.series.trim().length > 0
      ? post.series.trim()
      : null;
  const subject =
    post.subjectLabel ?? post.categories[0] ?? post.tags[0] ?? null;

  return [
    subject ? { label: isKorean ? "주제" : "Subject", value: subject } : null,
    series ? { label: isKorean ? "시리즈" : "Series", value: series } : null,
  ].filter((item): item is { label: string; value: string } => item !== null);
}

export function PostsIndexSurface({
  model,
  tree,
  landingBody,
}: PostsIndexSurfaceProps) {
  const isKorean = model.language === "ko";
  const hierarchyLabel = isKorean ? "기술 계층" : "Technical hierarchy";
  const tagsHref =
    model.taxonomyLinks?.find((link) => link.href.includes("/tags/"))?.href ??
    (isKorean ? "/tags/?scope=posts" : "/en/tags/?scope=posts");
  const searchHref = isKorean ? "/search/" : "/en/search/";
  const hierarchyNodes = tree.posts ?? [];
  const area = model.activeArea;
  const emptyHierarchyCopy = isKorean
    ? "아직 탐색할 계층이 없습니다."
    : "No hierarchy yet.";
  const showTypeMarks = marksDistinguishEntries(
    model.entries.map((post) => post.contentKind),
  );

  return (
    <DocumentationLayout
      tree={tree}
      navigation={
        <PostsIndexHierarchy
          nodes={hierarchyNodes}
          isKorean={isKorean}
          activeHref={area?.href}
        />
      }
      showToc={false}
    >
      <section
        className="min-w-0 space-y-8"
        data-layout-family="technical-index"
        data-surface="posts-index"
        data-surface-register={registerForFamily("technical-index")}
        aria-labelledby="posts-index-title"
        lang={model.language}
      >
        <header className="border-b border-border/80 pb-7">
          <SectionEyebrow>
            {isKorean ? "기술 분류" : "Technical taxonomy"}
          </SectionEyebrow>
          <h1 id="posts-index-title" className="type-page-title mt-2">
            {model.title}
          </h1>
          <p className="type-page-deck mt-3 text-foreground/72">
            {model.description}
          </p>
          <p
            className="type-meta mt-3 text-foreground/62"
            data-posts-index-count
          >
            {isKorean
              ? `${model.pagination.totalItems}개의 기술 노트`
              : `${model.pagination.totalItems} technical notes`}
          </p>
          {/* Areas are navigated by the technical hierarchy (desktop rail,
              mobile disclosure); the design contract rules out a second pill cloud. */}
          <nav
            aria-label={isKorean ? "기술 분류 탐색" : "Technical taxonomy"}
            className="mt-5 flex flex-wrap gap-x-5 gap-y-2"
          >
            {(model.taxonomyLinks ?? []).map((link) => (
              <Link
                key={link.href}
                className="inline-flex min-h-11 min-w-11 items-center justify-center border-b border-transparent px-2 py-2 text-sm transition-colors hover:border-border focus-ring"
                data-posts-taxonomy-link
                href={link.href}
                prefetch={false}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </header>
        {/* Empty collections say so before any landing prose or
            hierarchy, so the reader is not scrolled past scaffolding. */}
        {model.entries.length === 0 ? (
          <p data-index-empty className="border-y border-border/70 py-8">
            {isKorean ? (
              <>
                아직 기술 노트가 없습니다.{" "}
                <Link
                  className="recovery-link"
                  href={tagsHref}
                  prefetch={false}
                >
                  태그
                </Link>
                나{" "}
                <Link
                  className="recovery-link"
                  href={searchHref}
                  prefetch={false}
                >
                  검색
                </Link>
                으로 다른 기록을 살펴보세요.
              </>
            ) : (
              <>
                No technical notes yet. Browse{" "}
                <Link
                  className="recovery-link"
                  href={tagsHref}
                  prefetch={false}
                >
                  tags
                </Link>{" "}
                or{" "}
                <Link
                  className="recovery-link"
                  href={searchHref}
                  prefetch={false}
                >
                  search
                </Link>{" "}
                the notebook.
              </>
            )}
          </p>
        ) : null}
        {landingBody ? (
          <div
            data-posts-landing-body
            lang={landingBody.sourceLocale}
            className="type-reader-prose notebook-prose prose prose-slate min-w-0 wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary prose-strong:text-foreground/90 dark:prose-invert"
            dangerouslySetInnerHTML={{ __html: landingBody.html }}
          />
        ) : null}
        <details
          className="border-y border-border/70 py-2 lg:hidden"
          data-posts-inline-hierarchy
        >
          <summary className="flex min-h-11 cursor-pointer items-center rounded-md px-2 text-sm font-semibold text-foreground transition-colors hover:bg-panel focus-ring">
            {isKorean ? "기술 계층 열기" : "Open technical hierarchy"}
          </summary>
          <nav aria-label={hierarchyLabel} className="px-2 pb-3 pt-2">
            <PostsHierarchyLinks
              nodes={hierarchyNodes}
              emptyCopy={emptyHierarchyCopy}
              activeHref={area?.href}
            />
          </nav>
        </details>
        {!isKorean &&
        model.entries.some((entry) => entry.sourceLocale === "ko") ? (
          <p className="text-sm text-foreground/68" data-posts-translation-note>
            {model.entries.some((entry) => entry.sourceLocale === "en")
              ? "Some entries are available in Korean only."
              : "Translations are unavailable; these links open the Korean originals."}
          </p>
        ) : null}
        {model.entries.length === 0 ? null : (
          <ol className="divide-y divide-border/70" data-posts-index-catalogue>
            {model.entries.map((post) => (
              <li key={post.key}>
                <Link
                  className={
                    showTypeMarks
                      ? "grid min-h-11 min-w-0 grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 py-5 transition-colors hover:text-primary focus-ring"
                      : "block min-h-11 min-w-0 py-5 transition-colors hover:text-primary focus-ring"
                  }
                  href={post.href}
                  prefetch={false}
                >
                  {showTypeMarks ? (
                    <ContentTypeMark
                      kind={post.contentKind ?? "technical"}
                      language={model.language}
                    />
                  ) : null}
                  <span className="min-w-0 space-y-2">
                    <span
                      className="type-entry-title block min-w-0"
                      data-posts-index-title
                      lang={post.sourceLocale}
                    >
                      {post.title}
                    </span>
                    {post.description ? (
                      <span
                        className="block text-sm text-foreground/68"
                        lang={post.sourceLocale}
                      >
                        {post.description}
                      </span>
                    ) : null}
                    {postMetadata(post, isKorean).length ? (
                      <span
                        className="type-meta flex flex-wrap gap-x-3 gap-y-1 text-foreground/62"
                        data-posts-index-metadata
                      >
                        {postMetadata(post, isKorean).map((item) => (
                          <span key={`${item.label}-${item.value}`}>
                            {item.label}:{" "}
                            <span lang={post.sourceLocale}>{item.value}</span>
                          </span>
                        ))}
                      </span>
                    ) : null}
                    {post.classification && post.classificationLabels ? (
                      <span
                        className="type-meta block text-foreground/62"
                        data-posts-public-classification
                      >
                        {isKorean ? "형식" : "Form"}:{" "}
                        {post.classificationLabels.form}
                        {post.classificationLabels.views.length ? (
                          <>
                            {" "}
                            · {isKorean ? "관점" : "Views"}:{" "}
                            {post.classificationLabels.views.join(", ")}
                          </>
                        ) : null}
                        {post.classificationLabels.relatedAreas.length ? (
                          <>
                            {" "}
                            · {isKorean ? "관련 영역" : "Related Areas"}:{" "}
                            {post.classificationLabels.relatedAreas.join(", ")}
                          </>
                        ) : null}
                        {` · ${isKorean ? "역할" : "Role"}: ${post.classification.role}`}
                        {post.classification.completeness ===
                        "assignment-missing" ? (
                          <>
                            {" "}
                            ·{" "}
                            {isKorean
                              ? "분류 연결 대기 중"
                              : "Classification assignment pending"}
                          </>
                        ) : null}
                      </span>
                    ) : null}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        {area?.relatedEntries.length ? (
          <section
            data-posts-area-related
            aria-labelledby="posts-area-related-title"
            className="border-t border-border/70 pt-6"
          >
            <h2 id="posts-area-related-title" className="type-section-title">
              {isKorean ? "관련 글" : "Related entries"}
            </h2>
            <ul className="mt-4 space-y-3">
              {area.relatedEntries.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    prefetch={false}
                    lang={entry.sourceLocale}
                    className="recovery-link"
                  >
                    {entry.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <PaginationRail
          currentPage={model.pagination.page}
          totalPages={model.pagination.totalPages}
          previousHref={model.pagination.previousHref}
          nextHref={model.pagination.nextHref}
          language={model.language}
        />
      </section>
    </DocumentationLayout>
  );
}
