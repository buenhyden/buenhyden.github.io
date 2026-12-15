import { describe, expect, it } from "vitest";
import { resolveRouteAlternates } from "@/lib/metadata/route-alternates";
import routeMap from "@/generated/route-map.json";

const options = {
  defaultLanguage: "ko",
  supportedLanguages: ["ko", "en"],
  profile: "production" as const,
  areaSlugs: ["security"],
};
const node = (
  routePath: string,
  lang: string,
  bundleDir: string,
  draft = false,
) => ({
  routePath,
  lang,
  bundleDir,
  sourcePath: `${bundleDir}/index${lang === "en" ? ".en" : ""}.md`,
  segments: ["blog", routePath.split("/").filter(Boolean).at(-1)!],
  kind: "page",
  meta: { draft },
});

describe("metadata alternates", () => {
  it("pairs different slugs only when the selected authored bundle matches", () => {
    const ko = node("/blog/한글/", "ko", "entries/shared");
    const en = node("/en/blog/english/", "en", "entries/shared");
    expect(resolveRouteAlternates(ko.routePath, [ko, en], options)).toEqual({
      canonical: ko.routePath,
      languages: { ko: ko.routePath, en: en.routePath },
    });
    expect(
      resolveRouteAlternates(en.routePath, [ko, en], options).languages,
    ).toEqual({ ko: ko.routePath, en: en.routePath });
  });
  it("does not invent a counterpart for another bundle or a draft", () => {
    const ko = node("/blog/same/", "ko", "entries/one");
    const other = node("/en/blog/same/", "en", "entries/two");
    const draft = node("/en/blog/draft/", "en", "entries/one", true);
    expect(
      resolveRouteAlternates(ko.routePath, [ko, other, draft], options),
    ).toEqual({ canonical: ko.routePath });
    expect(
      resolveRouteAlternates(ko.routePath, [ko, draft], {
        ...options,
        profile: "development",
      }),
    ).toEqual({
      canonical: ko.routePath,
      languages: { ko: ko.routePath, en: draft.routePath },
    });
  });
  it("pairs a {name} page with its own twin, not with its folder's _index", () => {
    const page = (routePath: string, lang: string, file: string) => ({
      routePath,
      lang,
      bundleDir: "pages/about",
      sourcePath: `pages/about/${file}`,
      segments: routePath.replace(/^\/en/, "").split("/").filter(Boolean),
      kind: "page",
      meta: { draft: false },
    });
    const nodes = [
      page("/about/", "ko", "_index.md"),
      page("/en/about/", "en", "_index.en.md"),
      page("/about/experiences/", "ko", "experiences.md"),
      page("/en/about/experiences/", "en", "experiences.en.md"),
    ];
    expect(
      resolveRouteAlternates("/about/experiences/", nodes, options),
    ).toEqual({
      canonical: "/about/experiences/",
      languages: { ko: "/about/experiences/", en: "/en/about/experiences/" },
    });
  });
  it("rejects duplicate locale identities and ignores aliases", () => {
    const ko = node("/blog/one/", "ko", "entries/one");
    const second = node("/blog/two/", "ko", "entries/one");
    expect(() =>
      resolveRouteAlternates(ko.routePath, [ko, second], options),
    ).toThrow("Duplicate locale");
    expect(
      resolveRouteAlternates(
        ko.routePath,
        [ko, { ...second, isAlias: true }],
        options,
      ),
    ).toEqual({ canonical: ko.routePath });
  });
  it("uses only registered static roots and areas", () => {
    expect(
      resolveRouteAlternates("/en/posts/areas/security/", [], options),
    ).toEqual({
      canonical: "/en/posts/areas/security/",
      languages: {
        ko: "/posts/areas/security/",
        en: "/en/posts/areas/security/",
      },
    });
    expect(resolveRouteAlternates("/tags/unknown/", [], options)).toEqual({
      canonical: "/tags/unknown/",
    });
  });
  it("does not encounter conflicting identities in the actual development route map", () => {
    const nodes = Object.values(routeMap);
    for (const current of nodes) {
      expect(() =>
        resolveRouteAlternates(current.routePath, nodes, {
          ...options,
          profile: "development",
        }),
      ).not.toThrow();
    }
  });
});
