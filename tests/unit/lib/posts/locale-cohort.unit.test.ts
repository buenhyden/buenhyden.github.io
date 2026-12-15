import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  Post,
  PostMeta,
  RouteMap,
  RouteNode,
} from "../../../../src/lib/posts";

type Locale = "ko" | "en";
type Fixture = {
  id: string;
  lang: Locale;
  slug: string;
  section?: "posts" | "blog" | "til";
  draft?: boolean;
  kind?: "page" | "section";
  segments?: string[];
};

const mutableEnv: Record<string, string | undefined> = process.env;
const saved = {
  BLOG_ENV: mutableEnv.BLOG_ENV,
  NODE_ENV: mutableEnv.NODE_ENV,
  CONTENT_ROOT: mutableEnv.CONTENT_ROOT,
};
let tmpRoot: string;
let map: RouteMap;
let posts: typeof import("../../../../src/lib/posts");
let selection: typeof import("../../../../src/lib/content/editorial-selection");

function addFixture({
  id,
  lang,
  slug,
  section = "posts",
  draft = false,
  kind = "page",
  segments = section === "posts" ? [section, "entries", slug] : [section, slug],
}: Fixture): RouteNode {
  const routePath = `/${lang === "en" ? "en/" : ""}${segments.join("/")}/`;
  const bundleDir = `entries/${id}`;
  const stem = kind === "section" ? "_index" : "index";
  const sourcePath = `${bundleDir}/${stem}${lang === "en" ? ".en" : ""}.md`;
  const meta: PostMeta = {
    title: `${id} ${lang}`,
    date: "2026-10-22",
    draft,
    lang,
    slug,
    url: routePath,
    content_kind: "tutorial",
    content_subkind: "how-to",
  };
  const absolute = path.join(tmpRoot, sourcePath);
  fs.mkdirSync(path.dirname(absolute), { recursive: true });
  fs.writeFileSync(
    absolute,
    `---\n${Object.entries(meta)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join("\n")}\n---\n\nFixture body.\n`,
  );
  const node: RouteNode = {
    kind,
    routePath,
    segments,
    bundleDir,
    lang,
    meta,
    isIndex: kind === "section",
    isBranch: kind === "section",
    sourcePath,
    mediaBasePath: routePath,
  };
  map[routePath] = node;
  return node;
}

function setSourceDraft(node: RouteNode, draft: boolean): void {
  const file = path.join(tmpRoot, node.sourcePath);
  fs.writeFileSync(
    file,
    fs.readFileSync(file, "utf8").replace(/^draft:.*$/m, `draft: ${draft}`),
  );
}

function cohort(list: Post[], id: string): Post[] {
  return list.filter(
    (post) =>
      path.dirname(post.sourcePath) === path.join(tmpRoot, "entries", id),
  );
}

const destinations = (list: Post[]) =>
  list.map(({ lang, urlPath }) => ({ lang, urlPath }));

beforeEach(async () => {
  vi.resetModules();
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "posts-locale-cohort-"));
  map = {};
  addFixture({ id: "ko-only", lang: "ko", slug: "ko-original" });
  // EN is inserted first: grouping cannot use insertion order or equal public slugs.
  addFixture({ id: "translated", lang: "en", slug: "english-translation" });
  addFixture({ id: "translated", lang: "ko", slug: "korean-original" });
  addFixture({ id: "en-only", lang: "en", slug: "english-only" });
  for (const id of ["draft-en", "stale-public", "stale-draft", "all-draft"]) {
    addFixture({ id, lang: "ko", slug: `${id}-ko`, draft: id === "all-draft" });
    addFixture({
      id,
      lang: "en",
      slug: `${id}-en`,
      draft: id !== "stale-public",
    });
  }
  addFixture({
    id: "posts-root",
    lang: "ko",
    slug: "posts-root",
    kind: "section",
    segments: ["posts"],
  });
  addFixture({
    id: "date-bucket",
    lang: "ko",
    slug: "date-bucket",
    kind: "section",
    segments: ["posts", "2026"],
  });
  addFixture({
    id: "authored-branch",
    lang: "ko",
    slug: "authored-branch",
    kind: "section",
  });
  for (const section of ["blog", "til"] as const) {
    addFixture({
      id: `${section}-ko-only`,
      section,
      lang: "ko",
      slug: "ko-only",
    });
    addFixture({
      id: `${section}-translated`,
      section,
      lang: "ko",
      slug: "translated",
    });
    addFixture({
      id: `${section}-translated`,
      section,
      lang: "en",
      slug: "translated",
    });
  }
  mutableEnv.BLOG_ENV = "production";
  mutableEnv.NODE_ENV = "test";
  mutableEnv.CONTENT_ROOT = tmpRoot;
  vi.doMock("@/generated/route-map.json", () => ({ default: map }));
  vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
    loadSiteConfig: () => ({
      params: { defaultLanguageCode: "ko", supportedLanguages: ["ko", "en"] },
    }),
  }));
  vi.doMock(
    "../../../../scripts/lib/workspace/repository-layout.mjs",
    async (importOriginal) => ({
      ...(await importOriginal<Record<string, unknown>>()),
      CONTENT_ROOT: tmpRoot,
    }),
  );
  posts = await import("../../../../src/lib/posts");
  selection = await import("../../../../src/lib/content/editorial-selection");
});

afterEach(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete mutableEnv[key];
    else mutableEnv[key] = value;
  }
  vi.doUnmock("@/generated/route-map.json");
  vi.doUnmock("../../../../src/lib/config/site-config-loader");
  vi.doUnmock("../../../../scripts/lib/workspace/repository-layout.mjs");
  vi.resetModules();
  fs.rmSync(tmpRoot, { recursive: true, force: true });
});

describe("collapsed Posts source-locale cohorts", () => {
  it("keeps a KO-only source and its real canonical href for an EN UI request", async () => {
    expect(
      destinations(
        cohort(await posts.getSectionPosts("posts", { lang: "en" }), "ko-only"),
      ),
    ).toEqual([{ lang: "ko", urlPath: "/posts/entries/ko-original/" }]);
  });

  it("prefers the real EN sibling with a distinct slug without duplicating KO", async () => {
    expect(
      destinations(
        cohort(
          await posts.getSectionPosts("posts", { lang: "en" }),
          "translated",
        ),
      ),
    ).toEqual([
      { lang: "en", urlPath: "/en/posts/entries/english-translation/" },
    ]);
  });

  it("prefers KO over an earlier EN variant for a KO request", async () => {
    expect(
      destinations(
        cohort(
          await posts.getSectionPosts("posts", { lang: "ko" }),
          "translated",
        ),
      ),
    ).toEqual([{ lang: "ko", urlPath: "/posts/entries/korean-original/" }]);
  });

  it("uses the configured default before the first available source for a missing requested locale", async () => {
    expect(
      destinations(
        cohort(
          await posts.getSectionPosts("posts", { lang: "fr" }),
          "translated",
        ),
      ),
    ).toEqual([{ lang: "ko", urlPath: "/posts/entries/korean-original/" }]);
  });

  it("retains the existing first-source fallback when requested and default locales are absent", async () => {
    expect(
      destinations(
        cohort(await posts.getSectionPosts("posts", { lang: "ko" }), "en-only"),
      ),
    ).toEqual([{ lang: "en", urlPath: "/en/posts/entries/english-only/" }]);
  });

  it("selects published KO in production and draft EN in development without profile cache leakage", async () => {
    mutableEnv.NODE_ENV = "production";
    const read = async () =>
      destinations(
        cohort(
          await posts.getSectionPosts("posts", { lang: "en" }),
          "draft-en",
        ),
      );
    const ko = [{ lang: "ko", urlPath: "/posts/entries/draft-en-ko/" }];
    expect(await read()).toEqual(ko);
    mutableEnv.BLOG_ENV = "development";
    selection.resetEditorialProfileForTests();
    expect(await read()).toEqual([
      { lang: "en", urlPath: "/en/posts/entries/draft-en-en/" },
    ]);
    mutableEnv.BLOG_ENV = "production";
    selection.resetEditorialProfileForTests();
    expect(await read()).toEqual(ko);
  });

  it("excludes a currently authored EN draft before grouping despite stale published map metadata", async () => {
    const en = map["/en/posts/entries/stale-public-en/"];
    expect(en.meta.draft).toBe(false);
    setSourceDraft(en, true);
    expect(
      destinations(
        cohort(
          await posts.getSectionPosts("posts", { lang: "en" }),
          "stale-public",
        ),
      ),
    ).toEqual([{ lang: "ko", urlPath: "/posts/entries/stale-public-ko/" }]);
  });

  it("selects a currently authored EN publication despite stale draft map metadata", async () => {
    const en = map["/en/posts/entries/stale-draft-en/"];
    expect(en.meta.draft).toBe(true);
    setSourceDraft(en, false);
    expect(
      destinations(
        cohort(
          await posts.getSectionPosts("posts", { lang: "en" }),
          "stale-draft",
        ),
      ),
    ).toEqual([{ lang: "en", urlPath: "/en/posts/entries/stale-draft-en/" }]);
  });

  it("does not recover an entirely unselected source cohort", async () => {
    expect(
      cohort(await posts.getSectionPosts("posts", { lang: "en" }), "all-draft"),
    ).toEqual([]);
  });

  it("preserves root/date-bucket exclusion and includes a nonroot authored branch", async () => {
    const list = await posts.getSectionPosts("posts", { lang: "en" });
    expect(cohort(list, "posts-root")).toEqual([]);
    expect(cohort(list, "date-bucket")).toEqual([]);
    expect(destinations(cohort(list, "authored-branch"))).toEqual([
      { lang: "ko", urlPath: "/posts/entries/authored-branch/" },
    ]);
  });

  it("keeps allVariants requested-language filtering strict", async () => {
    const list = await posts.getSectionPosts("posts", {
      lang: "en",
      allVariants: true,
    });
    expect(list.every((post) => post.lang === "en")).toBe(true);
    expect(cohort(list, "ko-only")).toEqual([]);
    expect(destinations(cohort(list, "translated"))).toEqual([
      { lang: "en", urlPath: "/en/posts/entries/english-translation/" },
    ]);
    expect(
      (await posts.getSectionPosts("posts", { allVariants: true })).filter(
        (post) =>
          path.dirname(post.sourcePath) ===
          path.join(tmpRoot, "entries", "translated"),
      ),
    ).toHaveLength(2);
  });

  it.each(["blog", "til"] as const)(
    "keeps %s requested-language filtering strict",
    async (section) => {
      const list = await posts.getSectionPosts(section, { lang: "en" });
      expect(destinations(list)).toEqual([
        { lang: "en", urlPath: `/en/${section}/translated/` },
      ]);
      expect(cohort(list, `${section}-ko-only`)).toEqual([]);
    },
  );
});

describe("inherited-name locale requests", () => {
  it.each(["constructor", "__proto__"])(
    "uses the actual default source for missing requested locale %s",
    async (lang) => {
      const list = await posts.getSectionPosts("posts", { lang });
      expect(
        list.every(
          (post) =>
            typeof post.lang === "string" &&
            typeof post.urlPath === "string" &&
            typeof post.meta?.title === "string",
        ),
      ).toBe(true);
      expect(destinations(cohort(list, "translated"))).toEqual([
        { lang: "ko", urlPath: "/posts/entries/korean-original/" },
      ]);
      expect(destinations(cohort(list, "ko-only"))).toEqual([
        { lang: "ko", urlPath: "/posts/entries/ko-original/" },
      ]);
    },
  );
});
