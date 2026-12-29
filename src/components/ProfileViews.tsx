"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Lock, Mail } from "lucide-react";
import {
  ActionButton,
  AppLink as Link,
  ArticleProse,
  ChronicleTimeline,
  ContactChannelsCard,
  EmptyStatePanel,
  ExternalLinksBar,
  FilterChipBar,
  OverlappingDeck,
  PaginationNav,
  SearchFilterInput,
  SectionJump,
  SectionSubNav,
  SubpageParallaxStage,
  useUrlSyncedFacetState,
  type ContactChannelItem,
  type ExternalLinkItem,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  LoadedExperience,
  LoadedProject,
  LoadedSkill,
  LoadedStaticPage,
  LocaleCode,
} from "@/lib/content-loader";
import { toVariant } from "@/lib/image-variant";
import { pageOf } from "@/lib/paging";
import { byLatestEnd, endYear, groupByEndYear } from "@/lib/period";

const PROJECTS_PER_PAGE = 6;
const PROJECT_RESULTS_ID = "project-results";
const TRACKS = ["career", "personal", "study"] as const;

const trackLabel = (dict: BlogDictionary, track: LoadedExperience["track"]) =>
  ({
    career: dict.about.trackCareer,
    personal: dict.about.trackPersonal,
    study: dict.about.trackStudy,
  })[track];

function ProfileSubNavBar({
  locale,
  dict,
  active,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  active: "about" | "experiences" | "projects" | "skills";
}) {
  const items = [
    {
      id: "about" as const,
      label: dict.nav.aboutHomeLabel,
      href: `/${locale}/pages/about/`,
    },
    {
      id: "experiences" as const,
      label: dict.nav.aboutExperiencesLabel,
      href: `/${locale}/pages/about/experiences/`,
    },
    {
      id: "projects" as const,
      label: dict.nav.aboutProjectsLabel,
      href: `/${locale}/pages/projects/`,
    },
    {
      id: "skills" as const,
      label: dict.nav.aboutSkillsLabel,
      href: `/${locale}/pages/skills/`,
    },
  ];
  return (
    <SectionSubNav
      ariaLabel={dict.nav.aboutSectionHeading}
      items={items.map((item) => ({ ...item, active: item.id === active }))}
    />
  );
}

// ============================================================================
// 1. AboutView (with Anti-Harvesting ContactChannelsCard)
// ============================================================================

export function AboutView({
  locale,
  dict,
  manifest,
  page,
  emailParts,
  experiences,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  page: LoadedStaticPage;
  emailParts: { user: string; domain: string; tld: string };
  experiences: LoadedExperience[];
}) {
  // Only the work marks the way: the about page shows no dates of the studies.
  const turningPoints = experiences
    .filter(({ track }) => track === "career")
    .sort((a, b) => byLatestEnd(a.workingPeriod, b.workingPeriod));
  const [emailRevealed, setEmailRevealed] = useState(false);

  const assembledEmail = emailRevealed
    ? `${emailParts.user}@${emailParts.domain}.${emailParts.tld}`
    : "";

  const channels: ContactChannelItem[] = [
    {
      id: "github",
      icon: "github",
      label: "GitHub",
      displayValue: "github.com/buenhyden",
      href: "https://github.com/buenhyden",
      external: true,
    },
    ...(emailRevealed
      ? [
          {
            id: "email",
            icon: "email" as const,
            label: dict.about.emailLabel,
            displayValue: assembledEmail,
            href: `mailto:${assembledEmail}`,
            copyValue: assembledEmail,
          },
        ]
      : []),
  ];

  return (
    <div className="w-full">
      <SubpageParallaxStage
        kicker={dict.about.kicker}
        title={page.title || dict.about.title}
        description={page.description || dict.about.description}
        dayVariant={toVariant(manifest["15"])}
        nightVariant={toVariant(manifest["16"])}
        categoryTone="daily"
        lcpPriority
      />

      <OverlappingDeck>
        <ProfileSubNavBar locale={locale} dict={dict} active="about" />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-7">
            <ArticleProse
              html={page.rendered.html}
              isTitleHidden
              {...dict.prose}
            />

            {turningPoints.length > 0 && (
              <section
                aria-labelledby="turning-points-heading"
                className="mt-12"
              >
                <h2
                  id="turning-points-heading"
                  className="mb-5 font-serif text-2xl font-semibold text-ink"
                >
                  {dict.about.turningPointsHeading}
                </h2>
                <ChronicleTimeline
                  items={turningPoints.map((item) => ({
                    period: item.workingPeriod,
                    context: trackLabel(dict, item.track),
                    role: item.company,
                    summary: item.designation,
                    highlights: [],
                  }))}
                />
                <ActionButton
                  href={`/${locale}/pages/about/experiences/`}
                  variant="secondary"
                  className="mt-6"
                >
                  {dict.about.careerLink}
                </ActionButton>
              </section>
            )}
          </div>

          <aside className="min-w-0 lg:col-span-5 space-y-5">
            <ContactChannelsCard
              kicker={dict.about.contactKicker}
              heading={dict.about.contactHeading}
              description={dict.about.contactDesc}
              channels={channels}
              showPhone={false}
              copyLabel={dict.about.copyLabel}
              copiedLabel={dict.about.copiedLabel}
              headerAction={
                !emailRevealed ? (
                  <ActionButton
                    variant="secondary"
                    size="sm"
                    leadingIcon={<Mail className="h-3.5 w-3.5 text-accent" />}
                    onClick={() => setEmailRevealed(true)}
                  >
                    {dict.about.revealEmailLabel}
                  </ActionButton>
                ) : undefined
              }
            />
          </aside>
        </div>
      </OverlappingDeck>
    </div>
  );
}

// ============================================================================
// 2. ExperiencesView (`career | personal | study` track filter)
// ============================================================================

export function ExperiencesView({
  locale,
  dict,
  manifest,
  page,
  experiences,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  page: LoadedStaticPage;
  experiences: LoadedExperience[];
}) {
  const { state, updateFacets } = useUrlSyncedFacetState({
    track: "all",
  });
  const track = TRACKS.find((id) => id === state.track) ?? "all";
  const shown = experiences.filter((e) => track === "all" || e.track === track);
  const groups = groupByEndYear(shown).map((group) => ({
    ...group,
    title: group.year === "present" ? dict.about.present : group.year,
  }));
  const countOf = (items: readonly LoadedExperience[], id: string) =>
    items.filter((e) => e.track === id).length;
  const countLabel = (count: number) =>
    `${count}${dict.about.careerCountSuffix}`;

  return (
    <div className="w-full">
      <SubpageParallaxStage
        eyebrow={
          <Link
            href={`/${locale}/pages/about/`}
            className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{dict.about.title}</span>
          </Link>
        }
        title={page.title || dict.about.experiencesTitle}
        description={page.description || dict.about.experiencesDesc}
        dayVariant={toVariant(manifest["15"])}
        nightVariant={toVariant(manifest["16"])}
        categoryTone="daily"
        lcpPriority
      />

      <OverlappingDeck>
        <ProfileSubNavBar locale={locale} dict={dict} active="experiences" />

        <div className="mb-10 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <FilterChipBar
            label={dict.about.experiencesTitle}
            allLabel={`${dict.about.trackAll} ${experiences.length}`}
            selectedIds={track === "all" ? [] : [track]}
            onClearAll={() => updateFacets({ track: "all" }, false)}
            onToggle={(next) =>
              updateFacets({ track: track === next ? "all" : next }, false)
            }
            options={TRACKS.map((id) => ({
              id,
              label: trackLabel(dict, id),
              count: countOf(experiences, id),
            }))}
          />
          <p
            role="status"
            className="shrink-0 font-mono text-xs text-ink-secondary tabular-nums"
          >
            {groups.map(({ title }) => title).join(" · ")}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Before the list on a narrow screen, beside it on a wide one. */}
          <aside className="space-y-5 lg:sticky lg:top-28 lg:col-span-4 lg:col-start-9 lg:row-start-1">
            <SectionJump
              label={dict.about.careerYears}
              items={groups.map(({ id, title, items }) => ({
                id,
                label: title,
                count: items.length,
              }))}
            />
            <div className="hidden rounded-2xl border border-rim bg-canvas-subtle/50 p-5 lg:block">
              <p className="mb-2 px-2 text-sm font-semibold text-ink">
                {dict.about.careerCounts}
              </p>
              <dl className="px-2 text-sm text-ink-secondary">
                {TRACKS.filter((id) => countOf(shown, id) > 0).map((id) => (
                  <div key={id} className="flex justify-between gap-3 py-1.5">
                    <dt>{trackLabel(dict, id)}</dt>
                    <dd className="font-mono text-xs tabular-nums">
                      {countOf(shown, id)}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </aside>

          <ChronicleTimeline
            className="min-w-0 lg:col-span-8 lg:row-start-1"
            highlightStyle="list"
            groups={groups.map(({ id, title, items }) => ({
              id,
              title,
              countLabel: countLabel(items.length),
              items: items.map((exp) => ({
                period: exp.workingPeriod,
                context: `${trackLabel(dict, exp.track)} · ${exp.designation}`,
                role: exp.company,
                summary: exp.summary,
                highlights: exp.responsibilities,
                linkGroups: (
                  [
                    [dict.about.careerProjects, exp.backlinks.projects],
                    [dict.about.careerSkills, exp.backlinks.skills],
                  ] as const
                ).map(([label, links]) => ({
                  label,
                  links: links.map((link) => ({
                    label: link.title,
                    href: link.href,
                  })),
                })),
              })),
            }))}
          />
        </div>

        <ActionButton
          href={`/${locale}/archive/`}
          variant="secondary"
          className="mt-12"
        >
          {dict.home.viewAllArchive}
        </ActionButton>
      </OverlappingDeck>
    </div>
  );
}

// ============================================================================
// 3. ProjectsHubView & ProjectDetailView
// ============================================================================

export function ProjectsHubView({
  locale,
  dict,
  manifest,
  projects,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  projects: LoadedProject[];
}) {
  const { state, updateFacets, resetAllFacets } = useUrlSyncedFacetState({
    q: "",
    domain: "all",
    year: "all",
    visibility: "all",
    page: 1,
  });

  const domains = useMemo(
    () => Array.from(new Set(projects.map((p) => p.domain))).sort(),
    [projects],
  );
  // "present" sorts before the numbers when the order is reversed.
  const years = useMemo(
    () =>
      Array.from(new Set(projects.map((p) => endYear(p.period))))
        .sort()
        .reverse(),
    [projects],
  );

  // An address with an unknown value opens the whole list.
  const known = (options: string[], value: string) =>
    options.includes(value) ? value : "all";
  const domain = known(domains, state.domain);
  const year = known(years, state.year);
  const visibility = known(["public", "enterprise"], state.visibility);

  const featured = useMemo(
    () =>
      projects
        .filter((p) => typeof p.featuredRank === "number")
        .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99)),
    [projects],
  );

  const filtered = useMemo(() => {
    const q = state.q.trim().toLowerCase();
    return projects.filter((p) => {
      if (domain !== "all" && p.domain !== domain) return false;
      if (year !== "all" && endYear(p.period) !== year) return false;
      if (visibility === "public" && p.externalLinks.length === 0) return false;
      if (visibility === "enterprise" && p.externalLinks.length > 0)
        return false;
      return `${p.title} ${p.description} ${p.stack.join(" ")}`
        .toLowerCase()
        .includes(q);
    });
  }, [projects, state.q, domain, year, visibility]);

  const isFiltered =
    state.q.trim() !== "" ||
    [domain, year, visibility].some((v) => v !== "all");
  const { page, totalPages, items } = pageOf(
    filtered,
    state.page,
    PROJECTS_PER_PAGE,
  );

  return (
    <div className="w-full">
      <SubpageParallaxStage
        kicker={dict.about.projectsKicker}
        title={dict.about.projectsTitle}
        description={dict.about.projectsDesc}
        dayVariant={toVariant(manifest["17"])}
        nightVariant={toVariant(manifest["18"])}
        categoryTone="making"
        lcpPriority
      />

      <OverlappingDeck>
        <ProfileSubNavBar locale={locale} dict={dict} active="projects" />

        {/* Featured 4 Cross-Domain Projects */}
        {!isFiltered && featured.length > 0 && (
          <section className="mb-10">
            <p className="mb-4 font-mono text-xs text-ink-secondary">
              {dict.about.featuredBadge}
            </p>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {featured.map((proj) => (
                <Link
                  key={proj.slug}
                  href={`/${locale}/pages/projects/${proj.slug}/`}
                  className="group rounded-2xl border border-rim bg-canvas-subtle/60 p-6 transition-colors hover:border-accent"
                >
                  <div className="flex items-center justify-between font-mono text-xs text-ink-muted">
                    <span className="text-ink">{proj.domain}</span>
                    <span className="tabular-nums">{proj.period}</span>
                  </div>
                  <h2 className="mt-2 font-serif text-lg font-semibold text-ink underline-offset-4 group-hover:underline">
                    {proj.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {proj.description}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Search, Domain, Year & Visibility Filters */}
        <div className="mb-8 space-y-3">
          <div className="w-full sm:max-w-sm">
            <SearchFilterInput
              value={state.q}
              onChange={(q) => updateFacets({ q })}
              placeholder={dict.archive.searchPlaceholder}
              ariaLabel={dict.archive.searchPlaceholder}
              clearLabel={dict.archive.clearSearchLabel}
            />
          </div>
          <FilterChipBar
            label={dict.about.projectsTitle}
            allLabel={dict.about.allDomains}
            selectedIds={domain === "all" ? [] : [domain]}
            onClearAll={() => updateFacets({ domain: "all" })}
            onToggle={(val) =>
              updateFacets({ domain: domain === val ? "all" : val })
            }
            options={domains.map((d) => ({
              id: d,
              label: d,
              count: projects.filter((p) => p.domain === d).length,
            }))}
          />
          <FilterChipBar
            label={dict.about.yearLabel}
            allLabel={dict.about.trackAll}
            selectedIds={year === "all" ? [] : [year]}
            onClearAll={() => updateFacets({ year: "all" })}
            onToggle={(val) =>
              updateFacets({ year: year === val ? "all" : val })
            }
            options={years.map((y) => ({
              id: y,
              label: y === "present" ? dict.about.present : y,
              count: projects.filter((p) => endYear(p.period) === y).length,
            }))}
          />
          <FilterChipBar
            label={dict.about.visibilityLabel}
            allLabel={dict.about.allVisibility}
            selectedIds={visibility === "all" ? [] : [visibility]}
            onClearAll={() => updateFacets({ visibility: "all" })}
            onToggle={(val) =>
              updateFacets({
                visibility: visibility === val ? "all" : val,
              })
            }
            options={[
              { id: "public", label: dict.about.publicOnly },
              { id: "enterprise", label: dict.about.enterpriseOnly },
            ]}
          />
        </div>

        <p
          id={PROJECT_RESULTS_ID}
          role="status"
          tabIndex={-1}
          className="mb-5 font-mono text-xs text-ink-muted tabular-nums"
        >
          {filtered.length} {dict.about.projectsCountLabel}
        </p>

        {filtered.length === 0 && (
          <EmptyStatePanel
            title={dict.about.projectsEmptyTitle}
            titleAs="h2"
            description={dict.about.projectsEmptyDesc}
            resetLabel={dict.archive.resetFilters}
            onReset={() => {
              resetAllFacets();
              // The button leaves with this panel, so the focus moves to the count.
              document.getElementById(PROJECT_RESULTS_ID)?.focus();
            }}
          />
        )}

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((proj) => (
            <Link
              key={proj.slug}
              href={`/${locale}/pages/projects/${proj.slug}/`}
              className="group flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/40 p-5 transition-colors hover:border-accent"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-muted">
                  <span className="text-ink">{proj.domain}</span>
                  <span>{proj.period}</span>
                </div>
                <h2 className="mt-2 font-serif text-base font-semibold text-ink underline-offset-4 group-hover:underline">
                  {proj.title}
                </h2>
                <p className="mt-1.5 text-sm text-ink-secondary">
                  {proj.description}
                </p>
              </div>
              <div className="mt-4 border-t border-rim pt-3">
                <p className="truncate font-mono text-xs text-ink-muted">
                  {proj.stack.slice(0, 5).join(" · ")}
                </p>
              </div>
            </Link>
          ))}
        </div>

        <PaginationNav
          currentPage={page}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PROJECTS_PER_PAGE}
          onPageChange={(next) => updateFacets({ page: next })}
          scrollTargetId={PROJECT_RESULTS_ID}
          prevLabel={dict.archive.prevPage}
          nextLabel={dict.archive.nextPage}
          ariaLabel={dict.about.projectsPagesLabel}
          className="mt-10"
        />
      </OverlappingDeck>
    </div>
  );
}

export function ProjectDetailView({
  locale,
  dict,
  manifest,
  project,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  project: LoadedProject;
}) {
  const externalItems: ExternalLinkItem[] = project.externalLinks.map(
    (l, idx) => ({
      id: `${l.type}-${idx}`,
      label: l.label[locale],
      href: l.url,
      kind: l.type === "live" ? "demo" : l.type,
      primary: l.type === "live",
    }),
  );

  return (
    <article className="w-full" data-category="making">
      <SubpageParallaxStage
        eyebrow={
          <Link
            href={`/${locale}/pages/projects/`}
            className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{dict.about.projectsTitle}</span>
          </Link>
        }
        metaLine={
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-secondary">
            <span className="font-semibold text-ink">{project.domain}</span>
            <span aria-hidden="true">·</span>
            <span>{project.period}</span>
            <span aria-hidden="true">·</span>
            <span>{project.role}</span>
          </div>
        }
        title={project.title}
        description={project.description}
        dayVariant={toVariant(manifest["17"])}
        nightVariant={toVariant(manifest["18"])}
        categoryTone="making"
        lcpPriority
      />

      <OverlappingDeck>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 lg:col-span-8">
            <ArticleProse
              html={project.rendered.html}
              isTitleHidden
              {...dict.prose}
            />
          </div>

          <aside className="min-w-0 space-y-5 lg:col-span-4">
            {externalItems.length > 0 ? (
              <ExternalLinksBar
                heading={dict.about.externalResources}
                links={externalItems}
              />
            ) : (
              <div className="flex items-start gap-2.5 rounded-2xl border border-rim bg-canvas-subtle/50 p-4 text-xs text-ink-secondary">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-category" />
                <p className="leading-relaxed">{dict.about.privateNotice}</p>
              </div>
            )}

            <div className="rounded-2xl border border-rim bg-canvas-subtle/50 p-5 text-xs space-y-4">
              <div>
                <p className="font-mono text-xs font-semibold text-ink">
                  {dict.about.stackLabel}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink-secondary"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {project.backlinks.skills.length > 0 && (
                <div className="border-t border-rim pt-3 space-y-2">
                  <p className="font-mono text-xs text-ink-muted">
                    {dict.reader.relatedSkills}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.backlinks.skills.map((s) => (
                      <Link
                        key={s.slug}
                        href={s.href}
                        className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink hover:border-category"
                      >
                        <span>{s.title}</span>
                        <ArrowUpRight className="h-3 w-3 text-category" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {project.backlinks.entries.length > 0 && (
                <div className="border-t border-rim pt-3 space-y-2">
                  <p className="font-mono text-xs text-ink-muted">
                    {dict.about.evidenceEntries}
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {project.backlinks.entries.map((e) => (
                      <Link
                        key={e.slug}
                        href={e.href}
                        className="inline-flex min-h-9 items-center justify-between gap-2 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink hover:border-category"
                      >
                        <span className="truncate">{e.title}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-category" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </OverlappingDeck>
    </article>
  );
}

// ============================================================================
// 4. SkillsHubView & SkillDetailView
// ============================================================================

export function SkillsHubView({
  locale,
  dict,
  manifest,
  skills,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  skills: LoadedSkill[];
}) {
  return (
    <div className="w-full">
      <SubpageParallaxStage
        kicker={dict.about.skillsKicker}
        title={dict.about.skillsTitle}
        description={dict.about.skillsDesc}
        dayVariant={toVariant(manifest["19"])}
        nightVariant={toVariant(manifest["20"])}
        categoryTone="learning"
        lcpPriority
      />

      <OverlappingDeck>
        <ProfileSubNavBar locale={locale} dict={dict} active="skills" />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {skills.map((skill) => (
            <Link
              key={skill.slug}
              href={`/${locale}/pages/skills/${skill.slug}/`}
              className="group flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/50 p-6 transition-colors hover:border-accent"
            >
              <div>
                <p className="font-mono text-xs text-ink">{skill.code}</p>
                <h2 className="mt-2 font-serif text-xl font-semibold text-ink underline-offset-4 group-hover:underline">
                  {skill.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {skill.description}
                </p>
                <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-ink-secondary tabular-nums">
                  <span>
                    {dict.about.evidenceProjects}{" "}
                    {skill.backlinks.projects.length}
                  </span>
                  <span>
                    {dict.about.evidenceEntries}{" "}
                    {skill.backlinks.entries.length}
                  </span>
                </p>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-rim pt-3">
                {skill.tiers.production.slice(0, 4).map((tool) => (
                  <span
                    key={tool}
                    className="rounded border border-rim bg-surface px-2 py-0.5 font-mono text-xs text-ink-secondary"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </OverlappingDeck>
    </div>
  );
}

export function SkillDetailView({
  locale,
  dict,
  manifest,
  skill,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  skill: LoadedSkill;
}) {
  const tierGroups = [
    {
      key: "production",
      label: dict.about.tierProduction,
      items: skill.tiers.production,
    },
    {
      key: "personal",
      label: dict.about.tierPersonal,
      items: skill.tiers.personal,
    },
    {
      key: "learning",
      label: dict.about.tierLearning,
      items: skill.tiers.learning,
    },
  ];

  return (
    <article className="w-full" data-category="learning">
      <SubpageParallaxStage
        eyebrow={
          <Link
            href={`/${locale}/pages/skills/`}
            className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{dict.about.skillsTitle}</span>
          </Link>
        }
        metaLine={
          <div className="font-mono text-xs text-ink-secondary">
            {skill.code} · {skill.domainName}
          </div>
        }
        title={skill.title}
        description={skill.description}
        dayVariant={toVariant(manifest["19"])}
        nightVariant={toVariant(manifest["20"])}
        categoryTone="learning"
        lcpPriority
      />

      <OverlappingDeck>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="min-w-0 space-y-8 lg:col-span-8">
            {/* 3-Tier Contextual Stack (no proficiency bars/percentages) */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {tierGroups.map((tier) => (
                <div
                  key={tier.key}
                  className="rounded-2xl border border-rim bg-canvas-subtle/50 p-4"
                >
                  <p className="font-mono text-xs font-semibold text-ink">
                    {tier.label}
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {tier.items.map((tool) => (
                      <li
                        key={tool}
                        className="rounded-md border border-rim bg-surface px-2.5 py-1 font-mono text-xs text-ink"
                      >
                        {tool}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <ArticleProse
              html={skill.rendered.html}
              isTitleHidden
              {...dict.prose}
            />
          </div>

          <aside className="min-w-0 space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-rim bg-canvas-subtle/50 p-5 text-xs space-y-4">
              {skill.backlinks.projects.length > 0 && (
                <div className="space-y-2">
                  <p className="font-mono text-xs font-semibold text-ink">
                    {dict.about.evidenceProjects} (
                    {skill.backlinks.projects.length})
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {skill.backlinks.projects.map((p) => (
                      <Link
                        key={p.slug}
                        href={p.href}
                        className="inline-flex min-h-9 items-center justify-between gap-2 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink hover:border-category"
                      >
                        <span className="truncate">{p.title}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-category" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {skill.backlinks.entries.length > 0 && (
                <div className="border-t border-rim pt-3 space-y-2">
                  <p className="font-mono text-xs font-semibold text-ink">
                    {dict.about.evidenceEntries} (
                    {skill.backlinks.entries.length})
                  </p>
                  <div className="flex flex-col gap-1.5">
                    {skill.backlinks.entries.map((e) => (
                      <Link
                        key={e.slug}
                        href={e.href}
                        className="inline-flex min-h-9 items-center justify-between gap-2 rounded-lg border border-rim bg-surface px-3 py-1.5 text-xs text-ink hover:border-category"
                      >
                        <span className="truncate">{e.title}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-category" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </OverlappingDeck>
    </article>
  );
}

// ============================================================================
// 5. PrivacyView
// ============================================================================

export function PrivacyView({
  locale,
  dict,
  manifest,
  page,
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  page: LoadedStaticPage;
}) {
  return (
    <div className="w-full">
      <SubpageParallaxStage
        eyebrow={
          <Link
            href={`/${locale}/`}
            className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-ink-secondary hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>buenhyden</span>
          </Link>
        }
        kicker={dict.about.privacyKicker}
        title={page.title || dict.about.privacyTitle}
        description={page.description || dict.about.privacyDesc}
        dayVariant={toVariant(manifest["15"])}
        nightVariant={toVariant(manifest["16"])}
        categoryTone="daily"
        lcpPriority
      />

      <OverlappingDeck>
        <ArticleProse html={page.rendered.html} isTitleHidden {...dict.prose} />
      </OverlappingDeck>
    </div>
  );
}
