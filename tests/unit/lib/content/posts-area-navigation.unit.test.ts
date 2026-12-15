import { afterAll, describe, expect, it } from "vitest";
import type { RouteNode } from "@/lib/posts";
import { classifiedTopicFixture } from "../../../fixtures/classified-topic";
import { buildPostsAreaNavigation } from "@/lib/content/posts-area-navigation";

const fixture = classifiedTopicFixture();
afterAll(fixture.dispose);
const loadClassificationDictionary = fixture.loadDictionary;
const dictionary = loadClassificationDictionary();
const routes: Record<string, RouteNode> = {
  "/posts/entries/fixture/": fixture.entry,
  "/posts/": fixture.landing,
};

describe("Posts Area navigation", () => {
  it("includes empty registered Areas and narrow canonical entry links", () => {
    const entry = routes["/posts/entries/fixture/"];
    const root = routes["/posts/"];
    const result = buildPostsAreaNavigation(
      [entry, root],
      dictionary,
      "en",
      "production",
    );
    expect(result).toHaveLength(dictionary.knowledge_areas.length);
    const security = result.find((item) => item.slug === "security")!;
    expect(security).toMatchObject({
      href: "/en/posts/areas/security/",
      locale: "en",
      label: "Security",
    });
    expect(security.primaryEntries).toEqual([
      expect.objectContaining({
        href: entry.routePath,
        title: entry.meta.title,
        sourceLocale: "ko",
      }),
    ]);
    expect(security.relatedEntries).toEqual([]);
    expect(JSON.stringify(result)).not.toMatch(
      /zk_source|source_path|sourcePath|bundleDir|observed_sha256|existing_id/,
    );
    expect(
      result.find((item) => item.slug === "robotics")?.primaryEntries,
    ).toEqual([]);
    expect(result.flatMap((item) => item.primaryEntries)).not.toContainEqual(
      expect.objectContaining({ href: "/posts/" }),
    );
  });

  it("keeps related membership separate and emits a newly registered empty Area", () => {
    const entry = routes["/posts/entries/fixture/"];
    const synthetic = loadClassificationDictionary();
    const row = synthetic.document_assignments.find(
      (item: { source_path: string }) =>
        item.source_path === entry.meta.zk_sources?.[0],
    )!;
    row.related_areas = ["nc"];
    synthetic.knowledge_areas.push({
      id: "new",
      slug: "new-area",
      notation: "NEW",
      source: "local",
      added_on: "2026-10-22",
      labels: { ko: "새 영역", en: "New Area" },
      aliases: ["NEW"],
    });
    const result = buildPostsAreaNavigation(
      [entry],
      synthetic,
      "ko",
      "production",
    );
    expect(
      result.find((item) => item.slug === "networking-communication")
        ?.relatedEntries,
    ).toEqual([
      expect.objectContaining({
        href: entry.routePath,
        title: entry.meta.title,
        sourceLocale: "ko",
      }),
    ]);
    expect(
      result.find((item) => item.slug === "networking-communication")
        ?.primaryEntries,
    ).toEqual([]);
    expect(result.find((item) => item.slug === "new-area")).toMatchObject({
      href: "/posts/areas/new-area/",
      label: "새 영역",
      primaryEntries: [],
      relatedEntries: [],
    });
  });

  it("excludes a draft before consuming its missing assignment in production", () => {
    const entry = routes["/posts/entries/fixture/"];
    const draft = {
      ...entry,
      meta: {
        ...entry.meta,
        draft: true,
        zk_sources: ["20_ZK/23_Permanent/missing.md"],
      },
    };
    const production = buildPostsAreaNavigation(
      [draft],
      dictionary,
      "en",
      "production",
    );
    expect(production.flatMap((area) => area.primaryEntries)).toEqual([]);
    const development = buildPostsAreaNavigation(
      [draft],
      dictionary,
      "en",
      "development",
    );
    expect(
      development.find((area) => area.slug === "security")?.primaryEntries,
    ).toEqual([
      {
        href: entry.routePath,
        title: entry.meta.title,
        sourceLocale: "ko",
        classification: {
          primaryArea: "security",
          relatedAreas: [],
          views: [],
          form: "reference",
          role: "content/topic",
          completeness: "assignment-missing",
        },
      },
    ]);
  });

  it("retains only public classification in primary and related entries", () => {
    const entry = routes["/posts/entries/fixture/"];
    const synthetic = loadClassificationDictionary();
    const row = synthetic.document_assignments.find(
      (item: { source_path: string }) =>
        item.source_path === entry.meta.zk_sources?.[0],
    )!;
    row.related_areas = ["nc"];
    row.private_marker = "AREA_PRIVATE_ASSIGNMENT_SENTINEL";
    const privateEntry = {
      ...entry,
      private_marker: "AREA_PRIVATE_NODE_SENTINEL",
      meta: { ...entry.meta, private_marker: "AREA_PRIVATE_META_SENTINEL" },
    };
    const result = buildPostsAreaNavigation(
      [privateEntry],
      synthetic,
      "en",
      "production",
    );
    const primary = result.find((area) => area.slug === "security")
      ?.primaryEntries[0];
    const related = result.find(
      (area) => area.slug === "networking-communication",
    )?.relatedEntries[0];
    expect(primary).toEqual({
      href: entry.routePath,
      title: entry.meta.title,
      sourceLocale: "ko",
      classification: {
        primaryArea: "security",
        relatedAreas: ["networking-communication"],
        views: expect.arrayContaining(["security", "backend"]),
        form: "reference",
        role: "content/topic",
        completeness: "complete",
      },
    });
    expect(related).toEqual(primary);
    expect(Object.keys(primary!.classification).sort()).toEqual([
      "completeness",
      "form",
      "primaryArea",
      "relatedAreas",
      "role",
      "views",
    ]);
    expect(JSON.stringify(result)).not.toMatch(
      /AREA_PRIVATE_|zk_source|source_path|sourcePath|bundleDir|observed_sha256|existing_id|document_assignments/,
    );
  });

  it("projects the selected fixture Posts cohort without private entry fields", () => {
    const result = buildPostsAreaNavigation(
      Object.values(routes),
      dictionary,
      "ko",
      "production",
    );
    const entries = result.flatMap((area) => area.primaryEntries);
    expect(entries.length).toBeGreaterThan(0);
    expect(
      entries.every(
        (entry) =>
          entry.href.startsWith("/posts/") ||
          entry.href.startsWith("/en/posts/"),
      ),
    ).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(
      /zk_source|source_path|sourcePath|bundleDir|observed_sha256|existing_id/,
    );
  });
});
