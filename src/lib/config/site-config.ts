export type SiteEnv = "development" | "production" | "test";
/**
 * Which public site one build produces. `blog` is the personal blog at the
 * default origin; `business` is the separate business site on Cloudflare Pages,
 * built from the same app with the `config/business/` layer on top.
 */
export type SiteProfile = "blog" | "business";
export type LanguageCode = "ko" | "en";
export type AvailabilityStatus = "available" | "not-available" | "waitlist";

export type MenuItem = {
  identifier?: string;
  name: string;
  localizedName?: LocalizedString;
  title?: string;
  url: string;
  weight?: number;
  family?: string;
};

export type TaxonomyRailMode = "sticky" | "inline";
export type SurfacePresentationFamily = "blog" | "documentation" | "knowledge";
export type AboutModule =
  "profile" | "projects" | "experiences" | "skills" | "body";

export type ImageOptimizationConfig = {
  enabled?: boolean;
  sourceExtensions?: string[];
  preferredFormats?: string[];
  webpQuality?: number;
  webpEffort?: number;
  avifQuality?: number;
  avifEffort?: number;
};

export type AssetResolutionConfig = {
  mode?: "local-first" | "global-first";
  globalRoots?: string[];
  allowSiblingAssets?: boolean;
};

export type GiscusConfig = {
  repo: string;
  repoID: string;
  category: string;
  categoryID: string;
  mapping: string;
  inputPosition?: "top" | "bottom";
};

/**
 * Optional backend for page views, likes and the contact form (api).
 * Absent unless `apiBase` is an https URL, so a build without it ships none of
 * these features and the site keeps working without a runtime server.
 */
export type EngagementConfig = {
  apiBase: string;
  turnstileSiteKey?: string;
};

export type LocalizedString = {
  default: string;
} & Record<LanguageCode, string>;

export type AttributeConfig = {
  label: LocalizedString;
  description?: LocalizedString;
};

export type UITextConfig = {
  searchPage: {
    title: LocalizedString;
    description: LocalizedString;
    kicker: LocalizedString;
    heading: LocalizedString;
    intro: LocalizedString;
    loading: LocalizedString;
    retryLoad: LocalizedString;
    resultCountOne: LocalizedString;
    resultCount: LocalizedString;
    recoveryLabel: LocalizedString;
    recoveryCategories: LocalizedString;
    recoveryTags: LocalizedString;
    recoverySeries: LocalizedString;
    inputLabel: LocalizedString;
    placeholder: LocalizedString;
    noResults: LocalizedString;
    error: LocalizedString;
    empty: LocalizedString;
  };
  mobileMenu: {
    openGlobalMenu: LocalizedString;
    closeGlobalMenu: LocalizedString;
    navigationLabel: LocalizedString;
    menuLabel: LocalizedString;
    sectionsAndTools: LocalizedString;
    search: LocalizedString;
    language: LocalizedString;
    languageHelp: LocalizedString;
    theme: LocalizedString;
    lightTheme: LocalizedString;
    systemTheme: LocalizedString;
    darkTheme: LocalizedString;
  };
  searchSections: Record<string, LocalizedString>;
  taxonomySort: {
    label: LocalizedString;
    updatedDesc: LocalizedString;
    countDesc: LocalizedString;
    nameAsc: LocalizedString;
  };
  seriesPage: {
    title: LocalizedString;
    intro: LocalizedString;
    seriesCount: LocalizedString;
    emptyTitle: LocalizedString;
    emptyDescription: LocalizedString;
    defaultDescription: LocalizedString;
    posts: LocalizedString;
    sortLabel: LocalizedString;
    sortTitle: LocalizedString;
    sortPosts: LocalizedString;
  };
};

export type SiteConfig = {
  env: SiteEnv;
  site: SiteProfile;
  title: LocalizedString;
  description?: LocalizedString;
  baseURL: string;
  paginate: number;
  buildDrafts: boolean;
  attributes: Record<string, AttributeConfig>;
  params: {
    charset?: string;
    DateFormat?: string;
    defaultLanguage?: string;
    defaultLanguageCode: LanguageCode;
    supportedLanguages: LanguageCode[];
    languageAltTitle?: string;
    author?: string;
    defaultTheme?: "light" | "dark" | "auto";
    recentPostsCount?: number;
    uiText: UITextConfig;
    /** Section registry driving scope tabs, reading paths, and the now feed. */
    sections?: string[];
    home?: {
      /** Locale-specific, build-validated featured entry path. */
      featuredPost?: LocalizedString;
      /** Number of entries in the home now stream (default 6). */
      nowEntryCap?: number;
    };
    taxonomy?: {
      sampleSize?: number;
      showCounts?: boolean;
      railMode?: TaxonomyRailMode;
    };
    article?: {
      relatedPostsCount?: number;
      /** Relevance scoring for the related-posts rail (config/_default/params.toml [article.related]). */
      related?: {
        seriesWeight: number;
        categoryWeight: number;
        tagWeight: number;
        titleWeight: number;
        minScore: number;
      };
    };
    about?: {
      moduleOrder?: AboutModule[];
      showLandingBody?: boolean;
      featuredLinks?: string[];
    };
    assetResolution?: AssetResolutionConfig;

    showDefault: {
      comments?: boolean;
      wordCount?: boolean;
      readingTime?: boolean;
      toc?: {
        enabled?: boolean;
        tocOpen?: boolean;
      };
    };

    availability?: AvailabilityStatus;

    assets?: {
      favicon?: string;
      favicon16x16?: string;
      favicon32x32?: string;
      apple_touch_icon?: string;
    };

    profile?: {
      enabled?: boolean;
      title?: string | LocalizedString;
      subtitle?: string | LocalizedString;
      imageUrl?: string;
      imageWidth?: number;
      imageHeight?: number;
      imageTitle?: string | LocalizedString;
    };

    label?: {
      text?: string;
      icon?: string;
      iconHeight?: number;
    };

    socialIcons?: {
      name: string;
      url: string;
    }[];

    fuseOpts?: Record<string, unknown>;

    imageOptimization?: ImageOptimizationConfig;
  };
  menus?: {
    main?: MenuItem[];
    /**
     * The one plain link to the other site (blog or business) that ends the
     * header after a hairline. Always an absolute https URL.
     */
    cross?: MenuItem;
  };
  layout: {
    maxWidth: string;
    gutterX?: string;
    sidebarWidth?: string;
    tocWidth?: string;
    contentMaxWidth?: string;
  };
  analytics: {
    googleAnalyticsId: string;
    siteVerificationTag: string;
  };
  ads: {
    googleAdsenseId: string;
    enabled: boolean;
  };
  giscus?: GiscusConfig;
  engagement?: EngagementConfig;
};

function normalizeSitePath(value: string): string {
  if (!value) return "/";
  const withLeading = value.startsWith("/") ? value : `/${value}`;
  const trimmed =
    withLeading.length > 1 ? withLeading.replace(/\/+$/, "") : withLeading;
  return trimmed || "/";
}

function stripLanguagePrefixFromPath(value: string, site: SiteConfig): string {
  const normalized = normalizeSitePath(value);
  const segments = normalized.split("/").filter(Boolean);
  if (segments.length === 0) return "/";

  const first = segments[0];
  if (first && site.params.supportedLanguages.includes(first as LanguageCode)) {
    const withoutLang = `/${segments.slice(1).join("/")}`;
    return normalizeSitePath(withoutLang);
  }

  return normalized;
}

export function getMenuItemForPath(
  urlPath: string,
  site: SiteConfig,
): MenuItem | undefined {
  const normalizedPath = stripLanguagePrefixFromPath(urlPath, site);
  const menus = site.menus?.main || [];

  return [...menus]
    .sort((a, b) => b.url.length - a.url.length)
    .find((menu) => {
      const menuPath = normalizeSitePath(menu.url);
      return (
        normalizedPath === menuPath || normalizedPath.startsWith(`${menuPath}/`)
      );
    });
}

export function getLayoutFamily(
  urlPath: string,
  site: SiteConfig,
): string | undefined {
  const matchingMenu = getMenuItemForPath(urlPath, site);
  return matchingMenu?.family;
}
