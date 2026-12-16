import {
  AboutMeProjects,
  type AboutProject,
} from "@/components/features/about/AboutMeProjects";
import { getAboutSurfaceCopy } from "@/lib/content/about";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

const projects: AboutProject[] = [
  {
    title: "Project Alpha",
    summary: "A durable publishing workflow.",
    category: "Publishing",
    stack: ["Next.js", "React", "TypeScript"],
    thumbnail: "/project-alpha.webp",
    thumbnailOrigin: "editorial",
    detailHref: "/about/projects/project-alpha/",
    externalLink: "https://example.com/project-alpha",
    featured: true,
  },
  {
    title: "Project Beta",
    summary: "A small archive utility.",
    category: "Archive",
    stack: ["Node.js"],
    detailHref: "/about/projects/project-beta/",
  },
];

describe("AboutMeProjects", () => {
  it("presents selected work as a text-first bibliography without portfolio chrome", () => {
    const { container } = render(
      <AboutMeProjects projects={projects} copy={getAboutSurfaceCopy("en")} />,
    );

    const projectRows = container.querySelectorAll("[data-about-project-row]");

    expect(
      container.querySelector('[data-about-projects="bibliography"]'),
    ).toBeInTheDocument();
    expect(projectRows).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Project Alpha" })).toHaveAttribute(
      "href",
      "/about/projects/project-alpha/",
    );
    expect(
      screen.getByRole("link", {
        name: "External link: Project Alpha",
      }),
    ).toHaveAttribute("href", "https://example.com/project-alpha");
    expect(
      screen.getByText("Next.js · React · TypeScript"),
    ).toBeInTheDocument();
    expect(
      container.querySelector('img[alt=""][data-thumbnail-origin="editorial"]'),
    ).toBeInTheDocument();
    expect(container.querySelector("[data-content-type-mark]")).toBeNull();
    expect(projectRows[1]).toHaveClass("sm:grid-cols-[2.5rem_minmax(0,1fr)]");

    expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
    expect(container.querySelector(".notebook-chip")).toBeNull();
    expect(screen.queryByText("Explore")).not.toBeInTheDocument();
  });

  it("localizes missing project categories and evidence navigation for Korean readers", () => {
    render(
      <AboutMeProjects
        projects={[{ ...projects[0], category: "" }]}
        copy={getAboutSurfaceCopy("ko")}
      />,
    );

    expect(screen.getByText("일반")).toBeVisible();
    expect(screen.queryByText("General")).toBeNull();
    expect(
      screen.getByRole("list", { name: "Project Alpha 관련 링크" }),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: "외부 링크: Project Alpha" }),
    ).toBeVisible();
  });
});
