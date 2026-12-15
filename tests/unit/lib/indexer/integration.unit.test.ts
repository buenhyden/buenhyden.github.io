/**
 * Integration tests for generateRouteMap() in web/src/lib/indexer.ts
 *
 * Pattern: vi.resetModules() in beforeEach + vi.doMock() + dynamic import() per test.
 * This is required because indexer.ts holds a `_cachedConfig` module-level singleton
 * (line 56) that must be reset between tests to prevent config leakage.
 *
 * All tests run against virtual filesystem fixtures — no real disk I/O.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// ---------------------------------------------------------------------------
// Fixture helpers
// ---------------------------------------------------------------------------

function makeDirent(name: string, isDir = false) {
  return {
    name,
    isFile: () => !isDir,
    isDirectory: () => isDir,
  };
}

function virtualPath(value: string) {
  return value.replace(/\\/g, "/").replace(/^[A-Za-z]:/, "");
}

function mockFileSystem<T extends { readFileSync: (file: string) => string }>(
  mockFs: T,
) {
  const wrapped = {
    ...mockFs,
    lstatSync: vi.fn(() => ({
      isSymbolicLink: () => false,
      isDirectory: () => true,
    })),
    constants: { O_RDONLY: 0, O_NOFOLLOW: 0 },
    openSync: vi.fn((file: string) => file),
    closeSync: vi.fn(),
    statSync: vi.fn(() => ({
      isFile: () => true,
      nlink: 1,
      dev: 1,
      ino: 1,
      size: 1,
      mtimeMs: 1,
    })),
    fstatSync: vi.fn(() => ({
      isFile: () => true,
      nlink: 1,
      dev: 1,
      ino: 1,
      size: 1,
      mtimeMs: 1,
    })),
    readFileSync: vi.fn((file: string) => mockFs.readFileSync(file)),
  };
  return { ...wrapped, default: wrapped };
}

const BASE_CONFIG = {
  params: {
    defaultLanguageCode: "ko",
    supportedLanguages: ["ko", "en"],
    image: {
      defaultThumbnail: "/images/thumbnails/catalogue/global/default.webp",
    },
    blog: { defaultThumbnail: "/thumbnails/blog-default.webp" },
    documentation: { defaultThumbnail: "/thumbnails/docs-default.webp" },
    imageOptimization: {
      enabled: true,
      preferredFormats: ["avif", "webp"],
    },
  },
};

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  process.env.CONTENT_ROOT = "/virtual/content";
});

// ---------------------------------------------------------------------------
// Test suite
// ---------------------------------------------------------------------------

describe("generateRouteMap() integration", () => {
  // -------------------------------------------------------------------------
  // GRM-07: Only the storage roots are read; trigger folders stay silent
  // -------------------------------------------------------------------------
  it("GRM-07: top-level folders other than the storage roots are not routed", async () => {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => BASE_CONFIG),
    }));

    vi.doMock("fs", () => {
      const mockFs = {
        realpathSync: vi.fn((value: string) => value),
        readdirSync: vi.fn((dir: string) => {
          const d = virtualPath(dir);
          if (d === "/virtual/content")
            return [
              makeDirent("Blog", true),
              makeDirent("entries", true),
              makeDirent("hidden-stuff", true),
              makeDirent("posts", true),
              makeDirent("til", true),
            ];
          if (d === "/virtual/content/entries")
            return [makeDirent("real", true)];
          if (d === "/virtual/content/entries/real")
            return [makeDirent("index.md")];
          if (d === "/virtual/content/Blog") return [makeDirent("draft.md")];
          if (d === "/virtual/content/til") return [makeDirent("old.md")];
          return [];
        }),
        readFileSync: vi.fn(
          () =>
            "---\ntitle: Real\ndate: 2024-01-01\ndraft: false\nurl: /til/real/\n---",
        ),
      };
      return mockFileSystem(mockFs);
    });

    const { generateRouteMapWithDiagnostics } =
      await import("../../../../src/lib/indexer");
    const { map, skippedTopLevel } = generateRouteMapWithDiagnostics();

    expect(Object.keys(map)).toEqual(["/til/real/"]);
    expect(map["/til/real/"].sourcePath).toBe("entries/real/index.md");
    // Blog is an authoring trigger folder: ignored without a report.
    expect(skippedTopLevel).toEqual(["hidden-stuff", "posts", "til"]);
  });

  // -------------------------------------------------------------------------
  // GRM-09: Deterministic sort order regardless of readdirSync order
  // -------------------------------------------------------------------------
  it("GRM-09: route map keys are sorted lexicographically", async () => {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => BASE_CONFIG),
    }));

    vi.doMock("fs", () => {
      const mockFs = {
        realpathSync: vi.fn((value: string) => value),
        // Return entries in reverse alpha order to verify sort is applied
        readdirSync: vi.fn((dir: string) => {
          const d = virtualPath(dir);
          if (d === "/virtual/content") return [makeDirent("entries", true)];
          if (d === "/virtual/content/entries")
            return [
              makeDirent("zebra", true),
              makeDirent("mango", true),
              makeDirent("apple", true),
            ];
          if (d.startsWith("/virtual/content/entries/"))
            return [makeDirent("index.md")];
          return [];
        }),
        readFileSync: vi.fn((p: string) => {
          const key = p.replace(/\\/g, "/").split("/").at(-2);
          return `---\ntitle: X\ndate: 2024-01-01\ndraft: false\nurl: /til/${key}/\n---`;
        }),
      };
      return mockFileSystem(mockFs);
    });

    const { generateRouteMap } = await import("../../../../src/lib/indexer");
    const map = generateRouteMap();
    const keys = Object.keys(map);

    expect(keys).toEqual(["/til/apple/", "/til/mango/", "/til/zebra/"]);
  });

  // -------------------------------------------------------------------------
  // GRM-11b: source slug owns the public Posts route; aliases own none
  // -------------------------------------------------------------------------
  it("GRM-11b: Posts uses its slug and creates no alias RouteNodes", async () => {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => BASE_CONFIG),
    }));

    vi.doMock("fs", () => {
      const mockFs = {
        realpathSync: vi.fn((value: string) => value),
        readdirSync: vi.fn((dir: string) => {
          const d = virtualPath(dir);
          if (d === "/virtual/content") return [makeDirent("entries", true)];
          if (d === "/virtual/content/entries")
            return [makeDirent("current", true)];
          if (d === "/virtual/content/entries/current")
            return [makeDirent("index.md")];
          return [];
        }),
        readFileSync: vi.fn(
          () =>
            "---\ntype: content/topic\ncontent_kind: reference\ncontent_subkind: concept-reference\ntitle: Current\ndate: 2024-01-01\ndraft: false\nslug: current\nurl: /posts/current/\naliases:\n  - /posts/legacy/\n  - /posts/HARD_STOP_AI/\n---",
        ),
      };
      return mockFileSystem(mockFs);
    });

    const { generateRouteMap } = await import("../../../../src/lib/indexer");
    const map = generateRouteMap();

    expect(Object.keys(map)).toEqual(["/posts/entries/current/"]);
    expect(map["/posts/entries/current/"]).toMatchObject({
      routePath: "/posts/entries/current/",
      sourcePath: "entries/current/index.md",
      meta: { url: "/posts/current/" },
    });
  });

  it("GRM-11c: two Posts sources with the same slug collide", async () => {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => BASE_CONFIG),
    }));

    vi.doMock("fs", () => {
      const mockFs = {
        realpathSync: vi.fn((value: string) => value),
        readdirSync: vi.fn((dir: string) => {
          const d = virtualPath(dir);
          if (d === "/virtual/content") return [makeDirent("entries", true)];
          if (d === "/virtual/content/entries")
            return [makeDirent("current", true), makeDirent("duplicate", true)];
          if (
            d === "/virtual/content/entries/current" ||
            d === "/virtual/content/entries/duplicate"
          )
            return [makeDirent("index.md")];
          return [];
        }),
        readFileSync: vi.fn(
          (file: string) =>
            `---\ntype: content/topic\ncontent_kind: reference\ncontent_subkind: concept-reference\ntitle: Current\ndate: 2024-01-01\ndraft: false\nslug: current\nurl: /posts/${file.includes("duplicate") ? "duplicate" : "current"}/\n---`,
        ),
      };
      return mockFileSystem(mockFs);
    });

    const { generateRouteMap } = await import("../../../../src/lib/indexer");
    expect(() => generateRouteMap()).toThrow(
      /Route Collision Detected! \[\/posts\/entries\/current\/\]/,
    );
  });

  it("GRM-11d: a non-ASCII retired alias creates no public route", async () => {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => BASE_CONFIG),
    }));

    vi.doMock("fs", () => {
      const mockFs = {
        realpathSync: vi.fn((value: string) => value),
        readdirSync: vi.fn((dir: string) => {
          const d = virtualPath(dir);
          if (d === "/virtual/content") return [makeDirent("entries", true)];
          if (d === "/virtual/content/entries")
            return [makeDirent("current", true)];
          if (d === "/virtual/content/entries/current")
            return [makeDirent("index.md")];
          return [];
        }),
        readFileSync: vi.fn(
          () =>
            "---\ntype: content/topic\ncontent_kind: reference\ncontent_subkind: concept-reference\ntitle: Current\ndate: 2024-01-01\ndraft: false\nslug: current\nurl: /posts/current/\naliases:\n  - /posts/hard-stop-기반-ai/\n---",
        ),
      };
      return mockFileSystem(mockFs);
    });

    const { generateRouteMap } = await import("../../../../src/lib/indexer");
    expect(Object.keys(generateRouteMap())).toEqual([
      "/posts/entries/current/",
    ]);
  });

  // Either Posts storage root projects the same canonical route.
  it.each([
    ["entries", "index"],
    ["collections", "_index"],
  ])(
    "GRM-11e: a topic reference in %s/<key>/%s.md uses its slug",
    async (root, name) => {
      vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
        loadSiteConfig: vi.fn(() => BASE_CONFIG),
      }));

      vi.doMock("fs", () => {
        const mockFs = {
          realpathSync: vi.fn((value: string) => value),
          readdirSync: vi.fn((dir: string) => {
            const d = virtualPath(dir);
            if (d === "/virtual/content") return [makeDirent(root, true)];
            if (d === `/virtual/content/${root}`)
              return [makeDirent("current", true)];
            if (d === `/virtual/content/${root}/current`)
              return [makeDirent(`${name}.md`)];
            return [];
          }),
          readFileSync: vi.fn(
            () =>
              "---\ntype: content/topic\ncontent_kind: reference\ncontent_subkind: concept-reference\ntitle: Current\ndate: 2024-01-01\ndraft: false\nslug: current\nurl: /posts/current/\naliases:\n  - /posts/legacy/\n---",
          ),
        };
        return mockFileSystem(mockFs);
      });

      const { generateRouteMap } = await import("../../../../src/lib/indexer");
      const map = generateRouteMap();

      expect(Object.keys(map)).toEqual(["/posts/entries/current/"]);
      expect(map["/posts/entries/current/"]).toMatchObject({
        sourcePath: `${root}/current/${name}.md`,
      });
    },
  );

  it("GRM-11f: a non-Posts alias creates no public route", async () => {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => BASE_CONFIG),
    }));

    vi.doMock("fs", () => {
      const mockFs = {
        realpathSync: vi.fn((value: string) => value),
        readdirSync: vi.fn((dir: string) => {
          const d = virtualPath(dir);
          if (d === "/virtual/content") return [makeDirent("entries", true)];
          if (d === "/virtual/content/entries")
            return [makeDirent("current", true)];
          if (d === "/virtual/content/entries/current")
            return [makeDirent("index.md")];
          return [];
        }),
        readFileSync: vi.fn(
          () =>
            "---\ntype: content/blog\ncontent_kind: essay\ncontent_subkind: reflection\ntitle: Current\ndate: 2024-01-01\ndraft: false\nurl: /blog/current/\naliases:\n  - /posts/legacy/\n---",
        ),
      };
      return mockFileSystem(mockFs);
    });

    const { generateRouteMap } = await import("../../../../src/lib/indexer");
    expect(Object.keys(generateRouteMap())).toEqual(["/blog/current/"]);
  });

  // -------------------------------------------------------------------------
  // GRM-13: Empty CONTENT_ROOT — returns {} without throwing
  // -------------------------------------------------------------------------
  it("GRM-13: empty content root directory returns an empty map without throwing", async () => {
    vi.doMock("../../../../src/lib/config/site-config-loader", () => ({
      loadSiteConfig: vi.fn(() => BASE_CONFIG),
    }));

    vi.doMock("fs", () => {
      const mockFs = {
        realpathSync: vi.fn((value: string) => value),
        readdirSync: vi.fn(() => []),
        readFileSync: vi.fn(() => ""),
      };
      return mockFileSystem(mockFs);
    });

    const { generateRouteMap } = await import("../../../../src/lib/indexer");
    expect(() => generateRouteMap()).not.toThrow();
    expect(generateRouteMap()).toEqual({});
  });
});
