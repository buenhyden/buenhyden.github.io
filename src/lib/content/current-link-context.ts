import { buildWikilinkIndex } from "../../../scripts/lib/content/wikilinks.mjs";
import { loadClassificationDictionary } from "../../../scripts/lib/content/classification-dictionary.mjs";
import type { Root } from "hast";
import type { LanguageCode } from "../config/site-config";
import { loadSiteConfig } from "../config/site-config-loader";
import {
  normalizeAboutExperiences,
  normalizeAboutSkillCategories,
} from "./about";
import { selectAboutProjects } from "./about-projects";
import {
  buildCurrentSourceIndex,
  type CurrentSourceIndex,
} from "./current-source-index";
import { editorialProfile, isSelected } from "./editorial-selection";
import { toValidLeafletGeo } from "./content-metadata";
import { buildPostsAreaNavigation } from "./posts-area-navigation";
import { splitTravelMarkdownAtMapMarker } from "./travel-map";
import { buildTaxonomyStaticParams } from "./taxonomy-static-params";
import { projectPresentedAnchors } from "../markdown/anchors";
import {
  prepareAuthoredHast,
  renderPreparedHast,
  wikilinkPlainText,
} from "../markdown";
import type {
  CurrentLinkDiagnostic,
  CurrentLinkContext,
} from "../markdown/current-links";
import {
  buildTaxonomySectionCounts,
  getAllContentPosts,
  getAllSeries,
  getRouteMap,
  getSectionLanding,
  getSectionPosts,
  getTaxonomyIndex,
  type Post,
  type RouteNode,
} from "../posts";

type Source = Pick<RouteNode, "lang" | "routePath" | "sourcePath">;
export interface PreparedCurrentDocument {
  readonly source: Source;
  readonly canonicalRoutePath: string;
  readonly parts: readonly Root[];
}
export interface CurrentLinkPresentation {
  readonly index: CurrentSourceIndex;
  readonly siteOrigins: ReadonlySet<string>;
  readonly targets: ReadonlyMap<string, ReadonlySet<string>>;
  readonly documents: ReadonlyMap<string, PreparedCurrentDocument>;
}

function route(prefix: string, ...segments: string[]): string {
  return `${prefix}/${segments.join("/")}/`.replace(/\/+/g, "/");
}

function realNode(map: ReturnType<typeof getRouteMap>, post: Post): RouteNode {
  const node = map[post.urlPath];
  if (!node || node.isAlias)
    throw new TypeError("Selected content route is missing");
  return { ...node, meta: post.meta };
}

function generatedAboutIds(
  lang: LanguageCode,
  map: ReturnType<typeof getRouteMap>,
): string[] {
  const ids: string[] = [];
  const experiences = getSectionLanding("about", {
    lang,
    slug: ["experiences"],
  });
  if (normalizeAboutExperiences(experiences?.meta.experiences).length)
    ids.push("experiences", "experiences-heading");
  const skills = Object.values(map)
    .filter(
      (node) =>
        node.segments[0] === "about" &&
        node.segments[1] === "skills" &&
        node.segments.length === 3 &&
        node.lang === lang,
    )
    .map((node) =>
      getSectionLanding("about", {
        lang,
        slug: ["skills", node.segments[2]],
      }),
    )
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .map((item) => ({
      name: item.meta.title,
      weight: typeof item.meta.weight === "number" ? item.meta.weight : 999,
      skills: item.meta.skills ?? item.meta.skill_categories,
    }));
  if (normalizeAboutSkillCategories(skills).length)
    ids.push("skills", "skills-heading");
  return ids;
}

export async function buildCurrentLinkPresentation(): Promise<CurrentLinkPresentation> {
  const config = loadSiteConfig();
  const map = getRouteMap();
  const posts = await getAllContentPosts();
  const publicPosts = posts.filter((post) => isSelected(map[post.urlPath]));
  const selected = posts.map((post) => realNode(map, post));
  for (const lang of config.params.supportedLanguages) {
    for (const section of ["", "about", "posts", "blog", "til"]) {
      const landing = getSectionLanding(section, { lang });
      if (
        !landing ||
        selected.some((node) => node.routePath === landing.urlPath)
      )
        continue;
      const node = map[landing.urlPath];
      if (node && !node.isAlias) selected.push({ ...node, meta: landing.meta });
    }
  }
  const index = buildCurrentSourceIndex(selected);
  const wikiIndex = buildWikilinkIndex(
    Object.fromEntries(
      [...index.files.values()].map((node) => [node.routePath, node]),
    ),
    {
      defaultLang: config.params.defaultLanguageCode,
      profile: editorialProfile(),
    },
  );
  const siteOrigins = new Set([
    new URL(config.baseURL).origin,
    new URL(loadSiteConfig({ env: "production" }).baseURL).origin,
  ]);
  const targets = new Map<string, ReadonlySet<string>>();
  const documents = new Map<string, PreparedCurrentDocument>();
  const add = (href: string, ids: readonly string[] = []) =>
    targets.set(href, new Set(ids));

  // Real selected posts are the body routes; storage-only date buckets and aliases
  // were excluded by getAllContentPosts.
  for (const post of publicPosts) add(post.urlPath);
  const pageSize = config.paginate || 10;
  const taxonomy = await getTaxonomyIndex({});
  const series = await getAllSeries({
    lang: config.params.defaultLanguageCode,
  });
  for (const lang of config.params.supportedLanguages) {
    const prefix = lang === config.params.defaultLanguageCode ? "" : `/${lang}`;
    add(route(prefix), []);
    add(route(prefix, "search"), [
      "formal-search-query",
      "formal-search-status",
    ]);
    for (const section of [
      "posts",
      "blog",
      "til",
      "about",
      "tags",
      "categories",
      "series",
    ]) {
      const ids =
        section === "posts"
          ? ["posts-index-title"]
          : section === "blog"
            ? ["blog-index-title"]
            : section === "til"
              ? ["til-index-title"]
              : [];
      add(route(prefix, section), ids);
    }
    add(route(prefix, "about", "projects"), [
      "projects",
      "about-projects-index-title",
    ]);

    for (const section of ["posts", "blog", "til"]) {
      const sectionPosts = (await getSectionPosts(section, { lang })).filter(
        (post) => section !== "posts" || post.slugSegments.length > 0,
      );
      for (
        let page = 2;
        page <= Math.ceil(sectionPosts.length / pageSize);
        page++
      )
        add(route(prefix, section, "page", String(page)), [
          section === "posts"
            ? "posts-index-title"
            : section === "blog"
              ? "blog-index-title"
              : "til-index-title",
        ]);
    }
    const areaPosts = (await getSectionPosts("posts", { lang })).filter(
      (post) => post.slugSegments.length > 0,
    );
    const areaNodes = areaPosts.map((post) => realNode(map, post));
    for (const area of buildPostsAreaNavigation(
      areaNodes,
      loadClassificationDictionary(),
      lang,
      editorialProfile(),
    ))
      add(area.href, [
        "posts-index-title",
        ...(area.relatedEntries.length ? ["posts-area-related-title"] : []),
      ]);

    const localized =
      lang === config.params.defaultLanguageCode
        ? { tags: taxonomy.tags, categories: taxonomy.categories, series }
        : taxonomy.localized[lang];
    if (localized) {
      const localPosts = await getAllContentPosts({ lang });
      for (const kind of ["tags", "categories"] as const) {
        for (const param of buildTaxonomyStaticParams(
          localized[kind],
          buildTaxonomySectionCounts(localPosts, kind),
          pageSize,
        ))
          add(route(prefix, kind, ...param.slug), ["taxonomy-detail-title"]);
      }
      for (const item of localized.series)
        if (item.slug !== "_dummy")
          add(route(prefix, "series", item.slug), ["series-detail-title"]);
    }

    const landing = getSectionLanding("about", { lang });
    const presentationRoute = route(prefix, "about");
    const aboutPosts = await getSectionPosts("about", { lang });
    const aboutIds = generatedAboutIds(lang, map);
    if (selectAboutProjects(aboutPosts).length)
      aboutIds.push("projects", "projects-heading");
    if (landing) {
      const source =
        index.locators.get(`${landing.lang}:${landing.urlPath}`) ??
        map[landing.urlPath];
      if (!source) throw new TypeError("Selected About source is missing");
      const visible = config.params.about?.showLandingBody !== false;
      const tree = visible
        ? await prepareAuthoredHast(landing.content, {
            basePath: "about",
            sourceDir: landing.sourceDir,
            lang,
            source,
            wikilinkIndex: wikiIndex,
          })
        : ({ type: "root", children: [] } as Root);
      const projected = projectPresentedAnchors({
        parts: [{ tree }],
        generatedIds: aboutIds,
      });
      targets.set(presentationRoute, projected.ids);
      documents.set(presentationRoute, {
        source,
        canonicalRoutePath: presentationRoute,
        parts: projected.parts,
      });
    } else add(presentationRoute, aboutIds);

    for (const section of [
      "",
      "posts",
      "blog",
      "til",
      "about/projects",
    ] as const) {
      const landing =
        section === "about/projects"
          ? getSectionLanding("about", { lang, slug: ["projects"] })
          : getSectionLanding(section, { lang });
      if (!landing) continue;
      const presentationRoute = route(prefix, ...(section ? [section] : []));
      const mapped = map[landing.urlPath];
      if (!mapped || mapped.isAlias || mapped.kind !== "section")
        throw new TypeError("Selected landing source is missing");
      const source = index.files.get(mapped.sourcePath);
      if (
        !source ||
        source.lang !== landing.lang ||
        source.routePath !== landing.urlPath ||
        source.sourcePath !== mapped.sourcePath
      )
        throw new TypeError("Selected landing source is missing");
      const tree = await prepareAuthoredHast(landing.content, {
        basePath: section,
        sourceDir: landing.sourceDir,
        lang,
        media: Array.isArray(landing.meta.media)
          ? landing.meta.media
          : undefined,
        source,
        wikilinkIndex: wikiIndex,
      });
      const projected = projectPresentedAnchors({
        parts: [
          {
            tree,
            removeLeadingTitle: {
              title: String(landing.meta.title ?? ""),
              description:
                typeof landing.meta.description === "string"
                  ? landing.meta.description
                  : undefined,
            },
          },
        ],
        generatedIds:
          section === "about/projects"
            ? ["about-projects-index-title", "projects"]
            : section
              ? [`${section}-index-title`]
              : [],
      });
      targets.set(presentationRoute, projected.ids);
      documents.set(presentationRoute, {
        source,
        canonicalRoutePath: presentationRoute,
        parts: projected.parts,
      });
    }
  }

  for (const post of publicPosts) {
    if (
      post.urlPath === "/about/projects/" ||
      post.urlPath === "/en/about/projects/" ||
      post.urlPath === "/about/" ||
      post.urlPath === "/en/about/"
    )
      continue;
    const source = realNode(map, post);
    const geo = toValidLeafletGeo(post.meta);
    const split = geo
      ? splitTravelMarkdownAtMapMarker(post.content)
      : { before: post.content, after: "", hasMarker: false };
    const media = Array.isArray(post.meta.media) ? post.meta.media : undefined;
    const chunks = [
      split.before,
      ...(geo && split.hasMarker && split.after.length ? [split.after] : []),
    ];
    const prepared = await Promise.all(
      chunks.map((markdown) =>
        prepareAuthoredHast(markdown, {
          basePath: post.section,
          sourceDir: post.sourceDir,
          lang: post.lang,
          media,
          source,
          wikilinkIndex: wikiIndex,
        }),
      ),
    );
    const projected = projectPresentedAnchors({
      parts: prepared.map((tree, i) => ({
        tree,
        ...(i === 0
          ? {
              removeLeadingTitle: {
                title: String(post.meta.title ?? ""),
                description:
                  typeof post.meta.description === "string"
                    ? post.meta.description
                    : undefined,
              },
            }
          : {}),
      })),
      generatedIds: [],
    });
    targets.set(post.urlPath, projected.ids);
    documents.set(post.urlPath, {
      source,
      canonicalRoutePath: post.urlPath,
      parts: projected.parts,
    });
  }
  return { index, siteOrigins, targets, documents };
}

const productionMemo = new Map<string, Promise<CurrentLinkPresentation>>();
function currentPresentation(): Promise<CurrentLinkPresentation> {
  if (process.env.NODE_ENV !== "production")
    return buildCurrentLinkPresentation();
  const profile = editorialProfile();
  let pending = productionMemo.get(profile);
  if (!pending) {
    pending = buildCurrentLinkPresentation();
    productionMemo.set(profile, pending);
  }
  return pending;
}

function warnDiagnostics(
  doc: PreparedCurrentDocument,
  groups: readonly (readonly CurrentLinkDiagnostic[])[],
): void {
  const summary = new Map<
    CurrentLinkDiagnostic["reason"],
    CurrentLinkDiagnostic
  >();
  for (const diagnostics of groups)
    for (const entry of diagnostics) {
      const old = summary.get(entry.reason);
      summary.set(entry.reason, {
        ...entry,
        occurrenceCount: entry.occurrenceCount + (old?.occurrenceCount ?? 0),
        firstTargetSha256: old?.firstTargetSha256 ?? entry.firstTargetSha256,
      });
    }
  if (summary.size)
    console.warn(
      "Current link unavailable",
      doc.canonicalRoutePath,
      doc.source.lang,
      [...summary.values()],
    );
}

async function renderDocument(
  presentation: CurrentLinkPresentation,
  doc: PreparedCurrentDocument,
  lang: LanguageCode,
): Promise<string[]> {
  const context: CurrentLinkContext = {
    index: presentation.index,
    source: doc.source,
    canonicalRoutePath: doc.canonicalRoutePath,
    siteOrigins: presentation.siteOrigins,
    targets: presentation.targets,
  };
  const rendered = await Promise.all(
    doc.parts.map((part) => renderPreparedHast(part, { context, lang })),
  );
  warnDiagnostics(
    doc,
    rendered.map((part) => part.diagnostics),
  );
  return rendered.map((part) => part.html);
}

export async function renderCurrentArticleBody(
  post: Post,
): Promise<{ bodyBeforeHtml: string; bodyAfterHtml?: string }> {
  const presentation = await currentPresentation();
  const doc = presentation.documents.get(post.urlPath);
  if (!doc) throw new TypeError("Current article presentation is missing");
  const [bodyBeforeHtml, bodyAfterHtml] = await renderDocument(
    presentation,
    doc,
    post.lang as LanguageCode,
  );
  return {
    bodyBeforeHtml,
    ...(bodyAfterHtml === undefined ? {} : { bodyAfterHtml }),
  };
}

export async function renderCurrentAboutBody(
  lang: LanguageCode,
): Promise<{ html: string; plainText: string } | null> {
  const presentation = await currentPresentation();
  const prefix =
    lang === loadSiteConfig().params.defaultLanguageCode ? "" : `/${lang}`;
  const doc = presentation.documents.get(route(prefix, "about"));
  const landing = getSectionLanding("about", { lang });
  if (!doc || !landing) return null;
  const wikiIndex = buildWikilinkIndex(
    Object.fromEntries(
      [...presentation.index.files.values()].map((node) => [
        node.routePath,
        node,
      ]),
    ),
    {
      defaultLang: loadSiteConfig().params.defaultLanguageCode,
      profile: editorialProfile(),
    },
  );
  const plainText = wikilinkPlainText(
    landing.content,
    doc.source.lang,
    wikiIndex,
  );
  const [html] = await renderDocument(presentation, doc, lang);
  return { html, plainText };
}

export async function renderCurrentLandingBody(
  section: "" | "posts" | "blog" | "til",
  lang: LanguageCode,
): Promise<{ html: string; sourceLocale: LanguageCode } | null> {
  const landing = getSectionLanding(section, { lang });
  if (!landing) return null;
  const presentation = await currentPresentation();
  const prefix =
    lang === loadSiteConfig().params.defaultLanguageCode ? "" : `/${lang}`;
  const doc = presentation.documents.get(
    route(prefix, ...(section ? [section] : [])),
  );
  if (!doc) throw new TypeError("Current landing presentation is missing");
  const [html] = await renderDocument(presentation, doc, lang);
  return { html, sourceLocale: doc.source.lang as LanguageCode };
}

export async function renderCurrentProjectsBody(
  lang: LanguageCode,
): Promise<{ html: string; sourceLocale: LanguageCode } | null> {
  const landing = getSectionLanding("about", { lang, slug: ["projects"] });
  if (!landing) return null;
  const presentation = await currentPresentation();
  const prefix =
    lang === loadSiteConfig().params.defaultLanguageCode ? "" : `/${lang}`;
  const doc = presentation.documents.get(route(prefix, "about", "projects"));
  if (!doc) throw new TypeError("Current Projects presentation is missing");
  const [html] = await renderDocument(presentation, doc, lang);
  return { html, sourceLocale: doc.source.lang as LanguageCode };
}
