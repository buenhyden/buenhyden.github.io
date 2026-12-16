import fs from "node:fs";
import { getLocalizedString } from "@/lib/config/localized";
import path from "node:path";
import { readCheckedContentFacts } from "../../../scripts/lib/content/checked-classification-assignment.mjs";
import {
  ArticleSurface,
  type ArticleContentMode,
} from "@/components/surfaces/article/ArticleSurface";
import type { LanguageCode, SiteConfig } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { isSelected } from "@/lib/content/editorial-selection";
import {
  buildContentLocationJsonLd,
  buildLocationSearchHref,
  isContentTocEnabled,
  toValidLeafletGeo,
} from "@/lib/content/content-metadata";
import { renderCurrentArticleBody } from "@/lib/content/current-link-context";
import GiscusComments from "@/components/GiscusComments";
import PostEngagement from "@/components/features/engagement/PostEngagement";
import { selectRelatedPosts } from "@/lib/content/related";
import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import { buildPostThumbnailCandidates } from "@/lib/content/thumbnail-candidates";
import { buildSectionNavTree } from "@/lib/content/section-nav";
import { extractHeadings } from "@/lib/content/toc";
import { buildReaderJsonLd, serializeJsonLd } from "@/lib/json-ld";
import { getGeneratedRouteHref } from "@/lib/content/routing";
import {
  getAllContentPosts,
  getAllSeries,
  getBreadcrumbTitle,
  getSeriesNavigation,
  getSectionPostBySlug,
  getSectionPosts,
  getTaxonomyIndex,
} from "@/lib/posts";
import { taxonomySlugFor } from "@/lib/content/taxonomy-slug";
import { formatContentDate } from "@/lib/date";
import { categoryDisplayName } from "@/lib/content/category-label";
import { tagDisplayName } from "@/lib/content/tag-label";
import Link from "next/link";
import { notFound } from "next/navigation";
import MermaidWrapper from "./MermaidWrapper";
import { seriesSlugForTitle } from "@/lib/content/series-catalog";
import MapClientWrapper from "@/components/features/travel/MapClientWrapper";
import { PostNavigation } from "./PostNavigation";
import { getPostsAreaDescriptors, postsAreaTree } from "./SectionIndexPage";
import { SeriesNavigation } from "./SeriesNavigation";

/**
 * Reader presentation is a route concern. Frontmatter can opt into a TOC, but
 * it must never decide whether a post is rendered as technical documentation
 * or a centered reader surface.
 */
export function resolveArticleContentMode(section: string): ArticleContentMode {
  switch (section.trim().toLowerCase()) {
    case "posts":
      return "technical";
    case "blog":
      return "essay";
    case "til":
      return "til";
    case "about":
      return "about";
    default:
      throw new Error(`Unsupported article section: ${section}`);
  }
}

export function getPageConfig(
  meta: Record<string, unknown>,
  siteConfig: SiteConfig,
) {
  const metaOverride = (meta.params || {}) as Record<string, unknown>;
  const tocDefaults = siteConfig.params.showDefault.toc;
  return {
    showToc: isContentTocEnabled({ toc: meta.toc }),
    tocEnabled:
      typeof tocDefaults?.enabled === "boolean" ? tocDefaults.enabled : true,
    tocOpen:
      typeof metaOverride.tocOpen === "boolean"
        ? metaOverride.tocOpen
        : typeof tocDefaults?.tocOpen === "boolean"
          ? tocDefaults.tocOpen
          : false,
    showReadingTime:
      metaOverride.showReadingTime ?? siteConfig.params.showDefault.readingTime,
    showWordCount:
      metaOverride.showWordCount ?? siteConfig.params.showDefault.wordCount,
    showDate: (metaOverride.showDate as boolean | undefined) ?? true,
    showCategories:
      (metaOverride.showCategories as boolean | undefined) ?? true,
    showTags: (metaOverride.showTags as boolean | undefined) ?? true,
    showComments:
      (typeof meta.comments === "boolean" ? meta.comments : undefined) ??
      siteConfig.params.showDefault.comments ??
      false,
  };
}

export async function renderSectionPostPage(
  section: string,
  slug: string[],
  lang?: string,
  _options?: { showSectionPosts?: boolean },
) {
  const siteConfig = loadSiteConfig();
  const defaultLanguageCode = siteConfig.params.defaultLanguageCode;
  const post = await getSectionPostBySlug(section, slug, lang);
  if (!post) return notFound();

  const pathPrefix = post.lang === defaultLanguageCode ? "" : `/${post.lang}`;
  const sectionRootHref = `${pathPrefix}/${section}/`.replace(/\/+/g, "/");
  const pageConfig = getPageConfig(
    post.meta as Record<string, unknown>,
    siteConfig,
  );

  if (!isSelected(post)) {
    notFound();
  }

  const relatedPostsCount = siteConfig.params.article?.relatedPostsCount ?? 3;
  const sectionPosts = (
    await getSectionPosts(section, {
      lang: post.lang,
    })
  ).filter((candidate) => candidate.slugSegments.length > 0);
  const candidatePosts = (
    await getAllContentPosts({
      lang: post.lang,
    })
  ).filter(
    (candidate) =>
      candidate.section !== "about" && candidate.slugSegments.length > 0,
  );
  const _relatedPosts = selectRelatedPosts(
    post,
    candidatePosts,
    relatedPostsCount,
    siteConfig.params.article?.related,
  );
  const _seriesNav = await getSeriesNavigation(post);

  // Section-level previous/next for standalone (non-series) posts, so the
  // reading journey continues instead of dead-ending at the back-link.
  // sectionPosts is already the section's ordered reading list.
  const currentSectionIndex = sectionPosts.findIndex(
    (candidate) => candidate.urlPath === post.urlPath,
  );
  const toNavLink = (candidate: (typeof sectionPosts)[number]) => ({
    urlPath: candidate.urlPath,
    meta: { title: String(candidate.meta.title ?? "") },
  });
  const sectionPrev =
    currentSectionIndex > 0
      ? toNavLink(sectionPosts[currentSectionIndex - 1])
      : undefined;
  const sectionNext =
    currentSectionIndex >= 0 && currentSectionIndex < sectionPosts.length - 1
      ? toNavLink(sectionPosts[currentSectionIndex + 1])
      : undefined;

  const validGeo = toValidLeafletGeo(post.meta);
  const shouldInlineTravelMap = validGeo != null;
  const contentLocation = buildContentLocationJsonLd(post.meta);
  const { bodyBeforeHtml, bodyAfterHtml } =
    await renderCurrentArticleBody(post);
  const title = post.meta.title;

  const breadcrumbItems = [
    {
      label: getBreadcrumbTitle(section, [], post.lang),
      href: sectionRootHref,
    },
    ...post.slugSegments
      .slice(0, -1)
      .map((_seg, idx) => {
        const candidatePath = `${pathPrefix}/${section}/${post.slugSegments
          .slice(0, idx + 1)
          .join("/")}/`.replace(/\/+/g, "/");
        return {
          label: getBreadcrumbTitle(
            section,
            post.slugSegments.slice(0, idx + 1),
            post.lang,
          ),
          href: getGeneratedRouteHref(candidatePath),
        };
      })
      // Date-bucket folders (2026, 04) are storage structure, not reader
      // context; keep only named intermediate levels in the trail.
      .filter((item) => !/^\d{1,4}$/.test(item.label.trim())),
    { label: title, href: post.urlPath, active: true },
  ];

  const contentMode = resolveArticleContentMode(section);
  const externalProjectLink =
    section === "about" &&
    post.slugSegments[0] === "projects" &&
    typeof post.meta.link === "string" &&
    post.meta.link.trim().length > 0
      ? post.meta.link.trim()
      : undefined;

  const tree = await (async () => {
    const { getAllSectionsTree } = await import("@/lib/posts");
    const storage = getAllSectionsTree({ lang: post.lang });
    // Replace the storage-mirror tree with the section's reading shape
    // (topic groups; date buckets stay as non-link groups for logs).
    return {
      ...storage,
      [section]:
        section === "posts"
          ? postsAreaTree(
              await getPostsAreaDescriptors(post.lang as LanguageCode),
            )
          : buildSectionNavTree(section, sectionPosts, storage[section] ?? [], {
              fallbackLabel: post.lang === "ko" ? "미분류" : "Uncategorized",
              lang: post.lang,
            }),
    };
  })();
  // LOC-01=B/LOC-02=A: geo alone shows a map; a name alone shows the name and a
  // map-search link the reader opens; both show the name and the map.
  const placeName = contentLocation?.name;
  const geoLabel = validGeo ? `${validGeo.lat}, ${validGeo.lng}` : undefined;
  const map =
    validGeo != null && shouldInlineTravelMap ? (
      <div className="my-8" data-travel-map-slot="inline">
        <MapClientWrapper
          geo={validGeo}
          title={String(post.meta.title || "")}
          markerLabel={placeName ?? geoLabel!}
        />
        <p
          className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-muted-foreground"
          data-travel-map-fallback
        >
          <span>
            {placeName ??
              (post.lang === "ko"
                ? `위도·경도 ${geoLabel}`
                : `Latitude, longitude ${geoLabel}`)}
          </span>
          <a
            href={`https://www.openstreetmap.org/?mlat=${validGeo.lat}&mlon=${validGeo.lng}#map=${validGeo.zoom ?? 13}/${validGeo.lat}/${validGeo.lng}`}
            className="inline-flex min-h-11 items-center text-primary-strong underline underline-offset-4 focus-ring"
          >
            {post.lang === "ko"
              ? "OpenStreetMap에서 위치 열기"
              : "Open location in OpenStreetMap"}
          </a>
        </p>
      </div>
    ) : placeName ? (
      <p
        className="my-8 flex flex-wrap items-baseline gap-x-4 gap-y-1 break-words text-sm text-muted-foreground"
        data-content-location
      >
        <span>
          {post.lang === "ko" ? "위치: " : "Location: "}
          {placeName}
        </span>
        <a
          href={buildLocationSearchHref(placeName)}
          className="inline-flex min-h-11 items-center text-primary-strong underline underline-offset-4 focus-ring"
          data-location-search
        >
          {post.lang === "ko"
            ? "OpenStreetMap에서 장소 검색"
            : "Search this place on OpenStreetMap"}
        </a>
      </p>
    ) : null;

  const taxonomyIndex = await getTaxonomyIndex({
    lang: post.lang,
  });
  const publishedTagSlugs = new Set(
    taxonomyIndex.tags.map((entry) => entry.slug),
  );
  const publishedCategorySlugs = new Set(
    taxonomyIndex.categories.map((entry) => entry.slug),
  );
  const tailTags = post.meta.tags ?? [];
  const tags =
    pageConfig.showTags && tailTags.length > 0 ? (
      <div className="space-y-4 border-t border-border/60 pt-12">
        <h2 className="text-sm font-bold text-foreground">
          {post.lang === "ko" ? "태그" : "Tags"}
        </h2>
        <div className="flex flex-wrap gap-x-4">
          {tailTags.map((tag) => {
            const tagSlug = taxonomySlugFor(tag, "tags");
            if (!tagSlug) return null;
            const tagContent = (
              <>
                <span
                  aria-hidden="true"
                  className="text-foreground/35 transition-colors group-hover/tag:text-primary/60"
                >
                  #
                </span>
                {tagDisplayName(tagSlug, post.lang)}
              </>
            );
            return publishedTagSlugs.has(tagSlug) ? (
              <Link
                key={tag}
                href={`${pathPrefix}/tags/${tagSlug}/`.replace(/\/+/g, "/")}
                className="group/tag inline-flex min-h-11 items-center rounded-sm text-sm text-foreground/78 underline decoration-border underline-offset-4 transition-colors hover:text-primary hover:decoration-primary/50 focus-ring"
              >
                {tagContent}
              </Link>
            ) : (
              <span
                key={tag}
                // No tag page exists yet: no underline and a quieter tone, so
                // it does not read as a link beside the linked tags.
                className="inline-flex min-h-11 items-center text-sm text-foreground/55"
                data-taxonomy-label="tag"
              >
                {tagContent}
              </span>
            );
          })}
        </div>
      </div>
    ) : null;

  const seriesNav = _seriesNav ? (
    <SeriesNavigation {..._seriesNav} lang={post.lang} />
  ) : null;

  const postNav =
    !_seriesNav && (sectionPrev || sectionNext) ? (
      <PostNavigation prev={sectionPrev} next={sectionNext} lang={post.lang} />
    ) : null;

  const relatedPosts =
    _relatedPosts.length > 0 ? (
      <section className="space-y-5 border-t border-border/60 pt-12">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold text-foreground">
            {post.lang === "ko" ? "이어서 읽기" : "Continue reading"}
          </h2>
          <Link
            href={sectionRootHref}
            className="inline-flex min-h-11 min-w-11 items-center justify-center text-sm font-semibold text-primary-strong hover:underline focus-ring"
          >
            {post.lang === "ko" ? "전체 →" : "All →"}
          </Link>
        </div>
        <ul className="divide-y divide-border/60">
          {_relatedPosts.map((related) => (
            <li key={related.urlPath}>
              <Link
                href={related.urlPath}
                className="group -mx-2 block rounded-md px-2 py-3 transition-colors hover:bg-surface/70 focus-ring"
              >
                <RelatedDate
                  value={related.meta.date}
                  language={post.lang === "ko" ? "ko" : "en"}
                />
                <span className="mt-1 block break-keep text-base font-semibold leading-snug text-foreground/90 transition-colors group-hover:text-primary-strong">
                  {related.meta.title}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  // Clickable taxonomy meta: categories and series route into their pages.
  const categoryLinks = (
    (post.meta.categories as string[] | undefined) ?? []
  ).map((category) => {
    const slug = taxonomySlugFor(category, "categories");
    return {
      label: categoryDisplayName(category, post.lang),
      slug: publishedCategorySlugs.has(slug) ? slug : undefined,
    };
  });
  const seriesTitle =
    typeof post.meta.series === "string" ? post.meta.series.trim() : "";
  const seriesSlug = (seriesTitle && seriesSlugForTitle(seriesTitle)) || "";
  // A series is only linkable when its page is actually generated. Series pages
  // require >= 2 posts (getAllSeries) under the same draft rule as
  // generateStaticParams, so a lone-post series shows as text, not a dead link.
  const seriesHasPage =
    seriesSlug.length > 0 &&
    (await getAllSeries({})).some((entry) => entry.slug === seriesSlug);
  const seriesLink = seriesTitle
    ? { label: seriesTitle, slug: seriesHasPage ? seriesSlug : undefined }
    : undefined;

  const metaBadge = undefined;

  // Always extract pipeline-assigned heading ids. Technical posts can offer a
  // TOC automatically; essay/TIL use the normalized metadata opt-in.
  const tocItems = extractHeadings(`${bodyBeforeHtml}\n${bodyAfterHtml ?? ""}`);

  const thumbnail = resolveThumbnail(
    await buildPostThumbnailCandidates(post, { surface: "detail" }),
  );
  const articleJsonLd = buildReaderJsonLd({
    section,
    title,
    description: post.meta.description,
    baseUrl: siteConfig.baseURL,
    path: post.urlPath,
    language: post.lang,
    breadcrumbs: [
      { label: post.lang === "ko" ? "홈" : "Home", href: `${pathPrefix}/` },
      ...breadcrumbItems.flatMap((item) =>
        item.href ? [{ label: item.label, href: item.href }] : [],
      ),
    ],
    date: post.meta.date,
    showDate: pageConfig.showDate,
    author: siteConfig.params.author,
    image: thumbnail,
    ...(contentLocation ? { contentLocation } : {}),
  });

  return (
    <ArticleSurface
      siteConfig={siteConfig}
      contentMode={contentMode}
      language={post.lang === "ko" ? "ko" : "en"}
      dateLead={section === "til"}
      metaBadge={metaBadge}
      tree={tree}
      breadcrumbItems={breadcrumbItems}
      title={title}
      description={post.meta.description as string | undefined}
      thumbnail={thumbnail}
      externalHref={externalProjectLink}
      externalLabel={
        post.lang === "ko" ? "프로젝트 링크 열기" : "Open project link"
      }
      bodyBeforeHtml={bodyBeforeHtml}
      bodyAfterHtml={bodyAfterHtml}
      date={pageConfig.showDate ? (post.meta.date as string | Date) : undefined}
      // Knowledge maturity is technical reading metadata; essays carry none.
      knowledgeMaturity={
        contentMode === "essay"
          ? undefined
          : readKnowledgeMaturity(
              Array.isArray(post.meta.zk_sources)
                ? post.meta.zk_sources[0]
                : undefined,
              post.logicalSourceIdentity,
            )
      }
      reviewed={post.meta.reviewed}
      corrections={post.meta.corrections}
      readingMinutes={
        pageConfig.showReadingTime ? Math.ceil(post.wordCount / 200) : undefined
      }
      categories={pageConfig.showCategories ? categoryLinks : undefined}
      series={seriesLink}
      pathPrefix={pathPrefix}
      showToc={pageConfig.showToc}
      tocEnabled={pageConfig.tocEnabled}
      tocOpen={pageConfig.tocOpen}
      tocItems={tocItems}
      mermaid={
        <>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleJsonLd) }}
          />
          <MermaidWrapper />
        </>
      }
      map={map}
      tags={tags}
      relatedPosts={
        <>
          {seriesNav}
          {postNav}
          {relatedPosts}
        </>
      }
      engagement={
        siteConfig.engagement ? (
          <PostEngagement
            config={siteConfig.engagement}
            language={post.lang === "ko" ? "ko" : "en"}
          />
        ) : null
      }
      comments={
        pageConfig.showComments && siteConfig.giscus ? (
          <GiscusComments
            config={siteConfig.giscus}
            language={post.lang === "ko" ? "ko" : "en"}
          />
        ) : null
      }
      footerHref={sectionRootHref}
      // The configured section label (UI copy), never the raw route segment.
      footerLabel={(() => {
        const configured = siteConfig.attributes?.[section]?.label;
        const label =
          (configured ? getLocalizedString(configured, post.lang) : "") ||
          breadcrumbItems[0].label;
        return post.lang === "ko"
          ? `${label} 목록으로 돌아가기`
          : `Back to ${label}`;
      })()}
    />
  );
}

function readKnowledgeMaturity(
  source: unknown,
  contentIdentity?: string,
): "seedling" | "growing" | "evergreen" | undefined {
  const facts = contentIdentity
    ? readCheckedContentFacts(`content/${contentIdentity}`)
    : null;
  if (facts) return facts.stage;
  if (typeof source !== "string") return undefined;
  const file = path.join(
    process.cwd(),
    "src/generated/knowledge-disclosure.json",
  );
  if (!fs.existsSync(file)) return undefined; // Direct non-wrapper rendering has no observed projection.
  const stage = JSON.parse(fs.readFileSync(file, "utf8")).sources?.[source]
    ?.stage;
  return ["seedling", "growing", "evergreen"].includes(stage)
    ? stage
    : undefined;
}

function RelatedDate({
  value,
  language,
}: {
  value: unknown;
  language: "ko" | "en";
}) {
  const date = formatContentDate(value, language);
  if (!date) return null;
  return (
    <span className="type-meta block text-foreground/65">
      <time dateTime={date.dateTime}>{date.label}</time>
    </span>
  );
}
