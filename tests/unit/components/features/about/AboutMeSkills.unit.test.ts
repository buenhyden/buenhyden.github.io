import { describe, expect, it } from "vitest";
import { globSync, readFileSync } from "node:fs";
import { render, screen } from "@testing-library/react";
import { AboutMeSkills } from "@/components/features/about/AboutMeSkills";
import React from "react";
import {
  extractAboutLandingBio,
  getAboutLandingSectionLinks,
  getAboutSurfaceCopy,
  normalizeAboutSectionAnchor,
  normalizeAboutSkillCategories,
  orderAboutLandingModules,
  normalizeExperience,
} from "../../../../../src/lib/content/about";

describe("About landing section links", () => {
  it("includes only direct children and keeps stable section order", () => {
    const links = getAboutLandingSectionLinks([
      {
        slugSegments: ["projects", "project-1"],
        urlPath: "/about/projects/project-1/",
        meta: {
          title: "Project 1",
          description: "Leaf page should not appear in landing nav.",
        },
      },
      {
        slugSegments: ["skills"],
        urlPath: "/about/skills/",
        meta: {
          title: "Skills",
          description: "Grouped capabilities.",
          weight: 30,
        },
      },
      {
        slugSegments: ["projects"],
        urlPath: "/about/projects/",
        meta: { title: "Projects", description: "Shipped work.", weight: 10 },
      },
      {
        slugSegments: ["experiences"],
        urlPath: "/about/experiences/",
        meta: {
          title: "Experiences",
          description: "Career timeline.",
          weight: 20,
        },
      },
    ]);

    expect(links).toEqual([
      {
        href: "#projects",
        title: "Projects",
        description: "Shipped work.",
      },
      {
        href: "#experiences",
        title: "Experiences",
        description: "Career timeline.",
      },
      {
        href: "#skills",
        title: "Skills",
        description: "Grouped capabilities.",
      },
    ]);
  });

  it("falls back to summary when description is missing", () => {
    const links = getAboutLandingSectionLinks([
      {
        slugSegments: ["projects"],
        urlPath: "/about/projects/",
        meta: { title: "Projects", summary: "Summary-owned copy." },
      },
    ]);

    expect(links).toEqual([
      {
        href: "#projects",
        title: "Projects",
        description: "Summary-owned copy.",
      },
    ]);
  });

  it("keeps an empty description when neither description nor summary exists", () => {
    const links = getAboutLandingSectionLinks([
      {
        slugSegments: ["projects"],
        urlPath: "/about/projects/",
        meta: { title: "Projects" },
      },
    ]);

    expect(links).toEqual([
      {
        href: "#projects",
        title: "Projects",
        description: "",
      },
    ]);
  });

  it("includes direct child branch sections from route-map shaped nodes", () => {
    const links = getAboutLandingSectionLinks([
      {
        segments: ["about", "projects"],
        routePath: "/about/projects/",
        meta: { title: "Projects", description: "Shipped work.", weight: 10 },
      },
      {
        segments: ["about", "projects", "project-1"],
        routePath: "/about/projects/project-1/",
        meta: {
          title: "Project 1",
          description: "Leaf page should not appear in landing nav.",
        },
      },
      {
        segments: ["about", "experiences"],
        routePath: "/about/experiences/",
        meta: {
          title: "Experiences",
          description: "Career timeline.",
          weight: 20,
        },
      },
      {
        segments: ["about", "skills"],
        routePath: "/about/skills/",
        meta: {
          title: "Skills",
          description: "Grouped capabilities.",
          weight: 30,
        },
      },
    ]);

    expect(links).toEqual([
      {
        href: "#projects",
        title: "Projects",
        description: "Shipped work.",
      },
      {
        href: "#experiences",
        title: "Experiences",
        description: "Career timeline.",
      },
      {
        href: "#skills",
        title: "Skills",
        description: "Grouped capabilities.",
      },
    ]);
  });

  it("ignores direct children that are not one of the supported About landing sections", () => {
    const links = getAboutLandingSectionLinks([
      {
        segments: ["about", "skills-a"],
        routePath: "/about/skills-a/",
        meta: {
          title: "Skills A",
          description: "Should not appear in the landing jump nav.",
        },
      },
      {
        segments: ["about", "skills"],
        routePath: "/about/skills/",
        meta: {
          title: "Skills",
          description: "Supported landing section.",
        },
      },
    ]);

    expect(links).toEqual([
      {
        href: "#skills",
        title: "Skills",
        description: "Supported landing section.",
      },
    ]);
  });

  it("normalizes same-page About anchors and legacy routes", () => {
    expect(normalizeAboutSectionAnchor("#projects")).toBe("#projects");
    expect(normalizeAboutSectionAnchor("/about/experiences/")).toBe(
      "#experiences",
    );
    expect(normalizeAboutSectionAnchor("/en/about/skills/")).toBe("#skills");
  });

  it("normalizes legacy working_period into duration", () => {
    expect(
      normalizeExperience({
        company: "EQ4ALL",
        designation: "Backend & DevOps Engineer",
        working_period: "2018.05~2024.09 (6+ Years)",
      }),
    ).toMatchObject({
      company: "EQ4ALL",
      designation: "Backend & DevOps Engineer",
      duration: "2018.05~2024.09 (6+ Years)",
    });
  });

  it('falls back to "TBD" when no duration fields are present', () => {
    expect(
      normalizeExperience({
        company: "Unknown Systems",
        designation: "Operator",
      }),
    ).toMatchObject({
      duration: "TBD",
    });
  });

  it("returns localized About surface copy", () => {
    expect(getAboutSurfaceCopy("en")).toMatchObject({
      projectsBadge: "Projects",
      projectCategoriesLabel: "Project categories",
      experiencesTitle: "Experiences",
      skillsTitle: "Skills",
    });

    expect(getAboutSurfaceCopy("ko")).toMatchObject({
      projectsBadge: "프로젝트",
      projectsTitle: "프로젝트",
      projectCategoriesLabel: "프로젝트 분류",
      experiencesBadge: "경력",
      experiencesTitle: "경력",
      skillsBadge: "기술",
      skillsTitle: "기술",
    });
  });

  it("orders landing modules and drops unavailable sections", () => {
    expect(
      orderAboutLandingModules(["profile", "body", "projects", "skills"], {
        profile: true,
        body: false,
        projects: true,
        experiences: false,
        skills: true,
      }),
    ).toEqual(["profile", "projects", "skills"]);
  });

  it("falls back to profile subtitle when the landing body has no usable prose", () => {
    expect(extractAboutLandingBio("# About", "Profile subtitle")).toBe(
      "Profile subtitle",
    );
  });

  it("uses the default module order when no module order is configured", () => {
    expect(
      orderAboutLandingModules(undefined, {
        profile: true,
        body: true,
        projects: true,
        experiences: true,
        skills: true,
      }),
    ).toEqual(["profile", "body", "skills", "experiences", "projects"]);
  });

  it("renders skills without scorecards, meters, or proficiency levels", () => {
    render(
      React.createElement(AboutMeSkills, {
        categories: [
          {
            name: "Platform",
            items: [
              {
                name: "Next.js",
                description: "Reduced latency by 40% in production.",
              },
              { name: "React" },
            ],
          },
        ],
        copy: getAboutSurfaceCopy("en"),
      }),
    );

    expect(screen.getByText("Platform")).toBeInTheDocument();
    expect(screen.getByText("Next.js")).toBeInTheDocument();
    expect(
      screen.getByText("Reduced latency by 40% in production."),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/Expert|Advanced|Proficient|Working|Familiar/i),
    ).toBeNull();
    expect(screen.queryByTitle(/Level/i)).toBeNull();
    expect(screen.queryByRole("meter")).toBeNull();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("drops legacy proficiency values from the normalized About data contract", () => {
    const categories = normalizeAboutSkillCategories([
      {
        name: "Platform",
        skills: [
          {
            name: "Next.js",
            percentage: 95,
            description: "Production rendering systems.",
          },
        ],
      },
    ]);

    expect(categories).toEqual([
      {
        name: "Platform",
        items: [
          {
            name: "Next.js",
            icon: undefined,
            description: "Production rendering systems.",
          },
        ],
      },
    ]);
    expect(categories[0]?.items[0]).not.toHaveProperty("percentage");
  });

  it("keeps authored About skill files free of proficiency percentages", () => {
    const files = globSync("content/pages/about-skills*/*.md");
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(
        /^\s*percentage\s*:/mu,
      );
    }
  });
});
