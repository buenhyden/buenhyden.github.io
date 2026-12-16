import {
  buildLocalizedRouteAvailability,
  resolveLocalizedRouteTarget,
  type LocalizedRouteAvailability,
} from "@/lib/content/localized-route-availability";
import { describe, expect, it } from "vitest";

const routeMap = {
  "/": {
    routePath: "/",
    segments: [],
    lang: "ko",
    meta: { draft: false },
  },
  "/en/": {
    routePath: "/en/",
    segments: [],
    lang: "en",
    meta: { draft: false },
  },
  "/blog/shared/": {
    routePath: "/blog/shared/",
    segments: ["blog", "shared"],
    lang: "ko",
    meta: { draft: false },
  },
  "/en/blog/shared/": {
    routePath: "/en/blog/shared/",
    segments: ["blog", "shared"],
    lang: "en",
    meta: { draft: false },
  },
  "/posts/korean-only/": {
    routePath: "/posts/korean-only/",
    segments: ["posts", "korean-only"],
    lang: "ko",
    meta: { draft: false },
  },
  "/blog/draft/": {
    routePath: "/blog/draft/",
    segments: ["blog", "draft"],
    lang: "ko",
    meta: { draft: true },
  },
};

describe("localized route availability", () => {
  it("groups published route identities without inventing translations", () => {
    expect(
      buildLocalizedRouteAvailability(routeMap, {
        defaultLanguage: "ko",
        supportedLanguages: ["ko", "en"],
        profile: "production",
      }),
    ).toEqual({
      schemaVersion: 1,
      defaultLanguage: "ko",
      routes: {
        "/": {
          section: "",
          locales: {
            ko: "/",
            en: "/en/",
          },
        },
        "/search/": { section: "search", locales: { ko: "/search/", en: "/en/search/" } },
        "/series/": { section: "series", locales: { ko: "/series/", en: "/en/series/" } },
        "/tags/": { section: "tags", locales: { ko: "/tags/", en: "/en/tags/" } },
        "/categories/": { section: "categories", locales: { ko: "/categories/", en: "/en/categories/" } },
        "/blog/shared/": {
          section: "blog",
          locales: {
            ko: "/blog/shared/",
            en: "/en/blog/shared/",
          },
        },
        "/posts/korean-only/": {
          section: "posts",
          locales: {
            ko: "/posts/korean-only/",
          },
        },
      },
    });
  });

  it.each([
    ["search", "production"], ["series", "production"], ["tags", "production"], ["categories", "production"],
    ["search", "development"], ["series", "development"], ["tags", "development"], ["categories", "development"],
  ] as const)("pairs the emitted %s app index in %s", (section, profile) => {
    const generated = buildLocalizedRouteAvailability({}, {
      defaultLanguage: "ko", supportedLanguages: ["ko", "en"], profile,
    });
    expect(resolveLocalizedRouteTarget(generated, `/${section}/`, "en")).toEqual({
      status: "available", href: `/en/${section}/`, section,
    });
    expect(resolveLocalizedRouteTarget(generated, `/en/${section}/`, "ko")).toEqual({
      status: "available", href: `/${section}/`, section,
    });
  });

  it("pairs registered app-owned Area indexes without inventing an unregistered route", () => {
    const generated = buildLocalizedRouteAvailability({}, {
      defaultLanguage: "ko", supportedLanguages: ["ko", "en"], profile: "production",
      areaSlugs: ["security"],
    });
    expect(resolveLocalizedRouteTarget(generated, "/posts/areas/security/", "en")).toEqual({
      status: "available", href: "/en/posts/areas/security/", section: "posts",
    });
    expect(resolveLocalizedRouteTarget(generated, "/en/posts/areas/security/", "ko")).toEqual({
      status: "available", href: "/posts/areas/security/", section: "posts",
    });
    expect(resolveLocalizedRouteTarget(generated, "/posts/areas/unregistered/", "en").status).toBe("missing");
  });

  it("excludes storage date buckets but retains a numeric authored page", () => {
    const generated = buildLocalizedRouteAvailability({
      "/til/2026/": { routePath: "/til/2026/", segments: ["til", "2026"], kind: "section", lang: "ko", meta: { draft: false } },
      "/blog/2026/": { routePath: "/blog/2026/", segments: ["blog", "2026"], kind: "page", lang: "ko", meta: { draft: false } },
    }, { defaultLanguage: "ko", supportedLanguages: ["ko", "en"], profile: "production" });
    expect(generated.routes["/til/2026/"]).toBeUndefined();
    expect(generated.routes["/blog/2026/"]?.locales.ko).toBe("/blog/2026/");
  });

  it("emits app indexes only for configured supported languages", () => {
    const generated = buildLocalizedRouteAvailability({}, {
      defaultLanguage: "ko", supportedLanguages: ["ko"], profile: "production", areaSlugs: ["security"],
    });
    expect(generated.routes["/search/"]?.locales).toEqual({ ko: "/search/" });
    expect(generated.routes["/posts/areas/security/"]?.locales).toEqual({ ko: "/posts/areas/security/" });
    expect(resolveLocalizedRouteTarget(generated, "/search/", "en").status).toBe("missing");
  });

  it("switches the editorial home through the generated root identity", () => {
    const availability = buildLocalizedRouteAvailability(routeMap, {
      defaultLanguage: "ko",
      supportedLanguages: ["ko", "en"],
      profile: "production",
    });

    expect(resolveLocalizedRouteTarget(availability, "/", "en")).toEqual({
      status: "available",
      href: "/en/",
      section: "",
    });
  });

  it("returns an exact localized route when it exists", () => {
    const availability = buildLocalizedRouteAvailability(routeMap, {
      defaultLanguage: "ko",
      supportedLanguages: ["ko", "en"],
      profile: "production",
    });

    expect(
      resolveLocalizedRouteTarget(availability, "/blog/shared/", "en"),
    ).toEqual({
      status: "available",
      href: "/en/blog/shared/",
      section: "blog",
    });
  });

  it("returns a localized section recovery instead of a guessed detail route", () => {
    const availability = buildLocalizedRouteAvailability(routeMap, {
      defaultLanguage: "ko",
      supportedLanguages: ["ko", "en"],
      profile: "production",
    }) as LocalizedRouteAvailability;

    expect(
      resolveLocalizedRouteTarget(availability, "/posts/korean-only/", "en"),
    ).toEqual({
      status: "missing",
      href: "/en/posts/",
      section: "posts",
    });
  });

  it("pairs different current KO and EN slugs by source identity", () => {
    const availability = buildLocalizedRouteAvailability({
      "/posts/entries/current-ko/": {
        routePath: "/posts/entries/current-ko/",
        segments: ["posts", "entries", "current-ko"],
        lang: "ko",
        sourcePath: "entries/shared/index.md",
        meta: { draft: false },
      },
      "/en/posts/entries/current-en/": {
        routePath: "/en/posts/entries/current-en/",
        segments: ["posts", "entries", "current-en"],
        lang: "en",
        sourcePath: "entries/shared/index.en.md",
        meta: { draft: false },
      },
    }, {
      defaultLanguage: "ko",
      supportedLanguages: ["ko", "en"],
      profile: "production",
    });

    expect(
      resolveLocalizedRouteTarget(availability, "/posts/entries/current-ko/", "en"),
    ).toEqual({
      status: "available",
      href: "/en/posts/entries/current-en/",
      section: "posts",
    });
    expect(
      resolveLocalizedRouteTarget(availability, "/en/posts/entries/current-en/", "ko"),
    ).toEqual({
      status: "available",
      href: "/posts/entries/current-ko/",
      section: "posts",
    });
  });

  it("does not publish an alias-only locale route or invent a translation", () => {
    const availability = buildLocalizedRouteAvailability({
      "/posts/entries/korean-only/": {
        routePath: "/posts/entries/korean-only/",
        segments: ["posts", "entries", "korean-only"],
        lang: "ko",
        sourcePath: "entries/korean-only/index.md",
        meta: { draft: false },
      },
      "/posts/retired-korean-only/": {
        routePath: "/posts/retired-korean-only/",
        segments: ["posts", "retired-korean-only"],
        lang: "ko",
        sourcePath: "entries/korean-only/index.md",
        isAlias: true,
        meta: { draft: false },
      },
    }, {
      defaultLanguage: "ko",
      supportedLanguages: ["ko", "en"],
      profile: "production",
    });

    expect(resolveLocalizedRouteTarget(
      availability,
      "/posts/entries/korean-only/",
      "en",
    )).toEqual({
      status: "missing",
      href: "/en/posts/",
      section: "posts",
    });
    expect(resolveLocalizedRouteTarget(
      availability,
      "/posts/retired-korean-only/",
      "en",
    )).toEqual({
      status: "missing",
      href: "/en/posts/",
      section: "posts",
    });
    expect(Object.values(availability.routes).some((entry) =>
      Object.values(entry.locales).includes("/posts/retired-korean-only/"),
    )).toBe(false);
  });

  it("publishes only canonical href keys without private source identity", () => {
    const availability = buildLocalizedRouteAvailability({
      "/posts/entries/public/": {
        routePath: "/posts/entries/public/", segments: ["posts", "entries", "public"],
        lang: "ko", bundleDir: "entries/PRIVATE-SOURCE-SENTINEL",
        sourcePath: "entries/PRIVATE-SOURCE-SENTINEL/index.md", meta: { draft: false },
      },
    }, { defaultLanguage: "ko", supportedLanguages: ["ko", "en"], profile: "production" });
    expect(JSON.stringify(availability)).not.toContain("PRIVATE-SOURCE-SENTINEL");
    expect(Object.keys(availability.routes).every((key) => key.startsWith("/"))).toBe(true);
  });

  it("L is available in development only", () => {
    const draftPair = {
      "/posts/entries/b-draft/": {
        routePath: "/posts/entries/b-draft/",
        segments: ["posts", "entries", "b-draft"],
        lang: "ko",
        sourcePath: "entries/b-draft/index.md",
        meta: { draft: true },
      },
      "/en/posts/entries/b-draft/": {
        routePath: "/en/posts/entries/b-draft/",
        segments: ["posts", "entries", "b-draft"],
        lang: "en",
        sourcePath: "entries/b-draft/index.en.md",
        meta: { draft: true },
      },
    };
    const resolveIn = (profile: "development" | "production") =>
      resolveLocalizedRouteTarget(
        buildLocalizedRouteAvailability(draftPair, {
          defaultLanguage: "ko",
          supportedLanguages: ["ko", "en"],
          profile,
        }),
        "/posts/entries/b-draft/",
        "en",
      );

    expect(resolveIn("development")).toEqual({
      status: "available",
      href: "/en/posts/entries/b-draft/",
      section: "posts",
    });
    expect(resolveIn("production")).toEqual({
      status: "missing",
      href: "/en/posts/",
      section: "posts",
    });
  });
});
