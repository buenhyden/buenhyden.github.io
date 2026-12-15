/**
 * Every remaining inclusion check routes through the shared selector.
 *
 * One table builds the fixture ID set each consumer produces over the fixture
 * route map, then asserts it equals D in development and P in production,
 * restricted to the consumer's own section and language. The fixture posts are
 * copied into posts/, til/ and about/ so every static-params consumer sees the
 * same A/B/C/L candidates. Pure consumers receive the development read, so
 * their own check (not the reader's) is what decides production.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REPO_ROOT } from "../../../../scripts/lib/workspace/repository-layout.mjs";
import type { Post, RouteMap, RouteNode } from "../../../../src/lib/posts";

type Id = "A" | "B" | "C" | "L" | "G" | "S";

// Read by literal path in readdirSync so fixture-consumer-ownership sees this
// file as a direct consumer.
const FIXTURE_ENTRIES_A_PUBLIC_DIR =
  "tests/fixtures/content-profiles/content/entries/a-public";
const FIXTURE_ENTRIES_B_DRAFT_DIR =
  "tests/fixtures/content-profiles/content/entries/b-draft";
const FIXTURE_ENTRIES_C_MISSING_DIR =
  "tests/fixtures/content-profiles/content/entries/c-second-draft";
const FIXTURE_ENTRIES_G_GEO_DIR =
  "tests/fixtures/content-profiles/content/entries/g-geo";
const FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR =
  "tests/fixtures/content-profiles/content/entries/s-sibling-draft";

const ID_BY_STEM: Record<string, Id> = {
  "a-public": "A",
  "b-draft": "B",
  "c-second-draft": "C",
  "b-draft.en": "L",
  "g-geo": "G",
  "s-sibling-draft": "S",
};
const D: readonly Id[] = ["A", "B", "C", "L", "G", "S"];
const P: readonly Id[] = ["A", "G"];
const SECTIONS = ["posts", "blog", "til", "about"];

const mutableEnv = process.env as Record<string, string | undefined>;
const saved = {
  BLOG_ENV: mutableEnv.BLOG_ENV,
  CONTENT_ROOT: mutableEnv.CONTENT_ROOT,
};
let tmpRoot: string;

function copyEntries(sourceDir: string, entries: string[], destDir: string) {
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of entries) {
    fs.copyFileSync(path.join(sourceDir, entry), path.join(destDir, entry));
  }
}

function buildFixtureCopy(destRoot: string) {
  // Storage documents carry their public route in `url`, so each section copy
  // gets its own entries/<section>-<key> folder and a url in that section.
  const mdOnly = (names: string[]) =>
    names.filter((name) => name.endsWith(".md"));
  for (const [key, dir, names] of [
    [
      "a-public",
      FIXTURE_ENTRIES_A_PUBLIC_DIR,
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_A_PUBLIC_DIR)),
    ],
    [
      "b-draft",
      FIXTURE_ENTRIES_B_DRAFT_DIR,
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_B_DRAFT_DIR)),
    ],
    [
      "c-second-draft",
      FIXTURE_ENTRIES_C_MISSING_DIR,
      fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_C_MISSING_DIR)),
    ],
  ] as const) {
    const sourceDir = path.resolve(REPO_ROOT, dir);
    const mdEntries = mdOnly([...names]);
    for (const section of ["posts", "til", "about"]) {
      const destDir = path.join(destRoot, "entries", `${section}-${key}`);
      fs.mkdirSync(destDir, { recursive: true });
      for (const entry of mdEntries) {
        const text = fs
          .readFileSync(path.join(sourceDir, entry), "utf8")
          .replace(/^url: "\/posts\//m, `url: "/${section}/`);
        fs.writeFileSync(path.join(destDir, entry), text);
      }
    }
  }
  // Blog documents already declare a /blog/ url.
  copyEntries(
    path.resolve(REPO_ROOT, FIXTURE_ENTRIES_G_GEO_DIR),
    fs.readdirSync(path.resolve(REPO_ROOT, FIXTURE_ENTRIES_G_GEO_DIR)),
    path.join(destRoot, "entries", "blog-g-geo"),
  );
  copyEntries(
    path.resolve(REPO_ROOT, FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR),
    fs.readdirSync(
      path.resolve(REPO_ROOT, FIXTURE_ENTRIES_S_SIBLING_DRAFT_DIR),
    ),
    path.join(destRoot, "entries", "blog-s-sibling-draft"),
  );
}

function idOf(sourcePath: string): Id {
  // The ID comes from the entries key (entries/<section>-<key>/index[.en].md).
  const storage =
    /(?:^|\/)entries\/(?:posts|til|about|blog)-([^/]+)\/index(\.en)?\.md$/.exec(
      sourcePath.replace(/\\/g, "/"),
    );
  if (!storage) throw new Error(`no fixture ID for ${sourcePath}`);
  const stem = `${storage[1]}${storage[2] ?? ""}`;
  const id = ID_BY_STEM[stem];
  if (!id) throw new Error(`no fixture ID for ${sourcePath}`);
  return id;
}

const sorted = (ids: Iterable<Id>) => [...new Set(ids)].sort();

async function loadModules() {
  vi.resetModules();
  mutableEnv.CONTENT_ROOT = tmpRoot;
  const { generateRouteMap } = await import("../../../../src/lib/indexer");
  const map = generateRouteMap();
  vi.doMock("@/generated/route-map.json", () => ({ default: map }));
  // Area descriptors have their own classification contract. These copied
  // draft fixtures test route/profile selection, and do not carry an Area
  // assignment. Their generated Area params are outside idsFromParams.
  vi.doMock(
    "@/components/content/SectionIndexPage",
    async (importOriginal) => ({
      ...(await importOriginal<
        typeof import("../../../../src/components/content/SectionIndexPage")
      >()),
      getPostsAreaDescriptors: async () => [],
    }),
  );
  vi.doMock(
    "../../../../scripts/lib/workspace/repository-layout.mjs",
    async (importOriginal) => ({
      ...(await importOriginal<Record<string, unknown>>()),
      CONTENT_ROOT: tmpRoot,
    }),
  );
  return {
    map,
    posts: await import("../../../../src/lib/posts"),
    selection: await import("../../../../src/lib/content/editorial-selection"),
    routing: await import("../../../../src/lib/content/routing"),
    scoped: await import("../../../../src/lib/content/scoped-taxonomy"),
    aboutProjects: await import("../../../../src/lib/content/about-projects"),
    aboutPage: await import("../../../../src/lib/content/about-page"),
    series: await import("../../../../src/lib/content/series-presentation"),
    availability:
      await import("../../../../src/lib/content/localized-route-availability"),
    postsPage: await import("../../../../src/app/posts/[...slug]/page"),
    blogPage: await import("../../../../src/app/blog/[[...slug]]/page"),
    tilPage: await import("../../../../src/app/til/[[...slug]]/page"),
    aboutSlugPage: await import("../../../../src/app/about/[...slug]/page"),
    langPage: await import("../../../../src/app/[lang]/[...slug]/page"),
  };
}

type Modules = Awaited<ReturnType<typeof loadModules>>;

/** Params → fixture IDs, through the route node each emitted slug names. */
function idsFromParams(
  map: RouteMap,
  section: string,
  params: Array<{ slug: string[]; lang?: string }>,
): Id[] {
  const byRoute = new Map(
    Object.values(map).map((node) => [
      `${node.lang}:${node.segments.join("/")}`,
      node,
    ]),
  );
  return params.flatMap(({ slug, lang }) => {
    const segments = lang ? slug : [section, ...slug];
    const node = byRoute.get(`${lang ?? "ko"}:${segments.join("/")}`);
    return node ? [idOf(node.sourcePath)] : [];
  });
}

type Consumer = {
  name: string;
  domain: readonly Id[];
  run: (m: Modules, candidates: Post[]) => Promise<Id[]> | Id[];
};

const idByHref = (candidates: Post[]) =>
  new Map(candidates.map((post) => [post.urlPath, idOf(post.sourcePath)]));

const CONSUMERS: Consumer[] = [
  {
    name: "posts static params",
    domain: ["A", "B", "C"],
    run: async (m) =>
      idsFromParams(m.map, "posts", await m.postsPage.generateStaticParams()),
  },
  {
    name: "blog static params",
    domain: ["G", "S"],
    run: async (m) =>
      idsFromParams(m.map, "blog", await m.blogPage.generateStaticParams()),
  },
  {
    name: "til static params",
    domain: ["A", "B", "C"],
    run: async (m) =>
      idsFromParams(m.map, "til", await m.tilPage.generateStaticParams()),
  },
  {
    name: "about static params",
    domain: ["A", "B", "C"],
    run: async (m) =>
      idsFromParams(
        m.map,
        "about",
        await m.aboutSlugPage.generateStaticParams(),
      ),
  },
  {
    name: "[lang] static params",
    domain: ["L"],
    run: async (m) =>
      idsFromParams(m.map, "", await m.langPage.generateStaticParams()),
  },
  {
    name: "breadcrumb hrefs",
    domain: D,
    run: (m) =>
      Object.values(m.map)
        .filter((node) => m.routing.getGeneratedRouteHref(node.routePath))
        .map((node) => idOf(node.sourcePath)),
  },
  {
    name: "scoped taxonomy",
    domain: D,
    run: (m, candidates) =>
      m.scoped
        .buildScopedTaxonomyIndex(
          candidates.map((post) => ({
            ...post,
            meta: { ...post.meta, tags: [idOf(post.sourcePath)] },
          })),
          m.scoped.resolveSectionRegistry(SECTIONS),
        )
        .tags.map((stat) => stat.term as Id),
  },
  {
    name: "now entries",
    domain: D,
    run: (m, candidates) => {
      const ids = idByHref(candidates);
      return m.scoped
        .buildNowEntries(
          candidates,
          m.scoped.resolveSectionRegistry(SECTIONS),
          100,
        )
        .map((entry) => ids.get(entry.href)!);
    },
  },
  {
    name: "about projects",
    domain: D,
    run: (m, candidates) => {
      const ids = idByHref(candidates);
      return m.aboutProjects
        .selectAboutProjects(
          candidates.map((post) => ({
            ...post,
            slugSegments: ["projects", post.slug],
          })),
        )
        .map((project) => ids.get(project.detailHref)!);
    },
  },
  {
    name: "about branches",
    domain: D,
    run: (m) =>
      m.aboutPage
        .selectAboutBranchNodes(
          Object.values(m.map).map((node): RouteNode => ({
            ...node,
            segments: ["about", node.routePath],
            isBranch: true,
            lang: "ko",
          })),
          "ko",
        )
        .map((node) => idOf(node.sourcePath)),
  },
  {
    name: "series cover",
    domain: D,
    run: (m, candidates) =>
      candidates
        .filter(
          (post) =>
            m.series.toSeriesSummary({
              slug: "s",
              title: "s",
              postCount: 1,
              sections: [post.section],
              posts: [post],
              coverImagePath: null,
            }).firstEntryKey !== null,
        )
        .map((post) => idOf(post.sourcePath)),
  },
  {
    // getSeriesNavigation draws its members only from this read, so a draft
    // series member stays out of production navigation.
    name: "series navigation source",
    domain: D,
    run: async (m) =>
      (
        await Promise.all(
          ["ko", "en"].map((lang) => m.posts.getAllContentPosts({ lang })),
        )
      )
        .flat()
        .map((post) => idOf(post.sourcePath))
        .filter((id) => D.includes(id)),
  },
  {
    name: "localized availability",
    domain: D,
    run: (m) => {
      const nodes = Object.values(m.map);
      const availability = m.availability.buildLocalizedRouteAvailability(
        m.map,
        {
          defaultLanguage: "ko",
          supportedLanguages: ["ko", "en"],
          profile: m.selection.editorialProfile(),
        },
      );
      return Object.values(availability.routes).flatMap((entry) =>
        Object.values(entry.locales).flatMap((href) => {
          const node = nodes.find((candidate) => candidate.routePath === href);
          return node ? [idOf(node.sourcePath)] : [];
        }),
      );
    },
  },
];

describe("every consumer selects D in development and P in production", () => {
  let m: Modules;
  let candidates: Post[];

  beforeEach(async () => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "selection-consumers-"));
    buildFixtureCopy(tmpRoot);
    mutableEnv.BLOG_ENV = "development";
    m = await loadModules();
    candidates = await readCandidates(m);
  });

  afterEach(() => {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete mutableEnv[key];
      else mutableEnv[key] = value;
    }
    vi.doUnmock("@/generated/route-map.json");
    vi.doUnmock("@/components/content/SectionIndexPage");
    vi.doUnmock("../../../../scripts/lib/workspace/repository-layout.mjs");
    vi.resetModules();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  /** The development read: every valid candidate in posts and blog, both languages. */
  async function readCandidates(m: Modules): Promise<Post[]> {
    const lists = await Promise.all(
      ["posts", "blog"].flatMap((section) =>
        ["ko", "en"].map((lang) => m.posts.getSectionPosts(section, { lang })),
      ),
    );
    return lists.flat();
  }

  it.each(["development", "production"] as const)(
    "%s: each consumer's ID set is the profile set within its domain",
    async (profile) => {
      expect(sorted(candidates.map((post) => idOf(post.sourcePath)))).toEqual(
        sorted(D),
      );
      mutableEnv.BLOG_ENV = profile;
      m.selection.resetEditorialProfileForTests();

      const profileSet = profile === "development" ? D : P;
      // A throwing consumer shows as its error, so one run reports the whole table.
      const table: Record<string, Id[] | string> = {};
      const expected: Record<string, Id[]> = {};
      for (const consumer of CONSUMERS) {
        try {
          table[consumer.name] = sorted(await consumer.run(m, candidates));
        } catch (error) {
          table[consumer.name] = String(error);
        }
        expected[consumer.name] = sorted(
          consumer.domain.filter((id) => profileSet.includes(id)),
        );
      }
      expect(table).toEqual(expected);
    },
  );
});
