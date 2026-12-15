import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { LocalizedDate } from "@/components/system/primitives/LocalizedDate";
import { deriveThumbnailArea } from "@/lib/content/thumbnail-candidates";
import { categoryDisplayName } from "@/lib/content/category-label";
import { tagDisplayName } from "@/lib/content/tag-label";
import { resolveTaxonomyRepresentative } from "@/lib/content/taxonomy-presentation";
import type { ContentSection } from "@/lib/content/resolve-thumbnail";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { Breadcrumb } from "@/components/layout/Breadcrumb";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { buildCollectionPageJsonLd, serializeJsonLd } from "@/lib/json-ld";
import {
  filterPostsBySection,
  getPostsByTaxonomy,
  normalizeSectionSlug,
  paginatePosts,
} from "@/lib/posts";
import { resolveSectionLabel } from "@/lib/content/scoped-taxonomy";
import { PaginationRail } from "@/components/system/compositions/PaginationRail";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ContentTypeMark,
  markKindForSection,
} from "@/components/system/primitives/ContentTypeMark";
import {
  marksDistinguishEntries,
  registerForFamily,
} from "@/lib/design/surface-register";

interface TaxonomyPageProps {
  taxonomy: "categories" | "tags";
  slug: string;
  lang?: string;
  pageNumber?: number;
  section?: string | null;
}

const resolveSectionLabelFor = (section: string, isKo: boolean) =>
  resolveSectionLabel(section, isKo ? "ko" : "en");

export async function TaxonomyPage({
  taxonomy,
  slug,
  lang,
  pageNumber = 1,
  section = null,
}: TaxonomyPageProps) {
  const siteConfig = loadSiteConfig();
  const resolvedLang = lang || siteConfig.params.defaultLanguageCode;
  const allPosts = await getPostsByTaxonomy(taxonomy, slug, {
    lang: resolvedLang,
  });

  const activeSectionSlug = section ? normalizeSectionSlug(section) : null;
  const visiblePosts = filterPostsBySection(allPosts, activeSectionSlug);

  if (allPosts.length === 0) notFound();

  const paged = paginatePosts(visiblePosts, pageNumber, siteConfig.paginate);

  if (paged.totalItems > 0 && pageNumber > paged.totalPages) {
    notFound();
  }

  const isKo = resolvedLang === "ko";
  const titleLabel =
    taxonomy === "categories"
      ? isKo
        ? "주제"
        : "Category"
      : isKo
        ? "용어"
        : "Tag";
  const taxonomyIndexLabel =
    taxonomy === "categories"
      ? isKo
        ? "주제"
        : "Categories"
      : isKo
        ? "용어"
        : "Tags";
  const activeSectionLabel = activeSectionSlug
    ? resolveSectionLabelFor(activeSectionSlug, isKo)
    : null;
  const pathPrefix =
    resolvedLang === siteConfig.params.defaultLanguageCode
      ? ""
      : `/${resolvedLang}`;
  // Polled across the whole term, not the current page, so paging through a
  // category cannot change the plate above the title.
  const representative = resolveTaxonomyRepresentative(
    allPosts.map((post) => ({
      section: post.section as ContentSection,
      contentKind: post.meta.content_kind,
      area: deriveThumbnailArea(post) ?? undefined,
      isBranch: post.isBranch,
    })),
    slug,
    isKo ? "ko" : "en",
  );

  // A category shows its dictionary label; a tag its registry label.
  const termLabel =
    taxonomy === "categories"
      ? categoryDisplayName(slug, resolvedLang)
      : tagDisplayName(slug, resolvedLang);
  const baseUrl = `${pathPrefix}/${taxonomy}/${slug}`;
  const listBaseUrl = activeSectionSlug
    ? `${baseUrl}/${activeSectionSlug}`
    : baseUrl;
  const sectionMix = Array.from(
    allPosts.reduce((acc, post) => {
      const sectionName = post.section;
      acc.set(sectionName, (acc.get(sectionName) ?? 0) + 1);
      return acc;
    }, new Map<string, number>()),
  )
    .map(([sectionName, value]) => {
      const sectionSlug = normalizeSectionSlug(sectionName);
      const label = resolveSectionLabelFor(sectionName, isKo);
      const isActive = sectionSlug === activeSectionSlug;
      return {
        id: sectionSlug,
        label,
        value,
        href: isActive ? `${baseUrl}/` : `${baseUrl}/${sectionSlug}/`,
        active: isActive,
      };
    })
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);
  if (
    activeSectionSlug &&
    !sectionMix.some((item) => item.id === activeSectionSlug)
  ) {
    sectionMix.unshift({
      id: activeSectionSlug,
      label:
        activeSectionLabel ?? resolveSectionLabelFor(activeSectionSlug, isKo),
      value: 0,
      href: `${baseUrl}/`,
      active: true,
    });
  }

  const showTypeMarks = marksDistinguishEntries(
    paged.items.map((post) => post.section),
  );

  const breadcrumbItems = [
    {
      label: taxonomyIndexLabel,
      href: `${pathPrefix}/${taxonomy}/`,
    },
    ...(activeSectionSlug
      ? [
          { label: termLabel, href: baseUrl },
          {
            label: activeSectionLabel ?? activeSectionSlug,
            href: listBaseUrl,
            active: true,
          },
        ]
      : [{ label: termLabel, href: baseUrl, active: true }]),
  ];

  const taxonomyJsonLd = buildCollectionPageJsonLd({
    title: activeSectionSlug
      ? `${termLabel} · ${activeSectionLabel}`
      : termLabel,
    description:
      taxonomy === "categories"
        ? isKo
          ? `${termLabel} 주제로 분류된 글입니다.`
          : `Posts filed under the ${termLabel} category.`
        : isKo
          ? `${termLabel} 용어로 연결된 글입니다.`
          : `Posts tagged with ${termLabel}.`,
    baseUrl: siteConfig.baseURL,
    path: `${listBaseUrl}${paged.page > 1 ? `/page/${paged.page}` : ""}/`,
    language: resolvedLang,
    breadcrumbs: [{ label: isKo ? "홈" : "Home", href: `${pathPrefix}/` }, ...breadcrumbItems],
    entries: paged.items.map((post) => ({ title: post.meta.title, href: post.urlPath })),
  });

  return (
    <section
      aria-labelledby="taxonomy-detail-title"
      className="layout-index-column space-y-10"
      data-layout-family="classification-detail"
      data-surface-register={registerForFamily("classification-detail")}
      data-surface="taxonomy-detail"
      lang={resolvedLang}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(taxonomyJsonLd) }}
      />
      <Breadcrumb items={breadcrumbItems} />

      <header className="max-w-[65ch] border-b border-border/80 pb-8">
        <div className="flex items-center gap-3 text-xs text-foreground/62">
          <SectionEyebrow as="span">{titleLabel}</SectionEyebrow>
          <span aria-hidden="true">·</span>
          <span className="type-folio">{paged.totalItems}</span>
        </div>
        <h1
          className="type-page-title mt-2 min-w-0 text-foreground"
          id="taxonomy-detail-title"
        >
          {activeSectionSlug
            ? `${termLabel} · ${activeSectionLabel}`
            : termLabel}
        </h1>
        {/*
         * The one plate a taxonomy term is allowed. It sits in the detail
         * header only; landings and result rows stay text-only. Guarded so a
         * term with no representative does not serialise this client boundary
         * into its payload.
         */}
        {representative ? (
          <ContentThumbnail
            thumbnail={representative}
            presentation={getThumbnailPresentation("taxonomy-representative")}
            className="mt-5"
            data-taxonomy-representative={slug}
          />
        ) : null}
        <p className="type-page-deck mt-4 text-foreground/72">
          {taxonomy === "categories"
            ? isKo
              ? "이 주제 아래 묶인 기록을 섹션별로 살펴봅니다."
              : "Browse records grouped under this broad subject."
            : isKo
              ? "이 용어로 연결된 기록을 섹션별로 살펴봅니다."
              : "Browse records connected by this term."}
        </p>
        {activeSectionSlug === "posts" ? (
          <SectionEyebrow className="mt-5">
            {isKo ? "기술 분류" : "Technical taxonomy"}
          </SectionEyebrow>
        ) : null}
      </header>

      {sectionMix.length > 1 ? (
        <nav
          aria-label={
            taxonomy === "categories"
              ? isKo
                ? "주제 섹션 범위"
                : "Category section scope"
              : isKo
                ? "용어 섹션 범위"
                : "Tag section scope"
          }
          className="border-y border-border/70 py-3"
        >
          <ul className="flex min-w-0 flex-wrap gap-x-6 gap-y-1">
            {sectionMix.map((item) => (
              <li className="min-w-0 max-w-full" key={item.id}>
                <Link
                  href={item.href}
                  prefetch={false}
                  scroll={false}
                  aria-current={item.active ? "page" : undefined}
                  className="group inline-flex min-h-11 items-center gap-2 border-b border-transparent py-2 text-sm text-foreground/70 underline decoration-border/60 underline-offset-4 transition-colors hover:text-foreground hover:decoration-primary/50 focus-ring"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {item.label}
                  </span>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                    {item.value}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {paged.totalItems === 0 ? (
        <section
          className="border-y border-border/70 py-8"
          data-recovery-state="empty"
        >
          <p className="text-sm leading-6 text-foreground/65">
            {isKo
              ? `이 ${activeSectionLabel ?? "섹션"} 범위에는 아직 연결된 글이 없습니다.`
              : `No entries are linked to this ${activeSectionLabel ?? "section"} scope yet.`}
          </p>
          <Link
            href={`${baseUrl}/`}
            prefetch={false}
            className="mt-4 inline-flex min-h-11 items-center text-sm font-semibold text-foreground underline decoration-border underline-offset-4 hover:decoration-primary focus-ring"
          >
            {taxonomy === "categories"
              ? isKo
                ? "전체 주제로 돌아가기"
                : "Return to the full category"
              : isKo
                ? "전체 용어로 돌아가기"
                : "Return to the full tag"}
          </Link>
        </section>
      ) : (
        <>
          <ol className="divide-y divide-border/70 border-b border-border/70">
            {paged.items.map((post) => (
              <li key={post.urlPath} data-taxonomy-result-row>
                <Link
                  href={post.urlPath}
                  prefetch={false}
                  className={
                    showTypeMarks
                      ? "group grid min-h-11 grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 py-5 focus-ring"
                      : "group block min-h-11 py-5 focus-ring"
                  }
                >
                  {showTypeMarks ? (
                    <ContentTypeMark
                      kind={markKindForSection(post.section)}
                      language={isKo ? "ko" : "en"}
                    />
                  ) : null}
                  <article className="min-w-0 space-y-2">
                    <h2 className="type-entry-title min-w-0 text-foreground group-hover:text-primary">
                      {post.meta.title}
                    </h2>
                    <p className="text-sm leading-6 text-foreground/62 [overflow-wrap:anywhere]">
                      {post.meta.description ||
                        (isKo
                          ? "자세한 내용은 전체 글에 담겨 있습니다."
                          : "Read the full entry for details.")}
                    </p>
                    <div className="type-meta flex flex-wrap items-center gap-3 text-foreground/68">
                      {post.meta.date != null ? (
                        <LocalizedDate
                          value={post.meta.date}
                          language={isKo ? "ko" : "en"}
                        />
                      ) : null}
                      {post.slugSegments?.length > 0 ? (
                        <span className="[overflow-wrap:anywhere]">
                          {post.slugSegments.join(" / ")}
                        </span>
                      ) : null}
                    </div>
                  </article>
                </Link>
              </li>
            ))}
          </ol>

          <PaginationRail
            currentPage={paged.page}
            totalPages={paged.totalPages}
            previousHref={
              paged.page > 1
                ? paged.page - 1 === 1
                  ? listBaseUrl
                  : `${listBaseUrl}/page/${paged.page - 1}`
                : undefined
            }
            nextHref={
              paged.page < paged.totalPages
                ? `${listBaseUrl}/page/${paged.page + 1}`
                : undefined
            }
            language={resolvedLang}
          />
        </>
      )}
    </section>
  );
}
