import type { AboutModule, LanguageCode } from "@/lib/config/site-config";

export type AboutLanguage = Extract<LanguageCode, "en" | "ko">;

export interface AboutSkillItem {
  name: string;
  icon?: string;
  description?: string;
}

export interface AboutSkillCategory {
  name: string;
  items: AboutSkillItem[];
}

export interface AboutExperience {
  company: string;
  designation: string;
  duration: string;
  logo?: string;
  responsibilities: string[];
}

export interface AboutSectionNavItem {
  href: string;
  title: string;
  description: string;
}

export const ABOUT_SECTION_IDS = ["projects", "experiences", "skills"] as const;

export type AboutSectionId = (typeof ABOUT_SECTION_IDS)[number];

export interface AboutSurfaceCopy {
  projectsBadge: string;
  projectsTitle: string;
  projectsDescription: string;
  projectsEmpty: string;
  projectCategoriesLabel: string;
  projectCategoryFallback: string;
  projectExploreLabel: string;
  projectExternalLabel: string;
  projectLinksLabel: string;
  experiencesBadge: string;
  experiencesTitle: string;
  experiencesDescription: string;
  skillsBadge: string;
  skillsTitle: string;
  skillsDescription: string;
}

const aboutModuleDefaults: AboutModule[] = [
  "profile",
  "body",
  "skills",
  "experiences",
  "projects",
];

function stripFrontmatter(markdown: string): string {
  if (!markdown.startsWith("---")) return markdown;

  const closingIndex = markdown.indexOf("\n---", 3);
  if (closingIndex === -1) return markdown;

  return markdown.slice(closingIndex + 4).trim();
}

function normalizeInlineMarkdown(value: string): string {
  return value
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_~>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractAboutLandingBio(
  markdown: string,
  fallback?: string,
  maxLength = 220,
): string | undefined {
  const stripped = stripFrontmatter(markdown);
  const paragraphs = stripped
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0)
    .filter(
      (block) =>
        !block.startsWith("#") &&
        !block.startsWith("|") &&
        !block.startsWith("- ") &&
        !block.startsWith("* ") &&
        !block.startsWith(":"),
    )
    .map(normalizeInlineMarkdown)
    .filter((block) => block.length > 0);

  const combined = paragraphs.slice(0, 2).join(" ");
  const candidate = combined || fallback;
  if (!candidate) return undefined;
  if (candidate.length <= maxLength) return candidate;

  const sliced = candidate.slice(0, maxLength);
  const lastWhitespace = sliced.lastIndexOf(" ");
  return `${(lastWhitespace > 120 ? sliced.slice(0, lastWhitespace) : sliced).trim()}…`;
}

type RawExperience = {
  company?: unknown;
  designation?: unknown;
  duration?: unknown;
  working_period?: unknown;
  logo?: unknown;
  responsibilities?: unknown;
};

type RawSkillCategory = {
  name?: unknown;
  items?: unknown;
  skills?: unknown;
};

type RawSkillItem = {
  name?: unknown;
  icon?: unknown;
  description?: unknown;
};

type AboutSectionLinkSource = {
  href?: unknown;
  title?: unknown;
  description?: unknown;
  summary?: unknown;
  slug?: unknown;
  weight?: unknown;
  date?: unknown;
};

type AboutSectionPostSource = {
  segments?: unknown;
  slugSegments?: unknown;
  routePath?: unknown;
  urlPath?: unknown;
  meta?: unknown;
};

function normalizeString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function toDisplayTitle(value: unknown, fallbackSlug?: string): string {
  const normalized = normalizeString(value);
  if (normalized) return normalized;
  if (!fallbackSlug) return "About";

  return fallbackSlug
    .split("-")
    .filter((segment) => segment.length > 0)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(" ");
}

function normalizeWeight(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim();
    if (normalized.length === 0 || normalized.toLowerCase() === "none") {
      return undefined;
    }

    const parsed = Number(normalized);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return undefined;
}

function toComparableTime(value: unknown): number {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? 0 : value.getTime();
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function compareAboutDates(left: unknown, right: unknown): number {
  const leftTime = toComparableTime(left);
  const rightTime = toComparableTime(right);

  if (leftTime === rightTime) return 0;
  if (leftTime === 0) return 1;
  if (rightTime === 0) return -1;

  return rightTime - leftTime;
}

function normalizeAboutSectionId(value: unknown): AboutSectionId | undefined {
  const normalized = normalizeString(value)?.toLowerCase();
  if (!normalized) return undefined;

  return ABOUT_SECTION_IDS.find((sectionId) => sectionId === normalized);
}

export function normalizeAboutSectionAnchor(
  value: unknown,
): `#${AboutSectionId}` | undefined {
  const normalized = normalizeString(value);
  if (!normalized) return undefined;

  if (normalized.startsWith("#")) {
    const sectionId = normalizeAboutSectionId(normalized.slice(1));
    return sectionId ? `#${sectionId}` : undefined;
  }

  const normalizedPath = normalized.startsWith("/")
    ? normalized
    : `/${normalized}`;
  const segments = normalizedPath
    .replace(/\/+/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .filter((segment) => segment.length > 0)
    .map((segment) => segment.toLowerCase());

  const routeSegments =
    segments[0] === "ko" || segments[0] === "en" ? segments.slice(1) : segments;

  const targetSection =
    routeSegments[0] === "about" ? routeSegments[1] : routeSegments[0];
  const sectionId = normalizeAboutSectionId(targetSection);

  return sectionId ? `#${sectionId}` : undefined;
}

function resolveAboutSectionDescription(source: {
  description?: unknown;
  summary?: unknown;
}): string {
  return (
    normalizeString(source.description) || normalizeString(source.summary) || ""
  );
}

export function getAboutSectionNavLabel(lang: LanguageCode): string {
  return lang === "ko" ? "소개 섹션 둘러보기" : "Browse About sections";
}

export function getAboutSectionCtaLabel(lang: LanguageCode): string {
  return lang === "ko" ? "보기" : "Open";
}

export function getAboutSurfaceCopy(lang: AboutLanguage): AboutSurfaceCopy {
  if (lang === "ko") {
    return {
      projectsBadge: "프로젝트",
      projectsTitle: "프로젝트",
      projectsDescription:
        "프로젝트 결과물과 인프라 아키텍처 문서를 한곳에 모았습니다.",
      projectsEmpty: "아직 공개된 프로젝트가 없습니다.",
      projectCategoriesLabel: "프로젝트 분류",
      projectCategoryFallback: "일반",
      projectExploreLabel: "보기",
      projectExternalLabel: "외부 링크",
      projectLinksLabel: "{title} 관련 링크",
      experiencesBadge: "경력",
      experiencesTitle: "경력",
      experiencesDescription:
        "플랫폼 엔지니어링, SRE, AI 개발 중심의 실무 경험을 정리했습니다.",
      skillsBadge: "기술",
      skillsTitle: "기술",
      skillsDescription:
        "인프라, 백엔드, Observability, 웹, AI 영역의 핵심 기술을 정리했습니다.",
    };
  }

  return {
    projectsBadge: "Projects",
    projectsTitle: "Projects",
    projectsDescription:
      "Selected projects with implementation notes and related external work.",
    projectsEmpty: "No projects are available yet.",
    projectCategoriesLabel: "Project categories",
    projectCategoryFallback: "General",
    projectExploreLabel: "Open",
    projectExternalLabel: "External link",
    projectLinksLabel: "{title} links",
    experiencesBadge: "Career",
    experiencesTitle: "Experiences",
    experiencesDescription:
      "Experience in platform engineering, reliability, and AI delivery.",
    skillsBadge: "Skills",
    skillsTitle: "Skills",
    skillsDescription:
      "Core tools across infrastructure, backend, observability, modern web, and AI.",
  };
}

export function buildAboutSectionLinks(
  value: AboutSectionLinkSource[],
): AboutSectionNavItem[] {
  return value
    .filter((item) => typeof item === "object" && item !== null)
    .filter((item) => {
      const href = normalizeString(item.href);
      return Boolean(href);
    })
    .map((item) => {
      const href = normalizeString(item.href)!;
      const slug = normalizeAboutSectionId(item.slug) || "projects";
      return {
        href,
        title: toDisplayTitle(item.title, slug),
        description: resolveAboutSectionDescription(item),
        slug,
        weight: normalizeWeight(item.weight),
        date: item.date,
      };
    })
    .sort((left, right) => {
      if (
        left.weight != null &&
        right.weight != null &&
        left.weight !== right.weight
      ) {
        return left.weight - right.weight;
      }
      if (left.weight != null && right.weight == null) return -1;
      if (left.weight == null && right.weight != null) return 1;

      const titleResult = left.title.localeCompare(right.title);
      if (titleResult !== 0) return titleResult;

      const dateResult = compareAboutDates(left.date, right.date);
      if (dateResult !== 0) return dateResult;

      return left.slug.localeCompare(right.slug);
    })
    .map(({ href, title, description }) => ({ href, title, description }));
}

export function getAboutLandingSectionLinks(
  value: AboutSectionPostSource[],
): AboutSectionNavItem[] {
  const directChildren = value
    .filter((item) => typeof item === "object" && item !== null)
    .map((item) => {
      const slugSegments = Array.isArray(item.slugSegments)
        ? item.slugSegments
        : Array.isArray(item.segments)
          ? item.segments.slice(1)
          : [];

      return {
        ...item,
        slugSegments,
      };
    })
    .filter((item) => item.slugSegments.length === 1)
    .map((item) => {
      const meta =
        typeof item.meta === "object" && item.meta !== null
          ? (item.meta as Record<string, unknown>)
          : {};
      const slug =
        Array.isArray(item.slugSegments) &&
        typeof item.slugSegments[0] === "string"
          ? item.slugSegments[0]
          : undefined;

      const sectionId = slug ? normalizeAboutSectionId(slug) : undefined;
      const href = sectionId ? `#${sectionId}` : undefined;

      return {
        href,
        title: meta.title,
        description: meta.description,
        summary: meta.summary,
        weight: meta.weight,
        date: meta.date,
        slug,
      };
    });

  return buildAboutSectionLinks(directChildren);
}

export function normalizeExperience(raw: RawExperience): AboutExperience {
  return {
    company: normalizeString(raw.company) || "Unknown",
    designation: normalizeString(raw.designation) || "Role",
    duration:
      normalizeString(raw.duration) ||
      normalizeString(raw.working_period) ||
      "TBD",
    logo: normalizeString(raw.logo),
    responsibilities: normalizeStringArray(raw.responsibilities),
  };
}

export function normalizeAboutExperiences(value: unknown): AboutExperience[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item): item is RawExperience =>
        typeof item === "object" && item !== null,
    )
    .map((item) => normalizeExperience(item))
    .filter(
      (item) =>
        item.company !== "Unknown" ||
        item.designation !== "Role" ||
        item.responsibilities.length > 0,
    );
}

export function normalizeAboutSkillCategories(
  value: unknown,
): AboutSkillCategory[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter(
      (item): item is RawSkillCategory =>
        typeof item === "object" && item !== null,
    )
    .map((category) => {
      const rawItems = Array.isArray(category.skills)
        ? category.skills
        : Array.isArray(category.items)
          ? category.items
          : [];
      const items = rawItems
        .filter(
          (item): item is RawSkillItem =>
            typeof item === "object" && item !== null,
        )
        .map((item) => ({
          name: normalizeString(item.name) || "",
          icon: normalizeString(item.icon),
          description: normalizeString(item.description),
        }))
        .filter((item) => item.name.length > 0);

      return {
        name: normalizeString(category.name) || "General",
        items,
      };
    })
    .filter((category) => category.items.length > 0);
}

export function orderAboutLandingModules(
  order: AboutModule[] | undefined,
  available: Partial<Record<AboutModule, boolean>>,
): AboutModule[] {
  const source = order && order.length > 0 ? order : aboutModuleDefaults;
  const deduped = source.filter(
    (module, index) => source.indexOf(module) === index,
  );

  return deduped.filter((module) => available[module] === true);
}
