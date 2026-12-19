"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  CanonicalShell,
  CommandPaletteModal,
  DesignSystemThemeProvider,
  DualModeFilmFilterDefs,
  SiteFooter,
  UmbrellaFloatingNav,
  useDesignSystemTheme,
  type CommandPaletteGroup,
  type CommandPaletteItem,
  type ThemeMode,
  type UmbrellaNavGroup,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type { LocaleCode, TopicId } from "@/lib/content-loader";
import {
  queryClientStaticIndex,
  type ClientStaticSearchIndex,
} from "@/lib/client-search";

const THEME_STORAGE_KEY = "buenhyden-spatial-theme";
const LOCALE_STORAGE_KEY = "buenhyden-locale";
const RECENT_SEARCHES_KEY = "buenhyden-recent-searches";

export interface BlogShellProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  topicCounts: Record<TopicId, number>;
  children: React.ReactNode;
}

function readSystemTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readStoredThemeOverride(): ThemeMode | null {
  if (typeof window === "undefined") return null;
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // ignore storage errors
  }
  return null;
}

function readInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  const saved = readStoredThemeOverride();
  if (saved) return saved;
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "dark" || attr === "light") return attr;
  return readSystemTheme();
}

function syncColorSchemeMeta(override: ThemeMode | null) {
  const value = override ?? "light dark";
  const metas = Array.from(
    document.querySelectorAll<HTMLMetaElement>('meta[name="color-scheme"]'),
  );
  if (metas.length === 0) return;
  metas[0].setAttribute("content", value);
  for (let i = 1; i < metas.length; i += 1) {
    metas[i].remove();
  }
}

function swapLocaleInPathname(
  pathname: string,
  targetLocale: LocaleCode,
): string {
  if (!pathname || pathname === "/") return `/${targetLocale}/`;
  if (/^\/(?:ko|en)(?:\/|$)/.test(pathname)) {
    return pathname.replace(/^\/(?:ko|en)(?=\/|$)/, `/${targetLocale}`);
  }
  return `/${targetLocale}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

function BlogShellInner({
  locale,
  dict,
  topicCounts,
  children,
}: BlogShellProps) {
  const router = useRouter();
  const pathname = usePathname() || `/${locale}/`;
  const { theme, setTheme } = useDesignSystemTheme();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIndex, setSearchIndex] =
    useState<ClientStaticSearchIndex | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [readingProgress, setReadingProgress] = useState<number | null>(null);

  // Sync document language + theme on mount & change
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.setAttribute("data-skin", "blog");
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale]);

  useEffect(() => {
    const initial = readInitialTheme();
    if (initial !== theme) {
      setTheme(initial);
    }
    // Load recent searches once on client
    try {
      const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentSearches(
            parsed
              .filter((x): x is string => typeof x === "string")
              .slice(0, 5),
          );
        }
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    syncColorSchemeMeta(readStoredThemeOverride());
  }, [theme]);

  // Cross-tab storage sync & OS preference listener (when no explicit override is pinned)
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return;
      const override = readStoredThemeOverride();
      syncColorSchemeMeta(override);
      setTheme(override ?? readSystemTheme());
    };
    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onMediaChange = (event: MediaQueryListEvent) => {
      if (readStoredThemeOverride() === null) {
        syncColorSchemeMeta(null);
        setTheme(event.matches ? "dark" : "light");
      }
    };
    window.addEventListener("storage", onStorage);
    mql?.addEventListener?.("change", onMediaChange);
    return () => {
      window.removeEventListener("storage", onStorage);
      mql?.removeEventListener?.("change", onMediaChange);
    };
  }, [setTheme]);

  // Ensure CommandPaletteModal search input has an explicit accessible name (WCAG 3.3.2)
  useEffect(() => {
    if (!paletteOpen) return;
    const rafId = window.requestAnimationFrame(() => {
      const input = document.querySelector<HTMLInputElement>(
        '[role="dialog"] input[type="text"]',
      );
      if (input && !input.getAttribute("aria-label")) {
        input.setAttribute("aria-label", dict.nav.searchPlaceholder);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [paletteOpen, dict.nav.searchPlaceholder]);

  // Reading progress hairline on article reader routes
  useEffect(() => {
    const isEntryRoute = /\/entries\/[^/]+/.test(pathname);
    if (!isEntryRoute) {
      setReadingProgress(null);
      return;
    }
    const updateProgress = () => {
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadingProgress(0);
        return;
      }
      const ratio = Math.min(1, Math.max(0, window.scrollY / docHeight));
      setReadingProgress(ratio);
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [pathname]);

  // Cmd+K / Ctrl+K shortcut to open CommandPaletteModal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Lazy-load ONLY the active locale static search index when CommandPaletteModal opens
  useEffect(() => {
    if (!paletteOpen) return;
    if (searchIndex && searchIndex.locale === locale) return;
    let cancelled = false;
    fetch(`/search-index.${locale}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ClientStaticSearchIndex | null) => {
        if (!cancelled && data && data.locale === locale) {
          setSearchIndex(data);
        }
      })
      .catch(() => {
        // fail quietly
      });
    return () => {
      cancelled = true;
    };
  }, [paletteOpen, locale, searchIndex]);

  const handleToggleTheme = useCallback(() => {
    const nextTheme: ThemeMode = theme === "dark" ? "light" : "dark";
    const systemTheme = readSystemTheme();
    try {
      if (nextTheme === systemTheme) {
        window.localStorage.removeItem(THEME_STORAGE_KEY);
        syncColorSchemeMeta(null);
      } else {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
        syncColorSchemeMeta(nextTheme);
      }
    } catch {
      syncColorSchemeMeta(nextTheme);
    }
    setTheme(nextTheme);
    window.dispatchEvent(new Event("nb-warm-opposite-theme"));
  }, [theme, setTheme]);

  const handleSelectLocale = useCallback(
    (code: string) => {
      const nextLocale: LocaleCode = code === "en" ? "en" : "ko";
      if (nextLocale === locale) return;
      router.push(swapLocaleInPathname(pathname, nextLocale));
    },
    [locale, pathname, router],
  );

  const persistRecentSearch = useCallback((term: string) => {
    const trimmed = term.trim();
    if (!trimmed) return;
    setRecentSearches((prev) => {
      const next = [trimmed, ...prev.filter((t) => t !== trimmed)].slice(0, 5);
      try {
        window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const umbrellaGroups = useMemo<UmbrellaNavGroup[]>(() => {
    const topicIds: TopicId[] = [
      "daily",
      "travel",
      "learning",
      "tech",
      "making",
      "culture",
    ];
    return [
      {
        id: "archive",
        label: dict.nav.archiveGroup,
        active: pathname.includes("/archive") || pathname.includes("/entries/"),
        featuredItem: {
          id: "archive-all",
          label: dict.nav.archiveAllLabel,
          subtitle: dict.nav.archiveAllSubtitle,
          href: `/${locale}/archive/`,
          active: pathname === `/${locale}/archive/`,
        },
        sectionHeading: dict.nav.archiveSectionHeading,
        items: topicIds.map((topicId) => ({
          id: `topic-${topicId}`,
          label: dict.topics[topicId].label,
          subtitle: dict.topics[topicId].subtitle,
          href: `/${locale}/archive/?topic=${topicId}`,
          count: topicCounts[topicId] ?? 0,
          categoryTone: topicId,
        })),
      },
      {
        id: "about",
        label: dict.nav.aboutGroup,
        active: pathname.includes("/pages/"),
        sectionHeading: dict.nav.aboutSectionHeading,
        items: [
          {
            id: "about-home",
            label: dict.nav.aboutHomeLabel,
            subtitle: dict.nav.aboutHomeSubtitle,
            href: `/${locale}/pages/about/`,
            active: pathname === `/${locale}/pages/about/`,
          },
          {
            id: "about-experiences",
            label: dict.nav.aboutExperiencesLabel,
            subtitle: dict.nav.aboutExperiencesSubtitle,
            href: `/${locale}/pages/about/experiences/`,
            active: pathname === `/${locale}/pages/about/experiences/`,
          },
          {
            id: "about-projects",
            label: dict.nav.aboutProjectsLabel,
            subtitle: dict.nav.aboutProjectsSubtitle,
            href: `/${locale}/pages/projects/`,
            active: pathname.includes("/pages/projects"),
          },
          {
            id: "about-skills",
            label: dict.nav.aboutSkillsLabel,
            subtitle: dict.nav.aboutSkillsSubtitle,
            href: `/${locale}/pages/skills/`,
            active: pathname.includes("/pages/skills"),
          },
        ],
      },
    ];
  }, [dict, locale, pathname, topicCounts]);

  const searchGroups = useMemo<CommandPaletteGroup[]>(
    () => [
      { id: "entry", label: dict.search.groupEntries },
      { id: "project", label: dict.search.groupProjects },
      { id: "skill", label: dict.search.groupSkills },
      { id: "experience", label: dict.search.groupExperiences },
      { id: "page", label: dict.search.groupPages },
    ],
    [dict],
  );

  const searchItems = useMemo<CommandPaletteItem[]>(() => {
    if (!searchIndex) return [];
    const results = queryClientStaticIndex(searchIndex, searchQuery, 24);
    return results.map(({ document: doc }) => ({
      id: doc.id,
      groupId: doc.kind,
      title: doc.title,
      subtitle: doc.summary,
      badge: doc.topic
        ? dict.topics[doc.topic as TopicId]?.label
        : doc.domain || doc.track,
      href: doc.url,
    }));
  }, [searchIndex, searchQuery, dict.topics]);

  const handleSelectSearchItem = useCallback(
    (item: CommandPaletteItem) => {
      if (searchQuery.trim()) {
        persistRecentSearch(searchQuery);
      }
      setPaletteOpen(false);
      if (item.href) {
        router.push(item.href);
      }
    },
    [persistRecentSearch, router, searchQuery],
  );

  const headerNode = (
    <UmbrellaFloatingNav
      brandName="buenhyden"
      brandHref={`/${locale}/`}
      isBrandActive={pathname === "/" || pathname === `/${locale}/`}
      umbrellaGroups={umbrellaGroups}
      onOpenSearch={() => setPaletteOpen(true)}
      searchLabel={dict.nav.searchLabel}
      searchShortcutHint={dict.nav.searchShortcut}
      locales={[
        { code: "ko", label: "한국어", short: "KO" },
        { code: "en", label: "English", short: "EN" },
      ]}
      activeLocale={locale}
      onSelectLocale={handleSelectLocale}
      localeSectionLabel={dict.nav.localeSectionLabel}
      theme={theme}
      onToggleTheme={handleToggleTheme}
      themeToggleLabel={dict.nav.themeToggleLabel}
      readingProgress={readingProgress}
      openMenuLabel={dict.nav.openMenuLabel}
      closeMenuLabel={dict.nav.closeMenuLabel}
      onNavigateHref={(href) => router.push(href)}
    />
  );

  const footerNode = (
    <SiteFooter
      brandName="buenhyden"
      brandHref={`/${locale}/`}
      ethosLines={dict.footer.ethosLines}
      contactLinks={[
        {
          id: "github",
          label: "GitHub",
          href: "https://github.com/buenhyden",
          icon: "github",
          external: true,
        },
        {
          id: "rss",
          label: locale === "en" ? "RSS (EN)" : "RSS (KO)",
          href: locale === "en" ? "/rss.en.xml" : "/rss.ko.xml",
          icon: "rss",
        },
      ]}
      sitemapGroups={[
        {
          heading: dict.footer.sitemapArchiveHeading,
          twoColumnGrid: true,
          items: [
            {
              label: dict.nav.archiveAllLabel,
              href: `/${locale}/archive/`,
              emphasized: true,
              spanTwoColumns: true,
            },
            {
              label: dict.topics.daily.label,
              href: `/${locale}/archive/?topic=daily`,
            },
            {
              label: dict.topics.travel.label,
              href: `/${locale}/archive/?topic=travel`,
            },
            {
              label: dict.topics.learning.label,
              href: `/${locale}/archive/?topic=learning`,
            },
            {
              label: dict.topics.tech.label,
              href: `/${locale}/archive/?topic=tech`,
            },
            {
              label: dict.topics.making.label,
              href: `/${locale}/archive/?topic=making`,
            },
            {
              label: dict.topics.culture.label,
              href: `/${locale}/archive/?topic=culture`,
            },
          ],
        },
        {
          heading: dict.footer.sitemapAboutHeading,
          items: [
            { label: dict.nav.aboutHomeLabel, href: `/${locale}/pages/about/` },
            {
              label: dict.nav.aboutExperiencesLabel,
              href: `/${locale}/pages/about/experiences/`,
            },
            {
              label: dict.nav.aboutProjectsLabel,
              href: `/${locale}/pages/projects/`,
            },
            {
              label: dict.nav.aboutSkillsLabel,
              href: `/${locale}/pages/skills/`,
            },
          ],
        },
        {
          heading: dict.footer.sitemapFeedsHeading,
          items: [
            { label: dict.footer.privacyTrigger, href: `/${locale}/privacy/` },
            { label: "RSS (KO)", href: "/rss.ko.xml" },
            { label: "RSS (EN)", href: "/rss.en.xml" },
            { label: "Sitemap", href: "/sitemap.xml" },
          ],
        },
      ]}
      copyrightText={dict.footer.copyrightText}
      topButtonLabel={dict.footer.topLabel}
      onScrollTop={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      privacyNotice={{
        triggerLabel: dict.footer.privacyTrigger,
        modalKicker: dict.footer.privacyModalKicker,
        modalTitle: dict.footer.privacyModalTitle,
        modalIntro: dict.footer.privacyModalIntro,
        closeLabel: dict.footer.privacyClose,
        fullPageHref: `/${locale}/privacy/`,
        fullPageLabel: dict.footer.privacyFullPage,
        sections: dict.footer.privacySections,
      }}
      colophonLinks={[
        { id: "rss-ko", label: "rss.ko.xml", href: "/rss.ko.xml" },
        { id: "rss-en", label: "rss.en.xml", href: "/rss.en.xml" },
        { id: "sitemap", label: "sitemap.xml", href: "/sitemap.xml" },
      ]}
      businessInfo={undefined}
    />
  );

  return (
    <div
      lang={locale}
      data-locale={locale}
      data-skin="blog"
      className="min-h-screen bg-canvas text-ink"
    >
      <DualModeFilmFilterDefs />
      <CanonicalShell
        skipToContentLabel={dict.skipToContent}
        skipTargetId="main-content"
        header={headerNode}
        footer={footerNode}
      >
        <div className="min-h-[70vh] w-full">{children}</div>
      </CanonicalShell>

      <CommandPaletteModal
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        query={searchQuery}
        onQueryChange={setSearchQuery}
        items={searchItems}
        groups={searchGroups}
        onSelectItem={handleSelectSearchItem}
        allScopeLabel={dict.search.allScope}
        placeholder={dict.nav.searchPlaceholder}
        resetLabel={dict.search.resetLabel}
        recentSearches={recentSearches}
        recentLabel={dict.search.recentLabel}
        clearRecentLabel={dict.search.clearRecent}
        onSelectRecent={(term) => setSearchQuery(term)}
        onRemoveRecent={(term) => {
          setRecentSearches((prev) => {
            const next = prev.filter((t) => t !== term);
            try {
              window.localStorage.setItem(
                RECENT_SEARCHES_KEY,
                JSON.stringify(next),
              );
            } catch {
              // ignore
            }
            return next;
          });
        }}
        onClearRecent={() => {
          setRecentSearches([]);
          try {
            window.localStorage.removeItem(RECENT_SEARCHES_KEY);
          } catch {
            // ignore
          }
        }}
        noResultsTitle={(q) => `${dict.search.noResultsPrefix} "${q}"`}
        noResultsHint={dict.search.noResultsHint}
        footerLeftHint={dict.search.footerHint}
        footerRightSummary={`${searchItems.length} · ${locale.toUpperCase()}`}
        ariaLabel={dict.nav.searchLabel}
      />
    </div>
  );
}

export function BlogShell(props: BlogShellProps) {
  return (
    <DesignSystemThemeProvider defaultTheme="light" skin="blog">
      <BlogShellInner {...props} />
    </DesignSystemThemeProvider>
  );
}
