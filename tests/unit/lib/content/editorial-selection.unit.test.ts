import { afterEach, describe, expect, it, vi } from "vitest";

import { selectDiscoverableNodes } from "../../../../scripts/build/discovery-index-policy.mjs";
import type { RouteNode } from "../../../../src/lib/posts";

const mutableEnv = process.env as Record<string, string | undefined>;
const originalBlogEnv = mutableEnv.BLOG_ENV;
const originalNodeEnv = mutableEnv.NODE_ENV;

afterEach(() => {
  if (originalBlogEnv === undefined) delete mutableEnv.BLOG_ENV;
  else mutableEnv.BLOG_ENV = originalBlogEnv;
  if (originalNodeEnv === undefined) delete mutableEnv.NODE_ENV;
  else mutableEnv.NODE_ENV = originalNodeEnv;
  vi.resetModules();
});

async function loadEditorialSelection() {
  vi.resetModules();
  return import("../../../../src/lib/content/editorial-selection");
}

function node(routePath: string, draft: boolean | null | undefined): RouteNode {
  const meta = draft === undefined ? {} : { draft };
  return {
    kind: "page",
    routePath,
    segments: routePath.split("/").filter(Boolean),
    bundleDir: `content${routePath}`,
    lang: "en",
    meta: meta as unknown as RouteNode["meta"],
    isIndex: false,
    isBranch: false,
    sourcePath: `posts${routePath}index.md`,
    mediaBasePath: routePath,
  };
}

describe("editorialProfile", () => {
  it("throws when BLOG_ENV is unset", async () => {
    delete mutableEnv.BLOG_ENV;
    const { editorialProfile } = await loadEditorialSelection();
    expect(() => editorialProfile()).toThrow(/BLOG_ENV/);
  });

  it("throws on the prod alias", async () => {
    mutableEnv.BLOG_ENV = "prod";
    const { editorialProfile } = await loadEditorialSelection();
    expect(() => editorialProfile()).toThrow(/BLOG_ENV/);
  });

  it("ignores NODE_ENV=production when BLOG_ENV=development", async () => {
    mutableEnv.NODE_ENV = "production";
    mutableEnv.BLOG_ENV = "development";
    const { editorialProfile } = await loadEditorialSelection();
    expect(editorialProfile()).toBe("development");
  });
});

describe("selectDiscoverableNodes profile filtering", () => {
  it("returns only the published node in production, and throws on a missing or invalid draft value", () => {
    const routeMap: Record<string, RouteNode> = {
      "/a/": node("/a/", false),
      "/b/": node("/b/", true),
    };

    expect(
      selectDiscoverableNodes(routeMap, { profile: "production" }).map(
        (entry) => entry.routePath,
      ),
    ).toEqual(["/a/"]);

    for (const draft of [undefined, null]) {
      const invalidRouteMap: Record<string, RouteNode> = {
        "/k/": node("/k/", draft),
      };
      expect(() =>
        selectDiscoverableNodes(invalidRouteMap, { profile: "production" }),
      ).toThrow();
    }
  });
});
