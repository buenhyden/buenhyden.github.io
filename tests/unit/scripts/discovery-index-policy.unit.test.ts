import { describe, expect, it } from "vitest";

import { selectDiscoverableNodes } from "../../../scripts/build/discovery-index-policy.mjs";

type FixtureNode = {
  kind: "page" | "section";
  routePath: string;
  segments: string[];
  lang: string;
  isBranch: boolean;
  isAlias?: boolean;
  meta: { draft?: boolean };
};

const node = (
  routePath: string,
  overrides: Partial<FixtureNode> = {},
): FixtureNode => ({
  kind: "page",
  routePath,
  segments: routePath.split("/").filter(Boolean),
  lang: "ko",
  isBranch: false,
  meta: { draft: false },
  ...overrides,
});

describe("discovery index content policy", () => {
  const routeMap = {
    "/blog/essay/": node("/blog/essay/"),
    "/posts/topic/note/": node("/posts/topic/note/", {
      kind: "section",
      isBranch: true,
    }),
    "/posts/": node("/posts/", {
      kind: "section",
      isBranch: true,
    }),
    "/til/2026/": node("/til/2026/", {
      kind: "section",
      isBranch: true,
    }),
    "/about/projects/": node("/about/projects/", {
      kind: "section",
      isBranch: true,
    }),
    "/blog/draft/": node("/blog/draft/", {
      meta: { draft: true },
    }),
    "/posts/legacy/": node("/posts/legacy/", {
      isAlias: true,
    }),
  };

  it("includes canonical nested section documents alongside leaf pages", () => {
    expect(
      selectDiscoverableNodes(routeMap, { profile: "production" }).map(
        (entry) => entry.routePath,
      ),
    ).toEqual(["/blog/essay/", "/posts/topic/note/", "/about/projects/"]);
  });

  it("lets search exclude About without dropping technical section documents", () => {
    expect(
      selectDiscoverableNodes(routeMap, {
        profile: "production",
        excludedSections: ["about"],
      }).map((entry) => entry.routePath),
    ).toEqual(["/blog/essay/", "/posts/topic/note/"]);
  });

  it("includes drafts only when the profile is development", () => {
    expect(
      selectDiscoverableNodes(routeMap, { profile: "development" }).map(
        (entry) => entry.routePath,
      ),
    ).toContain("/blog/draft/");
  });

  it("keeps production discovery restricted to public documents", () => {
    expect(
      selectDiscoverableNodes(routeMap, {
        profile: "production",
      }).map((entry) => entry.routePath),
    ).not.toContain("/blog/draft/");
  });
});
