"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, ArrowUpRight, Lock, Mail } from "lucide-react";
import {
  AppLink as Link,
  ContactChannelsCard,
  ExternalLinksBar,
  FilterChipBar,
  OverlappingDeck,
  SubpageParallaxStage,
  useUrlSyncedFacetState,
  type ContactChannelItem,
  type ExternalLinkItem,
} from "@buenhyden/design-system";
import type { BlogDictionary } from "@/i18n/types";
import type {
  ImageManifest,
  ImageManifestEntry,
  LoadedExperience,
  LoadedProject,
  LoadedSkill,
  LoadedStaticPage,
  LocaleCode,
} from "@/lib/content-loader";

function toVariant(entry?: ImageManifestEntry) {
  if (!entry) return undefined;
  return {
    src: entry.src,
    webpSrcSet: entry.webpSrcSet || undefined,
    avifSrcSet: entry.avifSrcSet || undefined,
    blurDataURL: entry.blurDataURL,
  };
}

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
    <nav
      aria-label={dict.nav.aboutSectionHeading}
      className="mb-8 flex flex-wrap gap-2 border-b border-rim pb-4"
    >
      {items.map((item) => (
        <Link
          key={item.id}
          href={item.href}
          aria-current={active === item.id ? "page" : undefined}
          className={`inline-flex min-h-10 items-center rounded-xl border px-4 py-2 text-xs font-medium transition-colors ${
            active === item.id
              ? "border-accent bg-accent-soft text-accent"
              : "border-rim bg-surface text-ink-secondary hover:border-accent hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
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
}: {
  locale: LocaleCode;
  dict: BlogDictionary;
  manifest: ImageManifest;
  page: LoadedStaticPage;
  emailParts: { user: string; domain: string; tld: string };
}) {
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
            label: "Email",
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
            <div
              className="reader-article-prose ds-prose"
              dangerouslySetInnerHTML={{ __html: page.rendered.html }}
            />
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
                  <button
                    type="button"
                    onClick={() => setEmailRevealed(true)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-rim bg-surface px-3 py-1.5 font-mono text-xs font-medium text-ink transition-colors hover:border-accent"
                  >
                    <Mail className="h-3.5 w-3.5 text-accent" />
                    <span>{dict.about.revealEmailLabel}</span>
                  </button>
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

  const filtered = useMemo(() => {
    if (state.track === "all") return experiences;
    return experiences.filter((e) => e.track === state.track);
  }, [experiences, state.track]);

  const trackLabel = (track: LoadedExperience["track"]) => {
    if (track === "career") return dict.about.trackCareer;
    if (track === "personal") return dict.about.trackPersonal;
    return dict.about.trackStudy;
  };

  return (
    <div className="w-full">
      <SubpageParallaxStage
        kicker={dict.about.experiencesKicker}
        title={page.title || dict.about.experiencesTitle}
        description={page.description || dict.about.experiencesDesc}
        dayVariant={toVariant(manifest["15"])}
        nightVariant={toVariant(manifest["16"])}
        categoryTone="daily"
        lcpPriority
      />

      <OverlappingDeck>
        <ProfileSubNavBar locale={locale} dict={dict} active="experiences" />

        <div className="mb-8">
          <FilterChipBar
            label={dict.about.experiencesTitle}
            allLabel={dict.about.trackAll}
            selectedIds={state.track === "all" ? [] : [state.track]}
            onClearAll={() => updateFacets({ track: "all" }, false)}
            onToggle={(next) =>
              updateFacets(
                { track: state.track === next ? "all" : next },
                false,
              )
            }
            options={[
              {
                id: "career",
                label: dict.about.trackCareer,
                count: experiences.filter((e) => e.track === "career").length,
              },
              {
                id: "personal",
                label: dict.about.trackPersonal,
                count: experiences.filter((e) => e.track === "personal").length,
              },
              {
                id: "study",
                label: dict.about.trackStudy,
                count: experiences.filter((e) => e.track === "study").length,
              },
            ]}
          />
        </div>

        <div className="space-y-6">
          {filtered.map((exp) => (
            <section
              key={exp.id}
              id={exp.id}
              className="rounded-2xl border border-rim bg-canvas-subtle/50 p-6 sm:p-7"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="rounded-md border border-rim bg-surface px-2.5 py-0.5 text-accent">
                  {trackLabel(exp.track)}
                </span>
                <span className="text-ink-muted">{exp.workingPeriod}</span>
              </div>
              <h2 className="mt-3 font-serif text-xl font-semibold text-ink">
                {exp.company}
              </h2>
              <p className="mt-1 text-sm font-medium text-ink-secondary">
                {exp.designation}
              </p>
              <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink">
                {exp.responsibilities.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>

              {exp.backlinks.projects.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2 border-t border-rim pt-4">
                  {exp.backlinks.projects.map((p) => (
                    <Link
                      key={p.slug}
                      href={p.href}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-rim bg-surface px-3 py-1 font-mono text-xs text-ink hover:border-accent"
                    >
                      <span>{p.title}</span>
                      <ArrowUpRight className="h-3 w-3 text-accent" />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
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
  const { state, updateFacets } = useUrlSyncedFacetState({
    domain: "all",
    visibility: "all",
  });

  const domains = useMemo(
    () => Array.from(new Set(projects.map((p) => p.domain))).sort(),
    [projects],
  );

  const featured = useMemo(
    () =>
      projects
        .filter((p) => typeof p.featuredRank === "number")
        .sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99)),
    [projects],
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (state.domain !== "all" && p.domain !== state.domain) return false;
      if (state.visibility === "public" && p.externalLinks.length === 0)
        return false;
      if (state.visibility === "enterprise" && p.externalLinks.length > 0)
        return false;
      return true;
    });
  }, [projects, state.domain, state.visibility]);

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
        {state.domain === "all" &&
          state.visibility === "all" &&
          featured.length > 0 && (
            <section className="mb-10">
              <p className="mb-4 font-mono text-xs text-accent">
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
                      <span className="text-accent">{proj.domain}</span>
                      <span className="tabular-nums">{proj.period}</span>
                    </div>
                    <h2 className="mt-2 font-serif text-lg font-semibold text-ink group-hover:text-accent">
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

        {/* Domain & Visibility Filters */}
        <div className="mb-8 space-y-3">
          <FilterChipBar
            label={dict.about.projectsTitle}
            allLabel={dict.about.allDomains}
            selectedIds={state.domain === "all" ? [] : [state.domain]}
            onClearAll={() => updateFacets({ domain: "all" }, false)}
            onToggle={(val) =>
              updateFacets(
                { domain: state.domain === val ? "all" : val },
                false,
              )
            }
            options={domains.map((d) => ({
              id: d,
              label: d,
              count: projects.filter((p) => p.domain === d).length,
            }))}
          />
          <FilterChipBar
            label="Project visibility"
            allLabel={dict.about.allVisibility}
            selectedIds={state.visibility === "all" ? [] : [state.visibility]}
            onClearAll={() => updateFacets({ visibility: "all" }, false)}
            onToggle={(val) =>
              updateFacets(
                { visibility: state.visibility === val ? "all" : val },
                false,
              )
            }
            options={[
              { id: "public", label: dict.about.publicOnly },
              { id: "enterprise", label: dict.about.enterpriseOnly },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filtered.map((proj) => (
            <Link
              key={proj.slug}
              href={`/${locale}/pages/projects/${proj.slug}/`}
              className="group flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/40 p-5 transition-colors hover:border-accent"
            >
              <div>
                <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-muted">
                  <span className="text-accent">{proj.domain}</span>
                  <span>{proj.period}</span>
                </div>
                <h3 className="mt-2 font-serif text-base font-semibold text-ink group-hover:text-accent">
                  {proj.title}
                </h3>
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
            className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-category hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{dict.about.projectsTitle}</span>
          </Link>
        }
        metaLine={
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-secondary">
            <span className="font-semibold text-category">
              {project.domain}
            </span>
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
            <div
              className="reader-article-prose ds-prose"
              dangerouslySetInnerHTML={{ __html: project.rendered.html }}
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
                  Stack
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

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {skills.map((skill) => (
            <Link
              key={skill.slug}
              href={`/${locale}/pages/skills/${skill.slug}/`}
              className="group flex flex-col justify-between rounded-2xl border border-rim bg-canvas-subtle/50 p-6 transition-colors hover:border-accent"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-xs text-ink-muted">
                  <span className="text-accent">{skill.code}</span>
                  <span>
                    {skill.backlinks.projects.length}{" "}
                    {dict.about.evidenceProjects}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-xl font-semibold text-ink group-hover:text-accent">
                  {skill.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                  {skill.description}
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
            className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-category hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{dict.about.skillsTitle}</span>
          </Link>
        }
        metaLine={
          <div className="font-mono text-xs text-category">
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
                  <p className="font-mono text-xs font-semibold text-category">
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

            <div
              className="reader-article-prose ds-prose"
              dangerouslySetInnerHTML={{ __html: skill.rendered.html }}
            />
          </div>

          <aside className="min-w-0 space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-rim bg-canvas-subtle/50 p-5 text-xs space-y-4">
              {skill.backlinks.projects.length > 0 && (
                <div className="space-y-2">
                  <p className="font-mono text-xs font-semibold text-category">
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
                  <p className="font-mono text-xs font-semibold text-category">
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
            className="inline-flex min-h-9 items-center gap-1.5 font-mono text-xs text-accent hover:text-ink"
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
        <div
          className="reader-article-prose ds-prose max-w-[68ch]"
          dangerouslySetInnerHTML={{ __html: page.rendered.html }}
        />
      </OverlappingDeck>
    </div>
  );
}
