import { AboutMeExperiences } from "@/components/features/about/AboutMeExperiences";
import {
  AboutMeProjects,
  orderAboutProjects,
  type AboutProject,
} from "@/components/features/about/AboutMeProjects";
import { AboutMeSkills } from "@/components/features/about/AboutMeSkills";
import ContactForm from "@/components/features/engagement/ContactForm";
import { AboutSurface } from "@/components/surfaces/about/AboutSurface";
import { AboutProjectsIndexSurface } from "@/components/surfaces/about/AboutProjectsIndexSurface";
import type { LanguageCode, LocalizedString } from "@/lib/config/site-config";
import { getLocalizedString } from "@/lib/config/localized";
import { loadSiteConfig } from "@/lib/config/site-config-loader";
import {
  extractAboutLandingBio,
  getAboutLandingSectionLinks,
  getAboutSurfaceCopy,
  normalizeAboutExperiences,
  normalizeAboutSectionAnchor,
  normalizeAboutSkillCategories,
} from "@/lib/content/about";
import { selectAboutProjects } from "@/lib/content/about-projects";
import { isSelected } from "@/lib/content/editorial-selection";
import {
  renderCurrentAboutBody,
  renderCurrentProjectsBody,
} from "@/lib/content/current-link-context";
import {
  getRouteMap,
  getSectionLanding,
  getSectionPosts,
  type RouteNode,
} from "@/lib/posts";
import { buildPictureSources } from "@/lib/media/image-optimization";
import { existsSync } from "node:fs";
import { resolve, sep } from "node:path";
import type { ReactNode } from "react";
import {
  buildCollectionPageJsonLd,
  buildWebPageJsonLd,
  schemaUrl,
} from "@/lib/json-ld";
import { parseFragment, type DefaultTreeAdapterMap } from "parse5";

export function resolveLocalProfileImage(value?: string) {
  if (!value?.startsWith("/") || value.startsWith("//")) return undefined;

  const publicRoot = resolve(process.cwd(), "public");
  const imagePath = resolve(publicRoot, `.${value}`);
  const staysInPublic =
    imagePath === publicRoot || imagePath.startsWith(`${publicRoot}${sep}`);

  if (!staysInPublic || !existsSync(imagePath)) return undefined;

  // The profile slot is 192 CSS px; serve the build's optimized derivative
  // (sharp output, metadata stripped) instead of the multi-megabyte source.
  const derivative = buildPictureSources(
    value,
    loadSiteConfig().params.imageOptimization ?? {},
  ).find(({ srcSet }) => existsSync(resolve(publicRoot, `.${srcSet}`)));
  return derivative?.srcSet ?? value;
}

/** The about landing's direct child routes (list or single pages) in one language, under the editorial profile. */
export function selectAboutBranchNodes(
  nodes: readonly RouteNode[],
  lang: string,
): RouteNode[] {
  return nodes.filter(
    (node) =>
      node.segments[0] === "about" &&
      node.segments.length === 2 &&
      node.lang === lang &&
      isSelected(node),
  );
}

/**
 * The visible order of an authored Projects index: each selected project in the
 * order the manuscript links it. Unlinked or unselected entries are left out, so
 * ListItem.position always matches what the reader sees.
 */
export function manuscriptProjectOrder<T extends { detailHref: string }>(
  html: string,
  projects: readonly T[],
): T[] {
  const byHref = new Map(
    projects.map((project) => [project.detailHref, project]),
  );
  const ordered: T[] = [];
  for (const [, href] of html.matchAll(/<a\s[^>]*?\bhref="([^"]+)"/giu)) {
    const project = byHref.get(href);
    if (project && !ordered.includes(project)) ordered.push(project);
  }
  return ordered;
}

export async function renderAboutProjectsIndexPage(lang: LanguageCode) {
  const siteConfig = loadSiteConfig();
  const copy = getAboutSurfaceCopy(lang);
  const allPosts = await getSectionPosts("about", {
    lang,
  });
  const projects = selectAboutProjects(allPosts);
  const projectsHub = getSectionLanding("about", {
    lang,
    slug: ["projects"],
  });
  const landingBody = projectsHub
    ? await renderCurrentProjectsBody(lang)
    : null;
  const title = String(projectsHub?.meta.title || copy.projectsTitle);
  const description = String(
    projectsHub?.meta.description ||
      projectsHub?.meta.summary ||
      (lang === "ko"
        ? "구현 과정과 결과를 함께 남긴 작업 기록입니다."
        : "Selected work with implementation notes and evidence."),
  );
  const prefix =
    lang === siteConfig.params.defaultLanguageCode ? "" : `/${lang}`;
  // One visible list: the manuscript's when it links every selected project.
  const manuscriptOrder = landingBody
    ? manuscriptProjectOrder(landingBody.html, projects)
    : [];
  const manuscriptListsAll =
    projects.length > 0 && manuscriptOrder.length === projects.length;

  return (
    <AboutProjectsIndexSurface
      structuredData={buildCollectionPageJsonLd({
        title,
        description,
        baseUrl: siteConfig.baseURL,
        path: `${prefix}/about/projects/`,
        language: lang,
        entries: (manuscriptListsAll
          ? manuscriptOrder
          : orderAboutProjects(projects)
        ).map((project) => ({
          title: project.title,
          href: project.detailHref,
        })),
        breadcrumbs: [
          { label: lang === "ko" ? "홈" : "Home", href: `${prefix}/` },
          {
            label: lang === "ko" ? "소개" : "About",
            href: `${prefix}/about/`,
          },
          { label: title, href: `${prefix}/about/projects/` },
        ],
      })}
      language={lang}
      title={title}
      description={description}
      projects={projects}
      copy={copy}
      landingBody={landingBody}
      showProjectRows={!manuscriptListsAll}
    />
  );
}

function clampAboutCopy(value: string | undefined, maxLength = 180) {
  if (!value) return undefined;

  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length <= maxLength) return normalized;

  const sliced = normalized.slice(0, maxLength);
  const lastWhitespace = sliced.lastIndexOf(" ");
  const safeSlice =
    lastWhitespace > Math.floor(maxLength * 0.6)
      ? sliced.slice(0, lastWhitespace)
      : sliced;

  return `${safeSlice.trim()}…`;
}

function normalizeComparableText(value: string | undefined) {
  return value
    ?.toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .trim();
}

function isRedundantSummary(left?: string, right?: string) {
  const normalizedLeft = normalizeComparableText(left);
  const normalizedRight = normalizeComparableText(right);

  if (!normalizedLeft || !normalizedRight) return false;
  return (
    normalizedLeft === normalizedRight ||
    normalizedLeft.includes(normalizedRight) ||
    normalizedRight.includes(normalizedLeft)
  );
}

export async function renderAboutLandingPage(lang: LanguageCode) {
  const siteConfig = loadSiteConfig();
  const isKo = lang === "ko";
  const aboutConfig = siteConfig.params.about ?? {};
  const landing = getSectionLanding("about", {
    lang,
  });
  const currentBody = await renderCurrentAboutBody(lang);
  const landingHtml = currentBody?.html ?? null;
  const allPosts = await getSectionPosts("about", {
    lang,
  });

  const aboutLanguage = isKo ? "ko" : "en";
  const copy = getAboutSurfaceCopy(aboutLanguage);
  const defaultLang = siteConfig.params.defaultLanguageCode;
  const localizeUrl = (path: string) => {
    if (path.startsWith("#")) return path;
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    return lang === defaultLang ? normalizedPath : `/${lang}${normalizedPath}`;
  };
  const routeMap = getRouteMap();
  const aboutBranchNodes = selectAboutBranchNodes(
    Object.values(routeMap),
    lang,
  );
  const discoveredLinks = getAboutLandingSectionLinks(aboutBranchNodes);
  const sectionLinkMap = new Map(
    discoveredLinks.map((item) => [item.href, item] as const),
  );
  const fallbackLinks = [
    {
      href: "#projects",
      title: sectionLinkMap.get("#projects")?.title || copy.projectsTitle,
      description: sectionLinkMap.get("#projects")?.description || "",
    },
    {
      href: "#experiences",
      title: sectionLinkMap.get("#experiences")?.title || copy.experiencesTitle,
      description: sectionLinkMap.get("#experiences")?.description || "",
    },
    {
      href: "#skills",
      title: sectionLinkMap.get("#skills")?.title || copy.skillsTitle,
      description: sectionLinkMap.get("#skills")?.description || "",
    },
  ];

  const mergedLinks = new Map<string, (typeof fallbackLinks)[number]>();
  // 1. Start with fallbacks
  for (const item of fallbackLinks) {
    mergedLinks.set(item.href, item);
  }

  // 2. Overwrite/add with discovered links from content (often more descriptive)
  for (const item of discoveredLinks) {
    mergedLinks.set(item.href, item);
  }

  const featuredLinks =
    aboutConfig.featuredLinks && aboutConfig.featuredLinks.length > 0
      ? aboutConfig.featuredLinks
          .map((href) => {
            const anchor = normalizeAboutSectionAnchor(href);
            if (anchor) return anchor;

            // Try exact match in mergedLinks first
            if (mergedLinks.has(href)) return href;

            // Try localized match if it's a known sub-page slug
            const slug = href.replace(/^\/about\//, "").replace(/\/$/, "");
            const subPageNode = aboutBranchNodes.find(
              (n) => n.segments[1] === slug,
            );
            if (subPageNode) return subPageNode.routePath;

            // Fallback to localizeUrl
            return localizeUrl(href);
          })
          .filter((href): href is string => Boolean(href))
      : Array.from(mergedLinks.keys());

  // Deduplicate featured links while preserving order
  const uniqueFeaturedLinks = Array.from(new Set(featuredLinks));

  const sectionLinks = uniqueFeaturedLinks
    .map((href) => mergedLinks.get(href))
    .filter((item): item is (typeof fallbackLinks)[number] => Boolean(item));

  const profile = siteConfig.params.profile;
  const landingBio = extractAboutLandingBio(
    currentBody?.plainText ?? "",
    undefined,
  );
  const rawSubtitle = profile?.subtitle;
  const resolvedSubtitle =
    typeof rawSubtitle === "object" && rawSubtitle !== null
      ? getLocalizedString(rawSubtitle as LocalizedString, lang)
      : typeof rawSubtitle === "string"
        ? rawSubtitle
        : undefined;
  const profileBio = clampAboutCopy(resolvedSubtitle);
  const rawTitle = profile?.title;
  const profileTitle = (() => {
    if (rawTitle) {
      if (typeof rawTitle === "object" && rawTitle !== null) {
        return getLocalizedString(rawTitle as LocalizedString, lang);
      }
      return rawTitle as string;
    }
    const title = siteConfig.title;
    if (typeof title === "string") return title;
    return title[lang] || title.default || "About Me";
  })();
  const profileImageTitle =
    typeof profile?.imageTitle === "object" && profile.imageTitle !== null
      ? getLocalizedString(profile.imageTitle as LocalizedString, lang)
      : profile?.imageTitle;
  const profileSocials = {
    github: siteConfig.params.socialIcons?.find(
      (item: { name: string; url: string }) => item.name === "github",
    )?.url,
    linkedin: siteConfig.params.socialIcons?.find(
      (item: { name: string; url: string }) => item.name === "linkedin",
    )?.url,
    email: siteConfig.params.socialIcons
      ?.find((item: { name: string; url: string }) => item.name === "email")
      ?.url?.replace("mailto:", ""),
  };
  const heroSource = landingBio || profileBio;
  const heroDescription = isRedundantSummary(heroSource, landingBio)
    ? undefined
    : heroSource || String(landing?.meta.description || "");

  const projects: AboutProject[] = selectAboutProjects(allPosts);

  const projectsHub = getSectionLanding("about", {
    lang,
    slug: ["projects"],
  });
  const experiencesPage = getSectionLanding("about", {
    lang,
    slug: ["experiences"],
  });
  const skillsPage = getSectionLanding("about", {
    lang,
    slug: ["skills"],
  });
  const experiences = normalizeAboutExperiences(
    experiencesPage?.meta.experiences,
  );
  const skillCategoryNodes = Object.values(routeMap).filter(
    (node) =>
      node.segments[0] === "about" &&
      node.segments[1] === "skills" &&
      node.segments.length === 3 &&
      node.lang === lang,
  );
  const rawSkillCategories = skillCategoryNodes
    .map((node) => {
      const catPage = getSectionLanding("about", {
        lang,
        slug: ["skills", node.segments[2]],
      });
      if (!catPage) return null;
      const w = catPage.meta.weight;
      return {
        name: catPage.meta.title,
        weight: typeof w === "number" ? w : 999,
        skills: catPage.meta.skills ?? catPage.meta.skill_categories,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.weight - b.weight);
  const skillCategories = normalizeAboutSkillCategories(rawSkillCategories);
  const projectsTitle = String(
    projectsHub?.meta.title ||
      sectionLinkMap.get("#projects")?.title ||
      copy.projectsTitle,
  );
  const projectsDescription = String(
    projectsHub?.meta.description ||
      projectsHub?.meta.summary ||
      sectionLinkMap.get("#projects")?.description ||
      "",
  );
  const experiencesTitle = String(
    experiencesPage?.meta.title ||
      sectionLinkMap.get("#experiences")?.title ||
      copy.experiencesTitle,
  );
  const experiencesDescription = String(
    experiencesPage?.meta.description ||
      experiencesPage?.meta.summary ||
      sectionLinkMap.get("#experiences")?.description ||
      "",
  );
  const skillsTitle = String(
    skillsPage?.meta.title ||
      sectionLinkMap.get("#skills")?.title ||
      copy.skillsTitle,
  );
  const skillsDescription = String(
    skillsPage?.meta.description ||
      skillsPage?.meta.summary ||
      sectionLinkMap.get("#skills")?.description ||
      "",
  );

  const bodyFallback = landingBio;
  const overviewProseClassName =
    "notebook-prose prose prose-slate max-w-[65ch] wrap-break-word text-panel-foreground prose-headings:text-foreground prose-p:text-foreground/82 prose-li:text-foreground/82 prose-a:text-primary prose-strong:font-bold prose-strong:text-foreground/90 dark:prose-invert";
  const bodySection =
    aboutConfig.showLandingBody !== false ? (
      landingHtml ? (
        <section
          key="about-body"
          data-family="about"
          data-family-variant="reading"
          data-family-label="Overview"
          className="border-y border-border/75 py-8 md:py-10"
        >
          <div
            className={overviewProseClassName}
            dangerouslySetInnerHTML={{ __html: landingHtml }}
          />
        </section>
      ) : bodyFallback ? (
        <section
          key="about-body-fallback"
          data-family="about"
          data-family-variant="reading"
          data-family-label="Overview"
          className="border-y border-border/75 py-8 md:py-10"
        >
          <p className="max-w-[65ch] text-base leading-8 text-foreground/72 md:text-lg">
            {bodyFallback}
          </p>
        </section>
      ) : null
    ) : null;

  const skillsSection =
    skillCategories.length > 0 ? (
      <AboutMeSkills
        key="about-skills"
        categories={skillCategories}
        copy={copy}
        title={skillsTitle}
        description={skillsDescription}
      />
    ) : null;

  const experiencesSection =
    experiences.length > 0 ? (
      <AboutMeExperiences
        key="about-experiences"
        experiences={experiences}
        copy={copy}
        title={experiencesTitle}
        description={experiencesDescription}
      />
    ) : null;

  const projectsSection =
    projects.length > 0 ? (
      <AboutMeProjects
        key="about-projects"
        projects={projects}
        copy={copy}
        title={projectsTitle}
        description={projectsDescription}
      />
    ) : null;

  // The page introduction and profile annotation stay first; configuration
  // orders the available sections after the hero without hiding content.
  const moduleSections = {
    body: bodySection,
    skills: skillsSection,
    experiences: experiencesSection,
    projects: projectsSection,
  };
  const sections = Array.from(
    new Set([
      ...(aboutConfig.moduleOrder ?? []),
      "body",
      "skills",
      "experiences",
      "projects",
    ]),
  )
    .filter(
      (module): module is keyof typeof moduleSections => module !== "profile",
    )
    .map((module) => moduleSections[module])
    .filter(Boolean) as ReactNode[];
  // The contact form is client-only and renders nothing without api.
  if (siteConfig.engagement?.turnstileSiteKey) {
    sections.push(
      <ContactForm
        key="contact"
        config={siteConfig.engagement}
        language={lang}
      />,
    );
  }

  const bodyIds = new Set<string>();
  if (aboutConfig.showLandingBody !== false && landingHtml) {
    const collectIds = (node: DefaultTreeAdapterMap["node"]) => {
      if ("attrs" in node) {
        const id = node.attrs.find(
          (attribute) => attribute.name === "id",
        )?.value;
        if (id) bodyIds.add(id);
      }
      if ("childNodes" in node) node.childNodes.forEach(collectIds);
    };
    collectIds(parseFragment(landingHtml));
  }

  return (
    <AboutSurface
      structuredData={{
        ...buildWebPageJsonLd(
          {
            title: landing?.meta.title || "About Me",
            description: heroDescription,
            baseUrl: siteConfig.baseURL,
            path: `${lang === siteConfig.params.defaultLanguageCode ? "" : `/${lang}`}/about/`,
            language: lang,
          },
          "AboutPage",
        ),
        ...(profile?.enabled !== false && profileTitle
          ? {
              about: {
                "@type": "Person",
                "@id": schemaUrl(siteConfig.baseURL, "/#person"),
                name: profileTitle,
                sameAs: [profileSocials.github, profileSocials.linkedin].filter(
                  (url): url is string =>
                    typeof url === "string" && /^https?:\/\//i.test(url),
                ),
              },
            }
          : {}),
      }}
      isKo={isKo}
      title={landing?.meta.title || "About Me"}
      description={heroDescription}
      landingHtml={null}
      showLandingBody={false}
      profile={
        profile?.enabled === false
          ? undefined
          : {
              imageUrl: resolveLocalProfileImage(
                profile?.imageUrl || "/avatar/editorial-avatar.png",
              ),
              title: profileTitle,
              imageTitle: profileImageTitle,
              subtitle: profileBio,
              imageWidth: profile?.imageWidth,
              imageHeight: profile?.imageHeight,
            }
      }
      profileSocials={profileSocials}
      sectionLinks={sectionLinks.filter((item) => {
        if (item.href.startsWith("#") && bodyIds.has(item.href.slice(1)))
          return true;
        if (item.href === "#projects") return Boolean(projectsSection);
        if (item.href === "#experiences") return Boolean(experiencesSection);
        if (item.href === "#skills") return Boolean(skillsSection);
        return true;
      })}
      sections={sections}
    />
  );
}
