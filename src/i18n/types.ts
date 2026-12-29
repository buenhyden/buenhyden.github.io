import type { ReaderSize } from "@buenhyden/design-system";
import type { TopicId } from "@/lib/content-loader";

export interface BlogDictionary {
  locale: "ko" | "en";
  siteTitle: string;
  siteDescription: string;
  skipToContent: string;
  nav: {
    archiveGroup: string;
    archiveAllLabel: string;
    archiveAllSubtitle: string;
    archiveSectionHeading: string;
    aboutGroup: string;
    aboutHomeLabel: string;
    aboutHomeSubtitle: string;
    aboutExperiencesLabel: string;
    aboutExperiencesSubtitle: string;
    aboutProjectsLabel: string;
    aboutProjectsSubtitle: string;
    aboutSkillsLabel: string;
    aboutSkillsSubtitle: string;
    aboutSectionHeading: string;
    searchLabel: string;
    searchPlaceholder: string;
    themeToggleLabel: string;
    primaryLabel: string;
    localeSectionLabel: string;
    localeSelectLabel: string;
    openMenuLabel: string;
    closeMenuLabel: string;
  };
  topics: Record<
    "daily" | "travel" | "learning" | "tech" | "making" | "culture",
    { label: string; subtitle: string }
  >;
  home: {
    storyLink: string;
    heroKicker: string;
    heroTitle: string;
    heroDescription: string;
    heroPrimaryCta: string;
    heroSecondaryCta: string;
    heroDayAlt: string;
    scrollCue: string;
    heroNightAlt: string;
    scrollCueSub: string;
    featuredHeading: string;
    pickedHeading: string;
    profileGuide: string;
    viewAllArchive: string;
    seriesKicker: string;
    seriesHeading: string;
    /** Follows the number directly, so it carries its own space. */
    seriesPartsSuffix: string;
    seriesStart: string;
    seriesContents: string;
    seriesRoute: string;
    featuredProjectsKicker: string;
    featuredProjectsHeading: string;
    viewAllProjects: string;
    portalsKicker: string;
    portalsHeading: string;
    /** What a screen reader calls this kind of region. */
    carouselLabel: string;
    readArticle: string;
  };
  story: {
    title: string;
    description: string;
    label: string;
    scenes: Record<
      "house" | "desk" | "workshop" | "sea" | "room" | "terrace",
      { title: string; body?: string; action: string }
    >;
  };
  archive: {
    kicker: string;
    title: string;
    description: string;
    allTopics: string;
    tagsLabel: string;
    tabsLabel: string;
    entriesTab: string;
    seriesTab: string;
    seriesCountLabel: string;
    tagsCountLabel: string;
    popularTags: string;
    otherTags: string;
    facetLabels: Record<TopicId, string>;
    searchPlaceholder: string;
    clearSearchLabel: string;
    sortLatest: string;
    sortLabel: string;
    sortOldest: string;
    gridView: string;
    viewLabel: string;
    listView: string;
    resetFilters: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyTopicTitle: string;
    emptyTopicDesc: string;
    countLabel: string;
    prevPage: string;
    nextPage: string;
    pagesLabel: string;
  };
  reader: {
    backToAll: string;
    backToTopicPrefix: string;
    tocTitle: string;
    expandTocPrefix: string;
    collapseToc: string;
    fontSizeLabel: string;
    fontSizes: Record<ReaderSize, string>;
    /** Follows the number directly, so it carries its own space. */
    readingTimeSuffix: string;
    prevLabel: string;
    prevNextLabel: string;
    nextLabel: string;
    seriesHeading: string;
    seriesCurrent: string;
    keyPointsLabel: string;
    sameTopicHeading: string;
    backlinksHeading: string;
    relatedProjects: string;
    relatedSkills: string;
    relatedExperiences: string;
    copyLink: string;
    copiedLink: string;
    copyFailed: string;
    adReservedLabel: string;
    adFallbackKicker: string;
    adFallbackTitle: string;
    adFallbackDesc: string;
    adFallbackCta: string;
    adLabel: string;
  };
  /** Spread into `ArticleProse`, so the keys are its prop names. */
  prose: {
    copyLabel: string;
    copiedLabel: string;
    copyFailedLabel: string;
    zoomLabel: string;
    closeLabel: string;
    codeLabels: {
      sourceLabel: string;
      wrapLabel: string;
      /** The package replaces `{count}` with the number of lines. */
      showAllLabel: string;
      showLessLabel: string;
    };
  };
  about: {
    kicker: string;
    title: string;
    description: string;
    contactKicker: string;
    contactHeading: string;
    contactDesc: string;
    revealEmailLabel: string;
    emailLabel: string;
    copyLabel: string;
    copiedLabel: string;
    experiencesTitle: string;
    experiencesDesc: string;
    trackAll: string;
    trackCareer: string;
    trackPersonal: string;
    trackStudy: string;
    careerYears: string;
    careerCounts: string;
    careerProjects: string;
    careerSkills: string;
    careerCountSuffix: string;
    projectsKicker: string;
    projectsTitle: string;
    projectsDesc: string;
    turningPointsHeading: string;
    careerLink: string;
    projectsCountLabel: string;
    projectsPagesLabel: string;
    projectsEmptyTitle: string;
    projectsEmptyDesc: string;
    yearLabel: string;
    present: string;
    featuredBadge: string;
    stackLabel: string;
    allDomains: string;
    allVisibility: string;
    visibilityLabel: string;
    publicOnly: string;
    enterpriseOnly: string;
    privateNotice: string;
    externalResources: string;
    skillsKicker: string;
    skillsTitle: string;
    skillsDesc: string;
    tierProduction: string;
    tierPersonal: string;
    tierLearning: string;
    evidenceProjects: string;
    evidenceEntries: string;
    privacyKicker: string;
    privacyTitle: string;
    privacyDesc: string;
  };
  search: {
    allScope: string;
    groupEntries: string;
    groupProjects: string;
    groupSkills: string;
    groupExperiences: string;
    groupPages: string;
    recentLabel: string;
    clearRecent: string;
    removeRecentSuffix: string;
    closeLabel: string;
    resetLabel: string;
    noResultsPrefix: string;
    noResultsHint: string;
    loadingLabel: string;
    errorTitle: string;
    retryLabel: string;
    resultsPrefix: string;
    similarPrefix: string;
    footerHint: string;
  };
  footer: {
    ethosLines: readonly string[];
    sitemapArchiveHeading: string;
    sitemapAboutHeading: string;
    privacyTrigger: string;
    privacyModalKicker: string;
    privacyModalTitle: string;
    privacyModalIntro: string;
    privacyClose: string;
    privacyFullPage: string;
    privacySections: readonly { title: string; body: string }[];
    adConsentTitle: string;
    adConsentLabel: string;
    adConsentHint: string;
    copyrightText: string;
    topLabel: string;
  };
  notFound: {
    kicker: string;
    title: string;
    description: string;
    backHome: string;
    browseArchive: string;
  };
}
