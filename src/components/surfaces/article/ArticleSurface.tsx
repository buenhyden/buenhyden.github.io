import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { ArticleProse } from "@/components/content/ArticleProse";
import { CodeCopyHydrator } from "@/components/content/CodeCopyHydrator";
import { BlogLayout } from "@/components/layout/BlogLayout";
import { DocumentationLayout } from "@/components/layout/DocumentationLayout";
import {
  ArticleMetaRow,
  type MetaSeries,
  type MetaTaxonomyLink,
} from "@/components/system/compositions/ArticleMetaRow";
import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { LocalizedDate } from "@/components/system/primitives/LocalizedDate";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import { TocHydrator } from "@/components/layout/TocStore";
import type { TocItem } from "@/components/layout/SidebarToc";
import { SiteConfig } from "@/lib/config/site-config";
import { registerForFamily } from "@/lib/design/surface-register";
import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";

export type ArticleContentMode = "technical" | "essay" | "til" | "about";

export function ArticleSurface({
  contentMode,
  siteConfig,
  language,
  tree,
  breadcrumbItems,
  title,
  description,
  thumbnail,
  externalHref,
  externalLabel,
  bodyBeforeHtml,
  bodyAfterHtml,
  date,
  knowledgeMaturity,
  reviewed,
  corrections,
  dateLead = false,
  readingMinutes,
  categories,
  series,
  pathPrefix = "",
  showToc,
  tocEnabled = true,
  tocOpen = false,
  tocItems,
  metaBadge,
  mermaid,
  map,
  tags,
  relatedPosts,
  comments,
  engagement,
  footerHref,
  footerLabel,
}: {
  siteConfig: SiteConfig;
  /** Closed route-owned reader presentation contract. */
  contentMode: ArticleContentMode;
  /** The rendered content language, used by inline reader controls. */
  language: "ko" | "en";
  tree: unknown;
  breadcrumbItems: { label: string; href?: string; active?: boolean }[];
  title: string;
  description?: string;
  /**
   * A single inspected cover, resolved for the detail surface with
   * `resolveThumbnail`.
   */
  thumbnail: ResolvedThumbnail | null;
  externalHref?: string;
  externalLabel?: string;
  bodyBeforeHtml: string;
  bodyAfterHtml?: string;
  date?: string | Date;
  knowledgeMaturity?: "seedling" | "growing" | "evergreen";
  reviewed?: string | Date;
  corrections?: { date: string | Date; summary: string }[];
  /** Date-first header for log-like sections (TIL): the date leads the title. */
  dateLead?: boolean;
  readingMinutes?: number;
  categories?: MetaTaxonomyLink[];
  series?: MetaSeries;
  pathPrefix?: string;
  /**
   * Frontmatter `toc`: true shows, false hides, absent keeps the default
   * (technical auto rule at 3+ headings, other modes off).
   */
  showToc?: boolean;
  /** Global permission for the existing technical automatic TOC rule. */
  tocEnabled?: boolean;
  /** Native disclosure's initial state after page/global settings resolve. */
  tocOpen?: boolean;
  /** Headings (with pipeline-assigned ids) that feed the sidebar TOC store. */
  tocItems?: TocItem[];
  metaBadge?: React.ReactNode;
  mermaid?: React.ReactNode;
  map?: React.ReactNode;
  tags?: React.ReactNode;
  relatedPosts?: React.ReactNode;
  /** Comment thread slot; routes supply it only when the post enables comments. */
  comments?: React.ReactNode;
  /** Optional views and likes from api; absent when it is not configured. */
  engagement?: React.ReactNode;
  footerHref: string;
  footerLabel: string;
}) {
  const technicalToc =
    contentMode === "technical" &&
    (showToc ?? (tocEnabled && (tocItems?.length ?? 0) >= 3)) &&
    (tocItems?.length ?? 0) > 0;
  const inlineToc =
    (contentMode === "technical" ? technicalToc : showToc === true) &&
    (tocItems?.length ?? 0) > 0;
  const inlineTocClassName =
    contentMode === "technical" ? "min-[90rem]:hidden" : "";
  const nontechnicalReaderMode =
    contentMode === "essay" || contentMode === "til" ? contentMode : undefined;

  const readingRhythm =
    contentMode === "essay"
      ? "reflective"
      : contentMode === "til"
        ? "compact"
        : contentMode === "technical"
          ? "structured"
          : "narrative";
  const articleClassName =
    contentMode === "essay"
      ? "min-w-0 space-y-10 md:space-y-14"
      : contentMode === "til"
        ? "min-w-0 space-y-7 md:space-y-9"
        : "min-w-0 space-y-9 md:space-y-11";
  const headerClassName =
    contentMode === "essay"
      ? "space-y-6 border-b border-border/70 pb-10 md:space-y-7 md:pb-12"
      : contentMode === "til"
        ? "space-y-3 border-b border-border/70 pb-6 md:space-y-4 md:pb-7"
        : "space-y-5";
  const titleClassName =
    "type-reader-title min-w-0 text-foreground [overflow-wrap:anywhere]";
  const descriptionClassName =
    contentMode === "til"
      ? "type-reader-deck min-w-0 text-foreground/75"
      : contentMode === "essay"
        ? "type-reader-deck min-w-0 text-foreground/78"
        : "type-reader-deck min-w-0 text-foreground/80";
  const proseRhythmClassName =
    contentMode === "essay"
      ? "prose-h2:mt-16 prose-h2:mb-7 prose-h2:border-b prose-h2:border-border/50 prose-h2:pb-4 prose-h3:mt-12 prose-h3:mb-5 prose-img:my-12"
      : contentMode === "til"
        ? "prose-h2:mt-10 prose-h2:mb-4 prose-h2:border-b prose-h2:border-border/50 prose-h2:pb-3 prose-h3:mt-8 prose-h3:mb-3 prose-img:my-8"
        : "prose-h2:mt-14 prose-h2:mb-6 prose-h2:border-b prose-h2:border-border/50 prose-h2:pb-3.5 prose-h3:mt-10 prose-h3:mb-4 prose-img:my-10";
  const articleProseClassName = `type-reader-prose notebook-prose prose prose-slate min-w-0 text-foreground [overflow-wrap:anywhere] prose-headings:text-balance prose-headings:tracking-normal prose-headings:text-foreground prose-p:tracking-normal prose-p:text-foreground/85 prose-li:tracking-normal prose-li:text-foreground/85 prose-a:text-primary-strong prose-a:no-underline hover:prose-a:underline prose-img:rounded-lg prose-pre:font-mono prose-pre:my-8 prose-pre:max-w-full prose-pre:overflow-x-auto prose-pre:rounded-xl prose-pre:border prose-pre:border-[rgb(var(--product-dark-border))] prose-pre:bg-[rgb(var(--product-dark))] prose-pre:text-[rgb(var(--product-dark-foreground))] prose-code:font-mono prose-code:text-[0.875em] prose-code:rounded-md prose-code:bg-primary/5 prose-code:px-1.5 prose-code:py-0.5 prose-code:text-primary-strong prose-code:before:content-none prose-code:after:content-none dark:prose-invert ${proseRhythmClassName}`;
  const prepareArticleHtml = (html: string) =>
    html
      .replace(
        /<pre(?=\s|>)/g,
        `<pre tabindex="0" role="region" aria-label="${language === "ko" ? "코드 예제" : "Code example"}"`,
      )
      .replace(
        /aria-label="Copy\s+([^"]+?)\s+code"/g,
        (_, codeLanguage: string) =>
          `aria-label="${
            language === "ko"
              ? `${codeLanguage} 코드 복사`
              : `Copy ${codeLanguage} code`
          }" data-code-language="${codeLanguage}"`,
      );
  const accessibleBodyBeforeHtml = prepareArticleHtml(bodyBeforeHtml);
  const accessibleBodyAfterHtml = bodyAfterHtml
    ? prepareArticleHtml(bodyAfterHtml)
    : undefined;

  const mainContent = (
    <section
      className="layout-reading-column"
      data-surface="article"
      data-content-mode={contentMode}
      data-layout-family={`${contentMode}-reader`}
      data-surface-register={registerForFamily(`${contentMode}-reader`)}
      data-reading-rhythm={readingRhythm}
      lang={language}
    >
      <article className={articleClassName}>
        <CodeCopyHydrator language={language} />
        <TocHydrator items={inlineToc ? (tocItems ?? []) : []} />
        <Breadcrumb items={breadcrumbItems} />

        <header
          className={headerClassName}
          data-reader-header={nontechnicalReaderMode}
        >
          {dateLead && date ? (
            <p className="type-meta text-foreground/65">
              <LocalizedDate value={date} language={language} />
            </p>
          ) : null}
          <h1 className={titleClassName}>{title}</h1>
          {description ? (
            <p className={descriptionClassName}>{description}</p>
          ) : null}
          <ArticleMetaRow
            date={dateLead ? undefined : date}
            readingMinutes={readingMinutes}
            categories={categories}
            series={series}
            pathPrefix={pathPrefix}
            badge={metaBadge}
            language={language}
          />
          {knowledgeMaturity ? (
            <p className="type-meta text-foreground/65">
              {language === "ko" ? "지식 성숙도" : "Knowledge maturity"}:{" "}
              {knowledgeMaturity}
            </p>
          ) : null}
          {reviewed ? (
            <p className="type-meta text-foreground/65">
              <span>{language === "ko" ? "검토일" : "Reviewed"}</span>{" "}
              <LocalizedDate value={reviewed} language={language} />
            </p>
          ) : null}
          {corrections && corrections.length > 0 ? (
            <section
              aria-label={language === "ko" ? "정정 내역" : "Corrections"}
              className="type-meta text-foreground/65"
            >
              <h2>{language === "ko" ? "정정 내역" : "Corrections"}</h2>
              <ul>
                {corrections.map((correction, index) => (
                  <li key={index}>
                    <LocalizedDate
                      value={correction.date}
                      language={language}
                    />{" "}
                    <span>{correction.summary}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {externalHref ? (
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={externalHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border/80 bg-card/72 px-4 py-2 text-sm font-semibold text-foreground/78 transition-colors hover:border-primary/30 hover:text-primary-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{externalLabel ?? "Open external link"}</span>
              </a>
            </div>
          ) : null}
        </header>

        {/*
         * Decorative, so it must not preload ahead of the reader's own text.
         * Guarded rather than left to the primitive's null return: this is a
         * client component, so an unguarded call would serialise its boundary
         * and presentation config into every reader payload to render nothing.
         */}
        {thumbnail ? (
          <ContentThumbnail
            thumbnail={thumbnail}
            presentation={getThumbnailPresentation("reader-lead")}
            data-reader-lead-image=""
          />
        ) : null}

        {inlineToc ? (
          <details
            open={tocOpen}
            className={`${inlineTocClassName} group my-6 border-y border-border/70 py-2`}
            data-inline-toc
          >
            <summary className="flex min-h-11 cursor-pointer select-none items-center justify-between px-1 text-sm font-semibold text-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background">
              <span>{language === "ko" ? "목차 보기" : "On this page"}</span>
              <span className="type-folio text-muted-foreground">
                {tocItems!.length}
              </span>
            </summary>
            <nav
              aria-label={language === "ko" ? "글 목차" : "Table of contents"}
              className="mt-3 space-y-1 border-t border-border/50 pt-3"
            >
              {tocItems!.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="flex min-h-11 items-center py-2 text-sm font-medium text-foreground/75 transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  style={{
                    paddingLeft: `${Math.max(0, item.level - 2) * 12}px`,
                  }}
                >
                  {item.text}
                </a>
              ))}
            </nav>
          </details>
        ) : null}

        <ArticleProse
          className={articleProseClassName}
          html={accessibleBodyBeforeHtml}
          language={language}
          readerMode={nontechnicalReaderMode}
        />

        {map}
        {accessibleBodyAfterHtml ? (
          <ArticleProse
            className={articleProseClassName}
            html={accessibleBodyAfterHtml}
            language={language}
            readerMode={nontechnicalReaderMode}
          />
        ) : null}
        {mermaid}
        {tags}
        {relatedPosts}
        {engagement}
        {comments}

        <footer className="mt-16 flex flex-col items-center justify-between gap-8 border-t border-border/60 pt-10 text-center md:flex-row md:text-left">
          <Link
            href={footerHref}
            className="group inline-flex min-h-11 items-center gap-2 text-sm font-bold text-foreground/65 transition-colors hover:text-primary-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-xs"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            {footerLabel}
          </Link>
          {/* The site colophon carries the copyright; the article keeps a visible
              byline so its structured-data author is on the page. */}
          <p className="text-sm text-foreground/65" data-article-byline>
            {language === "ko" ? "글 " : "Written by "}
            {siteConfig.params.author || "Author"}
          </p>
        </footer>
      </article>
    </section>
  );

  switch (contentMode) {
    case "technical":
      return (
        <DocumentationLayout
          tree={tree as never}
          showToc={technicalToc}
          presentation="reader"
        >
          {mainContent}
        </DocumentationLayout>
      );
    case "essay":
      return <BlogLayout presentation="essay-reader">{mainContent}</BlogLayout>;
    case "til":
      return <BlogLayout presentation="til-reader">{mainContent}</BlogLayout>;
    case "about":
    default:
      return (
        <div className="layout-frame" data-layout-frame="about-reader">
          {mainContent}
        </div>
      );
  }
}
