"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CanonicalShell,
  CommandPaletteModal,
  DesignSystemConfigProvider,
  DualModeFilmFilterDefs,
  FloatingNavBrand,
  FloatingNavClosesPanel,
  FloatingNavMenuGroup,
  FloatingNavMenuItem,
  FloatingNavMobileDialog,
  FloatingNavReadingHairline,
  FloatingNavRoot,
  FloatingNavSearchButton,
  FloatingNavThemeToggle,
  FloatingNavUtilityZone,
  LocaleSwitcher,
  SiteFooterBrandEthos,
  SiteFooterColophon,
  SiteFooterColophonLink,
  SiteFooterContactLinks,
  SiteFooterPrivacyDialog,
  SiteFooterRoot,
  SiteFooterSitemapGroup,
  SiteFooterTopButton,
  WebThemeProvider,
  useDesignSystemTheme,
  type CommandPaletteGroup,
  type CommandPaletteItem,
  type DesignSystemLinkProps,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type { LocaleCode, TopicId } from "@/lib/content-loader";
import {
  queryClientStaticIndex,
  type ClientStaticSearchIndex,
} from "@/lib/client-search";
import { AdConsentControl } from "./AdConsent";

const THEME_STORAGE_KEY = "buenhyden-spatial-theme";
const LOCALE_STORAGE_KEY = "buenhyden-locale";
const RECENT_SEARCHES_KEY = "buenhyden-recent-searches";

export interface BlogShellProps {
  locale: LocaleCode;
  dict: BlogDictionary;
  topicCounts: Record<TopicId, number>;
  children: React.ReactNode;
}

interface NavItem {
  id: string;
  label: string;
  subtitle?: string;
  href: string;
  active?: boolean;
  count?: number;
  categoryTone?: string;
}

interface NavGroup {
  id: string;
  label: string;
  active?: boolean;
  featuredItem?: NavItem;
  sectionHeading?: string;
  items: readonly NavItem[];
}

function renderNavItem(item: NavItem) {
  return (
    <FloatingNavMenuItem
      key={item.id}
      href={item.href}
      active={item.active}
      description={item.subtitle}
      count={item.count}
      categoryTone={item.categoryTone}
    >
      {item.label}
    </FloatingNavMenuItem>
  );
}

function NextLinkAdapter({
  href,
  prefetch,
  replace,
  scroll,
  shallow,
  ...rest
}: DesignSystemLinkProps) {
  void shallow;
  return (
    <NextLink
      href={href}
      prefetch={prefetch}
      replace={replace}
      scroll={scroll}
      {...rest}
    />
  );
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
  const { theme, toggleTheme } = useDesignSystemTheme();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchIndex, setSearchIndex] =
    useState<ClientStaticSearchIndex | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [readingProgress, setReadingProgress] = useState<number | null>(null);

  // Sync document language on mount & change
  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale]);

  // Load recent searches once on client
  useEffect(() => {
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
  }, []);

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

  const umbrellaGroups = useMemo<NavGroup[]>(() => {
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

  const navLinks = umbrellaGroups.map((group) => (
    <FloatingNavMenuGroup
      key={group.id}
      label={group.label}
      active={group.active}
    >
      {group.featuredItem && renderNavItem(group.featuredItem)}
      {group.sectionHeading && (
        <p className="px-3 py-1.5 font-mono text-xs text-ink-muted sm:col-span-full">
          {group.sectionHeading}
        </p>
      )}
      {group.items.map(renderNavItem)}
    </FloatingNavMenuGroup>
  ));
  const localeSwitcherProps = {
    locales: [
      { code: "ko", label: "한국어", short: "KO" },
      { code: "en", label: "English", short: "EN" },
    ],
    activeLocale: locale,
    onSelectLocale: handleSelectLocale,
    ariaLabel: dict.nav.localeSelectLabel,
  };

  const headerNode = (
    <FloatingNavRoot label={dict.nav.primaryLabel}>
      <FloatingNavBrand
        href={`/${locale}/`}
        active={pathname === "/" || pathname === `/${locale}/`}
      >
        buenhyden
      </FloatingNavBrand>
      {navLinks}
      <FloatingNavUtilityZone>
        <FloatingNavSearchButton
          label={dict.nav.searchLabel}
          shortcutHint={dict.nav.searchShortcut}
          onClick={() => setPaletteOpen(true)}
        />
        <div className="hidden md:block">
          <LocaleSwitcher {...localeSwitcherProps} />
        </div>
        <FloatingNavThemeToggle
          theme={theme}
          label={dict.nav.themeToggleLabel}
          onToggle={toggleTheme}
        />
        <FloatingNavMobileDialog
          title="buenhyden"
          openLabel={dict.nav.openMenuLabel}
          closeLabel={dict.nav.closeMenuLabel}
        >
          {navLinks}
          <section className="space-y-2 rounded-xl border border-rim bg-canvas-subtle/50 p-3">
            <p className="text-xs font-semibold text-ink">
              {dict.nav.localeSectionLabel}
            </p>
            <FloatingNavClosesPanel>
              <LocaleSwitcher variant="segmented" {...localeSwitcherProps} />
            </FloatingNavClosesPanel>
          </section>
        </FloatingNavMobileDialog>
      </FloatingNavUtilityZone>
      {readingProgress !== null && (
        <FloatingNavReadingHairline progress={readingProgress} />
      )}
    </FloatingNavRoot>
  );

  const footerNode = (
    <SiteFooterRoot>
      <SiteFooterBrandEthos name="buenhyden" href={`/${locale}/`}>
        {dict.footer.ethosLines.map((line) => (
          <p key={line}>{line}</p>
        ))}
        <SiteFooterContactLinks
          links={[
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
        />
      </SiteFooterBrandEthos>
      {[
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
      ].map((group) => (
        <SiteFooterSitemapGroup
          key={group.heading}
          heading={group.heading}
          items={group.items}
          twoColumns={group.twoColumnGrid}
        />
      ))}
      <SiteFooterColophon copyright={dict.footer.copyrightText}>
        <SiteFooterColophonLink href="/rss.ko.xml">
          rss.ko.xml
        </SiteFooterColophonLink>
        <SiteFooterColophonLink href="/rss.en.xml">
          rss.en.xml
        </SiteFooterColophonLink>
        <SiteFooterColophonLink href="/sitemap.xml">
          sitemap.xml
        </SiteFooterColophonLink>
        <SiteFooterPrivacyDialog
          triggerLabel={dict.footer.privacyTrigger}
          kicker={dict.footer.privacyModalKicker}
          title={dict.footer.privacyModalTitle}
          intro={dict.footer.privacyModalIntro}
          closeLabel={dict.footer.privacyClose}
          fullPage={{
            href: `/${locale}/privacy/`,
            label: dict.footer.privacyFullPage,
          }}
        >
          <div className="space-y-4">
            {dict.footer.privacySections.map((section) => (
              <section
                key={section.title}
                className="rounded-xl border border-rim bg-canvas-subtle/50 p-4 sm:p-5"
              >
                <h3 className="break-keep text-sm font-semibold text-ink">
                  {section.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                  {section.body}
                </p>
              </section>
            ))}
            <AdConsentControl
              title={dict.footer.adConsentTitle}
              label={dict.footer.adConsentLabel}
              hint={dict.footer.adConsentHint}
            />
          </div>
        </SiteFooterPrivacyDialog>
        <SiteFooterTopButton
          label={dict.footer.topLabel}
          ariaLabel={dict.footer.topLabel}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        />
      </SiteFooterColophon>
    </SiteFooterRoot>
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
        <div className="min-h-page w-full">{children}</div>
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
        inputAriaLabel={dict.nav.searchPlaceholder}
        closeLabel={dict.search.closeLabel}
        removeRecentLabel={(term) =>
          locale === "en"
            ? `${dict.search.removeRecentSuffix}: ${term}`
            : `${term} ${dict.search.removeRecentSuffix}`
        }
      />
    </div>
  );
}

export function BlogShell(props: BlogShellProps) {
  return (
    <DesignSystemConfigProvider linkComponent={NextLinkAdapter}>
      <WebThemeProvider
        defaultTheme="light"
        skin="blog"
        storageKey={THEME_STORAGE_KEY}
        followSystem
        syncColorSchemeMeta
        warmOppositeLayersOnToggle
      >
        <BlogShellInner {...props} />
      </WebThemeProvider>
    </DesignSystemConfigProvider>
  );
}
