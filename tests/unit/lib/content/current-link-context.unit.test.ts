import { visit } from "unist-util-visit";
import type { Post, PostMeta, RouteMap, RouteNode } from "@/lib/posts";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

describe("Home root source indexing", () => {
  it("indexes only the implicit localized root manuscripts outside storage folders", async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "home-index-"));
    try {
      for (const suffix of ["", ".en"])
        fs.writeFileSync(
          path.join(root, `_index${suffix}.md`),
          '---\ntitle: Root\ndate: "2026-10-23"\ndraft: false\n---\n\nAuthored root.\n',
        );
      fs.writeFileSync(path.join(root, "ignored.md"), "Unrouted note.");
      vi.stubEnv("CONTENT_ROOT", root);
      vi.resetModules();
      const { generateRouteMap } = await import("@/lib/indexer");
      const map = generateRouteMap();
      expect(Object.keys(map)).toEqual(["/", "/en/"]);
      expect(map["/"].sourcePath).toBe("_index.md");
      expect(map["/en/"].sourcePath).toBe("_index.en.md");
      expect(map["/"].segments).toEqual([]);
      expect(map["/en/"].segments).toEqual([]);
    } finally {
      vi.unstubAllEnvs();
      vi.resetModules();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});

// The fixture replaces the generated map and content root before importing producers.

function writeFixture(
  root: string,
  map: RouteMap,
  routePath: string,
  sourcePath: string,
  kind: RouteNode["kind"],
  sourceMeta: PostMeta,
  body: string,
  mapMeta: PostMeta = sourceMeta,
): RouteNode {
  const file = path.join(root, sourcePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(
    file,
    [
      "---",
      ...Object.entries(sourceMeta).map(
        ([key, value]) => key + ": " + JSON.stringify(value),
      ),
      "---",
      "",
      body,
      "",
    ].join("\n"),
  );
  const lang = routePath.startsWith("/en/") ? "en" : "ko";
  const node: RouteNode = {
    kind,
    routePath,
    segments: routePath
      .split("/")
      .filter(Boolean)
      .slice(lang === "en" ? 1 : 0),
    bundleDir: path.posix.dirname(sourcePath),
    lang,
    sourcePath,
    meta: mapMeta,
    isIndex: true,
    isBranch: kind === "section",
    mediaBasePath: routePath,
  };
  map[routePath] = node;
  return node;
}

function fixtureSources(root: string, map: RouteMap) {
  const date = "2026-10-23";
  const aMeta: PostMeta = {
    title: "Current A",
    description: "A deck",
    location: "Seoul",
    location_public: true,
    geo: { latitude: 0, longitude: 0, zoom: 0 },
    date,
    draft: false,
    zk_source: "20_ZK/23_Permanent/ZK-current-a.md",
  };
  const a = writeFixture(
    root,
    map,
    "/blog/a/",
    "blog/a/index.md",
    "page",
    aMeta,
    "# Current A\n\nA deck\n\n## Shared\n\n[Go B](/blog/b/#b)\n\n> [!info] 웹 빌드 시 지도 렌더링 영역\n\n## Shared",
    { ...aMeta, title: "Stale A", zk_source: "20_ZK/23_Permanent/ZK-old-a.md" },
  );
  const b = writeFixture(
    root,
    map,
    "/blog/b/",
    "blog/b/index.md",
    "page",
    { title: "Current B", date, draft: false },
    "# B\n\n[Go A](/blog/a/#shared)",
  );
  const draft = writeFixture(
    root,
    map,
    "/blog/draft/",
    "blog/draft/index.md",
    "page",
    { title: "Draft source", date, draft: true },
    "# Draft source",
    { title: "Stale published", date, draft: false },
  );
  const about = writeFixture(
    root,
    map,
    "/about/",
    "about/_index.md",
    "section",
    { title: "Current About", date, draft: false },
    "# Visible About\n\nBio [[ZK-current-a]]. [Skills](#skills)",
  );
  writeFixture(
    root,
    map,
    "/about/projects/sample/",
    "about/projects/sample/index.md",
    "page",
    { title: "Project", date, draft: false },
    "# Project",
  );
  writeFixture(
    root,
    map,
    "/about/experiences/",
    "about/experiences/_index.md",
    "section",
    {
      title: "Experience",
      date,
      draft: false,
      experiences: [{ company: "Current Team", designation: "Engineer" }],
    },
    "# Experience",
  );
  writeFixture(
    root,
    map,
    "/about/skills/tooling/",
    "about/skills/tooling/_index.md",
    "section",
    { title: "Tooling", date, draft: false, skills: [{ name: "TypeScript" }] },
    "# Tooling",
  );
  const mapDraft = writeFixture(
    root,
    map,
    "/blog/map-draft/",
    "blog/map-draft/index.md",
    "page",
    { title: "Source published", date, draft: false },
    "# Source published",
    { title: "Stale draft", date, draft: true },
  );
  const postsKo = writeFixture(
    root,
    map,
    "/posts/",
    "collections/computer-science-engineering/_index.md",
    "section",
    { title: "Posts KO", date, draft: false },
    "## KO ROOT Content\n\n[KO authored reference](/blog/a/#shared)",
  );
  const postsEn = writeFixture(
    root,
    map,
    "/en/posts/",
    "collections/computer-science-engineering/_index.en.md",
    "section",
    { title: "Posts EN", date, draft: false, locale: "en" },
    "## EN ROOT Content\n\n[EN authored reference](/blog/a/#shared-1)",
  );
  for (const lang of ["ko", "en"] as const) {
    const prefix = lang === "ko" ? "" : "/en";
    for (const [section, sourceDirectory, title, collisionHeading] of [
      ["til", "collections/til", `TIL ${lang}`, "til index title"],
      [
        "about/projects",
        "about/projects",
        `Projects ${lang}`,
        "about projects index title",
      ],
    ]) {
      writeFixture(
        root,
        map,
        `${prefix}/${section}/`,
        `${sourceDirectory}/_index${lang === "en" ? ".en" : ""}.md`,
        "section",
        { title, date, draft: false },
        `# ${title}\n\n${lang} authored introduction.\n\n## ${collisionHeading}\n\n${lang} professional and personal work are distinct.\n\n## Evidence\n\n${lang} provenance and employment context. [Source](/blog/a/#shared)`,
      );
    }
    for (const section of ["", "blog"]) {
      const title = `${lang} ${section || "Home"} ROOT`;
      writeFixture(
        root,
        map,
        `${prefix}/${section ? `${section}/` : ""}`,
        section
          ? `collections/blog/_index${lang === "en" ? ".en" : ""}.md`
          : `_index${lang === "en" ? ".en" : ""}.md`,
        "section",
        { title, date, draft: false },
        `# ${title}\n\n## ${lang} ${section || "Home"} body\n\n[${lang} manuscript link](/blog/a/#shared)\n\n<script>alert("unsafe")</script>`,
      );
    }
  }
  return { a, b, draft, mapDraft, about, postsKo, postsEn };
}

describe("current-link presentation from actual producers", () => {
  let sourceRoot: string;
  let map: RouteMap;
  let nodes: ReturnType<typeof fixtureSources>;
  let posts: typeof import("@/lib/posts");
  let page: typeof import("../../../../src/app/[lang]/[...slug]/page");
  let selected: Post[];
  let presentation: import("@/lib/content/current-link-context").CurrentLinkPresentation;
  let composer: typeof import("@/lib/content/current-link-context");
  let enAboutEmitted: boolean;

  beforeAll(async () => {
    sourceRoot = fs.mkdtempSync(path.join(os.tmpdir(), "current-links-"));
    if (
      !path.resolve(sourceRoot).startsWith(path.resolve(os.tmpdir()) + path.sep)
    )
      throw new Error("Fixture root escaped the temporary directory");
    map = {};
    nodes = fixtureSources(sourceRoot, map);
    fs.appendFileSync(
      path.join(sourceRoot, nodes.a.sourcePath),
      "\n## Formula `code` $x$\n\n```ts\nconst answer = 42;\n```\n",
    );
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
    posts = await import("@/lib/posts");
    page = await import("../../../../src/app/[lang]/[...slug]/page");
    composer = await import("@/lib/content/current-link-context");
    selected = await posts.getSectionPosts("blog", { lang: "ko" });
  });

  beforeAll(async () => {
    enAboutEmitted = (await page.generateStaticParams()).some(
      (item) => item.lang === "en" && item.slug.join("/") === "about",
    );
    presentation = await composer.buildCurrentLinkPresentation();
  });

  afterAll(() => {
    vi.doUnmock("@/generated/route-map.json");
    vi.doUnmock("../../../../scripts/lib/workspace/repository-layout.mjs");
    vi.doUnmock("@/lib/config/site-config-loader");
    vi.unstubAllEnvs();
    vi.resetModules();
    if (sourceRoot) fs.rmSync(sourceRoot, { recursive: true, force: true });
  });

  it("uses current source metadata and actual emitted routes", () => {
    const aPost = selected.find((post) => post.urlPath === nodes.a.routePath);
    expect(aPost?.meta.title).toBe("Current A");
    expect(aPost?.sourcePath).toBe(path.join(sourceRoot, nodes.a.sourcePath));
    expect(map[nodes.a.routePath].meta.title).toBe("Stale A");
    expect(
      selected.some((post) => post.urlPath === nodes.draft.routePath),
    ).toBe(false);
    expect(
      selected.some((post) => post.urlPath === nodes.mapDraft.routePath),
    ).toBe(true);
    expect(presentation.index.files.has(nodes.mapDraft.sourcePath)).toBe(true);
    expect(presentation.targets.has(nodes.mapDraft.routePath)).toBe(false);
    expect(enAboutEmitted).toBe(true);
    expect(posts.getSectionLanding("about", { lang: "en" })?.lang).toBe("ko");
    for (const href of [
      nodes.a.routePath,
      nodes.b.routePath,
      "/about/",
      "/en/about/",
      "/about/projects/",
    ])
      expect(presentation.targets.has(href), href).toBe(true);
    for (const href of [nodes.draft.routePath, "/archives/", "/series/_dummy/"])
      expect(presentation.targets.has(href), href).toBe(false);
    expect(
      presentation.documents.get(nodes.a.routePath)?.source.sourcePath,
    ).toBe(nodes.a.sourcePath);
    expect(presentation.documents.get("/en/about/")?.source.lang).toBe("ko");
    expect(presentation.documents.get("/en/about/")?.canonicalRoutePath).toBe(
      "/en/about/",
    );
  });

  it("registers only generated IDs shown by each real About presentation", () => {
    const ko = presentation.targets.get("/about/");
    for (const id of [
      "visible-about",
      "projects",
      "projects-heading",
      "experiences",
      "experiences-heading",
      "skills",
      "skills-heading",
    ])
      expect(ko?.has(id), id).toBe(true);
    const en = presentation.targets.get("/en/about/");
    for (const id of ["visible-about", "experiences", "experiences-heading"])
      expect(en?.has(id), id).toBe(true);
    for (const id of [
      "projects",
      "projects-heading",
      "skills",
      "skills-heading",
    ])
      expect(en?.has(id), id).toBe(false);
    const projectIndex = presentation.targets.get("/about/projects/");
    expect(projectIndex?.has("projects")).toBe(true);
    expect(projectIndex?.has("about-projects-index-title")).toBe(true);
    expect(projectIndex?.has("projects-heading")).toBe(false);
  });

  it("registers both localized Posts ROOT manuscripts and authored heading targets", () => {
    const ko = presentation.documents.get("/posts/");
    const en = presentation.documents.get("/en/posts/");
    expect(ko?.source.sourcePath).toBe(nodes.postsKo.sourcePath);
    expect(en?.source.sourcePath).toBe(nodes.postsEn.sourcePath);
    expect(ko?.source.lang).toBe("ko");
    expect(en?.source.lang).toBe("en");
    expect(presentation.targets.get("/posts/")).toEqual(
      new Set(["posts-index-title", "ko-root-content"]),
    );
    expect(presentation.targets.get("/en/posts/")).toEqual(
      new Set(["posts-index-title", "en-root-content"]),
    );
    expect(JSON.stringify(ko?.parts)).toContain("KO authored reference");
    expect(JSON.stringify(en?.parts)).toContain("EN authored reference");
  });

  it.each([
    ["til", "ko"],
    ["til", "en"],
    ["about/projects", "ko"],
    ["about/projects", "en"],
  ] as const)(
    "preserves the complete %s %s manuscript and collision-safe targets",
    async (section, lang) => {
      const href = `${lang === "ko" ? "" : "/en"}/${section}/`;
      const doc = presentation.documents.get(href);
      expect(
        doc,
        "authored index body must have a real presentation document",
      ).toBeDefined();
      if (!doc) return;
      expect(doc.source.lang).toBe(lang);
      const { renderPreparedHast } = await import("@/lib/markdown");
      const rendered = await renderPreparedHast(doc.parts[0], {
        lang,
        context: {
          index: presentation.index,
          source: doc.source,
          canonicalRoutePath: href,
          siteOrigins: presentation.siteOrigins,
          targets: presentation.targets,
        },
      });
      const host = document.createElement("div");
      host.innerHTML = rendered.html;
      for (const paragraph of [
        "authored introduction.",
        "professional and personal work are distinct.",
        "provenance and employment context.",
      ])
        expect(host.textContent).toContain(`${lang} ${paragraph}`);
      expect(host.querySelector("h1")).toBeNull();
      expect(host.querySelector('a[href="/blog/a/#shared"]')).not.toBeNull();
      const generated =
        section === "til" ? "til-index-title" : "about-projects-index-title";
      const ids = [...host.querySelectorAll("[id]")].map((node) => node.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).not.toContain(generated);
      expect(ids).toContain(`${generated}-1`);
      expect(presentation.targets.get(href)?.has(`${generated}-1`)).toBe(true);
      expect(presentation.targets.get(href)?.has(generated)).toBe(true);
    },
  );

  it.each(["til", "about/projects"] as const)(
    "keeps the actual KO source locale when %s has no EN manuscript",
    async (section) => {
      const href = `/en/${section}/`;
      const localized = map[href];
      delete map[href];
      try {
        const fallback = await composer.buildCurrentLinkPresentation();
        const doc = fallback.documents.get(href);
        expect(doc?.source.lang).toBe("ko");
        expect(JSON.stringify(doc?.parts)).toContain(
          "ko authored introduction.",
        );
        expect(JSON.stringify(doc?.parts)).not.toContain(
          "en authored introduction.",
        );
      } finally {
        map[href] = localized;
      }
    },
  );

  it("shares travel IDs across split parts and renders reciprocal article links", async () => {
    const aPost = selected.find((post) => post.urlPath === nodes.a.routePath);
    const bPost = selected.find((post) => post.urlPath === nodes.b.routePath);
    expect(aPost).toBeDefined();
    expect(bPost).toBeDefined();
    const aDoc = presentation.documents.get(nodes.a.routePath);
    expect(aDoc).toBeDefined();
    const preparedIds: string[] = [];
    for (const part of aDoc!.parts)
      visit(part, "element", (node) => {
        if (node.properties?.id) preparedIds.push(String(node.properties.id));
      });
    expect(preparedIds).toEqual(["shared", "shared-1", "formula"]);
    expect(JSON.stringify(aDoc!.parts)).toContain("katex");
    expect(JSON.stringify(aDoc!.parts)).not.toContain("code-block-wrapper");
    expect(JSON.stringify(aDoc!.parts)).not.toContain("data-copy-button");
    expect(JSON.stringify(aDoc!.parts)).not.toContain("shiki");
    const aBody = await composer.renderCurrentArticleBody(aPost!);
    expect(aBody.bodyAfterHtml).toBeDefined();
    expect(aBody.bodyBeforeHtml).toContain('href="/blog/b/#b"');
    expect(aBody.bodyBeforeHtml).toContain('id="shared"');
    expect(aBody.bodyAfterHtml).toContain('id="shared-1"');
    expect(aBody.bodyBeforeHtml).not.toContain("<h1");
    expect(aBody.bodyBeforeHtml).not.toContain("A deck");
    expect(aBody.bodyAfterHtml).toContain('id="formula"');
    expect(aBody.bodyAfterHtml).toContain("katex");
    expect(aBody.bodyAfterHtml).toContain("shiki");
    expect(aBody.bodyAfterHtml).toContain("code-block-wrapper");
    expect(aBody.bodyAfterHtml).toContain('data-copy-button="true"');
    const actualIds = [
      ...(aBody.bodyBeforeHtml + (aBody.bodyAfterHtml ?? "")).matchAll(
        /\bid="([^"]+)"/g,
      ),
    ].map((match) => match[1]);
    expect(actualIds).toEqual(preparedIds);
    expect(new Set(actualIds)).toEqual(
      presentation.targets.get(nodes.a.routePath),
    );
    const bDoc = presentation.documents.get(nodes.b.routePath);
    expect(bDoc).toBeDefined();
    const { renderPreparedHast } = await import("@/lib/markdown");
    const renderedB = await renderPreparedHast(bDoc!.parts[0], {
      lang: "ko",
      context: {
        index: presentation.index,
        source: bDoc!.source,
        canonicalRoutePath: bDoc!.canonicalRoutePath,
        siteOrigins: presentation.siteOrigins,
        targets: presentation.targets,
      },
    });
    expect(renderedB.html).toContain('href="/blog/a/#shared"');
  });

  it.each(["ko", "en"] as const)(
    "renders current Home and Blog %s manuscripts with safe actual links",
    async (lang) => {
      for (const section of ["", "blog"] as const) {
        const href = `${lang === "ko" ? "" : "/en"}/${section ? `${section}/` : ""}`;
        const body = await composer.renderCurrentLandingBody(section, lang);
        expect(body?.sourceLocale).toBe(lang);
        expect(body?.html).toContain(`${lang} ${section || "Home"} body`);
        expect(body?.html).not.toContain(
          `${lang === "ko" ? "en" : "ko"} ${section || "Home"} body`,
        );
        expect(body?.html).toContain('href="/blog/a/#shared"');
        expect(body?.html).not.toContain("<script");
        expect(body?.html).not.toContain("<h1");
        expect(presentation.documents.get(href)?.source.lang).toBe(lang);
        expect(
          presentation.targets
            .get(href)
            ?.has(`${lang}-${section || "home"}-body`),
        ).toBe(true);
      }
    },
  );

  it("refreshes the current Home manuscript after a source edit", async () => {
    const file = path.join(sourceRoot, "_index.en.md");
    const before = fs.readFileSync(file, "utf8");
    try {
      fs.writeFileSync(
        file,
        before.replace("en Home body", "Changed English manuscript"),
      );
      const changed = await composer.renderCurrentLandingBody("", "en");
      expect(changed?.html).toContain("Changed English manuscript");
      expect(changed?.html).not.toContain("en Home body");
    } finally {
      fs.writeFileSync(file, before);
    }
  });

  it("uses actual KO source for EN About HTML and selected wiki plain text", async () => {
    const aboutBody = await composer.renderCurrentAboutBody("en");
    expect(aboutBody?.plainText).toContain("Current A");
    expect(aboutBody?.html).toContain('id="visible-about"');
    expect(aboutBody?.html).not.toContain('href="#skills"');
    expect(aboutBody?.html).toContain("unavailable");
    expect(aboutBody?.html).not.toContain("20_ZK/");
    expect(aboutBody?.plainText).not.toContain("20_ZK/");
  });

  it.each(["ko", "en"] as const)(
    "passes actual %s Home and Blog source bodies through their server pages",
    async (lang) => {
      const { HomeLanding } =
        await import("@/components/surfaces/home/HomeLanding");
      const { renderSectionIndexPage } =
        await import("@/components/content/SectionIndexPage");
      const { renderToStaticMarkup } = await import("react-dom/server");
      for (const [section, element] of [
        ["home", await HomeLanding({ lang })],
        ["blog", await renderSectionIndexPage("blog", 1, lang)],
      ] as const) {
        const host = document.createElement("main");
        host.innerHTML = renderToStaticMarkup(element);
        const body = host.querySelector(`[data-${section}-landing-body]`);
        expect(body?.getAttribute("lang")).toBe(lang);
        expect(body?.textContent).toContain(
          `${lang} ${section === "home" ? "Home" : section} body`,
        );
        expect(body?.querySelector('a[href="/blog/a/#shared"]')).not.toBeNull();
        expect(body?.querySelector("script")).toBeNull();
        expect(host.querySelectorAll("h1")).toHaveLength(1);
      }
    },
  );

  it("omits a manuscript made draft in its current source despite a stale public route", async () => {
    for (const section of ["", "blog"] as const) {
      const file = path.join(
        sourceRoot,
        section ? "collections/blog/_index.en.md" : "_index.en.md",
      );
      const before = fs.readFileSync(file, "utf8");
      try {
        fs.writeFileSync(file, before.replace("draft: false", "draft: true"));
        expect(
          await composer.renderCurrentLandingBody(section, "en"),
        ).toBeNull();
      } finally {
        fs.writeFileSync(file, before);
      }
    }
  });

  it("omits hidden About authored IDs from the actual target registry", async () => {
    vi.doMock("@/lib/config/site-config-loader", async (importOriginal) => {
      const original =
        await importOriginal<
          typeof import("@/lib/config/site-config-loader")
        >();
      return {
        ...original,
        loadSiteConfig: (
          options?: Parameters<typeof original.loadSiteConfig>[0],
        ) => {
          const config = original.loadSiteConfig(options);
          return {
            ...config,
            params: {
              ...config.params,
              about: { ...config.params.about, showLandingBody: false },
            },
          };
        },
      };
    });
    vi.resetModules();
    try {
      const hiddenComposer = await import("@/lib/content/current-link-context");
      const hidden = await hiddenComposer.buildCurrentLinkPresentation();
      expect(hidden.targets.get("/about/")?.has("visible-about")).toBe(false);
      expect(hidden.targets.get("/en/about/")?.has("visible-about")).toBe(
        false,
      );
      expect(hidden.documents.get("/about/")?.source.sourcePath).toBe(
        nodes.about.sourcePath,
      );
      expect(hidden.index.files.has(nodes.a.sourcePath)).toBe(true);
    } finally {
      vi.doUnmock("@/lib/config/site-config-loader");
      vi.resetModules();
    }
  });
});
