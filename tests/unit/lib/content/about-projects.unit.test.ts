import { describe, expect, it } from "vitest";
import {
  mapAboutProject,
  selectAboutProjects,
} from "../../../../src/lib/content/about-projects";

describe("about project mapping", () => {
  it("maps the frontmatter link to externalLink without changing detailHref", () => {
    expect(
      mapAboutProject({
        slug: "signal-workbench",
        urlPath: "/about/projects/signal-workbench/",
        slugSegments: ["projects", "signal-workbench"],
        meta: { draft: false,
          title: "Signal Workbench",
          description: "Project detail page summary.",
          link: "https://example.com/demo",
          links: {
            code: "https://github.com/example/repo",
          },
          stack: ["Next.js", "TypeScript"],
          categories: ["projects", "research"],
        },
      }),
    ).toMatchObject({
      title: "Signal Workbench",
      detailHref: "/about/projects/signal-workbench/",
      externalLink: "https://example.com/demo",
      links: {
        code: "https://github.com/example/repo",
      },
      category: "research",
      stack: ["Next.js", "TypeScript"],
    });
  });

  it("leaves an absent authored category for localized presentation", () => {
    expect(
      mapAboutProject({
        slug: "uncategorized-project",
        urlPath: "/about/projects/uncategorized-project/",
        slugSegments: ["projects", "uncategorized-project"],
        meta: { draft: false,
          title: "Uncategorized project",
          categories: ["Project"],
        },
      }).category,
    ).toBe("");
  });
});

describe("about project index model", () => {
  it("shares one ordered project model between About root and Projects index", () => {
    const posts = [
      {
        slug: "projects",
        urlPath: "/about/projects/",
        slugSegments: ["projects"],
        meta: { draft: false, title: "Projects", weight: 0 },
      },
      {
        slug: "beta",
        urlPath: "/about/projects/beta/",
        slugSegments: ["projects", "beta"],
        meta: { draft: false, title: "Beta", categories: ["Project"], weight: 20 },
      },
      {
        slug: "alpha",
        urlPath: "/about/projects/alpha/",
        slugSegments: ["projects", "alpha"],
        meta: { draft: false, title: "Alpha", categories: ["Project"], weight: 10 },
      },
    ];

    expect(selectAboutProjects(posts)).toEqual([
      expect.objectContaining({
        title: "Alpha",
        detailHref: "/about/projects/alpha/",
      }),
      expect.objectContaining({
        title: "Beta",
        detailHref: "/about/projects/beta/",
      }),
    ]);
  });
});
