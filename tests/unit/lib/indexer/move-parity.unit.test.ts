// After a move batch the route set, canonical
// path, locale and node shape equal the pre-batch route map, except
// `sourcePath`, `bundleDir` and the header keys a batch rewrites. Both content
// roots below hold the same documents; only where each one is stored differs.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SiteConfig } from "../../../../src/lib/config/site-config";

vi.mock("../../../../src/lib/config/site-config-loader", () => ({
  loadSiteConfig: vi.fn(),
}));

const CONFIG = {
  params: {
    defaultLanguageCode: "ko",
    supportedLanguages: ["ko", "en"],
    imageOptimization: { enabled: true, preferredFormats: ["avif", "webp"] },
    image: {
      defaultThumbnail: "/images/thumbnails/catalogue/global/default.webp",
    },
    blog: { defaultThumbnail: "/thumbnails/blog-default.webp" },
    documentation: { defaultThumbnail: "/thumbnails/docs-default.webp" },
  },
} as unknown as SiteConfig;

type Fm = Record<string, unknown>;
type Doc = { file: string; fm: Fm };

const topic: Fm = {
  title: "Gateway",
  slug: "api-gateway",
  type: "content/topic",
  content_kind: "reference",
  content_subkind: "concept-reference",
  draft: false,
  status: "active",
};
const blog: Fm = {
  title: "Post",
  date: "2026-01-01",
  type: "content/blog",
  draft: false,
  status: "active",
};

// The documents a batch moves: the same source locators, slugs, locales and index variants.
function documents(
  layout: "before" | "after",
  overrides: { alias?: string; url?: string; slug?: string } = {},
) {
  const dir = {
    topic:
      layout === "before"
        ? "entries/api-gateway/index"
        : "entries/api-gateway-reference/index",
    blog: layout === "before" ? "entries/my-post" : "entries/2026-my-post",
    about: layout === "before" ? "pages/about" : "pages/about-me",
  };
  const topicUrl = overrides.url ?? "/posts/system-architecture/api-gateway/";
  const docs: Doc[] = [
    {
      file: `${dir.topic}.md`,
      fm: {
        ...topic,
        slug: overrides.slug ?? topic.slug,
        url: topicUrl,
        aliases: [overrides.alias ?? "/posts/legacy/api-gateway/"],
      },
    },
    {
      file: `${dir.topic}.en.md`,
      fm: {
        ...topic,
        slug: overrides.slug ?? topic.slug,
        url: topicUrl,
        locale: "en",
        aliases: ["/posts/legacy/api-gateway-en/"],
      },
    },
    { file: `${dir.blog}/index.md`, fm: { ...blog, url: "/blog/my-post/" } },
    {
      file: `${dir.about}/_index.md`,
      fm: { ...topic, type: "content/about", url: "/about/", toc: false },
    },
  ];
  return docs;
}

const roots: string[] = [];
function build(docs: Doc[]): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "move-parity-"));
  roots.push(root);
  for (const { file, fm } of docs) {
    const target = path.join(root, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    const head = Object.entries(fm)
      .map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
      .join("\n");
    fs.writeFileSync(target, `---\n${head}\n---\nBody\n`);
  }
  return root;
}

type RouteNode = Record<string, unknown> & { meta?: Record<string, unknown> };
async function routeMapOf(root: string): Promise<Record<string, RouteNode>> {
  process.env.CONTENT_ROOT = root;
  vi.resetModules();
  const loader = await import("../../../../src/lib/config/site-config-loader");
  vi.mocked(loader.loadSiteConfig).mockReturnValue(CONFIG);
  return (
    await import("../../../../src/lib/indexer")
  ).generateRouteMap() as unknown as Record<string, RouteNode>;
}

// The move-batch comparator: location keys and the listed meta header keys
// are removed from every node; everything else must match exactly.
const LOCATION_KEYS = ["sourcePath", "bundleDir", "overviewSourcePath"];
function comparable(map: Record<string, RouteNode>, headerKeys: string[] = []) {
  const copy = structuredClone(map);
  for (const node of Object.values(copy)) {
    for (const key of LOCATION_KEYS) delete node[key];
    for (const key of headerKeys) if (node.meta) delete node.meta[key];
  }
  return copy;
}

afterEach(() => {
  for (const root of roots.splice(0))
    fs.rmSync(root, { recursive: true, force: true });
  delete process.env.CONTENT_ROOT;
});

describe("move batch route-map parity", () => {
  it("keeps canonical routes, locales and node shape when sources move", async () => {
    const beforeDocs = documents("before");
    const afterDocs = documents("after");
    const beforeRoot = build(beforeDocs);
    const afterRoot = build(afterDocs);
    for (const [index, doc] of beforeDocs.entries()) {
      expect(
        fs.readFileSync(path.join(afterRoot, afterDocs[index].file)),
      ).toEqual(fs.readFileSync(path.join(beforeRoot, doc.file)));
    }
    const before = await routeMapOf(beforeRoot);
    const after = await routeMapOf(afterRoot);

    // The fixture must exercise what the clause names.
    expect(Object.keys(before).sort()).toEqual(
      [
        "/about/",
        "/blog/my-post/",
        "/posts/entries/api-gateway/",
        "/en/posts/entries/api-gateway/",
      ].sort(),
    );
    expect(before["/posts/entries/api-gateway/"]).toMatchObject({
      routePath: "/posts/entries/api-gateway/",
      meta: { url: "/posts/system-architecture/api-gateway/" },
    });
    expect(before["/en/posts/entries/api-gateway/"]).toMatchObject({
      lang: "en",
    });
    // The move really changed where the documents live.
    expect(after["/blog/my-post/"].sourcePath).not.toBe(
      before["/blog/my-post/"].sourcePath,
    );
    expect(after["/about/"].bundleDir).not.toBe(before["/about/"].bundleDir);

    expect(comparable(after)).toEqual(comparable(before));
  });

  it("tolerates a header key only when the batch lists it", async () => {
    const before = await routeMapOf(build(documents("before")));
    const after = await routeMapOf(build(documents("after")));
    after["/about/"].meta = {
      ...after["/about/"].meta,
      description: "inserted by the batch",
    };
    expect(comparable(after)).not.toEqual(comparable(before));
    expect(comparable(after, ["description"])).toEqual(
      comparable(before, ["description"]),
    );
  });

  it("does not create public routes when a retired alias changes", async () => {
    const before = await routeMapOf(build(documents("before")));
    const after = await routeMapOf(
      build(
        documents("after", { alias: "/posts/legacy/api-gateway-renamed/" }),
      ),
    );
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    expect(after["/posts/entries/api-gateway/"].routePath).toBe(
      before["/posts/entries/api-gateway/"].routePath,
    );
    expect(after["/posts/legacy/api-gateway-renamed/"]).toBeUndefined();
    expect(after["/posts/entries/api-gateway/"].meta?.aliases).toEqual([
      "/posts/legacy/api-gateway-renamed/",
    ]);
    expect(comparable(after)).not.toEqual(comparable(before));
  });

  it("keeps public routes while changing the current source locator", async () => {
    const before = await routeMapOf(build(documents("before")));
    const after = await routeMapOf(
      build(
        documents("after", { url: "/posts/system-architecture/api-gateways/" }),
      ),
    );
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    expect(after["/posts/entries/api-gateway/"].meta?.url).toBe(
      "/posts/system-architecture/api-gateways/",
    );
    expect(before["/posts/entries/api-gateway/"].meta?.url).toBe(
      "/posts/system-architecture/api-gateway/",
    );
    expect(comparable(after)).not.toEqual(comparable(before));
  });

  it("changes the canonical route when the source slug changes", async () => {
    const before = await routeMapOf(build(documents("before")));
    const after = await routeMapOf(
      build(documents("after", { slug: "api-gateways" })),
    );
    expect(after["/posts/entries/api-gateway/"]).toBeUndefined();
    expect(after["/en/posts/entries/api-gateway/"]).toBeUndefined();
    expect(after["/posts/entries/api-gateways/"]).toMatchObject({
      routePath: "/posts/entries/api-gateways/",
    });
    expect(after["/en/posts/entries/api-gateways/"]).toMatchObject({
      lang: "en",
    });
    expect(Object.keys(after).sort()).not.toEqual(Object.keys(before).sort());
  });
});
