"use client";

import {
  ContentTypeMark,
  markKindForSection,
} from "@/components/system/primitives/ContentTypeMark";
import { SectionEyebrow } from "@/components/system/primitives/SectionEyebrow";
import { ContentThumbnail } from "@/components/system/primitives/ContentThumbnail";
import { getThumbnailPresentation } from "@/lib/content/thumbnail-presentation";
import {
  marksDistinguishEntries,
  registerForFamily,
} from "@/lib/design/surface-register";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";
import {
  getLocalizedString,
  interpolateLocalizedCount,
  interpolateLocalizedText,
} from "@/lib/config/localized";
import type { LanguageCode, UITextConfig } from "@/lib/config/site-config";
import {
  SEARCH_QUERY_MAX_LENGTH,
  loadSearchEngine,
  normalizeSearchQuery,
  type SearchDocument,
  type SearchEngine,
  type SearchScope,
  type SearchCatalogue,
  type SearchRuntimeConfig,
} from "@/lib/search/search-engine";
import { CONTENT_KIND_CATALOGUE } from "@/lib/content/classification-catalogue";

export interface SearchSurfaceProps {
  language: LanguageCode;
  defaultLanguage: LanguageCode;
  pageText: UITextConfig["searchPage"];
  sectionText: UITextConfig["searchSections"];
  catalogue?: SearchCatalogue;
  runtimeConfig?: SearchRuntimeConfig;
}

function localizedPath(
  language: LanguageCode,
  defaultLanguage: LanguageCode,
  path: string,
): string {
  return language === defaultLanguage ? path : `/${language}${path}`;
}

export function SearchSurface({
  language,
  defaultLanguage,
  pageText,
  sectionText,
  catalogue,
  runtimeConfig,
}: SearchSurfaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryFromUrl = normalizeSearchQuery(searchParams.get("q"));
  const [query, setQuery] = React.useState(queryFromUrl);
  const [engine, setEngine] = React.useState<SearchEngine | null>(null);
  const [loadStatus, setLoadStatus] = React.useState<
    "loading" | "ready" | "error"
  >("loading");
  const [loadVersion, setLoadVersion] = React.useState(0);
  const [engineGeneration, setEngineGeneration] = React.useState(0);
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    setQuery(queryFromUrl);
  }, [queryFromUrl]);

  React.useEffect(() => {
    let active = true;
    setLoadStatus("loading");
    loadSearchEngine(undefined, runtimeConfig)
      .then((nextEngine) => {
        if (!active) return;
        setEngine(nextEngine);
        setEngineGeneration((generation) => generation + 1);
        setLoadStatus("ready");
      })
      .catch(() => {
        if (active) setLoadStatus("error");
      });

    return () => {
      active = false;
    };
  }, [loadVersion, runtimeConfig]);

  const normalizedQuery = React.useMemo(
    () => normalizeSearchQuery(query),
    [query],
  );
  // Distinct params per family rather than one `scope`, because `?scope=` is
  // already the section filter on taxonomy pages and would read as that here.
  // A key outside the catalogue is dropped by the engine, so a stale link
  // widens to the full corpus instead of finding nothing.
  const publicCatalogue = React.useMemo(
    () => catalogue ?? { areas: [], views: [], forms: CONTENT_KIND_CATALOGUE },
    [catalogue],
  );
  const scopes = React.useMemo<SearchScope[]>(() => {
    const selected: SearchScope[] = [];
    const form = searchParams.get("form");
    if (form && publicCatalogue.forms.some((item) => item.key === form))
      selected.push({ family: "form", key: form as never });
    const area = searchParams.get("area");
    if (area && publicCatalogue.areas.some((item) => item.slug === area))
      selected.push({ family: "area", key: area });
    const view = searchParams.get("view");
    if (view && publicCatalogue.views.some((item) => item.key === view))
      selected.push({ family: "view", key: view });
    return selected;
  }, [searchParams, publicCatalogue]);
  const scope =
    scopes.length === 1 ? scopes[0] : scopes.length ? scopes : undefined;

  const invalidFamilies = (["form", "area", "view"] as const).filter(
    (family) => {
      const value = searchParams.get(family);
      return (
        !!value &&
        !scopes.some((item) => item.family === family && item.key === value)
      );
    },
  );
  const pageSize = runtimeConfig?.limit ?? 10;
  const runtimeKey = JSON.stringify(runtimeConfig ?? {});
  const resultKey = JSON.stringify([
    language,
    normalizedQuery,
    scopes.map(({ family, key }) => [family, key]),
    loadVersion,
    engineGeneration,
    runtimeKey,
  ]);
  const [visible, setVisible] = React.useState({ key: "", count: pageSize });
  const visibleCount = visible.key === resultKey ? visible.count : pageSize;
  React.useEffect(() => {
    setVisible((previous) =>
      previous.key === resultKey
        ? previous
        : { key: resultKey, count: pageSize },
    );
  }, [resultKey, pageSize]);
  const resultLinks = React.useRef<(HTMLAnchorElement | null)[]>([]);
  const facetControls = React.useRef<Record<string, HTMLSelectElement | null>>(
    {},
  );
  const pendingFocus = React.useRef<{ key: string; index: number } | null>(
    null,
  );
  React.useEffect(() => {
    const pending = pendingFocus.current;
    if (!pending) return;
    if (pending.key === resultKey) resultLinks.current[pending.index]?.focus();
    pendingFocus.current = null;
  }, [resultKey, visibleCount]);

  const results = React.useMemo<SearchDocument[]>(
    () =>
      engine?.search(normalizedQuery, {
        language,
        scope,
        limit: "all",
        ...(catalogue ? { catalogue } : {}),
      }) ?? [],
    [engine, language, normalizedQuery, scope, catalogue],
  );

  const facetHref = (family: "area" | "form" | "view", value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(family, value);
    else params.delete(family);
    const path = localizedPath(language, defaultLanguage, "/search/");
    return params.size ? `${path}?${params.toString()}` : path;
  };

  const updateFacet = (family: "area" | "form" | "view", value: string) => {
    router.replace(facetHref(family, value), {
      scroll: false,
    });
  };

  const updateQuery = (nextQuery: string) => {
    setQuery(nextQuery);
    const params = new URLSearchParams(searchParams.toString());
    const normalizedNextQuery = normalizeSearchQuery(nextQuery);
    if (normalizedNextQuery) params.set("q", normalizedNextQuery);
    else params.delete("q");
    const path = localizedPath(language, defaultLanguage, "/search/");
    const serialized = params.toString();
    router.replace(serialized ? `${path}?${serialized}` : path, {
      scroll: false,
    });
  };

  const retry = () => {
    setEngine(null);
    setLoadVersion((version) => version + 1);
  };

  const hasQuery = normalizedQuery.length > 0;
  const hasSearch = hasQuery || scopes.length > 0;
  const showTypeMarks = React.useMemo(
    () => marksDistinguishEntries(results.map((result) => result.section)),
    [results],
  );
  const searchState =
    loadStatus === "loading"
      ? "loading"
      : loadStatus === "error"
        ? "error"
        : !hasSearch
          ? "idle"
          : results.length > 0
            ? "results"
            : "empty";
  const statusText =
    loadStatus === "loading"
      ? getLocalizedString(pageText.loading, language)
      : loadStatus === "error"
        ? getLocalizedString(pageText.error, language)
        : !hasSearch
          ? getLocalizedString(pageText.empty, language)
          : results.length === 0 && hasQuery
            ? interpolateLocalizedText(
                getLocalizedString(pageText.noResults, language),
                { query: normalizedQuery },
              )
            : interpolateLocalizedCount(
                pageText.resultCountOne,
                pageText.resultCount,
                language,
                results.length,
              );

  const recoveryLinks = [
    {
      href: localizedPath(language, defaultLanguage, "/posts/"),
      label: getLocalizedString(
        sectionText.posts ?? {
          default: "Technical notes",
          ko: "기술 노트",
          en: "Technical notes",
        },
        language,
      ),
    },
    {
      href: localizedPath(language, defaultLanguage, "/blog/"),
      label: getLocalizedString(
        sectionText.blog ?? {
          default: "Essays & journal",
          ko: "에세이와 기록",
          en: "Essays & journal",
        },
        language,
      ),
    },
    {
      href: localizedPath(language, defaultLanguage, "/til/"),
      label: getLocalizedString(
        sectionText.til ?? { default: "TIL", ko: "TIL", en: "TIL" },
        language,
      ),
    },
    {
      href: localizedPath(language, defaultLanguage, "/categories/"),
      label: getLocalizedString(pageText.recoveryCategories, language),
    },
    {
      href: localizedPath(language, defaultLanguage, "/tags/"),
      label: getLocalizedString(pageText.recoveryTags, language),
    },
    {
      href: localizedPath(language, defaultLanguage, "/series/"),
      label: getLocalizedString(pageText.recoverySeries, language),
    },
  ];

  return (
    <section
      data-surface="search"
      data-search-presentation="formal"
      data-search-result-media="projected"
      data-search-state={searchState}
      data-layout-family="search"
      data-surface-register={registerForFamily("search")}
      aria-busy={loadStatus === "loading"}
      aria-label={getLocalizedString(pageText.title, language)}
      className="layout-reading-column space-y-8"
      lang={language}
    >
      <header className="border-b border-border/80 pb-8">
        <SectionEyebrow>
          {getLocalizedString(pageText.kicker, language)}
        </SectionEyebrow>
        <h1 className="type-page-title mt-2">
          {getLocalizedString(pageText.heading, language)}
        </h1>
        <p className="type-page-deck mt-4 text-foreground/72">
          {getLocalizedString(pageText.intro, language)}
        </p>
      </header>

      <form
        role="search"
        aria-label={getLocalizedString(pageText.title, language)}
        onSubmit={(event) => event.preventDefault()}
        className="space-y-2"
      >
        <label
          className="block text-sm leading-6 font-medium text-foreground/76"
          htmlFor="formal-search-query"
        >
          {getLocalizedString(pageText.inputLabel, language)}
        </label>
        <input
          id="formal-search-query"
          type="search"
          role="searchbox"
          value={query}
          maxLength={SEARCH_QUERY_MAX_LENGTH}
          onChange={(event) => updateQuery(event.target.value)}
          placeholder={getLocalizedString(pageText.placeholder, language)}
          aria-describedby="formal-search-status"
          className="min-h-11 w-full border-b border-border bg-transparent px-1 py-3 text-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary"
        />
        <div className="grid gap-4 pt-4 sm:grid-cols-3">
          {(
            [
              {
                family: "area",
                label: language === "ko" ? "지식 영역" : "Area",
                options: publicCatalogue.areas.map((area) => ({
                  key: area.slug,
                  label: area.label,
                })),
              },
              {
                family: "form",
                label: language === "ko" ? "글 형식" : "Form",
                options: publicCatalogue.forms,
              },
              {
                family: "view",
                label: language === "ko" ? "관점" : "View",
                options: publicCatalogue.views,
              },
            ] as const
          ).map(({ family, label, options }) => (
            <label key={family} className="grid gap-2 text-sm">
              {label}
              <select
                aria-label={label}
                ref={(element) => {
                  facetControls.current[family] = element;
                }}
                value={scopes.find((item) => item.family === family)?.key ?? ""}
                onChange={(event) => updateFacet(family, event.target.value)}
                className="min-h-11 w-full border-b border-border bg-background px-1 focus-visible:ring-2 focus-visible:ring-primary"
              >
                <option value="">{language === "ko" ? "전체" : "All"}</option>
                {options.map((option) => (
                  <option key={option.key} value={option.key}>
                    {option.label[language]}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </form>

      <section aria-label={getLocalizedString(pageText.title, language)}>
        {hydrated &&
          invalidFamilies.map((family) => {
            const label =
              language === "ko"
                ? { form: "글 형식", area: "지식 영역", view: "관점" }[family]
                : family;
            return (
              <p key={family} role="status" className="mb-3 text-sm">
                {language === "ko"
                  ? `선택한 ${label} 필터를 사용할 수 없어 적용하지 않았습니다.`
                  : `The selected ${label} filter is unavailable and was not applied.`}{" "}
                <button
                  type="button"
                  className="underline focus-ring"
                  onClick={() => {
                    window.history.replaceState(
                      null,
                      "",
                      `${facetHref(family, "")}${window.location.hash}`,
                    );
                    facetControls.current[family]?.focus();
                  }}
                  aria-label={
                    language === "ko"
                      ? `잘못된 ${label} 필터 지우기`
                      : `Clear invalid ${label} filter`
                  }
                >
                  {language === "ko" ? "필터 지우기" : "Clear filter"}
                </button>
              </p>
            );
          })}
        <p
          id="formal-search-status"
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="min-w-0 text-sm text-foreground/68 [overflow-wrap:anywhere]"
        >
          {statusText}
          {loadStatus === "ready" && hasSearch && results.length > pageSize
            ? language === "ko"
              ? ` — ${results.length}개 중 ${Math.min(visibleCount, results.length)}개 표시`
              : ` — Showing ${Math.min(visibleCount, results.length)} of ${results.length}`
            : null}
        </p>

        {loadStatus === "error" ? (
          <button
            type="button"
            data-search-retry=""
            onClick={retry}
            className="mt-4 inline-flex min-h-11 items-center border-b border-primary pb-1 text-sm font-medium text-primary focus-ring"
          >
            {getLocalizedString(pageText.retryLoad, language)}
          </button>
        ) : null}

        {loadStatus === "ready" && hasSearch && results.length > 0 ? (
          <>
            <ol className="mt-6 divide-y divide-border/75 border-y border-border/75">
              {results.slice(0, visibleCount).map((result, index) => {
                const thumbnail = result.thumbnail;
                const classificationLabels = [
                  publicCatalogue.forms.find(
                    (form) => form.key === result.contentKind,
                  )?.label[language],
                  ...(result.knowledgeAreas ?? []).map(
                    (slug) =>
                      publicCatalogue.areas.find((area) => area.slug === slug)
                        ?.label[language],
                  ),
                ].filter(Boolean);
                return (
                  <li key={result.key} data-search-page-result="">
                    <Link
                      href={result.urlPath}
                      ref={(element) => {
                        resultLinks.current[index] = element;
                      }}
                      aria-label={result.title}
                      className={
                        thumbnail
                          ? "grid min-h-11 grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 py-5 transition-colors hover:bg-panel/35 focus-ring"
                          : showTypeMarks
                            ? "grid min-h-11 grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 py-5 transition-colors hover:bg-panel/35 focus-ring"
                            : "block min-h-11 py-5 transition-colors hover:bg-panel/35 focus-ring"
                      }
                    >
                      {thumbnail ? (
                        <ContentThumbnail
                          thumbnail={thumbnail}
                          presentation={getThumbnailPresentation(
                            "search-result",
                          )}
                        />
                      ) : showTypeMarks ? (
                        <ContentTypeMark
                          kind={markKindForSection(result.section)}
                          language={language}
                        />
                      ) : null}
                      <span
                        className={`${thumbnail ? "col-start-2 " : ""}grid min-w-0 gap-2`}
                      >
                        <span className="type-meta text-muted-foreground">
                          {getLocalizedString(
                            sectionText[result.section] ?? {
                              default: result.section,
                              ko: result.section,
                              en: result.section,
                            },
                            language,
                          )}
                        </span>
                        <span className="type-entry-title">{result.title}</span>
                        {classificationLabels.length ? (
                          <span
                            data-search-result-classification=""
                            className="type-meta text-muted-foreground [overflow-wrap:anywhere]"
                          >
                            {classificationLabels.join(" · ")}
                          </span>
                        ) : null}
                        {result.description ? (
                          <span className="leading-7 text-foreground/72 [overflow-wrap:anywhere]">
                            {result.description}
                          </span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
            {visibleCount < results.length ? (
              <button
                type="button"
                className="mt-4 min-h-11 underline focus-ring"
                onClick={() => {
                  pendingFocus.current = {
                    key: resultKey,
                    index: visibleCount,
                  };
                  setVisible({
                    key: resultKey,
                    count: visibleCount + pageSize,
                  });
                }}
              >
                {language === "ko" ? "결과 더 보기" : "Show more results"}
              </button>
            ) : null}
          </>
        ) : null}

        {loadStatus === "error" ||
        (loadStatus === "ready" && (!hasSearch || results.length === 0)) ? (
          <nav
            aria-label={getLocalizedString(pageText.recoveryLabel, language)}
            data-testid="search-recovery-links"
            className="mt-6 flex flex-wrap gap-x-5 gap-y-2 border-t border-border/70 pt-5"
          >
            {recoveryLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-11 items-center border-b border-border/80 text-sm text-foreground/72 transition-colors hover:border-primary hover:text-foreground focus-ring"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </section>
    </section>
  );
}
