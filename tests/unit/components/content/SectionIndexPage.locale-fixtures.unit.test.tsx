import type { CollectionSurfaceModel } from "@/components/surfaces/collections/CollectionSurface.types";
import { classifiedTopicFixture } from "../../../fixtures/classified-topic";
import type { PostMeta, RouteMap, RouteNode } from "@/lib/posts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildPublicClassificationCatalogue } from "@/lib/content/classification-catalogue";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

async function prepareFixture() {
  const sourceRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), "posts-area-render-"),
  );
  const tempRoot = path.resolve(os.tmpdir());
  if (!path.resolve(sourceRoot).startsWith(`${tempRoot}${path.sep}`)) {
    throw new Error("Fixture root escaped the temporary directory");
  }
  let classified: ReturnType<typeof classifiedTopicFixture> | undefined;
  const dispose = () => {
    classified?.dispose();
    vi.doUnmock(
      "../../../../scripts/lib/content/classification-dictionary.mjs",
    );
    vi.doUnmock("@/generated/route-map.json");
    vi.doUnmock("../../../../scripts/lib/workspace/repository-layout.mjs");
    vi.unstubAllEnvs();
    vi.resetModules();
    fs.rmSync(sourceRoot, { recursive: true, force: true });
  };
  try {
    const map: RouteMap = {};
    const privateSentinel = "AREA_PRIVATE_RENDER_7b5822";
    const draftBodySentinel = "AREA_DRAFT_BODY_2f9a18";
    classified = classifiedTopicFixture("rob", "robotics", ["msf"]);
    const seed = classified.entry;
    const classifiedRoot = classified.root;
    const writeSource = (
      id: string,
      language: "ko" | "en",
      slug: string,
      draft = false,
    ) => {
      const routePath = `/${language === "en" ? "en/" : ""}posts/entries/${slug}/`;
      const bundleDir = `entries/${id}`;
      const sourcePath = `${bundleDir}/index${language === "en" ? ".en" : ""}.md`;
      const meta: PostMeta = {
        title: `${id} ${language}`,
        date: "2026-10-22",
        draft,
        status: "active",
        type: "content/topic",
        content_kind: "reference",
        content_subkind: "concept-reference",
        categories: seed.meta.categories,
        ...(id === "ko-only" || draft
          ? {}
          : { zk_sources: seed.meta.zk_sources }),
        private_authoring_secret: privateSentinel,
        slug,
        url: routePath,
      };
      const sourceFile = path.join(sourceRoot, sourcePath);
      fs.mkdirSync(path.dirname(sourceFile), { recursive: true });
      fs.writeFileSync(
        sourceFile,
        `---\n${Object.entries(meta)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join(
            "\n",
          )}\n---\n\n${draft ? draftBodySentinel : "Fixture body."}\n`,
      );
      const node: RouteNode = {
        kind: "section",
        routePath,
        segments: ["posts", "entries", slug],
        bundleDir,
        lang: language,
        meta,
        isIndex: true,
        isBranch: true,
        sourcePath,
        mediaBasePath: routePath,
      };
      map[routePath] = node;
      return node;
    };
    const writeLanding = (language: "ko" | "en") => {
      const routePath = language === "en" ? "/en/posts/" : "/posts/";
      const sourcePath = `collections/computer-science-engineering/_index${language === "en" ? ".en" : ""}.md`;
      const meta: PostMeta = {
        title: language === "en" ? "Posts EN" : "Posts KO",
        description: language === "en" ? "English deck" : "한국어 소개",
        date: "2026-10-22",
        draft: false,
        status: "active",
        type: "content/topic",
        content_kind: "reference",
        content_subkind: "knowledge-area-index",
        categories: ["systems-fundamentals"],
      };
      const authored =
        language === "en"
          ? "## English authored ROOT\n\n[EN authored target](/en/posts/entries/english-translation/)"
          : "## 한국어 원고 ROOT\n\n[KO authored target](/posts/entries/korean-original/)";
      const sourceFile = path.join(sourceRoot, sourcePath);
      fs.mkdirSync(path.dirname(sourceFile), { recursive: true });
      fs.writeFileSync(
        sourceFile,
        `---\n${Object.entries(meta)
          .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
          .join("\n")}\n---\n\n${authored}\n`,
      );
      map[routePath] = {
        kind: "section",
        routePath,
        segments: ["posts"],
        bundleDir: "collections/computer-science-engineering",
        lang: language,
        meta,
        isIndex: true,
        isBranch: true,
        sourcePath,
        mediaBasePath: routePath,
      };
    };
    writeLanding("ko");
    writeLanding("en");
    const korean = writeSource("translated", "ko", "korean-original");
    const english = writeSource("translated", "en", "english-translation");
    const fallback = writeSource("ko-only", "ko", "korean-only");
    const draft = writeSource("draft", "ko", "draft-hidden", true);
    vi.stubEnv("BLOG_ENV", "production");
    vi.resetModules();
    vi.doMock("@/generated/route-map.json", () => ({ default: map }));
    vi.doMock(
      "../../../../scripts/lib/workspace/repository-layout.mjs",
      async (importOriginal) => ({
        ...(await importOriginal<Record<string, unknown>>()),
        CONTENT_ROOT: sourceRoot,
      }),
    );
    vi.doMock(
      "../../../../scripts/lib/content/classification-dictionary.mjs",
      async (importOriginal) => {
        const actual =
          await importOriginal<
            typeof import("../../../../scripts/lib/content/classification-dictionary.mjs")
          >();
        return {
          ...actual,
          loadClassificationDictionary: () =>
            actual.loadClassificationDictionary(classifiedRoot),
        };
      },
    );
    const posts = await import("@/lib/posts");
    const page = await import("@/components/content/SectionIndexPage");
    const editorial = await import("@/lib/content/editorial-selection");
    const server = await import("react-dom/server");
    const rendered = async (language: "ko" | "en", areaSlug?: string) => {
      const element = await page.renderSectionIndexPage(
        "posts",
        1,
        language,
        areaSlug,
      );
      const model = element.props.children[1].props
        .model as CollectionSurfaceModel;
      const html = server.renderToStaticMarkup(element);
      const documentRoot = document.createElement("main");
      documentRoot.innerHTML = html;
      const catalogue = documentRoot.querySelector(
        "[data-posts-index-catalogue]",
      );
      const rows = Array.from(
        catalogue?.querySelectorAll(":scope > li") ?? [],
      ).map((row) => ({
        href: row.querySelector("a")?.getAttribute("href"),
        title: row.querySelector("[data-posts-index-title]")?.textContent,
        lang: row
          .querySelector("[data-posts-index-title]")
          ?.getAttribute("lang"),
        classification: row.querySelector(
          "[data-posts-public-classification]",
        )?.textContent,
      }));
      return { html, documentRoot, rows, model };
    };
    return {
      sourceRoot, classified, seed, korean, english, fallback, draft,
      privateSentinel, draftBodySentinel, posts, page, editorial, rendered, dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

describe("Posts Area source locale fixture render", () => {
  let fixture: Awaited<ReturnType<typeof prepareFixture>> | undefined;
  beforeAll(async () => {
    fixture = await prepareFixture();
  });
  afterAll(() => {
    fixture?.dispose();
  });
  it("renders a selected translated slug and keeps a KO-only canonical fallback from a valid source fixture", async () => {
    if (!fixture) throw new Error("Locale fixture setup did not complete");
    const {
      sourceRoot, classified, seed, korean, english, fallback, draft,
      privateSentinel, draftBodySentinel, posts, page, editorial, rendered,
    } = fixture;
    const selectedEnglish = await posts.getSectionPosts("posts", {
      lang: "en",
    });
    const selectedKorean = await posts.getSectionPosts("posts", {
      lang: "ko",
    });
    expect(selectedEnglish.map((post) => post.urlPath)).toContain(
      english.routePath,
    );
    expect(selectedEnglish.map((post) => post.urlPath)).toContain(
      fallback.routePath,
    );
    expect(selectedEnglish.map((post) => post.urlPath)).not.toContain(
      korean.routePath,
    );
    expect(selectedKorean.map((post) => post.urlPath)).toContain(
      korean.routePath,
    );
    expect(selectedEnglish.map((post) => post.urlPath)).not.toContain(
      draft.routePath,
    );
    expect(selectedEnglish).toHaveLength(2);
    expect(
      [...selectedEnglish, ...selectedKorean]
        .map((post) => post.content)
        .join("\n"),
    ).not.toContain(draftBodySentinel);
    expect(selectedKorean).toHaveLength(2);
    expect(
      [...selectedEnglish, ...selectedKorean].every((post) => post.isBranch),
    ).toBe(true);
    await expect(page.getPostsAreaDescriptors("en")).rejects.toThrow(
      "Selected public content has no checked Area assignment",
    );
    const seedSource = seed.meta.zk_sources?.[0];
    if (typeof seedSource !== "string") {
      throw new Error("Classified seed has no source assignment key");
    }
    const fallbackFile = path.join(sourceRoot, fallback.sourcePath);
    fs.writeFileSync(
      fallbackFile,
      fs
        .readFileSync(fallbackFile, "utf8")
        .replace(
          /^---\r?\n/,
          `---\nzk_sources: ${JSON.stringify([seedSource])}\n`,
        ),
    );
    const areas = await page.getPostsAreaDescriptors("en");
    const koreanAreas = await page.getPostsAreaDescriptors("ko");
    const area = areas.find((candidate) =>
      candidate.primaryEntries.some(
        (entry) => entry.href === english.routePath,
      ),
    );
    if (!area) throw new Error("Missing translated primary Area");
    const member = area.primaryEntries.find(
      (entry) => entry.href === english.routePath,
    );
    if (!member) throw new Error("Missing translated public membership");
    expect(Object.keys(member.classification).sort()).toEqual([
      "completeness",
      "form",
      "primaryArea",
      "relatedAreas",
      "role",
      "views",
    ]);
    expect(member.classification).toMatchObject({
      primaryArea: "robotics",
      form: "reference",
      role: "content/topic",
      completeness: "complete",
    });
    expect(member.classification.relatedAreas).toContain(
      "mathematical-statistical-foundations",
    );
    expect(member.classification.views).toEqual(["data", "foundation"]);
    expect(JSON.stringify(member)).not.toMatch(
      /zk_source|source_path|assignment_id|observed_sha256|private_authoring_secret|AREA_PRIVATE_RENDER_7b5822/,
    );
    expect(
      areas
        .find(
          (candidate) =>
            candidate.slug === "mathematical-statistical-foundations",
        )
        ?.relatedEntries.some((entry) => entry.href === english.routePath),
    ).toBe(true);
    const fallbackMember = areas
      .flatMap((candidate) => candidate.primaryEntries)
      .find((entry) => entry.href === fallback.routePath);
    expect(fallbackMember?.classification.completeness).toBe("complete");
    expect(
      areas.some((candidate) => candidate.primaryEntries.length === 0),
    ).toBe(true);
    const catalogue = buildPublicClassificationCatalogue(
      classified.loadDictionary(),
    );
    const relatedLabel = catalogue.areas.find(
      (item) => item.slug === "mathematical-statistical-foundations",
    )?.label.en;
    const viewLabels = member.classification.views.map(
      (key) => catalogue.views.find((item) => item.key === key)?.label.en,
    );
    const formLabel = catalogue.forms.find(
      (item) => item.key === member.classification.form,
    )?.label.en;
    const koFormLabel = catalogue.forms.find(
      (item) => item.key === member.classification.form,
    )?.label.ko;
    const koRelatedLabel = catalogue.areas.find(
      (item) => item.slug === "mathematical-statistical-foundations",
    )?.label.ko;
    const koViewLabels = member.classification.views.map(
      (key) => catalogue.views.find((item) => item.key === key)?.label.ko,
    );
    expect(relatedLabel).toBeTruthy();
    expect(viewLabels.every(Boolean)).toBe(true);
    expect(formLabel).toBeTruthy();
    expect(koFormLabel).toBeTruthy();
    expect(koRelatedLabel).toBeTruthy();
    expect(koViewLabels.every(Boolean)).toBe(true);
    const englishArea = await rendered("en", area.slug);
    const koreanArea = await rendered("ko", area.slug);
    const englishRoot = await rendered("en");
    const koreanRoot = await rendered("ko");
    const koreanAreaDescriptor = koreanAreas.find(
      (candidate) => candidate.slug === area.slug,
    );
    if (!koreanAreaDescriptor)
      throw new Error("Missing Korean Area descriptor");
    for (const [renderedArea, descriptor, parentHref, language] of [
      [englishArea, area, "/en/posts/", "en"],
      [koreanArea, koreanAreaDescriptor, "/posts/", "ko"],
    ] as const) {
      // The parent crumb uses the landing title of the page's own language.
      expect(renderedArea.model.breadcrumbItems).toEqual([
        {
          label: posts.getBreadcrumbTitle("posts", [], language),
          href: parentHref,
        },
        { label: descriptor.label, href: descriptor.href, active: true },
      ]);
    }
    const englishClassification = `Form: ${formLabel} · Views: ${viewLabels.join(", ")} · Related Areas: ${relatedLabel} · Role: content/topic`;
    const koreanClassification = `형식: ${koFormLabel} · 관점: ${koViewLabels.join(", ")} · 관련 영역: ${koRelatedLabel} · 역할: content/topic`;
    expect(englishArea.rows).toEqual([
      {
        href: fallback.routePath,
        title: "ko-only ko",
        lang: "ko",
        classification: englishClassification,
      },
      {
        href: english.routePath,
        title: "translated en",
        lang: "en",
        classification: englishClassification,
      },
    ]);
    expect(koreanArea.rows).toEqual([
      {
        href: fallback.routePath,
        title: "ko-only ko",
        lang: "ko",
        classification: koreanClassification,
      },
      {
        href: korean.routePath,
        title: "translated ko",
        lang: "ko",
        classification: koreanClassification,
      },
    ]);
    expect(englishRoot.rows).toEqual(englishArea.rows);
    expect(koreanRoot.rows).toEqual(koreanArea.rows);
    // Each locale's index takes its own landing title, never the default's.
    expect(
      englishRoot.documentRoot.querySelector("h1")?.textContent?.trim(),
    ).toBe("Posts EN");
    expect(
      koreanRoot.documentRoot.querySelector("h1")?.textContent?.trim(),
    ).toBe("Posts KO");
    const koBody = koreanRoot.documentRoot.querySelector(
      "[data-posts-landing-body]",
    );
    const enBody = englishRoot.documentRoot.querySelector(
      "[data-posts-landing-body]",
    );
    expect(koBody?.getAttribute("lang")).toBe("ko");
    expect(enBody?.getAttribute("lang")).toBe("en");
    expect(koBody?.querySelectorAll("h2")).toHaveLength(1);
    expect(enBody?.querySelectorAll("h2")).toHaveLength(1);
    expect(koBody?.textContent).toContain("한국어 원고 ROOT");
    expect(enBody?.textContent).toContain("English authored ROOT");
    expect(koBody?.textContent).not.toContain("English authored ROOT");
    expect(enBody?.textContent).not.toContain("한국어 원고 ROOT");
    expect(
      koBody?.querySelectorAll('a[href="/posts/entries/korean-original/"]'),
    ).toHaveLength(1);
    expect(
      enBody?.querySelectorAll(
        'a[href="/en/posts/entries/english-translation/"]',
      ),
    ).toHaveLength(1);
    expect(
      englishArea.documentRoot.querySelector("[data-posts-landing-body]"),
    ).toBeNull();
    expect(
      koreanArea.documentRoot.querySelector("[data-posts-landing-body]"),
    ).toBeNull();
    expect(
      englishArea.documentRoot
        .querySelector(
          '[data-posts-inline-hierarchy] a[aria-current="page"]',
        )
        ?.getAttribute("href"),
    ).toBe(area.href);
    expect(
      koreanAreas.find((candidate) => candidate.slug === area.slug)?.href,
    ).toBe(`/posts/areas/${area.slug}/`);
    expect(area.href).toBe(`/en/posts/areas/${area.slug}/`);
    expect(
      koreanArea.documentRoot
        .querySelector(
          '[data-posts-inline-hierarchy] a[aria-current="page"]',
        )
        ?.getAttribute("href"),
    ).toBe(`/posts/areas/${area.slug}/`);
    expect(
      englishArea.documentRoot.querySelector("[data-posts-area-related]"),
    ).toBeNull();
    const relatedArea = areas.find(
      (candidate) =>
        candidate.slug === "mathematical-statistical-foundations",
    );
    if (!relatedArea) throw new Error("Missing registered related Area");
    const relatedPage = await rendered("en", relatedArea.slug);
    expect(relatedPage.rows).toEqual([]);
    expect(
      relatedPage.documentRoot
        .querySelector("[data-posts-area-related] a")
        ?.getAttribute("href"),
    ).toBe(english.routePath);
    const emptyArea = areas.find(
      (candidate) =>
        candidate.primaryEntries.length === 0 &&
        candidate.relatedEntries.length === 0,
    );
    if (!emptyArea)
      throw new Error("Missing genuinely empty registered Area");
    const emptyPage = await rendered("en", emptyArea.slug);
    expect(emptyPage.rows).toEqual([]);
    expect(
      emptyPage.documentRoot.querySelector("[data-index-empty]"),
    ).not.toBeNull();
    expect(
      Array.from(
        emptyPage.documentRoot.querySelectorAll("[data-index-empty] a"),
      ).map((link) => link.getAttribute("href")),
    ).toEqual(["/en/tags/?scope=posts", "/en/search/"]);
    expect(
      emptyPage.documentRoot
        .querySelector(
          '[data-posts-inline-hierarchy] a[aria-current="page"]',
        )
        ?.getAttribute("href"),
    ).toBe(emptyArea.href);
    for (const { html } of [
      englishArea,
      koreanArea,
      englishRoot,
      koreanRoot,
      relatedPage,
      emptyPage,
    ]) {
      expect(html).not.toContain(draft.routePath);
      expect(html).not.toContain(draftBodySentinel);
      expect(html).not.toContain(privateSentinel);
      expect(html).not.toContain(seed.meta.zk_sources![0]);
      expect(html).not.toMatch(
        /zk_source|source_path|assignment_id|observed_sha256|private_authoring_secret/,
      );
    }
    vi.stubEnv("BLOG_ENV", "development");
    editorial.resetEditorialProfileForTests();
    const developmentSelected = await posts.getSectionPosts("posts", {
      lang: "ko",
    });
    expect(
      developmentSelected.find((post) => post.urlPath === draft.routePath)
        ?.content,
    ).toContain(draftBodySentinel);
    const developmentAreas = await page.getPostsAreaDescriptors("ko");
    const developmentArea = developmentAreas.find(
      (candidate) => candidate.slug === area.slug,
    );
    const draftMember = developmentArea?.primaryEntries.find(
      (entry) => entry.href === draft.routePath,
    );
    expect(draftMember?.classification).toEqual({
      primaryArea: "robotics",
      relatedAreas: [],
      views: [],
      form: "reference",
      role: "content/topic",
      completeness: "assignment-missing",
    });
    const developmentPage = await rendered("ko", area.slug);
    expect(
      developmentPage.rows.find((row) => row.href === draft.routePath),
    ).toEqual({
      href: draft.routePath,
      title: "draft ko",
      lang: "ko",
      classification: `형식: ${koFormLabel} · 역할: content/topic · 분류 연결 대기 중`,
    });
    expect(developmentPage.html).not.toContain(privateSentinel);
    expect(developmentPage.html).not.toMatch(
      /zk_source|private_authoring_secret/,
    );
  });
});
