import { afterAll, describe, expect, it } from "vitest";
import type { RouteNode } from "@/lib/posts";
import { classifiedTopicFixture } from "../../../fixtures/classified-topic";
import {
  projectPublicClassification,
  isPublicClassificationApplicable,
} from "@/lib/content/public-classification";

const fixture = classifiedTopicFixture();
afterAll(fixture.dispose);
const loadClassificationDictionary = fixture.loadDictionary;
const dictionary = loadClassificationDictionary();
const routes: Record<string, RouteNode> = {
  "/posts/entries/fixture/": fixture.entry,
  "/posts/": fixture.landing,
};

describe("public classification", () => {
  it("uses the authored role and validated source assignment without private fields", () => {
    const node = routes["/posts/entries/fixture/"];
    const result = projectPublicClassification(
      { ...node, meta: { ...node.meta, private_marker: "SYNTHETIC_SECRET" } },
      dictionary,
    );
    expect(result).toMatchObject({
      primaryArea: "security",
      form: "reference",
      role: "content/topic",
      completeness: "complete",
    });
    expect(result.views).toContain("security");
    expect(JSON.stringify(result)).not.toMatch(
      /zk_source|source_path|observed_sha256|existing_id|bundleDir|sourcePath|SYNTHETIC_SECRET/,
    );
    expect(
      projectPublicClassification(
        {
          ...node,
          isBranch: false,
          meta: { ...node.meta, content_subkind: "topic-index" },
        },
        dictionary,
      ).role,
    ).toBe("content/topic");
  });

  it("allows the Posts root but rejects nonapplicable surfaces", () => {
    expect(isPublicClassificationApplicable(routes["/posts/"])).toBe(true);
    expect(
      projectPublicClassification(routes["/posts/"], dictionary).primaryArea,
    ).toBe("systems-fundamentals");
    expect(
      isPublicClassificationApplicable({
        ...routes["/posts/"],
        routePath: "/about/",
      }),
    ).toBe(false);
    expect(() =>
      projectPublicClassification(
        { ...routes["/posts/"], routePath: "/about/" },
        dictionary,
      ),
    ).toThrow(/applicable/);
  });

  it("marks a valid development draft without assignment as incomplete", () => {
    const node = routes["/posts/entries/fixture/"];
    const draft = {
      ...node,
      meta: {
        ...node.meta,
        draft: true,
        zk_sources: ["20_ZK/23_Permanent/missing.md"],
      },
    };
    expect(projectPublicClassification(draft, dictionary)).toEqual({
      primaryArea: "security",
      relatedAreas: [],
      views: [],
      form: "reference",
      role: "content/topic",
      completeness: "assignment-missing",
    });
    expect(() =>
      projectPublicClassification(
        { ...draft, meta: { ...draft.meta, draft: false } },
        dictionary,
      ),
    ).toThrow(/assignment/);
  });

  it("keeps source-free knowledge-area indexes draft-only", () => {
    const root = routes["/posts/"];
    const draft: RouteNode = {
      ...root,
      sourcePath: "collections/systems-fundamentals/_index.md",
      routePath: "/posts/entries/systems-fundamentals/",
      meta: {
        ...root.meta,
        draft: true,
        content_subkind: "knowledge-area-index",
      },
    };
    delete draft.meta.zk_source;
    delete draft.meta.zk_sources;
    expect(projectPublicClassification(draft, dictionary)).toEqual({
      primaryArea: "systems-fundamentals",
      relatedAreas: [],
      views: [],
      form: "reference",
      role: "content/topic",
      completeness: "assignment-missing",
    });
    expect(() =>
      projectPublicClassification(
        { ...draft, meta: { ...draft.meta, draft: false } },
        dictionary,
      ),
    ).toThrow(/assignment/);
    expect(projectPublicClassification(root, dictionary).completeness).toBe(
      "complete",
    );
  });

  it("rejects a globally canonical role outside the Posts source profile", () => {
    // A collections list page is a Posts-only source path; an entries index also
    // stores Blog/TIL articles, so it cannot carry this check.
    const node = {
      ...routes["/posts/entries/fixture/"],
      sourcePath: "collections/fixture/_index.md",
    };
    for (const type of ["content/blog", "content/til"] as const) {
      expect(() =>
        projectPublicClassification(
          { ...node, meta: { ...node.meta, type } },
          dictionary,
        ),
      ).toThrow(/role|profile/);
    }
    expect(
      projectPublicClassification(routes["/posts/"], dictionary).role,
    ).toBe("content/topic");
  });

  it("rejects unknown form, role and primary Area", () => {
    const node = routes["/posts/entries/fixture/"];
    expect(() =>
      projectPublicClassification(
        { ...node, meta: { ...node.meta, type: "unknown" as never } },
        dictionary,
      ),
    ).toThrow(/role/);
    expect(() =>
      projectPublicClassification(
        { ...node, meta: { ...node.meta, content_kind: "unknown" as never } },
        dictionary,
      ),
    ).toThrow(/form/);
    expect(() =>
      projectPublicClassification(
        { ...node, meta: { ...node.meta, categories: ["unknown"] } },
        dictionary,
      ),
    ).toThrow(/Area/);
  });

  it("rejects stale checked assignment and keeps related Areas distinct from Views", () => {
    const node = routes["/posts/entries/fixture/"];
    const synthetic = loadClassificationDictionary();
    const row = synthetic.document_assignments.find(
      (item: { source_path: string }) =>
        item.source_path === node.meta.zk_sources?.[0],
    )!;
    row.related_areas = ["nc"];
    const result = projectPublicClassification(node, synthetic);
    expect(result.primaryArea).toBe("security");
    expect(result.relatedAreas).toEqual(["networking-communication"]);
    expect(result.views).toContain("backend");
    row.observed_sha256 = "0".repeat(64);
    expect(() => projectPublicClassification(node, synthetic)).toThrow(
      /hash changed/,
    );
  });
});
