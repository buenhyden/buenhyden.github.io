import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as thumbnails from "../../../../src/lib/content/resolve-thumbnail";
import { resetEditorialProfileForTests } from "../../../../src/lib/content/editorial-selection";
import { toSeriesSummary } from "../../../../src/lib/content/series-presentation";
import type { SeriesEntry } from "../../../../src/lib/posts";

// These cases pin the production selection; development keeps every valid
// draft (tests/unit/lib/content/selection-consumers.unit.test.ts covers both).
const mutableEnv = process.env as Record<string, string | undefined>;
const savedBlogEnv = mutableEnv.BLOG_ENV;
beforeEach(() => {
  mutableEnv.BLOG_ENV = "production";
  resetEditorialProfileForTests();
});
afterEach(() => {
  vi.restoreAllMocks();
  if (savedBlogEnv === undefined) delete mutableEnv.BLOG_ENV;
  else mutableEnv.BLOG_ENV = savedBlogEnv;
  resetEditorialProfileForTests();
});

function seriesPost(overrides: {
  slug: string;
  order?: number;
  date?: string;
  title?: string;
  draft?: boolean;
  section?: string;
  contentKind?: string;
  topicSegment?: string;
  categories?: string[];
  contentSubkind?: string;
  logicalSourceIdentity?: string;
}) {
  const section = overrides.section ?? "posts";
  const segments = overrides.topicSegment
    ? [overrides.topicSegment, overrides.slug]
    : [overrides.slug];
  return {
    section,
    slug: overrides.slug,
    slugSegments: segments,
    urlPath: `/${section}/${segments.join("/")}/`,
    sourcePath: "",
    logicalSourceIdentity: overrides.logicalSourceIdentity,
    sourceDir: "",
    content: "",
    wordCount: 0,
    meta: {
      title: overrides.title ?? overrides.slug,
      order: overrides.order,
      date: overrides.date,
      draft: overrides.draft ?? false,
      content_kind: overrides.contentKind,
      content_subkind: overrides.contentSubkind,
      categories: overrides.categories,
    },
    isIndex: false,
    isBranch: false,
    lang: "ko",
    ogImagePath: null,
  };
}

function seriesEntry(posts: ReturnType<typeof seriesPost>[]) {
  return {
    slug: "system-design",
    title: "시스템 설계 노트",
    postCount: posts.length,
    sections: ["posts"],
    posts,
    coverImagePath: null,
  } as unknown as SeriesEntry;
}

describe("series cover derivation", () => {
  it("reuses logical source and canonical media subrole in the exact series tuple", () => {
    const resolve = vi.spyOn(thumbnails, "resolveThumbnail");
    toSeriesSummary(seriesEntry([seriesPost({
      slug: "first",
      contentKind: "essay",
      contentSubkind: "personal",
      logicalSourceIdentity: "entries/first/index.md",
    })]));
    expect(resolve).toHaveBeenCalledExactlyOnceWith({
      sourceIdentity: "entries/first/index.md",
      locale: "ko",
      form: "essay",
      role: "personal",
      primaryArea: null,
      domain: null,
      surface: "series",
      authored: null,
    });
  });
  it("keeps the producer's catalog order even when authored order and dates disagree", () => {
    // The producer has already applied catalog member order. Presentation must
    // not select a different first entry from stale authored metadata.
    const summary = toSeriesSummary(
      seriesEntry([
        seriesPost({
          slug: "b",
          order: 2,
          date: "2026-01-01",
          contentKind: "note",
          topicSegment: "system-architecture-distributed-systems",
          categories: ["parallel-distributed-computing"],
        }),
        seriesPost({
          slug: "a",
          order: 1,
          date: "2026-02-01",
          contentKind: "note",
          topicSegment: "system-architecture-distributed-systems",
          categories: ["parallel-distributed-computing"],
        }),
      ]),
    );

    expect(summary.firstEntryKey).toBe(
      "ko::/posts/system-architecture-distributed-systems/b/",
    );
    expect(summary.cover).toBeNull();
  });

  it("ignores draft posts when choosing the cover", () => {
    const summary = toSeriesSummary(
      seriesEntry([
        seriesPost({
          slug: "draft",
          order: 1,
          date: "2026-01-01",
          draft: true,
          section: "blog",
          contentKind: "essay",
        }),
        seriesPost({
          slug: "live",
          order: 2,
          date: "2026-01-02",
          section: "blog",
          contentKind: "essay",
        }),
      ]),
    );

    expect(summary.firstEntryKey).toBe("ko::/blog/live/");
    expect(summary.cover).toBeNull();
  });

  it("preserves a producer's first member when dates and authored order are tied", () => {
    const summary = toSeriesSummary(
      seriesEntry([
        seriesPost({
          slug: "zeta",
          title: "Zeta",
          order: 1,
          date: "2026-01-01",
        }),
        seriesPost({
          slug: "alpha",
          title: "Alpha",
          order: 1,
          date: "2026-01-01",
        }),
      ]),
    );

    expect(summary.firstEntryKey).toBe("ko::/posts/zeta/");
  });

  it("has no cover when every entry is a draft", () => {
    const summary = toSeriesSummary(
      seriesEntry([seriesPost({ slug: "only", order: 1, draft: true })]),
    );

    expect(summary.firstEntryKey).toBeNull();
    expect(summary.cover).toBeNull();
  });
});

describe("series presentation model", () => {
  it("keeps full article bodies out of the client-side index payload", () => {
    const entry = {
      slug: "quiet-series",
      title: "Quiet series",
      postCount: 2,
      sections: ["posts", "blog"],
      posts: [
        {
          section: "posts",
          content: "large body".repeat(10_000),
          meta: { title: "One", content_kind: "note", draft: false },
          slugSegments: ["one"],
          urlPath: "/posts/one/",
          lang: "ko",
        },
      ],
      coverImagePath: null,
    } as unknown as SeriesEntry;

    expect(toSeriesSummary(entry)).toEqual({
      slug: "quiet-series",
      title: "Quiet series",
      // Carried through from the entry, not recounted from `posts`, so a
      // caller's draft policy stays the single source of the count.
      postCount: 2,
      sections: ["posts", "blog"],
      firstEntryKey: "ko::/posts/one/",
      cover: null,
    });
    expect(toSeriesSummary(entry)).not.toHaveProperty("posts");
    expect(JSON.stringify(toSeriesSummary(entry))).not.toContain("large body");
  });
});
