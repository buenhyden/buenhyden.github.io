"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CanonicalShell,
  CommandPaletteModal,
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
  useSearchShortcut,
  type CommandPaletteGroup,
  type CommandPaletteItem,
} from "@buenhyden/design-system";
import { NextDesignSystemAdapter } from "@buenhyden/design-system/adapters/next";
import type { BlogDictionary } from "@/i18n/types";
import type { LocaleCode, TopicId } from "@/lib/content-loader";
import {
  openSearchIndex,
  searchSite,
  type SiteSearch,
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

function hashTarget(): HTMLElement | null {
  try {
    return document.getElementById(
      decodeURIComponent(window.location.hash.slice(1)),
    );
  } catch {
    return null; // a broken escape in the address
  }
}

/** Where the target of the address stands in the document. */
function targetPlace(): number | null {
  const target = hashTarget();
  return target && target.getBoundingClientRect().top + window.scrollY;
}

declare global {
  interface Window {
    /** Set by the script in the head of `src/app/layout.tsx`. */
    __readerMoved?: boolean;
  }
}

/** Until the first shell has told its lists the address. */
let isOpening = true;

/**
 * Reload and Back restore the place of the reader, and a link to a phrase (`#id:~:text=`) goes to the phrase, so only
 * other new addresses go to their target. WebKit and Firefox do not tell about the phrase.
 */
function isNewAddress(): boolean {
  const [visit] = performance.getEntriesByType(
    "navigation",
  ) as PerformanceNavigationTiming[];
  return visit?.type === "navigate" && !visit.name.includes(":~:");
}

function showOpenedTarget() {
  if (!window.__readerMoved)
    hashTarget()?.scrollIntoView({ behavior: "instant" });
}

/**
 * A link of Next to the open page changes the address without a `popstate`, the only news `useUrlSyncedFacetState`
 * waits for, so the lists would keep the old filters. Remove this once the adapter of the design system tells it.
 */
function AddressNews() {
  const search = useSearchParams();
  const pathname = usePathname();
  const lastPathname = useRef<string | null>(null);
  useEffect(() => {
    const samePage = lastPathname.current === pathname;
    lastPathname.current = pathname;
    const opened = isOpening && isNewAddress();
    isOpening = false;
    const before = targetPlace();
    window.dispatchEvent(new PopStateEvent("popstate"));
    // Next looks for the target of the link before the list changes, and does not look again when it appears or moves.
    // On another page a target also moves while the page settles, and Back must keep the place of the reader.
    requestAnimationFrame(() => {
      if (opened) {
        // The saved text size, the filters and the fonts change the page above the target, and WebKit does not follow it.
        showOpenedTarget();
        // Assistive technology can scroll without an event of the reader, so look at the place too.
        const place = window.scrollY;
        void document.fonts.ready.then(() => {
          if (window.scrollY === place) showOpenedTarget();
        });
        return;
      }
      const after = targetPlace();
      if (after == null) return;
      const moved = before != null && Math.abs(after - before) > 1;
      if (before == null || (samePage && moved)) hashTarget()?.scrollIntoView();
    });
  }, [pathname, search]);
  return null;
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
  const [searchIndex, setSearchIndex] = useState<SiteSearch | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [indexFailed, setIndexFailed] = useState(false);
  const shortcutHint = useSearchShortcut(() => setPaletteOpen((prev) => !prev));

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

  // Lazy-load ONLY the active locale static search index when CommandPaletteModal opens
  useEffect(() => {
    if (!paletteOpen) {
      // Opening the palette again tries again.
      setIndexFailed(false);
      return;
    }
    if (indexFailed || searchIndex?.locale === locale) return;
    let cancelled = false;
    // Asks the server again, so the file of an older deployment does not stay in use.
    fetch(`/search-index.${locale}.json`, { cache: "no-cache" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (cancelled) return;
        const search = openSearchIndex(data, locale);
        if (search) setSearchIndex(search);
        else setIndexFailed(true);
      })
      .catch(() => {
        if (!cancelled) setIndexFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [paletteOpen, locale, searchIndex, indexFailed]);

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

  const { matches, similar, kinds } = useMemo(
    () =>
      searchIndex
        ? searchSite(searchIndex, searchQuery)
        : { matches: [], similar: [], kinds: [] },
    [searchIndex, searchQuery],
  );
  // Enter opens the first result on the screen, so the group of the best result stands first.
  const searchGroups = useMemo<CommandPaletteGroup[]>(() => {
    const groups = [
      { id: "entry", label: dict.search.groupEntries },
      { id: "project", label: dict.search.groupProjects },
      { id: "skill", label: dict.search.groupSkills },
      { id: "experience", label: dict.search.groupExperiences },
      { id: "page", label: dict.search.groupPages },
    ] as const;
    const rank = (id: (typeof groups)[number]["id"]) =>
      kinds.includes(id) ? kinds.indexOf(id) : kinds.length;
    return [...groups].sort((a, b) => rank(a.id) - rank(b.id));
  }, [dict, kinds]);
  const searchItems = useMemo<CommandPaletteItem[]>(
    () =>
      matches.map(({ item: doc, matchedTokens }) => ({
        id: doc.id,
        groupId: doc.kind,
        title: doc.title,
        subtitle: doc.summary,
        badge: doc.topic
          ? dict.topics[doc.topic]?.label
          : doc.domain || doc.track,
        href: doc.url,
        matchedTokens,
      })),
    [matches, dict.topics],
  );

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
    <FloatingNavRoot
      label={dict.nav.primaryLabel}
      // The opening frame of the story has no menu over it.
      hideAtTop={/^\/(?:ko|en)\/story\/?$/.test(pathname)}
    >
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
          shortcutHint={shortcutHint}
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
      {/\/entries\/[^/]+/.test(pathname) && <FloatingNavReadingHairline />}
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
        status={
          searchIndex?.locale === locale
            ? "ready"
            : indexFailed
              ? "error"
              : "loading"
        }
        loadingLabel={dict.search.loadingLabel}
        errorTitle={dict.search.errorTitle}
        retryLabel={dict.search.retryLabel}
        onRetry={() => setIndexFailed(false)}
        resultsLabel={(count) => `${dict.search.resultsPrefix} ${count}`}
        resultsNote={
          similar.length > 0
            ? `${dict.search.similarPrefix} ${similar.slice(0, 3).join(", ")}${similar.length > 3 ? " …" : ""}`
            : undefined
        }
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
    <NextDesignSystemAdapter hasPageTransitions>
      <WebThemeProvider
        defaultTheme="light"
        skin="blog"
        storageKey={THEME_STORAGE_KEY}
        followSystem
        syncColorSchemeMeta
        warmOppositeLayersOnToggle
      >
        <BlogShellInner {...props} />
        <Suspense fallback={null}>
          <AddressNews />
        </Suspense>
      </WebThemeProvider>
    </NextDesignSystemAdapter>
  );
}
