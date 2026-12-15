import type { CollectionEntry } from "@/components/surfaces/collections/CollectionSurface.types";
import type { SiteConfig } from "@/lib/config/site-config";
import type { ResolvedThumbnail } from "@/lib/content/resolve-thumbnail";
import type { SearchDocument } from "@/lib/search/search-engine";
import type { Post } from "@/lib/posts";
import type React from "react";

/**
 * Shared fixtures for the recognition-media tasks. Defined once so no task
 * needs to repeat another task's setup.
 *
 * Presentation-dependent fixtures are deliberately absent: ThumbnailPresentation
 * does not exist until Task 3, and collection surface models are added by the
 * tasks that first render them.
 */

/** One authored source. Never a catalogue plate. */
export const AUTHORED_THUMBNAIL: ResolvedThumbnail = {
  origin: "authored",
  src: "/images/authored/lead.png",
  width: 1200,
  height: 800,
  alt: "",
  semanticRole: "decorative",
};

/** A collection entry with overridable classification. */
export function entryWith(
  overrides: Partial<CollectionEntry> = {},
): CollectionEntry {
  return {
    key: overrides.key ?? `ko::/posts/${overrides.area ?? "sample"}/`,
    title: "샘플 노트",
    href: "/posts/sample/",
    description: "설명",
    date: "2026-07-26",
    content: "",
    categories: [],
    tags: [],
    section: "posts",
    contentKind: "note",
    ...overrides,
  };
}

/** A taxonomy index stub. Consensus polling must ignore these. */
export function indexStubEntry(
  overrides: Partial<CollectionEntry> = {},
): CollectionEntry {
  return entryWith({
    key: "ko::/posts/sample/_index",
    contentKind: "reference",
    ...overrides,
  });
}

export const textOnlyEntry = entryWith({
  key: "ko::/blog/a/",
  section: "blog",
  contentKind: undefined,
});
export const resolvableEntry = entryWith({
  key: "ko::/blog/b/",
  section: "blog",
  contentKind: "essay",
});
export const alsoResolvableEntry = entryWith({
  key: "ko::/blog/c/",
  section: "blog",
  contentKind: "essay",
});
export const olderResolvable = entryWith({
  key: "ko::/til/2026/03/a/",
  section: "til",
  date: "2026-03-01",
});
export const newerResolvable = entryWith({
  key: "ko::/til/2026/07/b/",
  section: "til",
  date: "2026-07-01",
});

/** A minimal Post for a given reading section. */
export function readerFixture(section: "posts" | "blog" | "til"): Post {
  return {
    section,
    slug: "sample",
    slugSegments:
      section === "posts" ? ["machine-learning-ai", "sample"] : ["sample"],
    urlPath: `/${section}/sample/`,
    sourcePath: `/abs/${section}/sample.md`,
    content: "본문",
    wordCount: 2,
    meta: {
      draft: false,
      title: "샘플",
      date: "2026-07-26",
      description: "설명",
    },
    isIndex: false,
    isBranch: false,
    lang: "ko",
    ogImagePath: null,
    sourceDir: `/abs/${section}/`,
  } as Post;
}

export const technicalPost = readerFixture("posts");

/** One search document with overridable classification. */
export function doc(
  overrides: Partial<SearchDocument> & { key: string },
): SearchDocument {
  return {
    title: "샘플",
    urlPath: `/posts/${overrides.key}/`,
    section: "posts",
    lang: "ko",
    ...overrides,
  };
}

/** Walks a rendered element tree for the first child carrying a named prop. */
export function findChildByProp(
  element: React.ReactElement,
  prop: string,
): React.ReactElement | undefined {
  const children = (element.props as { children?: unknown }).children;
  const list = Array.isArray(children) ? children : [children];
  return list.find(
    (child): child is React.ReactElement =>
      Boolean(child) &&
      typeof (child as React.ReactElement).props === "object" &&
      (child as React.ReactElement).props !== null &&
      prop in ((child as React.ReactElement).props as object),
  );
}

/** Provenance environment for build-manifest tests. */
export const fixtureEnv = Object.freeze({
  GITHUB_REPOSITORY: "buenhyden/blog-data",
  GITHUB_REF: "refs/heads/feat/web-editorial-thumbnail-redesign",
  GITHUB_SHA: "0e020b21c0000000000000000000000000000000",
  GITHUB_RUN_ID: "1000000001",
  BUILDER_RUN_ID: "2000000002",
  ARTIFACT_NAME: "github-pages",
});

/**
 * No shared SiteConfig fixture exists in this repository; every test that needs
 * one builds an inline cast. This is that cast, defined once. Do not widen
 * SiteConfig to make a fixture assignable.
 */
export const SITE_CONFIG_FIXTURE = {
  baseURL: "https://buenhyden.github.io/",
  languageCode: "ko-KR",
  title: { default: "buenhyden", ko: "buenhyden", en: "buenhyden" },
  params: {
    author: "Buenhyden",
    defaultLanguageCode: "ko",
    socialIcons: [{ name: "github", url: "https://github.com/buenhyden" }],
  },
} as unknown as SiteConfig;
