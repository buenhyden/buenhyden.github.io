import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { buildSearchIndex } from "../../../scripts/build/generate-search-index.mjs";

// A search record carries the form and the knowledge-area slug its category names.
const contentRoot = fs.mkdtempSync(
  path.join(os.tmpdir(), "search-classification-"),
);
for (const key of ["t", "b"]) {
  fs.mkdirSync(path.join(contentRoot, "entries", key), { recursive: true });
  fs.writeFileSync(
    path.join(contentRoot, "entries", key, "index.md"),
    key === "t"
      ? "---\ntitle: X\ndraft: false\ncontent_kind: reference\ncontent_subkind: concept-reference\ncategories: [security]\n---\nBody\n"
      : "---\ntitle: X\ndraft: false\ncontent_kind: essay\ncontent_subkind: reflection\ncategories: [growth]\n---\nBody\n",
  );
}

const node = (
  routePath: string,
  sourcePath: string,
  meta: Record<string, unknown>,
) => ({
  kind: "page",
  routePath,
  segments: routePath.split("/").filter(Boolean),
  lang: "ko",
  sourcePath,
  isIndex: false,
  isBranch: false,
  meta: { title: "X", draft: false, thumbnail_origin: "none", ...meta },
});

const routeMap = {
  "/posts/security-cryptography/t/": node(
    "/posts/security-cryptography/t/",
    "entries/t/index.md",
    {
      content_kind: "reference",
      content_subkind: "concept-reference",
      categories: ["security"],
    },
  ),
  "/blog/b/": node("/blog/b/", "entries/b/index.md", {
    content_kind: "essay",
    content_subkind: "reflection",
    categories: ["growth"],
  }),
};
const projectArea = () => ({ primary_area: "sec", related_areas: ["dm"] });

afterAll(() => fs.rmSync(contentRoot, { recursive: true, force: true }));

describe("search index classification", () => {
  it("projects the knowledge-area slug for a topic and none for Blog", () => {
    const entries = buildSearchIndex(routeMap, {
      profile: "production",
      contentRoot,
      projectArea,
    });
    const topic = entries.find(
      (entry) => entry.url === "/posts/security-cryptography/t/",
    );
    const blog = entries.find((entry) => entry.url === "/blog/b/");
    expect(topic).toMatchObject({
      contentKind: "reference",
      knowledgeArea: "security",
    });
    expect(blog?.knowledgeArea).toBeUndefined();
    expect(JSON.stringify(entries)).not.toContain("20_ZK");
  });

  it("projects all checked Areas and derives Views from actual dictionary members", () => {
    const [entry] = buildSearchIndex(routeMap, {
      profile: "production",
      contentRoot,
      projectArea,
    });
    expect(entry.knowledgeAreas).toEqual(["security", "data-management"]);
    expect(entry.views).toContain("data");
    expect(entry.views).toContain("security");
    expect(entry.views).not.toContain("foundation");
    expect(JSON.stringify(entry)).not.toMatch(
      /primary_area|related_areas|source_path|observed_sha256/,
    );
  });

  it("fails closed when a published Posts entry has no checked assignment", () => {
    expect(() =>
      buildSearchIndex(routeMap, {
        profile: "production",
        contentRoot,
        projectArea: () => null,
      }),
    ).toThrow(/assignment/);
  });

  it("rejects a source Area that contradicts the checked assignment", () => {
    expect(() =>
      buildSearchIndex(routeMap, {
        profile: "production",
        contentRoot,
        projectArea: () => ({ primary_area: "dm", related_areas: [] }),
      }),
    ).toThrow(/Area/);
  });

  it("rejects an unregistered form on a published Posts entry", () => {
    const original = routeMap["/posts/security-cryptography/t/"];
    expect(() =>
      buildSearchIndex(
        {
          [original.routePath]: {
            ...original,
            meta: { ...original.meta, content_kind: "unknown-form" },
          },
        },
        { profile: "production", contentRoot, projectArea },
      ),
    ).toThrow(/route map/);
  });
});
