import {
  getPostsAreaDescriptors,
  renderSectionIndexPage,
} from "@/components/content/SectionIndexPage";
import { renderSectionPostPage } from "@/components/content/SectionPostPage";
import { TaxonomyPage } from "@/components/content/TaxonomyPage";
import type { LanguageCode } from "@/lib/config/site-config";
import { getLocalizedString } from "@/lib/config/localized";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import {
  renderAboutLandingPage,
  renderAboutProjectsIndexPage,
} from "@/lib/content/about-page";
import { getRouteMap, isDateBucketSection } from "@/lib/content/routing";
import { isSelected } from "@/lib/content/editorial-selection";
import { buildLocalizedTaxonomyStaticParams } from "@/lib/content/taxonomy-static-params";
import { tagDisplayName, tagPageRobots } from "@/lib/content/tag-label";
import { buildLocalizedMetadata } from "@/lib/metadata/localized-page-metadata";
import {
  getSeriesAlternates,
  getTaxonomyAlternates,
} from "@/lib/metadata/derived-alternates";
import { resolvePostOgImages } from "@/lib/content/post-og-media";
import {
  buildTaxonomySectionCounts,
  countTagPagePosts,
  getAllContentPosts,
  getAllTaxonomies,
  getAllSeries,
  getSectionPostBySlug,
  getSectionPosts,
  getTaxonomyIndex,
  parseTaxonomyRouteSlug,
} from "@/lib/posts";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface LocalizedSlugPageProps {
  params: Promise<{ lang: string; slug: string[] }>;
}

function toPageNumber(value: string | undefined): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function isSupportedNonDefaultLanguage(
  lang: string,
  siteConfig: ReturnType<typeof loadSiteConfig>,
): lang is LanguageCode {
  return (
    siteConfig.params.supportedLanguages.includes(lang as LanguageCode) &&
    lang !== siteConfig.params.defaultLanguageCode
  );
}

function toTitle(section: string): string {
  if (section === "til") return "TIL";
  if (section === "about") return "About Me";
  return section.charAt(0).toUpperCase() + section.slice(1);
}

export const dynamicParams = false;

export async function generateStaticParams() {
  const siteConfig = loadSiteConfig();
  const routeMap = getRouteMap();
  const tax = await getTaxonomyIndex({});
  const pageSize = siteConfig.paginate || 10;
  const contentSections = ["posts", "til", "blog", "about"];
  const pagedSections = ["posts", "til", "blog"];
  // `archives` and `highlights` are retired: `COMPATIBILITY_ROOT_PATHS` is
  // empty and both answer an ordinary 404, so neither is pre-rendered here.
  const staticSections = [...contentSections, "series", "tags", "categories"];

  const params: { lang: string; slug: string[] }[] = [];
  const dedupe = new Set<string>();

  for (const lang of siteConfig.params.supportedLanguages) {
    if (lang === siteConfig.params.defaultLanguageCode) continue;

    for (const section of staticSections) {
      const key = `${lang}/${section}`;
      if (!dedupe.has(key)) {
        dedupe.add(key);
        params.push({
          lang,
          slug: [section],
          "/[lang]/[...slug]": [section],
        } as unknown as { lang: string; slug: string[] });
      }
    }

    for (const area of await getPostsAreaDescriptors(lang)) {
      const key = `${lang}/posts/areas/${area.slug}`;
      if (!dedupe.has(key)) {
        dedupe.add(key);
        params.push({
          lang,
          slug: ["posts", "areas", area.slug],
          "/[lang]/[...slug]": ["posts", "areas", area.slug],
        } as unknown as { lang: string; slug: string[] });
      }
    }

    for (const node of Object.values(routeMap)) {
      if (node.lang !== lang || node.isAlias || !isSelected(node)) continue;
      if (isDateBucketSection(node)) continue;
      const key = `${lang}/${node.segments.join("/")}`;
      if (!dedupe.has(key)) {
        dedupe.add(key);
        params.push({
          lang,
          slug: [...node.segments],
          "/[lang]/[...slug]": [...node.segments],
        } as unknown as { lang: string; slug: string[] });
      }
    }

    for (const section of pagedSections) {
      const allPosts = (
        await getSectionPosts(section, {
          lang,
        })
      ).filter((post) =>
        section === "posts" ? post.slugSegments.length > 0 : true,
      );
      const totalPages = Math.ceil(allPosts.length / pageSize);
      for (let page = 2; page <= totalPages; page++) {
        const key = `${lang}/${section}/page/${page}`;
        if (!dedupe.has(key)) {
          dedupe.add(key);
          params.push({
            lang,
            slug: [section, "page", String(page)],
            "/[lang]/[...slug]": [section, "page", String(page)],
          } as unknown as { lang: string; slug: string[] });
        }
      }
    }

    const localizedTaxonomy = tax.localized[lang];
    if (localizedTaxonomy) {
      for (const series of localizedTaxonomy.series) {
        const key = `${lang}/series/${series.slug}`;
        if (!dedupe.has(key)) {
          dedupe.add(key);
          params.push({
            lang,
            slug: ["series", series.slug],
            "/[lang]/[...slug]": ["series", series.slug],
          } as unknown as { lang: string; slug: string[] });
        }
      }

      const localizedPosts = await getAllContentPosts({
        lang,
      });
      const localizedTaxonomyParams = [
        ...buildLocalizedTaxonomyStaticParams({
          language: lang,
          taxonomy: "tags",
          items: localizedTaxonomy.tags,
          sectionCounts: buildTaxonomySectionCounts(localizedPosts, "tags"),
          pageSize,
        }),
        ...buildLocalizedTaxonomyStaticParams({
          language: lang,
          taxonomy: "categories",
          items: localizedTaxonomy.categories,
          sectionCounts: buildTaxonomySectionCounts(
            localizedPosts,
            "categories",
          ),
          pageSize,
        }),
      ];

      for (const localizedParam of localizedTaxonomyParams) {
        const key = `${lang}/${localizedParam.slug.join("/")}`;
        if (!dedupe.has(key)) {
          dedupe.add(key);
          params.push({
            ...localizedParam,
            "/[lang]/[...slug]": localizedParam.slug,
          } as unknown as { lang: string; slug: string[] });
        }
      }
    }
  }

  return params;
}

export async function generateMetadata({
  params,
}: LocalizedSlugPageProps): Promise<Metadata> {
  const { lang, slug } = await params;
  const siteConfig = loadSiteConfig();

  if (!isSupportedNonDefaultLanguage(lang, siteConfig)) {
    return { title: "Page Not Found" };
  }

  const section = slug[0];
  const rest = slug.slice(1);
  const localizedSiteDescription = siteConfig.description
    ? getLocalizedString(siteConfig.description, lang)
    : "";
  if (!section) {
    const title = getLocalizedString(siteConfig.title, lang);
    return buildLocalizedMetadata({
      language: lang,
      title,
      description: localizedSiteDescription || title,
      canonicalPath: `/${lang}/`,
      baseUrl: siteConfig.baseURL,
      type: "website",
    });
  }

  if (["posts", "til", "blog", "about"].includes(section)) {
    const attribute = siteConfig.attributes[section];
    const sectionTitle = attribute
      ? getLocalizedString(attribute.label, lang)
      : toTitle(section);
    const sectionDescription = attribute?.description
      ? getLocalizedString(attribute.description, lang)
      : localizedSiteDescription || sectionTitle;
    if (section === "posts" && rest[0] === "areas") {
      if (rest.length !== 2) return { title: "Page Not Found" };
      const area = (await getPostsAreaDescriptors(lang)).find(
        (candidate) => candidate.slug === rest[1],
      );
      if (!area) return { title: "Page Not Found" };
      return buildLocalizedMetadata({
        language: lang,
        title: area.label,
        description: `Explore entries in ${area.label}.`,
        canonicalPath: area.href,
        baseUrl: siteConfig.baseURL,
        type: "website",
      });
    }
    const pageNumber = rest[0] === "page" ? toPageNumber(rest[1]) : null;
    if (pageNumber !== null) {
      return buildLocalizedMetadata({
        language: lang,
        title: `${sectionTitle} - Page ${pageNumber}`,
        description: sectionDescription,
        canonicalPath: `/${lang}/${section}/page/${pageNumber}/`,
        baseUrl: siteConfig.baseURL,
        type: "website",
      });
    }

    if (rest.length === 0) {
      return buildLocalizedMetadata({
        language: lang,
        title: sectionTitle,
        description: sectionDescription,
        canonicalPath: `/${lang}/${section}/`,
        baseUrl: siteConfig.baseURL,
        type: "website",
      });
    }

    const post = await getSectionPostBySlug(section, rest, lang);
    if (!post) {
      return { title: "Page Not Found" };
    }
    if (!isSelected(post)) {
      return { title: "Page Not Found" };
    }

    const title = String(post.meta.title || toTitle(section));
    const description = String(
      post.meta.description || localizedSiteDescription || sectionDescription,
    );
    const images = await resolvePostOgImages(post, siteConfig.baseURL);

    return buildLocalizedMetadata({
      language: lang,
      title,
      description,
      canonicalPath: post.urlPath,
      baseUrl: siteConfig.baseURL,
      type: section === "about" ? "website" : "article",
      images,
    });
  }

  if (section === "series") {
    const seriesText = siteConfig.params.uiText.seriesPage;
    const seriesTitle = getLocalizedString(seriesText.title, lang);
    const seriesDescription = getLocalizedString(seriesText.intro, lang);
    if (rest.length === 0) {
      return buildLocalizedMetadata({
        language: lang,
        title: seriesTitle,
        description: seriesDescription,
        canonicalPath: `/${lang}/series/`,
        baseUrl: siteConfig.baseURL,
        type: "website",
      });
    }
    if (rest.length !== 1) return { title: "Page Not Found" };

    const seriesEntries = await getAllSeries({
      lang,
    });
    const entry = seriesEntries.find((item) => item.slug === rest[0]);
    if (!entry) return { title: "Page Not Found" };
    const description =
      (typeof entry.posts[0]?.meta.description === "string"
        ? entry.posts[0].meta.description
        : undefined) || getLocalizedString(seriesText.defaultDescription, lang);
    return buildLocalizedMetadata({
      language: lang,
      title: entry.title,
      description,
      canonicalPath: `/${lang}/series/${entry.slug}/`,
      baseUrl: siteConfig.baseURL,
      type: "website",
      alternates: await getSeriesAlternates(
        `/${lang}/series/${entry.slug}/`,
        lang,
        entry.slug,
      ),
      images: entry.coverImagePath ? [entry.coverImagePath] : undefined,
    });
  }

  if (section === "tags" || section === "categories") {
    const label = section === "tags" ? "Tag" : "Category";
    const attribute = siteConfig.attributes[section];
    const listLabel = attribute
      ? getLocalizedString(attribute.label, lang)
      : section === "tags"
        ? "Tags"
        : "Categories";
    const listDescription = attribute?.description
      ? getLocalizedString(attribute.description, lang)
      : localizedSiteDescription || listLabel;
    if (rest.length === 0) {
      return buildLocalizedMetadata({
        language: lang,
        title: listLabel,
        description: listDescription,
        canonicalPath: `/${lang}/${section}/`,
        baseUrl: siteConfig.baseURL,
        type: "website",
      });
    }

    const selection = parseTaxonomyRouteSlug(rest);
    if (!selection) return { title: "Page Not Found" };
    if (section === "categories") {
      const current = await getAllTaxonomies("categories", { lang });
      if (!current.some((item) => item.slug === selection.term))
        return { title: "Page Not Found" };
    }
    const rawTerm = decodeURIComponent(selection.term);
    const term = section === "tags" ? tagDisplayName(rawTerm, lang) : rawTerm;
    const robots =
      section === "tags"
        ? tagPageRobots(
            await countTagPagePosts(rawTerm, selection.section, lang),
          )
        : undefined;
    const title = selection.section
      ? `${label}: ${term} · ${selection.section}`
      : `${label}: ${term}`;
    const description =
      section === "tags"
        ? selection.section
          ? `Posts tagged with ${term} in the ${selection.section} section`
          : `Posts tagged with ${term}`
        : selection.section
          ? `Posts in ${term} from the ${selection.section} section`
          : `Posts in ${term}`;
    const metadata = buildLocalizedMetadata({
      language: lang,
      title,
      description,
      canonicalPath: `/${lang}/${section}/${rest.join("/")}/`,
      baseUrl: siteConfig.baseURL,
      type: "website",
      alternates: await getTaxonomyAlternates(
        `/${lang}/${section}/${rest.join("/")}/`,
        lang,
        section,
        selection,
      ),
    });
    return robots ? { ...metadata, robots } : metadata;
  }

  return { title: "Page Not Found" };
}

export default async function LocalizedSlugPage({
  params,
}: LocalizedSlugPageProps) {
  const { lang, slug } = await params;
  const siteConfig = loadSiteConfig();

  if (!isSupportedNonDefaultLanguage(lang, siteConfig)) {
    notFound();
  }

  const section = slug[0];
  const rest = slug.slice(1);
  if (!section) notFound();
  if (["posts", "til", "blog"].includes(section)) {
    if (section === "posts" && rest[0] === "areas") {
      if (rest.length !== 2) notFound();
      return await renderSectionIndexPage("posts", 1, lang, rest[1]);
    }
    const pageNumber = rest[0] === "page" ? toPageNumber(rest[1]) : null;
    if (pageNumber !== null) {
      return await renderSectionIndexPage(section, pageNumber, lang);
    }
    if (rest.length === 0) {
      return await renderSectionIndexPage(section, 1, lang);
    }
    return await renderSectionPostPage(section, rest, lang);
  }

  if (section === "about") {
    if (rest.length === 0) {
      return await renderAboutLandingPage(lang);
    }
    if (rest.length === 1 && rest[0] === "projects") {
      return await renderAboutProjectsIndexPage(lang as LanguageCode);
    }
    return await renderSectionPostPage("about", rest, lang);
  }

  if (section === "series") {
    if (rest.length === 0) {
      const { SeriesLanding } =
        await import("@/components/surfaces/taxonomy/SeriesLanding");
      return <SeriesLanding lang={lang} />;
    }
    if (rest.length === 1) {
      const { SeriesDetailSurface } =
        await import("@/components/surfaces/taxonomy/SeriesDetailSurface");
      return <SeriesDetailSurface lang={lang} slug={rest[0]} />;
    }
    notFound();
  }

  if (section === "tags") {
    if (rest.length === 0) {
      const { TagsLanding } =
        await import("@/components/surfaces/taxonomy/TagsLanding");
      return <TagsLanding lang={lang} />;
    }
    const selection = parseTaxonomyRouteSlug(rest);
    if (!selection) notFound();
    return (
      <TaxonomyPage
        taxonomy="tags"
        slug={decodeURIComponent(selection.term)}
        lang={lang}
        pageNumber={selection.page}
        section={selection.section}
      />
    );
  }

  if (section === "categories") {
    if (rest.length === 0) {
      const { CategoriesLanding } =
        await import("@/components/surfaces/taxonomy/CategoriesLanding");
      return <CategoriesLanding lang={lang} />;
    }
    const selection = parseTaxonomyRouteSlug(rest);
    if (!selection) notFound();
    return (
      <TaxonomyPage
        taxonomy="categories"
        slug={decodeURIComponent(selection.term)}
        lang={lang}
        pageNumber={selection.page}
        section={selection.section}
      />
    );
  }

  notFound();
}
