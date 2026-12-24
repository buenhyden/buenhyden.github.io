/**
 * Sanitized Bilingual Markdown Loader, Bidirectional Backlink Graph &
 * Weighted Multi-Token Search Indexer (`src/lib/content-loader.ts`).
 *
 * Server / build-time module — never import from `'use client'` components.
 */

import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { Element, ElementContent, Root, Text } from "hast";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkRehype from "remark-rehype";
import rehypeSlug from "rehype-slug";
import rehypeKatex from "rehype-katex";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import rehypeShiki from "@shikijs/rehype";
import { visit } from "unist-util-visit";
import type {
  HarmonizedExternalImageProps,
  HarmonizedExternalVideoProps,
  HarmonizedLocalImageProps,
  HarmonizedMediaProps,
} from "@buenhyden/design-system";

// ============================================================================
// Core Types
// ============================================================================

export type LocaleCode = "ko" | "en";

export type TopicId =
  "daily" | "travel" | "learning" | "tech" | "making" | "culture";

export type ReaderProfileId =
  | "essay"
  | "photo-journal"
  | "study-note"
  | "tech-spec"
  | "build-log"
  | "critique";

export type ExperienceTrack = "career" | "personal" | "study";

export interface LocalizedText {
  ko: string;
  en: string;
}

export interface AntiHarvestContactFlags {
  obfuscatedEmail: boolean;
  requireInteraction: boolean;
  hideRawMailtoInHtml: boolean;
}

export interface ImageManifestEntry {
  id: string;
  bucket: "parallax" | "thumbnails" | "content" | "external" | "og";
  base: string;
  aspect: string;
  src: string;
  fallbackSrc: string;
  webpSrcSet: string;
  avifSrcSet: string;
  blurDataURL: string | null;
  hasAlpha: boolean;
}

export type ImageManifest = Record<string, ImageManifestEntry>;

export interface TocHeading {
  id: string;
  heading: string;
  level: number;
  depth: number;
}

export interface TopicProfilePolicyConfig {
  version: string;
  policyName: "TOPIC_PROFILE_POLICY";
  policyCode: "DRP";
  profiles: Record<
    ReaderProfileId,
    {
      id: ReaderProfileId;
      labels: LocalizedText;
      showTocByDefault: boolean;
      showCodeToolbar: boolean;
      readingMeasure: string;
      mediaTreatment: string;
    }
  >;
  topicPolicy: Record<
    TopicId,
    {
      defaultProfile: ReaderProfileId;
      allowedProfiles: ReaderProfileId[];
    }
  >;
}

export interface ResolvedProfileResult {
  profile: ReaderProfileId;
  fellBack: boolean;
  requestedProfile?: string;
  reason?: string;
}

export interface BacklinkRef {
  kind: "entry" | "project" | "skill" | "experience";
  slug: string;
  title: string;
  href: string;
  locale: LocaleCode;
  topic?: TopicId;
  domain?: string;
  track?: ExperienceTrack;
}

export interface BidirectionalBacklinks {
  entries: BacklinkRef[];
  projects: BacklinkRef[];
  skills: BacklinkRef[];
  experiences: BacklinkRef[];
}

export interface CardThumbnailPair {
  dayAssetId: string;
  nightAssetId: string;
  day: HarmonizedLocalImageProps;
  night: HarmonizedLocalImageProps;
}

export interface ExternalLinkRecord {
  type: "live" | "github" | "package" | "docs";
  url: string;
  label: LocalizedText;
}

export interface RenderedMarkdownResult {
  html: string;
  headings: TocHeading[];
  plainText: string;
  media: HarmonizedMediaProps[];
  readingMinutes: number;
}

export interface TravelWaypoint {
  order: number;
  name: string;
  lat: number;
  lng: number;
  note?: string;
}

export interface LoadedEntry {
  kind: "entry";
  locale: LocaleCode;
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  draft: boolean;
  topic: TopicId;
  profile: ReaderProfileId;
  profileResolution: ResolvedProfileResult;
  numberCode?: string;
  featuredOnHome: boolean;
  cover?: string;
  waypoints?: TravelWaypoint[];
  contentKind?: string;
  contentSubkind?: string;
  techDomain?: string;
  series?: string;
  seriesPart?: number;
  categories: string[];
  tags: string[];
  relatedSkills: string[];
  relatedProjects: string[];
  relatedExperiences: string[];
  toc: boolean;
  comments: boolean;
  url: string;
  sourcePath: string;
  cardMedia: CardThumbnailPair;
  rendered: RenderedMarkdownResult;
  backlinks: BidirectionalBacklinks;
}

export interface LoadedTopic {
  kind: "topic";
  locale: LocaleCode;
  slug: TopicId;
  topic: TopicId;
  title: string;
  description: string;
  draft: boolean;
  defaultProfile: ReaderProfileId;
  allowedProfiles: ReaderProfileId[];
  dayAssetId: string;
  nightAssetId: string;
  thumbnailDayAssetId: string;
  thumbnailNightAssetId: string;
  url: string;
  sourcePath: string;
  rendered: RenderedMarkdownResult;
}

export interface LoadedSeries {
  kind: "series";
  locale: LocaleCode;
  slug: string;
  topic: TopicId;
  title: string;
  description: string;
  draft: boolean;
  totalParts: number;
  dayAssetId: string;
  nightAssetId: string;
  thumbnailDayAssetId: string;
  thumbnailNightAssetId: string;
  entries: string[];
  url: string;
  sourcePath: string;
  rendered: RenderedMarkdownResult;
}

export interface LoadedProject {
  kind: "project";
  locale: LocaleCode;
  slug: string;
  legacySlug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  draft: boolean;
  domain: string;
  period: string;
  year: string;
  role: string;
  featuredRank?: number;
  stack: string[];
  externalLinks: ExternalLinkRecord[];
  relatedSkills: string[];
  relatedEntries: string[];
  relatedExperiences: string[];
  weight: number;
  url: string;
  sourcePath: string;
  rendered: RenderedMarkdownResult;
  backlinks: BidirectionalBacklinks;
}

export interface SkillItemDetail {
  name: string;
  icon?: string;
  description: string;
}

export interface LoadedSkill {
  kind: "skill";
  locale: LocaleCode;
  slug: string;
  code: string;
  domainName: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  draft: boolean;
  tiers: {
    production: string[];
    personal: string[];
    learning: string[];
  };
  skills: SkillItemDetail[];
  relatedProjects: string[];
  relatedEntries: string[];
  relatedExperiences: string[];
  weight: number;
  url: string;
  sourcePath: string;
  rendered: RenderedMarkdownResult;
  backlinks: BidirectionalBacklinks;
}

export interface LoadedExperience {
  kind: "experience";
  locale: LocaleCode;
  id: string;
  track: ExperienceTrack;
  company: string;
  designation: string;
  workingPeriod: string;
  year: string;
  responsibilities: string[];
  relatedProjects: string[];
  relatedSkills: string[];
  href: string;
  backlinks: BidirectionalBacklinks;
}

export interface LoadedStaticPage {
  kind: "page";
  locale: LocaleCode;
  slug: string;
  title: string;
  description: string;
  date?: string;
  updated?: string;
  draft: boolean;
  url: string;
  sourcePath: string;
  antiHarvestContact?: AntiHarvestContactFlags;
  rendered: RenderedMarkdownResult;
}

export interface LegacyRedirectRecord {
  locale: LocaleCode;
  legacySlug: string;
  slug: string;
  from: string;
  to: string;
}

export interface LocaleContentBundle {
  locale: LocaleCode;
  home: LoadedStaticPage | null;
  about: LoadedStaticPage | null;
  experiencesPage: LoadedStaticPage | null;
  experiences: LoadedExperience[];
  privacy: LoadedStaticPage | null;
  projectsIndex: LoadedStaticPage | null;
  skillsIndex: LoadedStaticPage | null;
  topics: LoadedTopic[];
  series: LoadedSeries[];
  entries: LoadedEntry[];
  projects: LoadedProject[];
  skills: LoadedSkill[];
  legacyRedirects: LegacyRedirectRecord[];
}

// ============================================================================
// Weighted Search Index Types & Weights
// ============================================================================

export const SEARCH_FIELD_WEIGHTS = Object.freeze({
  title: 5.0,
  tags: 4.0,
  headings: 2.5,
  summary: 1.5,
  body: 0.5,
});

export interface StaticSearchDocument {
  id: string;
  kind: "entry" | "project" | "skill" | "experience" | "page";
  locale: LocaleCode;
  slug: string;
  url: string;
  title: string;
  summary: string;
  topic?: TopicId;
  domain?: string;
  track?: ExperienceTrack;
  date?: string;
  tags: string[];
  headings: string[];
  /** Normalized tokens pre-computed at prebuild for fast client matching */
  tokens: {
    title: string[];
    tags: string[];
    headings: string[];
    summary: string[];
    body: string[];
  };
}

export interface StaticLocaleSearchIndex {
  version: "3.0.0";
  locale: LocaleCode;
  generatedAt: string;
  weights: typeof SEARCH_FIELD_WEIGHTS;
  documentCount: number;
  documents: StaticSearchDocument[];
}

export interface WeightedSearchResult {
  document: StaticSearchDocument;
  score: number;
  matchedFields: Array<"title" | "tags" | "headings" | "summary" | "body">;
  matchedTokens: string[];
}

// ============================================================================
// Build-Time Config Loaders
// ============================================================================

function resolveRepoRoot(repoRoot?: string): string {
  return repoRoot ? path.resolve(repoRoot) : process.cwd();
}

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf8")) as T;
}

export function loadSiteConfig(repoRoot?: string): Record<string, unknown> {
  return readJsonFile(
    path.join(resolveRepoRoot(repoRoot), "config", "site", "site.config.json"),
  );
}

export function loadNavigationConfig(
  repoRoot?: string,
): Record<string, unknown> {
  return readJsonFile(
    path.join(
      resolveRepoRoot(repoRoot),
      "config",
      "site",
      "navigation.config.json",
    ),
  );
}

export function loadAuthorConfig(repoRoot?: string): Record<string, unknown> {
  return readJsonFile(
    path.join(
      resolveRepoRoot(repoRoot),
      "config",
      "site",
      "author.config.json",
    ),
  );
}

export function loadTopicsAndFacets(
  repoRoot?: string,
): Record<string, unknown> {
  return readJsonFile(
    path.join(
      resolveRepoRoot(repoRoot),
      "config",
      "taxonomy",
      "topics-and-facets.json",
    ),
  );
}

export function loadRenderingProfiles(
  repoRoot?: string,
): TopicProfilePolicyConfig {
  return readJsonFile<TopicProfilePolicyConfig>(
    path.join(
      resolveRepoRoot(repoRoot),
      "config",
      "taxonomy",
      "rendering-profiles.json",
    ),
  );
}

export function loadTagRegistry(repoRoot?: string): {
  version: string;
  tags: Array<{
    id: string;
    status: "active" | "deprecated";
    labels?: Partial<LocalizedText>;
    aliases?: string[];
  }>;
} {
  return readJsonFile(
    path.join(
      resolveRepoRoot(repoRoot),
      "config",
      "taxonomy",
      "tag-registry.json",
    ),
  );
}

export function loadImageManifest(repoRoot?: string): ImageManifest {
  const manifestPath = path.join(
    resolveRepoRoot(repoRoot),
    "src",
    "generated",
    "image-manifest.json",
  );
  if (!fs.existsSync(manifestPath)) return {};
  return readJsonFile<ImageManifest>(manifestPath);
}

// ============================================================================
// TOPIC_PROFILE_POLICY (DRP) Auto-Fallback Enforcement
// ============================================================================

const VALID_TOPICS: ReadonlySet<TopicId> = new Set([
  "daily",
  "travel",
  "learning",
  "tech",
  "making",
  "culture",
]);

export function resolveTopicProfile(
  topic: TopicId,
  requestedProfile?: string,
  policy?: TopicProfilePolicyConfig,
): ResolvedProfileResult {
  const effectivePolicy = policy ?? loadRenderingProfiles();
  const rule = effectivePolicy.topicPolicy[topic];
  if (!rule) {
    return {
      profile: "essay",
      fellBack: true,
      requestedProfile,
      reason: `Unknown topic "${String(topic)}" defaulted to "essay"`,
    };
  }

  if (
    typeof requestedProfile === "string" &&
    rule.allowedProfiles.includes(requestedProfile as ReaderProfileId)
  ) {
    return {
      profile: requestedProfile as ReaderProfileId,
      fellBack: false,
      requestedProfile,
    };
  }

  return {
    profile: rule.defaultProfile,
    fellBack: true,
    requestedProfile,
    reason: requestedProfile
      ? `Profile "${requestedProfile}" is disallowed for topic "${topic}" (allowed: ${rule.allowedProfiles.join(", ")}); auto-fallback to "${rule.defaultProfile}"`
      : `Profile omitted for topic "${topic}"; auto-fallback to "${rule.defaultProfile}"`,
  };
}

// ============================================================================
// Strict URL Protocol Allowlist & <HarmonizedMedia /> Resolution
// ============================================================================

const ALLOWED_URL_PROTOCOLS = new Set(["https:", "http:", "mailto:"]);

/**
 * Validates and normalizes URLs against a strict `https:/http:/mailto:` protocol allowlist.
 * Safe same-origin relative paths (`/foo`, `./foo`, `#anchor`) are permitted;
 * `javascript:`, `data:`, `vbscript:`, `file:`, and protocol-relative `//evil.com` are rejected.
 */
export function sanitizeAllowedUrl(
  rawUrl: string | undefined | null,
  options: { allowMailto?: boolean; allowRelative?: boolean } = {},
): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Reject control characters or whitespace-smuggled schemes (e.g., "java\tscript:")
  // eslint-disable-next-line no-control-regex
  const compact = trimmed.replace(/[\u0000-\u0020]+/g, "");
  if (!compact) return null;

  const { allowMailto = true, allowRelative = true } = options;

  // Reject protocol-relative external URLs like "//evil.com"
  if (compact.startsWith("//")) return null;

  if (
    allowRelative &&
    (compact.startsWith("/") ||
      compact.startsWith("#") ||
      compact.startsWith("./") ||
      compact.startsWith("../"))
  ) {
    return trimmed;
  }

  // Check explicit scheme
  const schemeMatch = compact.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (!schemeMatch) {
    return allowRelative ? trimmed : null;
  }

  const protocol = `${schemeMatch[1].toLowerCase()}:`;
  if (!ALLOWED_URL_PROTOCOLS.has(protocol)) return null;
  if (protocol === "mailto:" && !allowMailto) return null;

  try {
    const parsed = new URL(trimmed);
    if (!ALLOWED_URL_PROTOCOLS.has(parsed.protocol)) return null;
    if (parsed.protocol === "mailto:" && !allowMailto) return null;
    return trimmed;
  } catch {
    return null;
  }
}

const TOPIC_THUMBNAIL_IDS: Record<TopicId, { day: string; night: string }> = {
  daily: { day: "23", night: "24" },
  travel: { day: "25", night: "26" },
  learning: { day: "27", night: "28" },
  tech: { day: "29", night: "30" },
  making: { day: "31", night: "32" },
  culture: { day: "33", night: "34" },
};

function manifestEntryToHarmonizedImage(
  entry: ImageManifestEntry,
  alt: string,
  preset: "photo" | "diagram" = "photo",
): HarmonizedLocalImageProps {
  return {
    kind: "image",
    preset,
    src: entry.src,
    webpSrcSet: entry.webpSrcSet || undefined,
    avifSrcSet: entry.avifSrcSet || undefined,
    blurDataURL: entry.blurDataURL,
    alt,
    aspectRatio: entry.aspect.replace(":", " / "),
  };
}

export function resolveTopicCardMedia(
  topic: TopicId,
  alt: string,
  manifest: ImageManifest,
): CardThumbnailPair {
  const pairIds = TOPIC_THUMBNAIL_IDS[topic] ?? TOPIC_THUMBNAIL_IDS.tech;
  const dayEntry = manifest[pairIds.day] ?? {
    id: pairIds.day,
    bucket: "thumbnails" as const,
    base: "thumbnails/tech-dial-light",
    aspect: "4:3",
    src: "/images/thumbnails/tech-dial-light-800w.webp",
    fallbackSrc: "/images/thumbnails/tech-dial-light.webp",
    webpSrcSet: "",
    avifSrcSet: "",
    blurDataURL: null,
    hasAlpha: false,
  };
  const nightEntry = manifest[pairIds.night] ?? {
    id: pairIds.night,
    bucket: "thumbnails" as const,
    base: "thumbnails/tech-dial-dark",
    aspect: "4:3",
    src: "/images/thumbnails/tech-dial-dark-800w.webp",
    fallbackSrc: "/images/thumbnails/tech-dial-dark.webp",
    webpSrcSet: "",
    avifSrcSet: "",
    blurDataURL: null,
    hasAlpha: false,
  };

  return {
    dayAssetId: dayEntry.id,
    nightAssetId: nightEntry.id,
    day: manifestEntryToHarmonizedImage(dayEntry, alt, "photo"),
    night: manifestEntryToHarmonizedImage(nightEntry, alt, "photo"),
  };
}

function extractVideoEmbed(
  urlStr: string,
  title: string,
): HarmonizedExternalVideoProps | null {
  try {
    const u = new URL(urlStr);
    const host = u.hostname.replace(/^www\./, "").toLowerCase();
    if (
      host === "youtube.com" ||
      host === "youtu.be" ||
      host === "youtube-nocookie.com"
    ) {
      const videoId =
        host === "youtu.be"
          ? u.pathname.slice(1).split("/")[0]
          : u.searchParams.get("v") ||
            u.pathname.split("/embed/")[1]?.split("/")[0];
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
        return {
          kind: "external-video",
          provider: "youtube",
          videoId,
          title,
          aspectRatio: "16 / 9",
        };
      }
    }
    if (host === "vimeo.com") {
      const videoId = u.pathname.slice(1).split("/")[0];
      if (videoId && /^\d{5,15}$/.test(videoId)) {
        return {
          kind: "external-video",
          provider: "vimeo",
          videoId,
          title,
          aspectRatio: "16 / 9",
        };
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function resolveHarmonizedMediaProp(
  rawSrc: string,
  alt: string,
  manifest: ImageManifest,
  repoRoot?: string,
  preset: "photo" | "diagram" = "photo",
): HarmonizedMediaProps | null {
  const safeUrl = sanitizeAllowedUrl(rawSrc, { allowMailto: false });
  if (!safeUrl) return null;

  // 1. Direct manifest ID lookup (e.g. "29" or "content/my-post/fig-1")
  if (manifest[safeUrl]) {
    return manifestEntryToHarmonizedImage(manifest[safeUrl], alt, preset);
  }

  // 2. Local /images/... path lookup against manifest or public/
  if (safeUrl.startsWith("/images/")) {
    const matched = Object.values(manifest).find(
      (item) =>
        item.src === safeUrl ||
        item.fallbackSrc === safeUrl ||
        `/images/${item.base}.webp` === safeUrl,
    );
    if (matched) {
      return manifestEntryToHarmonizedImage(matched, alt, preset);
    }
    const diskPath = path.join(
      resolveRepoRoot(repoRoot),
      "public",
      safeUrl.slice(1),
    );
    if (fs.existsSync(diskPath) && /\.(?:webp|avif)$/i.test(safeUrl)) {
      return {
        kind: "image",
        preset,
        src: safeUrl,
        alt,
        aspectRatio: "16 / 10",
      };
    }
    // Missing or non-avif/webp local asset -> drop broken image reference cleanly
    return null;
  }

  // 3. External HTTPS/HTTP image or video
  if (/^https?:\/\//i.test(safeUrl)) {
    const video = extractVideoEmbed(safeUrl, alt || "Embedded video");
    if (video) return video;
    const domain = new URL(safeUrl).hostname.replace(/^www\./, "");
    const extProps: HarmonizedExternalImageProps = {
      kind: "external-image",
      src: safeUrl,
      alt,
      preset,
      sourceDomain: domain,
      aspectRatio: "16 / 10",
    };
    return extProps;
  }

  return null;
}

// ============================================================================
// Sanitized Markdown Pipeline (rehype-slug + shiki dual-theme + rehype-sanitize)
// ============================================================================

const SANITIZE_SCHEMA: NonNullable<Parameters<typeof rehypeSanitize>[0]> = {
  ...defaultSchema,
  clobberPrefix: "",
  protocols: {
    ...(defaultSchema.protocols ?? {}),
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    "figure",
    "figcaption",
    "math",
    "semantics",
    "mrow",
    "mi",
    "mo",
    "mn",
    "ms",
    "mtext",
    "msup",
    "msub",
    "msubsup",
    "mfrac",
    "msqrt",
    "mroot",
    "mtable",
    "mtr",
    "mtd",
    "annotation",
  ],
  attributes: {
    ...(defaultSchema.attributes ?? {}),
    "*": [
      ...(defaultSchema.attributes?.["*"] ?? []),
      "id",
      "className",
      "dir",
      "lang",
      "ariaLabel",
      "ariaHidden",
    ],
    a: ["href", "title", "target", "rel", "className"],
    img: [
      "src",
      "alt",
      "title",
      "width",
      "height",
      "loading",
      "decoding",
      "referrerPolicy",
      "className",
    ],
    // Shiki writes its classes as `class`, not `className`.
    pre: [
      "className",
      ["class", /^shiki( [\w-]+)*$/],
      "style",
      "tabIndex",
      "dataLanguage",
      "dataTheme",
    ],
    code: [
      "className",
      ["class", /^language-[\w+#.-]+$/],
      "style",
      "dataLanguage",
    ],
    span: ["className", ["class", "line"], "style", "ariaHidden"],
    div: ["className", "dataHarmonizedMedia"],
  },
};

function extractTextFromHast(node: ElementContent | Element): string {
  if (node.type === "text") return (node as Text).value;
  if (node.type === "element" && Array.isArray(node.children)) {
    return node.children.map((child) => extractTextFromHast(child)).join("");
  }
  return "";
}

/**
 * Sanitizes inline `style` attributes so ONLY safe Shiki CSS custom properties
 * (`--shiki-light`, `--shiki-dark`, `color`, `background-color`, `font-style`, `font-weight`)
 * survive sanitization — preventing CSS injection / `url(...)` exfiltration.
 */
function sanitizeShikiInlineStyle(styleValue: string): string | undefined {
  const safeParts: string[] = [];
  for (const decl of styleValue.split(";")) {
    const trimmed = decl.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx <= 0) continue;
    const prop = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const val = trimmed.slice(colonIdx + 1).trim();
    if (
      /^(?:--shiki-[a-z0-9-]+|color|background-color|font-style|font-weight|text-decoration)$/i.test(
        prop,
      ) &&
      !/url\s*\(|expression\s*\(|javascript:/i.test(val)
    ) {
      safeParts.push(`${prop}:${val}`);
    }
  }
  return safeParts.length > 0 ? safeParts.join(";") : undefined;
}

/**
 * Rewrites legacy internal content links into canonical `/[locale]/...` App Router paths.
 */
export function normalizeInternalHref(
  rawHref: string,
  locale: LocaleCode,
): string {
  if (!rawHref.startsWith("/")) return rawHref;
  // Already locale-prefixed canonical paths
  if (
    /^\/(?:ko|en)\/(?:archive|entries|pages|privacy)(?:\/|$|\?)/.test(rawHref)
  ) {
    return rawHref;
  }
  const stripped = rawHref.replace(/^\/(?:ko|en)(?=\/)/, "");
  if (stripped === "/about/" || stripped === "/about")
    return `/${locale}/pages/about/`;
  if (stripped === "/about/experiences/" || stripped === "/about/experiences") {
    return `/${locale}/pages/about/experiences/`;
  }
  if (stripped === "/projects/" || stripped === "/projects")
    return `/${locale}/pages/projects/`;
  if (stripped.startsWith("/projects/")) return `/${locale}/pages${stripped}`;
  if (stripped === "/skills/" || stripped === "/skills")
    return `/${locale}/pages/skills/`;
  if (stripped.startsWith("/skills/")) return `/${locale}/pages${stripped}`;
  if (stripped === "/privacy/" || stripped === "/privacy")
    return `/${locale}/privacy/`;
  if (stripped.startsWith("/entries/")) return `/${locale}${stripped}`;
  if (stripped === "/posts/" || stripped === "/posts")
    return `/${locale}/archive/?topic=tech`;
  if (stripped === "/blog/" || stripped === "/blog")
    return `/${locale}/archive/`;
  if (stripped === "/til/" || stripped === "/til")
    return `/${locale}/archive/?topic=learning`;
  return rawHref;
}

export async function renderSanitizedMarkdown(
  markdownBody: string,
  options: {
    manifest?: ImageManifest;
    repoRoot?: string;
    preset?: "photo" | "diagram";
    locale?: LocaleCode;
  } = {},
): Promise<RenderedMarkdownResult> {
  const manifest = options.manifest ?? {};
  const headings: TocHeading[] = [];
  const media: HarmonizedMediaProps[] = [];

  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeSlug)
    .use(() => (tree: Root) => {
      // The page renders the title as the only h1: drop a leading body h1 that repeats it, demote any other.
      const first = tree.children.find((n) => n.type === "element");
      if (first?.type === "element" && first.tagName === "h1") {
        tree.children.splice(tree.children.indexOf(first), 1);
      }
      visit(tree, "element", (node: Element) => {
        if (node.tagName === "h1") node.tagName = "h2";
      });

      // Collect TOC headings (H2..H4) after rehype-slug assigns deterministic IDs
      visit(tree, "element", (node: Element) => {
        const match = /^h([2-4])$/i.exec(node.tagName);
        if (!match) return;
        const level = Number.parseInt(match[1], 10);
        const id =
          typeof node.properties?.id === "string" ? node.properties.id : "";
        const heading = extractTextFromHast(node).trim();
        if (id && heading) {
          headings.push({ id, heading, level, depth: level - 1 });
        }
      });

      // Resolve <img> nodes into <HarmonizedMedia /> props & strip broken local refs
      visit(tree, "element", (node: Element, index, parent) => {
        if (node.tagName !== "img" || !parent || typeof index !== "number")
          return;
        const rawSrc =
          typeof node.properties?.src === "string" ? node.properties.src : "";
        const alt =
          typeof node.properties?.alt === "string" ? node.properties.alt : "";
        const resolved = resolveHarmonizedMediaProp(
          rawSrc,
          alt,
          manifest,
          options.repoRoot,
          options.preset ?? "photo",
        );
        if (!resolved) {
          parent.children.splice(index, 1);
          return;
        }
        media.push(resolved);
        if (resolved.kind === "image") {
          node.properties = {
            ...node.properties,
            src: resolved.src,
            alt: resolved.alt,
            loading: "lazy",
            decoding: "async",
            referrerPolicy: "no-referrer",
          };
        } else if (resolved.kind === "external-image") {
          node.properties = {
            ...node.properties,
            src: resolved.src,
            alt: resolved.alt,
            loading: "lazy",
            decoding: "async",
            referrerPolicy: "no-referrer",
          };
        }
      });
    })
    .use(rehypeShiki, {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: false,
      fallbackLanguage: "text",
      addLanguageClass: true,
    })
    .use(rehypeKatex)
    .use(rehypeSanitize, SANITIZE_SCHEMA)
    .use(() => (tree: Root) => {
      // Enforce strict https:/http:/mailto: URL allowlist & Shiki-only inline style hygiene
      visit(tree, "element", (node: Element) => {
        if (node.properties && typeof node.properties.style === "string") {
          const safeStyle = sanitizeShikiInlineStyle(node.properties.style);
          if (safeStyle) {
            node.properties.style = safeStyle;
          } else {
            delete node.properties.style;
          }
        }
        if (node.tagName === "a" && node.properties) {
          const rawHref =
            typeof node.properties.href === "string"
              ? node.properties.href
              : "";
          const safeHref = sanitizeAllowedUrl(rawHref, { allowMailto: true });
          if (!safeHref) {
            delete node.properties.href;
          } else {
            const finalHref =
              options.locale && safeHref.startsWith("/")
                ? normalizeInternalHref(safeHref, options.locale)
                : safeHref;
            node.properties.href = finalHref;
            if (/^https?:\/\//i.test(finalHref)) {
              node.properties.target = "_blank";
              node.properties.rel = ["noopener", "noreferrer"];
            }
          }
        }
        if (node.tagName === "img" && node.properties) {
          const rawSrc =
            typeof node.properties.src === "string" ? node.properties.src : "";
          const safeSrc = sanitizeAllowedUrl(rawSrc, { allowMailto: false });
          if (!safeSrc) {
            delete node.properties.src;
          } else {
            node.properties.src = safeSrc;
          }
        }
      });
    })
    .use(rehypeStringify);

  const file = await processor.process(markdownBody);
  const html = String(file);
  const plainText = markdownBody
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]+`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_~>|#-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = plainText ? plainText.split(/\s+/).length : 0;
  const readingMinutes = Math.max(1, Math.ceil(words / 220));

  return {
    html,
    headings,
    plainText,
    media,
    readingMinutes,
  };
}

// ============================================================================
// Bidirectional Backlink Computation (`entries <-> projects <-> skills <-> experiences`)
// ============================================================================

function emptyBacklinks(): BidirectionalBacklinks {
  return { entries: [], projects: [], skills: [], experiences: [] };
}

function addUniqueRef(list: BacklinkRef[], ref: BacklinkRef): void {
  if (
    !list.some(
      (existing) => existing.kind === ref.kind && existing.slug === ref.slug,
    )
  ) {
    list.push(ref);
  }
}

export function computeBidirectionalBacklinks(bundle: {
  locale: LocaleCode;
  entries: LoadedEntry[];
  projects: LoadedProject[];
  skills: LoadedSkill[];
  experiences: LoadedExperience[];
}): void {
  const { locale, entries, projects, skills, experiences } = bundle;

  const entryBySlug = new Map(entries.map((e) => [e.slug, e]));
  const projectBySlug = new Map(projects.map((p) => [p.slug, p]));
  const skillBySlug = new Map(skills.map((s) => [s.slug, s]));
  const expById = new Map(experiences.map((x) => [x.id, x]));

  const toEntryRef = (e: LoadedEntry): BacklinkRef => ({
    kind: "entry",
    slug: e.slug,
    title: e.title,
    href: e.url,
    locale,
    topic: e.topic,
  });
  const toProjectRef = (p: LoadedProject): BacklinkRef => ({
    kind: "project",
    slug: p.slug,
    title: p.title,
    href: p.url,
    locale,
    domain: p.domain,
  });
  const toSkillRef = (s: LoadedSkill): BacklinkRef => ({
    kind: "skill",
    slug: s.slug,
    title: s.title,
    href: s.url,
    locale,
    domain: s.domainName,
  });
  const toExpRef = (x: LoadedExperience): BacklinkRef => ({
    kind: "experience",
    slug: x.id,
    title: `${x.company} · ${x.designation}`,
    href: x.href,
    locale,
    track: x.track,
  });

  // Reset all backlinks
  for (const e of entries) e.backlinks = emptyBacklinks();
  for (const p of projects) p.backlinks = emptyBacklinks();
  for (const s of skills) s.backlinks = emptyBacklinks();
  for (const x of experiences) x.backlinks = emptyBacklinks();

  // 1. Entry edges -> Projects, Skills, Experiences
  for (const entry of entries) {
    for (const projSlug of entry.relatedProjects) {
      const proj = projectBySlug.get(projSlug);
      if (!proj) continue;
      addUniqueRef(entry.backlinks.projects, toProjectRef(proj));
      addUniqueRef(proj.backlinks.entries, toEntryRef(entry));
    }
    for (const skillSlug of entry.relatedSkills) {
      const skill = skillBySlug.get(skillSlug);
      if (!skill) continue;
      addUniqueRef(entry.backlinks.skills, toSkillRef(skill));
      addUniqueRef(skill.backlinks.entries, toEntryRef(entry));
    }
    for (const expId of entry.relatedExperiences) {
      const exp = expById.get(expId);
      if (!exp) continue;
      addUniqueRef(entry.backlinks.experiences, toExpRef(exp));
      addUniqueRef(exp.backlinks.entries, toEntryRef(entry));
    }
  }

  // 2. Project edges -> Entries, Skills, Experiences
  for (const proj of projects) {
    for (const entrySlug of proj.relatedEntries) {
      const entry = entryBySlug.get(entrySlug);
      if (!entry) continue;
      addUniqueRef(proj.backlinks.entries, toEntryRef(entry));
      addUniqueRef(entry.backlinks.projects, toProjectRef(proj));
    }
    for (const skillSlug of proj.relatedSkills) {
      const skill = skillBySlug.get(skillSlug);
      if (!skill) continue;
      addUniqueRef(proj.backlinks.skills, toSkillRef(skill));
      addUniqueRef(skill.backlinks.projects, toProjectRef(proj));
    }
    for (const expId of proj.relatedExperiences) {
      const exp = expById.get(expId);
      if (!exp) continue;
      addUniqueRef(proj.backlinks.experiences, toExpRef(exp));
      addUniqueRef(exp.backlinks.projects, toProjectRef(proj));
    }
  }

  // 3. Skill edges -> Projects, Entries, Experiences
  for (const skill of skills) {
    for (const projSlug of skill.relatedProjects) {
      const proj = projectBySlug.get(projSlug);
      if (!proj) continue;
      addUniqueRef(skill.backlinks.projects, toProjectRef(proj));
      addUniqueRef(proj.backlinks.skills, toSkillRef(skill));
    }
    for (const entrySlug of skill.relatedEntries) {
      const entry = entryBySlug.get(entrySlug);
      if (!entry) continue;
      addUniqueRef(skill.backlinks.entries, toEntryRef(entry));
      addUniqueRef(entry.backlinks.skills, toSkillRef(skill));
    }
    for (const expId of skill.relatedExperiences) {
      const exp = expById.get(expId);
      if (!exp) continue;
      addUniqueRef(skill.backlinks.experiences, toExpRef(exp));
      addUniqueRef(exp.backlinks.skills, toSkillRef(skill));
    }
  }

  // 4. Experience edges -> Projects, Skills
  for (const exp of experiences) {
    for (const projSlug of exp.relatedProjects) {
      const proj = projectBySlug.get(projSlug);
      if (!proj) continue;
      addUniqueRef(exp.backlinks.projects, toProjectRef(proj));
      addUniqueRef(proj.backlinks.experiences, toExpRef(exp));
    }
    for (const skillSlug of exp.relatedSkills) {
      const skill = skillBySlug.get(skillSlug);
      if (!skill) continue;
      addUniqueRef(exp.backlinks.skills, toSkillRef(skill));
      addUniqueRef(skill.backlinks.experiences, toExpRef(exp));
    }
  }

  // Deterministic ordering across all backlink arrays
  const sortRefs = (refs: BacklinkRef[]) =>
    refs.sort((a, b) => a.slug.localeCompare(b.slug, "en"));
  for (const item of [...entries, ...projects, ...skills, ...experiences]) {
    sortRefs(item.backlinks.entries);
    sortRefs(item.backlinks.projects);
    sortRefs(item.backlinks.skills);
    sortRefs(item.backlinks.experiences);
  }
}

// ============================================================================
// Bilingual Filesystem Loader (Strict Locale Partitioning)
// ============================================================================

function matchesLocaleFile(fileName: string, locale: LocaleCode): boolean {
  if (!fileName.endsWith(".md")) return false;
  const isEnglish = fileName.endsWith(".en.md");
  return locale === "en" ? isEnglish : !isEnglish;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is string =>
      typeof item === "string" && item.trim().length > 0,
  );
}

function assertLocaleMatch(
  data: Record<string, unknown>,
  expectedLocale: LocaleCode,
  sourcePath: string,
): void {
  const declared = data.locale;
  if (declared !== undefined && declared !== expectedLocale) {
    throw new Error(
      `Locale partition violation in ${sourcePath}: declared "${String(declared)}" !== expected "${expectedLocale}"`,
    );
  }
}

async function readStaticPageIfExists(
  filePath: string,
  locale: LocaleCode,
  repoRoot: string,
  manifest: ImageManifest,
): Promise<{ page: LoadedStaticPage; data: Record<string, unknown> } | null> {
  if (!fs.existsSync(filePath)) return null;
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = matter(raw);
  const data = parsed.data as Record<string, unknown>;
  const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
  assertLocaleMatch(data, locale, rel);

  const rendered = await renderSanitizedMarkdown(parsed.content, {
    manifest,
    repoRoot,
    locale,
  });

  const slug = String(
    data.slug ?? path.basename(filePath, ".md").replace(/\.en$/, ""),
  );
  const canonicalUrl =
    slug === "home" || slug === "_index"
      ? `/${locale}/`
      : slug === "privacy"
        ? `/${locale}/privacy/`
        : slug === "experiences"
          ? `/${locale}/pages/about/experiences/`
          : slug === "about" || slug === "projects" || slug === "skills"
            ? `/${locale}/pages/${slug}/`
            : normalizeInternalHref(String(data.url ?? `/${locale}/`), locale);

  const page: LoadedStaticPage = {
    kind: "page",
    locale,
    slug,
    title: String(data.title ?? ""),
    description: String(data.description ?? ""),
    date: data.date ? String(data.date) : undefined,
    updated: data.updated ? String(data.updated) : undefined,
    draft: Boolean(data.draft),
    url: canonicalUrl,
    sourcePath: rel,
    antiHarvestContact: data.antiHarvestContact as
      AntiHarvestContactFlags | undefined,
    rendered,
  };
  return { page, data };
}

export async function loadLocaleContent(
  locale: LocaleCode,
  options: { repoRoot?: string; includeDrafts?: boolean } = {},
): Promise<LocaleContentBundle> {
  const repoRoot = resolveRepoRoot(options.repoRoot);
  const includeDrafts = options.includeDrafts ?? false;
  const contentDir = path.join(repoRoot, "content");
  const manifest = loadImageManifest(repoRoot);
  const renderingProfiles = loadRenderingProfiles(repoRoot);

  const indexSuffix = locale === "en" ? "_index.en.md" : "_index.md";
  const entrySuffix = locale === "en" ? "index.en.md" : "index.md";

  // 1. Static Pages
  const homeRes = await readStaticPageIfExists(
    path.join(contentDir, indexSuffix),
    locale,
    repoRoot,
    manifest,
  );
  const aboutRes = await readStaticPageIfExists(
    path.join(contentDir, "pages", "about", indexSuffix),
    locale,
    repoRoot,
    manifest,
  );
  const expFile = locale === "en" ? "experiences.en.md" : "experiences.md";
  const expRes = await readStaticPageIfExists(
    path.join(contentDir, "pages", "about", expFile),
    locale,
    repoRoot,
    manifest,
  );
  const privacyRes = await readStaticPageIfExists(
    path.join(contentDir, "pages", "privacy", indexSuffix),
    locale,
    repoRoot,
    manifest,
  );
  const projectsIdxRes = await readStaticPageIfExists(
    path.join(contentDir, "pages", "projects", indexSuffix),
    locale,
    repoRoot,
    manifest,
  );
  const skillsIdxRes = await readStaticPageIfExists(
    path.join(contentDir, "pages", "skills", indexSuffix),
    locale,
    repoRoot,
    manifest,
  );

  // Parse experiences tracks (`career` | `personal` | `study`)
  const experiences: LoadedExperience[] = [];
  const rawExperiences = Array.isArray(expRes?.data?.experiences)
    ? (expRes.data.experiences as Array<Record<string, unknown>>)
    : [];
  const expBaseHref = `/${locale}/pages/about/experiences/`;
  for (const item of rawExperiences) {
    const id = String(item.id ?? "");
    const track = String(item.track ?? "career") as ExperienceTrack;
    if (!id) continue;
    experiences.push({
      kind: "experience",
      locale,
      id,
      track,
      company: String(item.company ?? ""),
      designation: String(item.designation ?? ""),
      workingPeriod: String(item.working_period ?? ""),
      year: String(item.year ?? ""),
      responsibilities: asStringArray(item.responsibilities),
      relatedProjects: asStringArray(item.relatedProjects),
      relatedSkills: asStringArray(item.relatedSkills),
      href: `${expBaseHref}#${id}`,
      backlinks: emptyBacklinks(),
    });
  }

  // 2. Topics (`content/topics/*/_index(.en).md`)
  const topics: LoadedTopic[] = [];
  const topicsDir = path.join(contentDir, "topics");
  if (fs.existsSync(topicsDir)) {
    for (const dirEntry of fs.readdirSync(topicsDir, { withFileTypes: true })) {
      if (!dirEntry.isDirectory()) continue;
      const filePath = path.join(topicsDir, dirEntry.name, indexSuffix);
      if (!fs.existsSync(filePath)) continue;
      const parsed = matter(fs.readFileSync(filePath, "utf8"));
      const data = parsed.data as Record<string, unknown>;
      const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
      assertLocaleMatch(data, locale, rel);
      if (data.draft === true && !includeDrafts) continue;
      const slug = String(data.topic ?? dirEntry.name) as TopicId;
      const rendered = await renderSanitizedMarkdown(parsed.content, {
        manifest,
        repoRoot,
      });
      topics.push({
        kind: "topic",
        locale,
        slug,
        topic: slug,
        title: String(data.title ?? slug),
        description: String(data.description ?? ""),
        draft: Boolean(data.draft),
        defaultProfile: String(
          data.defaultProfile ?? "essay",
        ) as ReaderProfileId,
        allowedProfiles: asStringArray(
          data.allowedProfiles,
        ) as ReaderProfileId[],
        dayAssetId: String(data.dayAssetId ?? "01"),
        nightAssetId: String(data.nightAssetId ?? "02"),
        thumbnailDayAssetId: String(data.thumbnailDayAssetId ?? "23"),
        thumbnailNightAssetId: String(data.thumbnailNightAssetId ?? "24"),
        url: String(
          data.url ??
            (locale === "en" ? `/en/topics/${slug}/` : `/topics/${slug}/`),
        ),
        sourcePath: rel,
        rendered,
      });
    }
  }

  // 3. Series (`content/series/*/_index(.en).md`)
  const series: LoadedSeries[] = [];
  const seriesDir = path.join(contentDir, "series");
  if (fs.existsSync(seriesDir)) {
    for (const dirEntry of fs.readdirSync(seriesDir, { withFileTypes: true })) {
      if (!dirEntry.isDirectory()) continue;
      const filePath = path.join(seriesDir, dirEntry.name, indexSuffix);
      if (!fs.existsSync(filePath)) continue;
      const parsed = matter(fs.readFileSync(filePath, "utf8"));
      const data = parsed.data as Record<string, unknown>;
      const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
      assertLocaleMatch(data, locale, rel);
      if (data.draft === true && !includeDrafts) continue;
      const slug = String(data.slug ?? dirEntry.name);
      const rendered = await renderSanitizedMarkdown(parsed.content, {
        manifest,
        repoRoot,
      });
      series.push({
        kind: "series",
        locale,
        slug,
        topic: String(data.topic ?? "tech") as TopicId,
        title: String(data.title ?? slug),
        description: String(data.description ?? ""),
        draft: Boolean(data.draft),
        totalParts: Number(data.totalParts ?? 1),
        dayAssetId: String(data.dayAssetId ?? "13"),
        nightAssetId: String(data.nightAssetId ?? "14"),
        thumbnailDayAssetId: String(data.thumbnailDayAssetId ?? "29"),
        thumbnailNightAssetId: String(data.thumbnailNightAssetId ?? "30"),
        entries: asStringArray(data.entries),
        url: String(
          data.url ??
            (locale === "en" ? `/en/series/${slug}/` : `/series/${slug}/`),
        ),
        sourcePath: rel,
        rendered,
      });
    }
  }

  // 4. Entries (`content/entries/*/index(.en).md`)
  const entries: LoadedEntry[] = [];
  const entriesDir = path.join(contentDir, "entries");
  if (fs.existsSync(entriesDir)) {
    for (const dirEntry of fs.readdirSync(entriesDir, {
      withFileTypes: true,
    })) {
      if (!dirEntry.isDirectory()) continue;
      const filePath = path.join(entriesDir, dirEntry.name, entrySuffix);
      if (!fs.existsSync(filePath)) continue;
      const parsed = matter(fs.readFileSync(filePath, "utf8"));
      const data = parsed.data as Record<string, unknown>;
      const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
      assertLocaleMatch(data, locale, rel);
      if (data.draft === true && !includeDrafts) continue;

      const slug = String(data.slug ?? dirEntry.name);
      const rawTopic = String(data.topic ?? "tech") as TopicId;
      const topic: TopicId = VALID_TOPICS.has(rawTopic) ? rawTopic : "tech";
      const profileResolution = resolveTopicProfile(
        topic,
        typeof data.profile === "string" ? data.profile : undefined,
        renderingProfiles,
      );
      const title = String(data.title ?? slug);
      const rendered = await renderSanitizedMarkdown(parsed.content, {
        manifest,
        repoRoot,
        locale,
        preset: topic === "tech" || topic === "learning" ? "diagram" : "photo",
      });

      const waypoints = Array.isArray(data.waypoints)
        ? (data.waypoints as TravelWaypoint[])
        : undefined;

      entries.push({
        kind: "entry",
        locale,
        slug,
        title,
        description: String(data.description ?? ""),
        date: String(data.date ?? ""),
        updated: data.updated ? String(data.updated) : undefined,
        draft: Boolean(data.draft),
        topic,
        profile: profileResolution.profile,
        profileResolution,
        numberCode: data.numberCode ? String(data.numberCode) : undefined,
        featuredOnHome: Boolean(data.featuredOnHome),
        cover: typeof data.cover === "string" ? data.cover : undefined,
        waypoints,
        contentKind: data.content_kind ? String(data.content_kind) : undefined,
        contentSubkind: data.content_subkind
          ? String(data.content_subkind)
          : undefined,
        techDomain: data.techDomain ? String(data.techDomain) : undefined,
        series: data.series ? String(data.series) : undefined,
        seriesPart:
          typeof data.seriesPart === "number" ? data.seriesPart : undefined,
        categories: asStringArray(data.categories),
        tags: asStringArray(data.tags),
        relatedSkills: asStringArray(data.relatedSkills),
        relatedProjects: asStringArray(data.relatedProjects),
        relatedExperiences: asStringArray(data.relatedExperiences),
        toc: data.toc !== false,
        comments: data.comments !== false,
        url: `/${locale}/entries/${slug}/`,
        sourcePath: rel,
        cardMedia: resolveTopicCardMedia(topic, title, manifest),
        rendered,
        backlinks: emptyBacklinks(),
      });
    }
  }
  entries.sort(
    (a, b) =>
      b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug, "en"),
  );

  // 5. Projects (`content/pages/projects/<semantic-slug>/index(.en).md`)
  const projects: LoadedProject[] = [];
  const legacyRedirects: LegacyRedirectRecord[] = [];
  const projectsDir = path.join(contentDir, "pages", "projects");
  if (fs.existsSync(projectsDir)) {
    for (const dirEntry of fs.readdirSync(projectsDir, {
      withFileTypes: true,
    })) {
      if (!dirEntry.isDirectory()) continue;
      const filePath = path.join(projectsDir, dirEntry.name, entrySuffix);
      if (!fs.existsSync(filePath)) continue;
      const parsed = matter(fs.readFileSync(filePath, "utf8"));
      const data = parsed.data as Record<string, unknown>;
      const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
      assertLocaleMatch(data, locale, rel);
      if (data.draft === true && !includeDrafts) continue;

      const slug = String(data.slug ?? dirEntry.name);
      const legacySlug = String(data.legacySlug ?? "");
      const url = `/${locale}/pages/projects/${slug}/`;
      const rendered = await renderSanitizedMarkdown(parsed.content, {
        manifest,
        repoRoot,
        locale,
      });

      const rawLinks = Array.isArray(data.externalLinks)
        ? (data.externalLinks as ExternalLinkRecord[])
        : [];
      const externalLinks = rawLinks.filter((l) =>
        Boolean(
          sanitizeAllowedUrl(l.url, {
            allowMailto: false,
            allowRelative: false,
          }),
        ),
      );

      projects.push({
        kind: "project",
        locale,
        slug,
        legacySlug,
        title: String(data.title ?? slug),
        description: String(data.description ?? ""),
        date: String(data.date ?? ""),
        updated: data.updated ? String(data.updated) : undefined,
        draft: Boolean(data.draft),
        domain: String(data.domain ?? ""),
        period: String(data.period ?? ""),
        year: String(data.year ?? ""),
        role: String(data.role ?? ""),
        featuredRank:
          typeof data.featuredRank === "number" ? data.featuredRank : undefined,
        stack: asStringArray(data.stack),
        externalLinks,
        relatedSkills: asStringArray(data.relatedSkills),
        relatedEntries: asStringArray(data.relatedEntries),
        relatedExperiences: asStringArray(data.relatedExperiences),
        weight: typeof data.weight === "number" ? data.weight : 99,
        url,
        sourcePath: rel,
        rendered,
        backlinks: emptyBacklinks(),
      });

      if (legacySlug) {
        legacyRedirects.push({
          locale,
          legacySlug,
          slug,
          from: `/${locale}/pages/about-projects/${legacySlug}/`,
          to: url,
        });
      }
    }
  }
  projects.sort(
    (a, b) => a.weight - b.weight || a.slug.localeCompare(b.slug, "en"),
  );
  legacyRedirects.sort((a, b) =>
    a.legacySlug.localeCompare(b.legacySlug, "en", { numeric: true }),
  );

  // 6. Skills (`content/pages/skills/<skill-slug>(.en).md`)
  const skills: LoadedSkill[] = [];
  const skillsDir = path.join(contentDir, "pages", "skills");
  if (fs.existsSync(skillsDir)) {
    for (const fileName of fs.readdirSync(skillsDir)) {
      if (fileName.startsWith("_index") || !matchesLocaleFile(fileName, locale))
        continue;
      const filePath = path.join(skillsDir, fileName);
      if (!fs.statSync(filePath).isFile()) continue;
      const parsed = matter(fs.readFileSync(filePath, "utf8"));
      const data = parsed.data as Record<string, unknown>;
      const rel = path.relative(repoRoot, filePath).replaceAll("\\", "/");
      assertLocaleMatch(data, locale, rel);
      if (data.draft === true && !includeDrafts) continue;

      const slug = String(data.slug ?? fileName.replace(/(?:\.en)?\.md$/, ""));
      const rawTiers = (data.tiers ?? {}) as Record<string, unknown>;
      const rendered = await renderSanitizedMarkdown(parsed.content, {
        manifest,
        repoRoot,
        locale,
      });

      skills.push({
        kind: "skill",
        locale,
        slug,
        code: String(data.code ?? ""),
        domainName: String(data.domainName ?? ""),
        title: String(data.title ?? slug),
        description: String(data.description ?? ""),
        date: String(data.date ?? ""),
        updated: data.updated ? String(data.updated) : undefined,
        draft: Boolean(data.draft),
        tiers: {
          production: asStringArray(rawTiers.production),
          personal: asStringArray(rawTiers.personal),
          learning: asStringArray(rawTiers.learning),
        },
        skills: Array.isArray(data.skills)
          ? (data.skills as SkillItemDetail[])
          : [],
        relatedProjects: asStringArray(data.relatedProjects),
        relatedEntries: asStringArray(data.relatedEntries),
        relatedExperiences: asStringArray(data.relatedExperiences),
        weight: typeof data.weight === "number" ? data.weight : 99,
        url: `/${locale}/pages/skills/${slug}/`,
        sourcePath: rel,
        rendered,
        backlinks: emptyBacklinks(),
      });
    }
  }
  skills.sort(
    (a, b) => a.weight - b.weight || a.slug.localeCompare(b.slug, "en"),
  );

  // 7. Compute bidirectional backlinks across entries <-> projects <-> skills <-> experiences
  computeBidirectionalBacklinks({
    locale,
    entries,
    projects,
    skills,
    experiences,
  });

  return {
    locale,
    home: homeRes?.page ?? null,
    about: aboutRes?.page ?? null,
    experiencesPage: expRes?.page ?? null,
    experiences,
    privacy: privacyRes?.page ?? null,
    projectsIndex: projectsIdxRes?.page ?? null,
    skillsIndex: skillsIdxRes?.page ?? null,
    topics,
    series,
    entries,
    projects,
    skills,
    legacyRedirects,
  };
}

export async function loadAllContent(options?: {
  repoRoot?: string;
  includeDrafts?: boolean;
}): Promise<{ ko: LocaleContentBundle; en: LocaleContentBundle }> {
  const [ko, en] = await Promise.all([
    loadLocaleContent("ko", options),
    loadLocaleContent("en", options),
  ]);
  return { ko, en };
}

export async function getLegacyProjectRedirects(
  repoRoot?: string,
): Promise<LegacyRedirectRecord[]> {
  const { ko, en } = await loadAllContent({ repoRoot });
  return [...ko.legacyRedirects, ...en.legacyRedirects];
}

/**
 * Checks whether a translated counterpart `.md` / `.en.md` actually exists on disk
 * so `alternates.languages` (`hreflang`) is emitted ONLY for real translations.
 */
export function hasTranslatedCounterpart(
  kind:
    | "entry"
    | "project"
    | "skill"
    | "about"
    | "experiences"
    | "privacy"
    | "home",
  slug: string,
  targetLocale: LocaleCode,
  repoRoot?: string,
): boolean {
  const contentDir = path.join(resolveRepoRoot(repoRoot), "content");
  const isEn = targetLocale === "en";
  let filePath: string;
  switch (kind) {
    case "entry":
      filePath = path.join(
        contentDir,
        "entries",
        slug,
        isEn ? "index.en.md" : "index.md",
      );
      break;
    case "project":
      filePath = path.join(
        contentDir,
        "pages",
        "projects",
        slug,
        isEn ? "index.en.md" : "index.md",
      );
      break;
    case "skill":
      filePath = path.join(
        contentDir,
        "pages",
        "skills",
        isEn ? `${slug}.en.md` : `${slug}.md`,
      );
      break;
    case "about":
      filePath = path.join(
        contentDir,
        "pages",
        "about",
        isEn ? "_index.en.md" : "_index.md",
      );
      break;
    case "experiences":
      filePath = path.join(
        contentDir,
        "pages",
        "about",
        isEn ? "experiences.en.md" : "experiences.md",
      );
      break;
    case "privacy":
      filePath = path.join(
        contentDir,
        "pages",
        "privacy",
        isEn ? "_index.en.md" : "_index.md",
      );
      break;
    case "home":
      filePath = path.join(contentDir, isEn ? "_index.en.md" : "_index.md");
      break;
  }
  return fs.existsSync(filePath);
}

// ============================================================================
// Korean Particle Stripping & Weighted Multi-Token AND Search Indexer
// ============================================================================

/**
 * Korean postpositions (조사) ordered longest-first so compound forms
 * (`에서는`, `으로는`, `에게는`, `까지`, `부터`, `에서`, `으로`...) strip before
 * single-syllable particles (`은`, `는`, `이`, `가`, `을`, `를`, `에`, `의`, `로`...).
 */
const KOREAN_PARTICLES: readonly string[] = [
  "에서는",
  "으로는",
  "에게는",
  "한테는",
  "부터는",
  "까지는",
  "에서도",
  "으로도",
  "에게도",
  "입니다",
  "합니다",
  "에서",
  "에게",
  "한테",
  "으로",
  "까지",
  "부터",
  "보다",
  "처럼",
  "같이",
  "마다",
  "밖에",
  "조차",
  "마저",
  "이나",
  "이랑",
  "이며",
  "이라",
  "은",
  "는",
  "이",
  "가",
  "을",
  "를",
  "에",
  "의",
  "로",
  "와",
  "과",
  "도",
  "만",
  "랑",
  "나",
];

const HANGUL_WORD_RE = /^[\uAC00-\uD7A3]+$/;
const TOKEN_SPLIT_RE = /[\s·•,./:;()[\]{}<>!?'"`~@#$%^&*+=|\\—–-]+/u;

/**
 * Strips trailing Korean particles (조사) from Hangul tokens while preserving
 * roots of at least 2 syllables (so short words like `시간` or `로그` stay intact).
 */
export function stripKoreanParticles(rawToken: string): string {
  const normalized = rawToken.normalize("NFKC").toLowerCase().trim();
  if (!normalized) return "";
  if (!HANGUL_WORD_RE.test(normalized)) return normalized;

  for (const particle of KOREAN_PARTICLES) {
    if (
      normalized.endsWith(particle) &&
      normalized.length - particle.length >= 2
    ) {
      return normalized.slice(0, normalized.length - particle.length);
    }
  }
  return normalized;
}

export function tokenizeForLocale(
  rawText: string,
  locale: LocaleCode,
  options: { expandKoreanStems?: boolean } = {},
): string[] {
  const normalized = rawText.normalize("NFKC").toLowerCase().trim();
  if (!normalized) return [];

  const tokens = new Set<string>();
  for (const part of normalized.split(TOKEN_SPLIT_RE)) {
    const clean = part.trim();
    if (!clean) continue;
    if (locale === "ko") {
      const stripped = stripKoreanParticles(clean);
      if (stripped) tokens.add(stripped);
      if (options.expandKoreanStems && clean !== stripped) {
        tokens.add(clean);
      }
    } else {
      tokens.add(clean);
    }
  }
  return Array.from(tokens);
}

export function buildStaticSearchIndex(
  bundle: LocaleContentBundle,
): StaticLocaleSearchIndex {
  const { locale } = bundle;
  const documents: StaticSearchDocument[] = [];

  const addDoc = (
    doc: Omit<StaticSearchDocument, "tokens"> & { bodyText: string },
  ) => {
    // Hard locale-isolation guard: never allow cross-language leakage
    if (doc.locale !== locale) {
      throw new Error(
        `Search index cross-language leakage prevented: doc "${doc.id}" (${doc.locale}) into "${locale}" index`,
      );
    }
    const { bodyText, ...rest } = doc;
    documents.push({
      ...rest,
      tokens: {
        title: tokenizeForLocale(rest.title, locale, {
          expandKoreanStems: true,
        }),
        tags: tokenizeForLocale(rest.tags.join(" "), locale, {
          expandKoreanStems: true,
        }),
        headings: tokenizeForLocale(rest.headings.join(" "), locale, {
          expandKoreanStems: true,
        }),
        summary: tokenizeForLocale(rest.summary, locale, {
          expandKoreanStems: true,
        }),
        body: tokenizeForLocale(bodyText, locale, {
          expandKoreanStems: false,
        }).slice(0, 400),
      },
    });
  };

  for (const entry of bundle.entries) {
    addDoc({
      id: `entry:${entry.slug}`,
      kind: "entry",
      locale: entry.locale,
      slug: entry.slug,
      url: entry.url,
      title: entry.title,
      summary: entry.description,
      topic: entry.topic,
      date: entry.date,
      tags: entry.tags,
      headings: entry.rendered.headings.map((h) => h.heading),
      bodyText: entry.rendered.plainText,
    });
  }

  for (const proj of bundle.projects) {
    addDoc({
      id: `project:${proj.slug}`,
      kind: "project",
      locale: proj.locale,
      slug: proj.slug,
      url: proj.url,
      title: proj.title,
      summary: proj.description,
      domain: proj.domain,
      date: proj.date,
      tags: [...proj.stack, proj.domain, proj.legacySlug].filter(Boolean),
      headings: proj.rendered.headings.map((h) => h.heading),
      bodyText: proj.rendered.plainText,
    });
  }

  for (const skill of bundle.skills) {
    addDoc({
      id: `skill:${skill.slug}`,
      kind: "skill",
      locale: skill.locale,
      slug: skill.slug,
      url: skill.url,
      title: skill.title,
      summary: skill.description,
      domain: skill.domainName,
      date: skill.date,
      tags: [
        ...skill.tiers.production,
        ...skill.tiers.personal,
        ...skill.tiers.learning,
      ],
      headings: skill.rendered.headings.map((h) => h.heading),
      bodyText: skill.rendered.plainText,
    });
  }

  for (const exp of bundle.experiences) {
    addDoc({
      id: `experience:${exp.id}`,
      kind: "experience",
      locale: exp.locale,
      slug: exp.id,
      url: exp.href,
      title: `${exp.company} · ${exp.designation}`,
      summary: exp.responsibilities.join(" "),
      track: exp.track,
      date: exp.year,
      tags: [exp.track, ...exp.relatedSkills],
      headings: [exp.company, exp.designation],
      bodyText: exp.responsibilities.join(" "),
    });
  }

  for (const page of [bundle.about, bundle.privacy].filter(
    (p): p is LoadedStaticPage => Boolean(p),
  )) {
    addDoc({
      id: `page:${page.slug}`,
      kind: "page",
      locale: page.locale,
      slug: page.slug,
      url: page.url,
      title: page.title,
      summary: page.description,
      date: page.date,
      tags: [page.slug],
      headings: page.rendered.headings.map((h) => h.heading),
      bodyText: page.rendered.plainText,
    });
  }

  return {
    version: "3.0.0",
    locale,
    generatedAt: new Date().toISOString(),
    weights: SEARCH_FIELD_WEIGHTS,
    documentCount: documents.length,
    documents,
  };
}

function tokenMatchesList(
  queryToken: string,
  fieldTokens: readonly string[],
): number {
  for (const candidate of fieldTokens) {
    if (candidate === queryToken) return 1.0;
  }
  for (const candidate of fieldTokens) {
    if (candidate.startsWith(queryToken) || candidate.includes(queryToken)) {
      return 0.85;
    }
  }
  return 0;
}

/**
 * Weighted multi-token AND search strictly scoped to one locale index.
 * Field weight hierarchy: `Title×5 > Tags×4 > Headings×2.5 > Summary×1.5` (> Body×0.5).
 */
export function searchWeightedIndex(
  index: StaticLocaleSearchIndex,
  rawQuery: string,
  options: {
    limit?: number;
    kind?: StaticSearchDocument["kind"];
    topic?: TopicId;
  } = {},
): WeightedSearchResult[] {
  const queryTokens = tokenizeForLocale(rawQuery, index.locale, {
    expandKoreanStems: false,
  });
  if (queryTokens.length === 0) return [];

  const results: WeightedSearchResult[] = [];

  for (const doc of index.documents) {
    if (doc.locale !== index.locale) continue;
    if (options.kind && doc.kind !== options.kind) continue;
    if (options.topic && doc.topic !== options.topic) continue;

    let totalScore = 0;
    const matchedFieldsSet = new Set<
      "title" | "tags" | "headings" | "summary" | "body"
    >();
    let allTokensMatched = true;

    for (const qTok of queryTokens) {
      let tokenScore = 0;

      const titleHit = tokenMatchesList(qTok, doc.tokens.title);
      if (titleHit > 0) {
        tokenScore += SEARCH_FIELD_WEIGHTS.title * titleHit;
        matchedFieldsSet.add("title");
      }

      const tagsHit = tokenMatchesList(qTok, doc.tokens.tags);
      if (tagsHit > 0) {
        tokenScore += SEARCH_FIELD_WEIGHTS.tags * tagsHit;
        matchedFieldsSet.add("tags");
      }

      const headingsHit = tokenMatchesList(qTok, doc.tokens.headings);
      if (headingsHit > 0) {
        tokenScore += SEARCH_FIELD_WEIGHTS.headings * headingsHit;
        matchedFieldsSet.add("headings");
      }

      const summaryHit = tokenMatchesList(qTok, doc.tokens.summary);
      if (summaryHit > 0) {
        tokenScore += SEARCH_FIELD_WEIGHTS.summary * summaryHit;
        matchedFieldsSet.add("summary");
      }

      const bodyHit = tokenMatchesList(qTok, doc.tokens.body);
      if (bodyHit > 0) {
        tokenScore += SEARCH_FIELD_WEIGHTS.body * bodyHit;
        matchedFieldsSet.add("body");
      }

      // Multi-token AND requirement: every token must match at least one field
      if (tokenScore === 0) {
        allTokensMatched = false;
        break;
      }
      totalScore += tokenScore;
    }

    if (!allTokensMatched) continue;

    results.push({
      document: doc,
      score: Math.round(totalScore * 1000) / 1000,
      matchedFields: Array.from(matchedFieldsSet),
      matchedTokens: queryTokens,
    });
  }

  results.sort(
    (a, b) =>
      b.score - a.score ||
      (b.document.date ?? "").localeCompare(a.document.date ?? "") ||
      a.document.slug.localeCompare(b.document.slug, "en"),
  );

  return typeof options.limit === "number"
    ? results.slice(0, options.limit)
    : results;
}
