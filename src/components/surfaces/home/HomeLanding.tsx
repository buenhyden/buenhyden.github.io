import { HomeSurface } from "@/components/surfaces/home/HomeSurface";
import type { LanguageCode, LocalizedString } from "@/lib/config/site-config";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import { resolveThumbnail } from "@/lib/content/resolve-thumbnail";
import { renderCurrentLandingBody } from "@/lib/content/current-link-context";
import {
  buildNowEntries,
  resolveSectionRegistry,
  selectFeaturedPost,
} from "@/lib/content/scoped-taxonomy";
import { buildPostThumbnailCandidates } from "@/lib/content/thumbnail-candidates";
import { buildWebPageJsonLd, schemaUrl, serializeJsonLd } from "@/lib/json-ld";
import { getAllContentPosts, getSectionLanding } from "@/lib/posts";

export async function HomeLanding({ lang }: { lang?: string }) {
  const siteConfig = loadSiteConfig();
  const defaultLang = siteConfig.params.defaultLanguageCode;
  const currentLang = (lang as LanguageCode) || defaultLang;
  const homeConfig = siteConfig.params.home ?? {};

  const getLocalizedValue = (value: LocalizedString | undefined): string => {
    if (!value) return "";
    return value[currentLang] || value.default || "";
  };

  const title = getLocalizedValue(siteConfig.title);
  const description = getLocalizedValue(siteConfig.description);

  const homeUrl =
    currentLang === defaultLang
      ? siteConfig.baseURL
      : schemaUrl(siteConfig.baseURL, `/${currentLang}/`);

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": schemaUrl(siteConfig.baseURL, "/#website"),
    name: siteConfig.title[defaultLang] || siteConfig.title.default || title,
    url: schemaUrl(siteConfig.baseURL, "/"),
  };

  const homeJsonLd = buildWebPageJsonLd({
    title,
    description,
    baseUrl: siteConfig.baseURL,
    path: homeUrl,
    language: currentLang,
  });

  const posts = (
    await getAllContentPosts({
      lang: currentLang,
    })
  ).filter((post) => post.section !== "about");
  const registry = resolveSectionRegistry(siteConfig.params.sections ?? []);
  const featuredPath =
    homeConfig.featuredPost?.[currentLang] ?? homeConfig.featuredPost?.default;
  const featuredPost = selectFeaturedPost(posts, featuredPath);
  const featuredThumbnail = featuredPost
    ? resolveThumbnail(
        await buildPostThumbnailCandidates(featuredPost, { surface: "home" }),
      )
    : null;
  const readingPathOrder = ["posts", "blog", "til"] as const;
  const ledgerPosts = featuredPost
    ? posts.filter((post) => post.urlPath !== featuredPost.urlPath)
    : posts;
  // DESIGN Home: the ledger lists articles; section landings stay reading paths.
  const homeLanding = getSectionLanding("", { lang: currentLang });
  const editorNote = {
    title: String(homeLanding?.meta.title ?? "").trim() || title,
    description:
      homeLanding?.lang === currentLang &&
      typeof homeLanding.meta.description === "string"
        ? homeLanding.meta.description.trim() || undefined
        : homeLanding
          ? undefined
          : description || undefined,
    lang: (homeLanding?.lang as LanguageCode | undefined) ?? currentLang,
  };
  const editorialCandidates = ledgerPosts;
  const editorialEntryCap = Math.max(homeConfig.nowEntryCap ?? 3, 0);
  const nowEntries = buildNowEntries(
    editorialCandidates,
    registry,
    editorialEntryCap,
    readingPathOrder,
  );
  const landingBody = await renderCurrentLandingBody("", currentLang);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(homeJsonLd),
        }}
      />

      <HomeSurface
        siteConfig={siteConfig}
        currentLang={currentLang}
        featuredPost={featuredPost}
        featuredThumbnail={featuredThumbnail}
        nowEntries={nowEntries}
        landingBody={landingBody}
        editorNote={editorNote}
      />
    </>
  );
}
