import { categoryDisplayName } from "@/lib/content/category-label";
import { tagDisplayName } from "@/lib/content/tag-label";
import { loadClassificationDictionary } from "../../../scripts/lib/content/classification-dictionary.mjs";
import { BlogIndexSurface } from "@/components/surfaces/collections/BlogIndexSurface";
import { PostsIndexSurface } from "@/components/surfaces/collections/PostsIndexSurface";
import {
  sortTilEntries,
  TilIndexSurface,
} from "@/components/surfaces/collections/TilIndexSurface";
import type {
  ContentSection,
  CollectionEntry,
  CollectionRepresentative,
  CollectionSurfaceModel,
} from "@/components/surfaces/collections/CollectionSurface.types";
import {
  resolveThumbnail,
  type ResolvedThumbnail,
} from "@/lib/content/resolve-thumbnail";
import { buildSectionNavTree } from "@/lib/content/section-nav";
import { editorialProfile } from "@/lib/content/editorial-selection";
import {
  buildPostsAreaNavigation,
  type PublicAreaDescriptor,
  type PublicAreaEntry,
} from "@/lib/content/posts-area-navigation";
import { buildPublicClassificationCatalogue } from "@/lib/content/classification-catalogue";
import { renderCurrentLandingBody } from "@/lib/content/current-link-context";
import {
  buildPostThumbnailCandidates,
  deriveThumbnailArea,
} from "@/lib/content/thumbnail-candidates";
import { getLayoutFamily, type LanguageCode } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { buildCollectionPageJsonLd, serializeJsonLd } from "@/lib/json-ld";
export { buildCollectionPageJsonLd } from "@/lib/json-ld";
import {
  getAllSectionsTree,
  getBreadcrumbTitle,
  getSectionLanding,
  getSectionPosts,
  getRouteMap,
  getTaxonomyIndex,
  paginatePosts,
  sortPostsForHierarchy,
  type Post,
  type FolderTreeNode,
} from "@/lib/posts";
import { notFound } from "next/navigation";

export function resolveCollectionKind(section: string): ContentSection {
  const normalized = section.trim().toLowerCase();
  if (normalized === "posts" || normalized === "blog" || normalized === "til") {
    return normalized;
  }
  throw new Error(`Unsupported section index: ${section}`);
}

export function toCollectionSurfaceModel(
  model: Omit<CollectionSurfaceModel, "entries"> & {
    entries: Array<CollectionEntry | Post>;
  },
): CollectionSurfaceModel {
  return {
    ...model,
    entries: model.entries.map((entry) =>
      "meta" in entry ? toCollectionEntry(entry) : entry,
    ),
  };
}

export function toCollectionEntry(
  post: Post,
  publicEntry?: PublicAreaEntry,
  catalogue?: ReturnType<typeof buildPublicClassificationCatalogue>,
  labelLanguage?: LanguageCode,
): CollectionEntry {
  const normalizedDate = normalizeCollectionDate(post.meta.date);
  const classification = publicEntry?.classification;
  const area =
    post.section === "posts"
      ? classification?.primaryArea
      : deriveThumbnailArea(post);
  const language = post.lang === "en" ? "en" : "ko";
  const registeredLabel = (
    identities: readonly {
      key?: string;
      slug?: string;
      label: { ko: string; en: string };
    }[],
    value: string,
  ) => {
    const identity = identities.find(
      (item) => (item.key ?? item.slug) === value,
    );
    if (!identity)
      throw new TypeError(`Missing registered classification label: ${value}`);
    return identity.label[labelLanguage ?? language];
  };

  return {
    key: `${post.lang}::${post.urlPath}`,
    title: post.meta.title,
    href: post.urlPath,
    sourceLocale: language,
    description: post.meta.description,
    ...(normalizedDate ? { date: normalizedDate } : {}),
    content: post.content,
    categories: post.meta.categories ?? [],
    tags: post.meta.tags ?? [],
    // Readers see the localized term label, never the stored slug.
    ...(() => {
      const category = post.meta.categories?.[0];
      const tag = post.meta.tags?.[0];
      const subjectLabel = category
        ? categoryDisplayName(category, language)
        : tag
          ? tagDisplayName(tag, language)
          : undefined;
      return subjectLabel ? { subjectLabel } : {};
    })(),
    series:
      typeof post.meta.series === "string" && post.meta.series.trim()
        ? post.meta.series.trim()
        : undefined,
    section: resolveCollectionKind(post.section),
    contentKind: post.meta.content_kind,
    contentSubkind:
      typeof post.meta.content_subkind === "string" &&
      post.meta.content_subkind.trim()
        ? post.meta.content_subkind.trim()
        : undefined,
    ...(area ? { area } : {}),
    ...(classification ? { classification } : {}),
    ...(classification && catalogue
      ? {
          classificationLabels: {
            relatedAreas: classification.relatedAreas.map((value) =>
              registeredLabel(catalogue.areas, value),
            ),
            views: classification.views.map((value) =>
              registeredLabel(catalogue.views, value),
            ),
            form: registeredLabel(catalogue.forms, classification.form),
          },
        }
      : {}),
  };
}

/** One approved representative from this page; absent registrations stay text-only. */
export function selectCollectionRepresentative(
  entries: readonly CollectionEntry[],
  inspected?: ReadonlyMap<string, ResolvedThumbnail | null>,
): CollectionRepresentative | null {
  for (const entry of entries) {
    const thumbnail = inspected?.get(entry.key);
    if (thumbnail) return { entryKey: entry.key, thumbnail };
  }
  return null;
}

function normalizeCollectionDate(value: unknown): string | undefined {
  const raw =
    value instanceof Date
      ? Number.isNaN(value.getTime())
        ? ""
        : value.toISOString()
      : typeof value === "string"
        ? value.trim()
        : "";
  const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return undefined;

  const date = `${match[1]}-${match[2]}-${match[3]}`;
  const timestamp = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(timestamp) ||
    new Date(timestamp).toISOString().slice(0, 10) !== date
    ? undefined
    : date;
}

export function resolveLocalizedIndexDescription({
  description,
  fallback,
  language,
}: {
  description: unknown;
  fallback: string;
  language: LanguageCode;
}): string {
  const candidate = typeof description === "string" ? description.trim() : "";
  const containsHangul = /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7af]/u.test(
    candidate,
  );

  if (!candidate || (language !== "ko" && containsHangul)) {
    return fallback;
  }
  return candidate;
}

export async function getPostsAreaDescriptors(
  lang: LanguageCode,
): Promise<readonly PublicAreaDescriptor[]> {
  const selected = (await getSectionPosts("posts", { lang })).filter(
    (post) => post.slugSegments.length > 0,
  );
  const routeMap = getRouteMap();
  const nodes = selected.map((post) => {
    const node = routeMap[post.urlPath];
    if (!node || node.isAlias)
      throw new TypeError("Selected Posts route is missing");
    return { ...node, meta: post.meta };
  });
  return buildPostsAreaNavigation(
    nodes,
    loadClassificationDictionary(),
    lang,
    editorialProfile(),
  );
}

export function postsAreaTree(
  areas: readonly PublicAreaDescriptor[],
): FolderTreeNode[] {
  return areas.map((area) => ({
    name: area.label,
    title: area.label,
    type: "folder",
    slug: area.slug,
    urlPath: area.href,
    lang: area.locale,
    children: area.primaryEntries.map((entry) => ({
      name: entry.title,
      title: entry.title,
      type: "file",
      slug: entry.href,
      urlPath: entry.href,
      lang: entry.sourceLocale,
    })),
  }));
}

export async function renderSectionIndexPage(
  section: string,
  pageNumber = 1,
  lang?: string,
  areaSlug?: string,
) {
  const siteConfig = loadSiteConfig();
  const defaultLanguageCode = siteConfig.params.defaultLanguageCode;
  const currentLanguage = lang || defaultLanguageCode;
  const kind = resolveCollectionKind(section);
  const pathPrefix =
    currentLanguage === defaultLanguageCode ? "" : `/${currentLanguage}`;
  const landing = getSectionLanding(section, {
    lang: currentLanguage,
  });
  const unsortedPosts = (
    await getSectionPosts(section, {
      lang: currentLanguage,
    })
  ).filter((post) => post.slugSegments.length > 0);

  const areas =
    kind === "posts"
      ? await getPostsAreaDescriptors(currentLanguage as LanguageCode)
      : [];
  const activeArea = areaSlug
    ? areas.find((area) => area.slug === areaSlug)
    : undefined;
  if (areaSlug && !activeArea) notFound();
  const title =
    activeArea?.label ?? getBreadcrumbTitle(section, [], currentLanguage);
  const family = getLayoutFamily(`/${section}/`, siteConfig);

  const familyCopy = {
    blog: {
      description:
        currentLanguage === "ko"
          ? "천천히 읽을 글과 기록을 모았습니다."
          : "Longer posts and notes to read slowly.",
    },
    documentation: {
      description:
        currentLanguage === "ko"
          ? "구조를 따라 읽을 수 있는 기술 노트입니다."
          : "Structured technical notes and references.",
    },
    knowledge: {
      description:
        currentLanguage === "ko"
          ? "검색과 분류로 필요한 글을 찾습니다."
          : "Find posts by search, tags, categories, and series.",
    },
  } as const;

  const surfaceKey =
    family === "blog" || family === "documentation" || family === "knowledge"
      ? family
      : "documentation";
  const catalogue =
    kind === "posts"
      ? buildPublicClassificationCatalogue(loadClassificationDictionary())
      : undefined;
  const areaEntries = new Map(
    areas.flatMap((area) =>
      area.primaryEntries.map((entry) => [entry.href, entry] as const),
    ),
  );
  const allEntries =
    kind === "blog"
      ? unsortedPosts.map((post) => toCollectionEntry(post))
      : kind === "til"
        ? sortTilEntries(unsortedPosts.map((post) => toCollectionEntry(post)))
        : sortPostsForHierarchy(unsortedPosts).map((post) =>
            toCollectionEntry(
              post,
              areaEntries.get(post.urlPath),
              catalogue,
              currentLanguage as LanguageCode,
            ),
          );
  const visibleEntries = activeArea
    ? allEntries.filter((entry) =>
        activeArea.primaryEntries.some((member) => member.href === entry.href),
      )
    : allEntries;
  const paged = activeArea
    ? {
        items: visibleEntries,
        page: 1,
        totalPages: 1,
        totalItems: visibleEntries.length,
      }
    : paginatePosts(visibleEntries, pageNumber, siteConfig.paginate);

  if (paged.totalItems > 0 && pageNumber > paged.totalPages) {
    notFound();
  }
  const surfaceCopy = familyCopy[surfaceKey];
  const description = activeArea
    ? currentLanguage === "ko"
      ? `${activeArea.label}의 글을 살펴보세요.`
      : `Explore entries in ${activeArea.label}.`
    : resolveLocalizedIndexDescription({
        description: landing?.meta.description,
        fallback: surfaceCopy.description,
        language: currentLanguage as LanguageCode,
      });
  const sectionAttribute = section.toLowerCase().replace(/[_ ]+/g, "-");
  const sectionUrl = `${pathPrefix}/${section}/`.replace(/\/+/g, "/");

  const breadcrumbItems = [
    ...(activeArea
      ? [
          {
            label: getBreadcrumbTitle(section, [], currentLanguage),
            href: sectionUrl,
          },
        ]
      : []),
    {
      label:
        activeArea?.label ?? getBreadcrumbTitle(section, [], currentLanguage),
      href: activeArea?.href ?? sectionUrl,
      active: true,
    },
  ];
  const previousHref =
    paged.page > 1
      ? paged.page - 1 === 1
        ? `${pathPrefix}/${section}/`.replace(/\/+/g, "/")
        : `${pathPrefix}/${section}/page/${paged.page - 1}/`.replace(
            /\/+/g,
            "/",
          )
      : undefined;
  const nextHref =
    paged.page < paged.totalPages
      ? `${pathPrefix}/${section}/page/${paged.page + 1}/`.replace(/\/+/g, "/")
      : undefined;
  const indexUrl =
    activeArea?.href ??
    (paged.page === 1
      ? `${pathPrefix}/${section}/`.replace(/\/+/g, "/")
      : `${pathPrefix}/${section}/page/${paged.page}/`.replace(/\/+/g, "/"));
  const collectionJsonLd = buildCollectionPageJsonLd({
    title,
    description,
    baseUrl: siteConfig.baseURL,
    path: indexUrl,
    language: currentLanguage,
    entries: paged.items.map((entry) => ({
      title: entry.title,
      href: entry.href,
    })),
  });

  const taxonomyHubs: Array<{ hub: string; ko: string; en: string }> = [
    { hub: "categories", ko: "카테고리", en: "Categories" },
    { hub: "tags", ko: "태그", en: "Tags" },
    { hub: "series", ko: "시리즈", en: "Series" },
  ];
  const taxonomyIndex =
    kind === "til"
      ? await getTaxonomyIndex({
          lang: currentLanguage,
        })
      : null;
  // Bound to the current page, so the representative is chosen from exactly
  // the entries the surface renders and cannot reach into a later page.
  const pageEntries = paged.items;
  const inspectedThumbnails = new Map(
    await Promise.all(
      pageEntries.map(async (entry) => {
        const post = unsortedPosts.find(
          (candidate) =>
            `${candidate.lang}::${candidate.urlPath}` === entry.key,
        );
        return [
          entry.key,
          post
            ? resolveThumbnail(
                await buildPostThumbnailCandidates(post, { surface: "list" }),
              )
            : null,
        ] as const;
      }),
    ),
  );
  const model = toCollectionSurfaceModel({
    kind,
    language: currentLanguage as LanguageCode,
    title,
    description,
    entries: pageEntries,
    representative: selectCollectionRepresentative(
      pageEntries,
      inspectedThumbnails,
    ),
    areas,
    activeArea,
    taxonomyLinks: taxonomyHubs.map(({ hub, ko, en }) => ({
      label: currentLanguage === "ko" ? ko : en,
      href: `${pathPrefix}/${hub}/?scope=${sectionAttribute}`,
    })),
    taxonomyDestinations: taxonomyIndex
      ? {
          categories: taxonomyIndex.categories.map((item) => item.slug),
          tags: taxonomyIndex.tags.map((item) => item.slug),
        }
      : undefined,
    breadcrumbItems,
    pagination: {
      page: paged.page,
      totalPages: paged.totalPages,
      totalItems: paged.totalItems,
      previousHref,
      nextHref,
    },
  });
  // Same section-shaped nav as the detail pages (year > month > topic for
  // logs, topic groups for blog) so listing and article navigation match.
  const storageTree = getAllSectionsTree({ lang: currentLanguage });
  const tree = {
    ...storageTree,
    [section]:
      kind === "posts"
        ? postsAreaTree(areas)
        : buildSectionNavTree(
            section,
            unsortedPosts.filter((post) => !post.isBranch),
            storageTree[section] ?? [],
            {
              fallbackLabel:
                currentLanguage === "ko" ? "미분류" : "Uncategorized",
              lang: currentLanguage,
            },
          ),
  };

  const landingBody =
    (kind === "posts" || kind === "blog" || kind === "til") &&
    pageNumber === 1 &&
    !areaSlug
      ? await renderCurrentLandingBody(kind, currentLanguage as LanguageCode)
      : null;
  const surface = (() => {
    switch (model.kind) {
      case "posts":
        return (
          <PostsIndexSurface
            model={model}
            tree={tree}
            landingBody={landingBody}
          />
        );
      case "blog":
        return <BlogIndexSurface model={model} landingBody={landingBody} />;
      case "til":
        return <TilIndexSurface model={model} landingBody={landingBody} />;
    }
  })();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionJsonLd) }}
      />
      {surface}
    </>
  );
}
