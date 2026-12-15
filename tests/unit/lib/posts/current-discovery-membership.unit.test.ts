import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { RouteMap, RouteNode } from "@/lib/posts";
import { buildSearchIndex } from "../../../../scripts/build/generate-search-index.mjs";
import { createSearchEngine } from "@/lib/search/search-engine";
import { buildPublicClassificationCatalogue } from "@/lib/content/classification-catalogue";
import { loadClassificationDictionary } from "../../../../scripts/lib/content/classification-dictionary.mjs";

const contentRoot = fs.mkdtempSync(
  path.join(os.tmpdir(), "search-membership-"),
);
fs.mkdirSync(path.join(contentRoot, "entries"));
// One source per route: the published and the draft route differ in draft.
for (const draft of [false, true])
  fs.writeFileSync(
    path.join(contentRoot, `entries/${draft ? "draft" : "a"}.md`),
    `---\ntitle: Alpha\ndraft: ${draft}\ncategories: [security]\ncontent_kind: reference\ncontent_subkind: concept-reference\n---\nAlpha`,
  );
const node = (lang: string, draft: boolean) => ({
  kind: "page",
  routePath: `${lang === "en" ? "/en" : ""}/posts/${draft ? "draft" : "a"}/`,
  segments: ["posts", draft ? "draft" : "a"],
  lang,
  sourcePath: `entries/${draft ? "draft" : "a"}.md`,
  isIndex: false,
  isBranch: false,
  meta: {
    title: "Alpha",
    draft,
    categories: ["security"],
    content_kind: "reference",
    content_subkind: "concept-reference",
    thumbnail_origin: "none",
  },
});
const routeMap = Object.fromEntries(
  [node("ko", false), node("en", false), node("ko", true)].map((item) => [
    item.routePath,
    item,
  ]),
);
const projectArea = () => ({ primary_area: "sec", related_areas: ["dm"] });
afterAll(() => fs.rmSync(contentRoot, { recursive: true, force: true }));

describe("current search discovery membership", () => {
  it("uses the same registered Areas and View membership for published KO/EN and development drafts", async () => {
    const catalogue = buildPublicClassificationCatalogue(
      loadClassificationDictionary(),
    );
    const production = buildSearchIndex(routeMap, {
      profile: "production",
      contentRoot,
      projectArea,
    });
    const development = buildSearchIndex(routeMap, {
      profile: "development",
      contentRoot,
      projectArea,
    });
    expect(production).toHaveLength(2);
    expect(development).toHaveLength(3);
    const engine = await createSearchEngine(production);
    for (const language of ["ko", "en"] as const) {
      expect(
        engine.search("", {
          language,
          catalogue,
          scope: [
            { family: "area", key: "data-management" },
            { family: "view", key: "data" },
          ],
        }),
      ).toHaveLength(1);
    }
    const draftEngine = await createSearchEngine(development);
    expect(
      draftEngine.search("", {
        language: "ko",
        catalogue,
        scope: { family: "view", key: "data" },
      }),
    ).toHaveLength(2);
    expect(JSON.stringify(production)).not.toMatch(
      /zk_source|observed_sha256|20_ZK|document_assignments/,
    );
  });
});

describe("current Topic reading membership", () => {
  it.each(["development", "production"] as const)(
    "keeps body-bearing Topics through the real %s listing and related APIs",
    async (profile) => {
      const map: RouteMap = {};
      for (const lang of ["ko", "en"]) {
        const add = (
          segments: string[],
          title: string,
          kind: RouteNode["kind"],
          isBranch: boolean,
          draft = false,
          categories = ["algorithms"],
        ) => {
          const bundleDir = `reading/${title}`;
          const sourcePath = `${bundleDir}/${lang === "en" ? "index.en.md" : "index.md"}`;
          const publicSegments =
            segments[0] === "posts" && segments.length > 1
              ? ["posts", "entries", segments[1]]
              : segments;
          const routePath = `${lang === "en" ? "/en" : ""}/${publicSegments.join("/")}/`;
          fs.mkdirSync(path.join(contentRoot, bundleDir), { recursive: true });
          fs.writeFileSync(
            path.join(contentRoot, sourcePath),
            `---\ntitle: ${title}\ndraft: ${draft}\ncategories: [${categories.join(", ")}]\n---\nBody of ${title}`,
          );
          map[routePath] = {
            kind,
            routePath,
            segments,
            bundleDir,
            sourcePath,
            lang,
            isIndex: true,
            isBranch,
            mediaBasePath: "/",
            meta: { title, date: "2026-10-25" },
          };
        };
        add(["posts"], "Root", "section", true);
        add(["til", "2026", "10"], "DateBucket", "section", true);
        add(["posts", "alpha"], "Alpha", "section", true);
        add(["posts", "beta"], "Beta", "section", true);
        add(["posts", "leaf"], "Leaf", "page", false, false, ["databases"]);
        add(["posts", "draft"], "Draft", "section", true, true);
        add(["about", "profile"], "About", "page", false);
      }
      vi.resetModules();
      vi.stubEnv("BLOG_ENV", profile);
      vi.doMock("@/generated/route-map.json", () => ({ default: map }));
      vi.doMock(
        "../../../../scripts/lib/workspace/repository-layout.mjs",
        async (importOriginal) => ({
          ...(await importOriginal<Record<string, unknown>>()),
          CONTENT_ROOT: contentRoot,
        }),
      );
      try {
        const { getSectionPosts, getAllContentPosts, getRelatedPosts } =
          await import("@/lib/posts");
        for (const lang of ["ko", "en"]) {
          const prefix = lang === "en" ? "/en" : "";
          const section = await getSectionPosts("posts", { lang });
          const expected = ["alpha", "beta", "leaf"];
          if (profile === "development") expected.push("draft");
          expect(section.map((post) => post.slug).sort()).toEqual(
            expected.sort(),
          );
          expect(section.every((post) => post.lang === lang)).toBe(true);
          expect(await getSectionPosts("til", { lang })).toEqual([]);
          const all = await getAllContentPosts({ lang });
          expect(all.map((post) => post.urlPath).sort()).toEqual(
            [
              ...expected.map((slug) => `${prefix}/posts/entries/${slug}/`),
              `${prefix}/about/profile/`,
            ].sort(),
          );
          const current = section.find((post) => post.slug === "alpha")!;
          expect(current).toMatchObject({ isBranch: true, isIndex: true });
          expect(current.content).toContain("Body of Alpha");
          const related = await getRelatedPosts(current);
          expect(related.map((post) => post.urlPath).sort()).toEqual(
            (profile === "development" ? ["beta", "draft"] : ["beta"])
              .map((slug) => `${prefix}/posts/entries/${slug}/`)
              .sort(),
          );
          expect(related.every((post) => post.lang === lang)).toBe(true);
          expect(
            await getRelatedPosts(
              section.find((post) => post.slug === "leaf")!,
            ),
          ).toEqual([]);
        }
      } finally {
        vi.doUnmock("@/generated/route-map.json");
        vi.doUnmock("../../../../scripts/lib/workspace/repository-layout.mjs");
        vi.unstubAllEnvs();
        vi.resetModules();
      }
    },
  );
});
